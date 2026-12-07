// A small PNG reader and writer with no dependencies, enough for Apple's ictool renders:
// non-interlaced greyscale, RGB or RGBA at 8 or 16 bits in, 8-bit RGBA out.
// Images are { width, height, data } with data a Uint8Array of RGBA bytes.
import { inflateSync, deflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CHANNELS = { 0: 1, 2: 3, 4: 2, 6: 4 };

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

export function decodePng(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file');
  let pos = 8;
  let width, height, depth, type, interlace;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const name = buf.toString('ascii', pos + 4, pos + 8);
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      depth = body[8];
      type = body[9];
      interlace = body[12];
    } else if (name === 'IDAT') idat.push(body);
    else if (name === 'IEND') break;
    pos += 12 + len;
  }
  if (!width) throw new Error('PNG has no IHDR chunk');
  if (interlace) throw new Error('interlaced PNGs are not supported');
  if (!(type in CHANNELS)) throw new Error(`PNG colour type ${type} is not supported (palette images are not)`);
  if (depth !== 8 && depth !== 16) throw new Error(`PNG bit depth ${depth} is not supported`);

  const channels = CHANNELS[type];
  const bpp = (channels * depth) / 8;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  if (raw.length < height * (stride + 1)) throw new Error('PNG data is truncated');
  const rows = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const out = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? rows[out + x - bpp] : 0;
      const b = y > 0 ? rows[out - stride + x] : 0;
      const c = x >= bpp && y > 0 ? rows[out - stride + x - bpp] : 0;
      const v = raw[src + x];
      let r;
      switch (filter) {
        case 0: r = v; break;
        case 1: r = v + a; break;
        case 2: r = v + b; break;
        case 3: r = v + ((a + b) >> 1); break;
        case 4: r = v + paeth(a, b, c); break;
        default: throw new Error(`bad PNG filter ${filter} on row ${y}`);
      }
      rows[out + x] = r & 0xff;
    }
  }

  const data = new Uint8Array(width * height * 4);
  const sample = depth === 16 ? (i) => Math.round(((rows[i] << 8) | rows[i + 1]) / 257) : (i) => rows[i];
  const step = depth / 8;
  for (let p = 0; p < width * height; p++) {
    const i = p * bpp;
    const o = p * 4;
    if (channels >= 3) {
      data[o] = sample(i);
      data[o + 1] = sample(i + step);
      data[o + 2] = sample(i + 2 * step);
      data[o + 3] = channels === 4 ? sample(i + 3 * step) : 255;
    } else {
      data[o] = data[o + 1] = data[o + 2] = sample(i);
      data[o + 3] = channels === 2 ? sample(i + step) : 255;
    }
  }
  return { width, height, data };
}

function chunk(name, body) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(name, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}

function predict(f, a, b, c) {
  switch (f) {
    case 1: return a;
    case 2: return b;
    case 3: return (a + b) >> 1;
    case 4: return paeth(a, b, c);
    default: return 0;
  }
}

// Writes 8-bit RGBA, choosing each row's filter by the smallest sum of absolute values.
export function encodePng({ width, height, data }) {
  const stride = width * 4;
  const out = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    let best = 0;
    let bestSum = Infinity;
    for (let f = 0; f <= 4; f++) {
      let sum = 0;
      for (let x = 0; x < stride && sum < bestSum; x++) {
        const a = x >= 4 ? data[row + x - 4] : 0;
        const b = y > 0 ? data[row - stride + x] : 0;
        const c = x >= 4 && y > 0 ? data[row - stride + x - 4] : 0;
        const v = (data[row + x] - predict(f, a, b, c)) & 0xff;
        sum += v < 128 ? v : 256 - v;
      }
      if (sum < bestSum) {
        bestSum = sum;
        best = f;
      }
    }
    const o = y * (stride + 1);
    out[o] = best;
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? data[row + x - 4] : 0;
      const b = y > 0 ? data[row - stride + x] : 0;
      const c = x >= 4 && y > 0 ? data[row - stride + x - 4] : 0;
      out[o + 1 + x] = (data[row + x] - predict(best, a, b, c)) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([SIGNATURE, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Keeps the centre of a square image: crop({..704 px}, 512) drops 96 px on each side.
export function cropCenter(img, size) {
  const x0 = Math.floor((img.width - size) / 2);
  const y0 = Math.floor((img.height - size) / 2);
  if (x0 < 0 || y0 < 0) throw new Error(`cannot crop ${img.width}×${img.height} to ${size}`);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const from = ((y0 + y) * img.width + x0) * 4;
    data.set(img.data.subarray(from, from + size * 4), y * size * 4);
  }
  return { width: size, height: size, data };
}

// Makes a rounded-tile render opaque, the way Xcode's flat fallback icons are: every pixel that is not
// fully opaque is laid over the background of its own side, sampled just inside the tile's lit rim on
// the same row (rows in the rounded corners borrow the nearest straight-edge row). The rim stays.
export function fillCorners(img, { inset = 0.04, straight = 0.35 } = {}) {
  const { width: w, height: h, data } = img;
  const out = new Uint8Array(data);
  const ix = Math.max(1, Math.round(w * inset));
  const top = Math.round(h * straight);
  const bottom = h - 1 - top;
  for (let y = 0; y < h; y++) {
    const sy = Math.min(Math.max(y, top), bottom);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3];
      if (a === 255) continue;
      const sx = x < w / 2 ? ix : w - 1 - ix;
      const s = (sy * w + sx) * 4;
      for (let k = 0; k < 3; k++) out[i + k] = Math.round((data[i + k] * a + data[s + k] * (255 - a)) / 255);
      out[i + 3] = 255;
    }
  }
  return { width: w, height: h, data: out };
}

// Packs PNG files into one .ico (Vista and later read PNG entries). Sizes come from each PNG's header.
export function packIco(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2); // icon
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach((png, i) => {
    const w = png.readUInt32BE(16);
    const h = png.readUInt32BE(20);
    const e = 6 + 16 * i;
    head[e] = w >= 256 ? 0 : w;
    head[e + 1] = h >= 256 ? 0 : h;
    head[e + 2] = 0; // no palette
    head[e + 3] = 0;
    head.writeUInt16LE(1, e + 4); // colour planes
    head.writeUInt16LE(32, e + 6); // bits per pixel
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...pngs]);
}

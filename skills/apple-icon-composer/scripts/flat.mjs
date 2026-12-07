// Builds a flat SVG of an Icon Composer bundle: the fill and the layers, back to front, with no glass.
// Used for the layout preview and the SVG favicon. It is a drawing of the geometry, not a render:
// only Apple's ictool shows the real look. Zero dependencies.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const CANVAS = 1024;
// The rounded tile. Apple's continuous corner is close to a rounded rectangle with this radius.
export const TILE_RADIUS = 0.2237 * CANVAS;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// "srgb:0.9,0.5,0.1,1" → a CSS colour. Display P3 stays P3; extended values are clamped.
export function cssColor(value) {
  const m = /^([a-z0-9-]+):(.+)$/.exec(value ?? '');
  if (!m) return 'transparent';
  const n = m[2].split(',').map(Number);
  const c = (v) => Math.min(1, Math.max(0, v));
  const pct = (v) => `${(c(v) * 100).toFixed(2)}%`;
  if (m[1].endsWith('gray')) return `rgb(${pct(n[0])} ${pct(n[0])} ${pct(n[0])} / ${c(n[1] ?? 1)})`;
  if (m[1] === 'display-p3') return `color(display-p3 ${c(n[0])} ${c(n[1])} ${c(n[2])} / ${c(n[3] ?? 1)})`;
  return `rgb(${pct(n[0])} ${pct(n[1])} ${pct(n[2])} / ${c(n[3] ?? 1)})`;
}

const mixWithWhite = (value, t) => {
  const m = /^([a-z0-9-]+):(.+)$/.exec(value ?? '');
  if (!m) return value;
  const n = m[2].split(',').map(Number);
  const k = m[1].endsWith('gray') ? 1 : 3;
  return `${m[1]}:${n.map((v, i) => (i < k ? v + (1 - v) * t : v)).join(',')}`;
};

// The value of a key for one appearance: the matching specialization, else the default entry, else the key.
export function pick(obj, key, appearance) {
  const spec = obj?.[`${key}-specializations`];
  if (Array.isArray(spec)) {
    const hit = spec.find((e) => e.appearance === appearance && !e.idiom) ?? spec.find((e) => !e.appearance && !e.idiom);
    if (hit) return hit.value;
  }
  return obj?.[key];
}

// A fill as SVG paint, plus any <defs> it needs.
function paint(fill, id) {
  if (fill === undefined || fill === 'automatic') return { defs: gradient(id, 'gray:1,1', 'gray:0.88,1', null), paint: `url(#${id})` };
  if (fill === 'none') return { defs: '', paint: 'none' };
  if (fill === 'system-light') return { defs: gradient(id, 'gray:1,1', 'gray:0.86,1', null), paint: `url(#${id})` };
  if (fill === 'system-dark') return { defs: gradient(id, 'gray:0.24,1', 'gray:0.06,1', null), paint: `url(#${id})` };
  if (fill.solid) return { defs: '', paint: cssColor(fill.solid) };
  // Apple's automatic gradient lightens the colour towards the top.
  if (fill['automatic-gradient']) return { defs: gradient(id, mixWithWhite(fill['automatic-gradient'], 0.22), fill['automatic-gradient'], null), paint: `url(#${id})` };
  if (fill['linear-gradient']) {
    const [a, b] = fill['linear-gradient'];
    return { defs: gradient(id, a, b, fill.orientation), paint: `url(#${id})` };
  }
  return { defs: '', paint: 'none' };
}

function gradient(id, from, to, orientation) {
  const s = orientation?.start ?? { x: 0.5, y: 0 };
  const e = orientation?.stop ?? { x: 0.5, y: 1 };
  return `<linearGradient id="${id}" x1="${s.x}" y1="${s.y}" x2="${e.x}" y2="${e.y}"><stop offset="0" stop-color="${cssColor(from)}"/><stop offset="1" stop-color="${cssColor(to)}"/></linearGradient>`;
}

// Intrinsic size of a layer image, in points.
function imageSize(buf, name) {
  if (name.toLowerCase().endsWith('.png')) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  const text = buf.toString('utf8');
  const head = /<svg\b[^>]*>/i.exec(text)?.[0] ?? '';
  const attr = (k) => Number.parseFloat(new RegExp(`\\b${k}\\s*=\\s*"([\\d.]+)`).exec(head)?.[1]);
  const vb = /viewBox\s*=\s*"([^"]+)"/.exec(head)?.[1]?.trim().split(/[\s,]+/).map(Number);
  return { w: attr('width') || vb?.[2] || CANVAS, h: attr('height') || vb?.[3] || CANVAS };
}

// Icon Composer positions scale about the canvas centre and move in points.
// The y axis is assumed to point down, as in SVG; check against a render when an icon uses translations.
function transform(pos) {
  if (!pos) return '';
  const s = pos.scale ?? 1;
  const [tx, ty] = pos['translation-in-points'] ?? [0, 0];
  const c = CANVAS / 2;
  return ` transform="translate(${c + tx} ${c + ty}) scale(${s}) translate(${-c} ${-c})"`;
}

/**
 * @param {string} bundle path to Name.icon
 * @param {{appearance?: 'light'|'dark', tile?: boolean, only?: number}} options
 *   tile: clip to the rounded tile (default true); only: draw a single group (index, 0 = front)
 */
export function flatSvg(bundle, { appearance = 'light', tile = true, only } = {}) {
  const doc = JSON.parse(readFileSync(join(bundle, 'icon.json'), 'utf8'));
  const defs = [];
  const body = [];
  const bg = paint(pick(doc, 'fill', appearance), 'bg');
  defs.push(bg.defs);
  if (only === undefined) body.push(`<rect width="${CANVAS}" height="${CANVAS}" fill="${bg.paint}"/>`);
  const groups = (doc.groups ?? []).map((g, i) => [g, i]).reverse(); // back to front
  for (const [g, gi] of groups) {
    if (only !== undefined && gi !== only) continue;
    if (pick(g, 'hidden', appearance) === true) continue;
    const parts = [];
    const layers = (g.layers ?? []).map((l, i) => [l, i]).reverse();
    for (const [l, li] of layers) {
      if (pick(l, 'hidden', appearance) === true) continue;
      const name = pick(l, 'image-name', appearance);
      if (typeof name !== 'string' || name.includes('/') || name.includes('\\')) continue;
      let buf;
      try {
        buf = readFileSync(join(bundle, 'Assets', name));
      } catch {
        continue;
      }
      const { w, h } = imageSize(buf, name);
      const mime = name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/svg+xml';
      const href = `data:${mime};base64,${buf.toString('base64')}`;
      const box = `x="${(CANVAS - w) / 2}" y="${(CANVAS - h) / 2}" width="${w}" height="${h}"`;
      const opacity = pick(l, 'opacity', appearance) ?? 1;
      const fill = pick(l, 'fill', appearance);
      const t = transform(pick(l, 'position', appearance));
      if (fill && fill !== 'automatic' && fill !== 'none') {
        // A layer fill recolours the shape: draw the fill through the image as a mask.
        const id = `m${gi}-${li}`;
        const p = paint(fill, `f${gi}-${li}`);
        defs.push(p.defs, `<mask id="${id}"><image ${box} href="${href}"/></mask>`);
        parts.push(`<g${t} opacity="${opacity}"><rect ${box} fill="${p.paint}" mask="url(#${id})"/></g>`);
      } else {
        parts.push(`<image${t} ${box} opacity="${opacity}" href="${href}"/>`);
      }
    }
    const go = pick(g, 'opacity', appearance) ?? 1;
    body.push(`<g data-group="${esc(g.name ?? `group ${gi + 1}`)}"${transform(pick(g, 'position', appearance))} opacity="${go}">${parts.join('')}</g>`);
  }
  const clip = tile ? `<clipPath id="tile"><rect width="${CANVAS}" height="${CANVAS}" rx="${TILE_RADIUS}"/></clipPath>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS} ${CANVAS}" width="${CANVAS}" height="${CANVAS}"><defs>${clip}${defs.join('')}</defs><g${tile ? ' clip-path="url(#tile)"' : ''}>${body.join('')}</g></svg>`;
}

export function groupSummary(bundle) {
  const doc = JSON.parse(readFileSync(join(bundle, 'icon.json'), 'utf8'));
  return (doc.groups ?? []).map((g, i) => ({
    index: i,
    name: g.name ?? `Group ${i + 1}`,
    layers: (g.layers ?? []).map((l) => `${l.name ?? l['image-name']}${l.glass === false ? '' : ' (glass)'}`),
    shadow: g.shadow ? `${g.shadow.kind} ${g.shadow.opacity}` : 'default',
    translucency: g.translucency ? (g.translucency.enabled ? `${g.translucency.value}` : 'off') : 'default',
    specular: g.specular === undefined ? 'default' : String(g.specular),
  }));
}

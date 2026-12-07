#!/usr/bin/env node
// Turns Apple's renders (the render-icon workflow's export/<look>/ folder) into the icons a web app ships.
// Every image is Apple's own render at its final size: nothing is resized. Zero dependencies.
// Writes only into --out.
//
//   node web-icons.mjs <renders/Name> --out <dir> [--look 27|26] [--icon <Name.icon>] [--base /icons/]
//
// Writes: apple-touch-icon.png (180, opaque), icon-192.png and icon-512.png (the rounded tile),
// maskable-192.png and maskable-512.png (full bleed), favicon.ico (16, 32, 48), icon-1024.png,
// and icon.svg (flat, from the layers) when --icon is given. Prints the manifest entries and <head> tags.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodePng, encodePng, fillCorners, cropCenter, packIco } from './png.mjs';
import { flatSvg } from './flat.mjs';

const opaque = (img) => {
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] !== 255) return false;
  return true;
};

export function exportWebIcons({ renders, out, look, icon, base = '/' }) {
  const lookDir = join(renders, 'export');
  if (!existsSync(lookDir)) throw new Error(`${lookDir} not found: point at one icon's folder in the downloaded artifact`);
  const looks = readdirSync(lookDir).sort().reverse();
  const chosen = look ?? looks[0];
  const dir = join(lookDir, chosen);
  if (!existsSync(dir)) throw new Error(`no look "${chosen}" in ${lookDir} (have ${looks.join(', ')})`);
  const read = (name) => {
    const file = join(dir, `${name}.png`);
    if (!existsSync(file)) throw new Error(`${file} is missing: rerun the render workflow`);
    return decodePng(readFileSync(file));
  };
  mkdirSync(out, { recursive: true });
  const written = [];
  const write = (name, data) => {
    writeFileSync(join(out, name), data);
    written.push(name);
  };
  const warnings = [];

  // The rounded tile with transparent corners, as Apple renders it.
  for (const s of [1024, 512, 192]) write(`icon-${s}.png`, encodePng(read(String(s))));

  // iOS fills a transparent touch icon with black, then masks it: give it opaque corners.
  write('apple-touch-icon.png', encodePng(fillCorners(read('180'))));

  // The maskable variant was rendered at 11/8 of its size; its centre is the full-bleed square.
  for (const [s, from] of [[512, 704], [192, 264]]) {
    let img = cropCenter(read(`maskable-${from}`), s);
    if (!opaque(img)) {
      warnings.push(`maskable-${s}.png: the crop reached the tile's corners; corners filled`);
      img = fillCorners(img);
    }
    write(`maskable-${s}.png`, encodePng(img));
  }

  write('favicon.ico', packIco([16, 32, 48].map((s) => encodePng(read(String(s))))));

  if (icon) write('icon.svg', flatSvg(resolve(icon), { appearance: 'light' }));

  const b = base.endsWith('/') ? base : `${base}/`;
  const manifest = [
    { src: `${b}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `${b}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: `${b}maskable-192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
    { src: `${b}maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ];
  const head = [
    `<link rel="icon" href="${b}favicon.ico" sizes="32x32">`,
    ...(icon ? [`<link rel="icon" href="${b}icon.svg" type="image/svg+xml">`] : []),
    `<link rel="apple-touch-icon" href="${b}apple-touch-icon.png" sizes="180x180">`,
    `<link rel="manifest" href="/manifest.webmanifest">`,
  ];
  return { look: chosen, written, manifest, head, warnings };
}

function main(argv) {
  const opt = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined);
  const values = new Set(['--out', '--look', '--icon', '--base'].map(opt));
  const renders = argv.find((a) => !a.startsWith('--') && !values.has(a));
  const out = opt('--out');
  if (!renders || !out) {
    console.error('usage: node web-icons.mjs <renders/Name> --out <dir> [--look 27|26] [--icon <Name.icon>] [--base /icons/]');
    return 2;
  }
  try {
    const r = exportWebIcons({ renders: resolve(renders), out: resolve(out), look: opt('--look'), icon: opt('--icon'), base: opt('--base') ?? '/' });
    console.log(`look ${r.look}: wrote ${r.written.join(', ')} to ${out}`);
    for (const w of r.warnings) console.log(`! ${w}`);
    console.log('\nmanifest "icons":');
    console.log(JSON.stringify(r.manifest, null, 2));
    console.log('\n<head>:');
    console.log(r.head.join('\n'));
    console.log('\nKeep icon.svg out of the manifest (Safari would install the flat SVG). Installed apps keep their old icon: remove and re-add to see the new one.');
    return 0;
  } catch (e) {
    console.error(`✗ ${e.message}`);
    return 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2));

#!/usr/bin/env node
// Writes a flat layout sheet for an Icon Composer bundle, to check shapes before Apple renders them:
// the icon large with guides, the icon at home-screen sizes, each group alone, light and dark fills.
// No glass: only Apple's ictool shows the real look. Zero dependencies; writes only the --out file.
//
//   node preview.mjs <Name.icon> --out <preview.html>
//
// Then screenshot the page (for example: npx playwright screenshot --full-page file://<abs path> preview.png).
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, basename, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { flatSvg, groupSummary, TILE_RADIUS, CANVAS } from './flat.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (svg, size, extra = '') => `<img width="${size}" height="${size}" alt="" ${extra} src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`;

// Guides, in canvas units: centre lines, the maskable safe circle (radius 40%), the centre 80% square.
const guides = `<svg class="guides" viewBox="0 0 ${CANVAS} ${CANVAS}" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-width="2">
  <rect x="1" y="1" width="${CANVAS - 2}" height="${CANVAS - 2}" rx="${TILE_RADIUS}" stroke="#ff2d55" stroke-dasharray="10 8"/>
  <line x1="512" y1="0" x2="512" y2="1024" stroke="#0a84ff" opacity=".5"/><line x1="0" y1="512" x2="1024" y2="512" stroke="#0a84ff" opacity=".5"/>
  <rect x="102.4" y="102.4" width="819.2" height="819.2" stroke="#30d158" stroke-dasharray="4 6"/>
  <circle cx="512" cy="512" r="409.6" stroke="#ffd60a" stroke-dasharray="4 6"/>
</svg>`;

export function previewHtml(bundle) {
  const name = basename(bundle, '.icon');
  const light = flatSvg(bundle, { appearance: 'light' });
  const dark = flatSvg(bundle, { appearance: 'dark' });
  const groups = groupSummary(bundle);
  const sizes = [180, 120, 87, 60, 40, 29];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(name)}: layout preview</title><style>
  body { margin: 0; padding: 32px; font: 14px/1.4 -apple-system, system-ui, sans-serif; background: #e9e9ee; color: #1c1c1e; }
  h1 { font-size: 20px; margin: 0 0 4px; } p.note { margin: 0 0 24px; color: #636366; }
  .row { display: flex; gap: 32px; align-items: flex-start; flex-wrap: wrap; margin-bottom: 32px; }
  .stage { position: relative; width: 512px; height: 512px; } .stage img, .stage .guides { position: absolute; inset: 0; width: 100%; height: 100%; }
  .legend li { margin: 4px 0; } .sw { display: inline-block; width: 18px; border-top: 2px dashed; vertical-align: middle; margin-right: 6px; }
  .sizes { display: flex; gap: 20px; align-items: flex-end; padding: 24px; border-radius: 16px; }
  .sizes.light { background: linear-gradient(160deg, #a7c7e7, #f5d0c5); } .sizes.dark { background: linear-gradient(160deg, #1b2a3a, #3a1f2b); color: #fff; }
  .sizes figure { margin: 0; text-align: center; font-size: 11px; } .sizes img { display: block; margin: 0 auto 6px; }
  .groups { display: flex; gap: 20px; flex-wrap: wrap; } .group { background: #fff; border-radius: 14px; padding: 12px; width: 200px; }
  .group img { display: block; background: repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0 / 16px 16px; border-radius: 10px; }
  .group b { display: block; margin-top: 8px; } .group small { color: #636366; display: block; }
</style></head><body>
<h1>${esc(name)}: layout preview</h1>
<p class="note">Flat drawing of the layers, without glass. It checks shapes, size and placement only. Apple's render shows the real look.</p>
<div class="row">
  <div class="stage">${img(light, 512)}${guides}</div>
  <ul class="legend">
    <li><span class="sw" style="color:#ff2d55"></span>the rounded tile (the system clips everything outside it)</li>
    <li><span class="sw" style="color:#30d158"></span>the centre 80%: keep the main mark inside it</li>
    <li><span class="sw" style="color:#ffd60a"></span>the maskable safe circle (radius 40%): what Android always shows</li>
    <li><span class="sw" style="color:#0a84ff"></span>centre lines</li>
  </ul>
  <div class="stage" style="width:256px;height:256px">${img(dark, 256)}</div>
</div>
<div class="row">
  <div class="sizes light">${sizes.map((s) => `<figure>${img(light, Math.round(s / 2))}${s} px</figure>`).join('')}</div>
  <div class="sizes dark">${sizes.map((s) => `<figure>${img(dark, Math.round(s / 2))}${s} px</figure>`).join('')}</div>
</div>
<p class="note">Sizes are shown at half their pixel size, as a 3x phone screen shows them in points (180 px is the 60 pt home-screen icon).</p>
<h2>Groups, front to back</h2>
<div class="groups">${groups
    .map((g) => `<div class="group">${img(flatSvg(bundle, { only: g.index, tile: false }), 176)}<b>${g.index + 1}. ${esc(g.name)}</b><small>${esc(g.layers.join(', '))}</small><small>shadow ${esc(g.shadow)} · translucency ${esc(g.translucency)} · specular ${esc(g.specular)}</small></div>`)
    .join('')}</div>
</body></html>`;
}

function main(argv) {
  const out = argv[argv.indexOf('--out') + 1];
  const bundle = argv.find((a) => !a.startsWith('--') && a !== out);
  if (!bundle || !argv.includes('--out') || !out) {
    console.error('usage: node preview.mjs <Name.icon> --out <preview.html>');
    return 2;
  }
  if (!existsSync(resolve(bundle, 'icon.json'))) {
    console.error(`${bundle}: no icon.json (run check-icon.mjs first)`);
    return 1;
  }
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(out, previewHtml(resolve(bundle)));
  console.log(`wrote ${out}`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2));

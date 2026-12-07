#!/usr/bin/env node
// Writes a contact sheet of Apple's renders for review: every appearance in every look, the icon on
// light and dark wallpapers at home-screen sizes, and the web export set when it exists.
// Zero dependencies; writes only the --out file, which links the PNGs by relative path.
//
//   node sheet.mjs <renders/Name> --out <sheet.html> [--web <dir>] [--before <old-icon.png>]
//
// Screenshot it full page and look at it before calling the icon done. If the browser tool refuses
// file:// URLs, serve the folder (python3 -m http.server) and open it over http.
import { writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, resolve, relative, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';

const APPEARANCES = ['Default', 'Dark', 'TintedLight', 'TintedDark', 'ClearLight', 'ClearDark'];
const LABEL = { Default: 'Default', Dark: 'Dark', TintedLight: 'Tinted light', TintedDark: 'Tinted dark', ClearLight: 'Clear light', ClearDark: 'Clear dark' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function sheetHtml({ renders, out, web, before }) {
  const name = basename(renders);
  const rel = (p) => esc(relative(dirname(out), p).split('\\').join('/'));
  const reviewDir = join(renders, 'review');
  if (!existsSync(reviewDir)) throw new Error(`${reviewDir} not found: point at one icon's folder in the downloaded artifact`);
  const looks = readdirSync(reviewDir).sort().reverse();
  const png = (look, r) => join(reviewDir, look, `${r}.png`);
  const sizes = [180, 120, 87, 60, 40, 29];

  const lookSection = (look) => {
    const extra = ['macOS', 'watchOS'].filter((p) => existsSync(png(look, p)));
    return `<section><h2>The ${esc(look)} look</h2><div class="grid">${[...APPEARANCES, ...extra]
      .filter((r) => existsSync(png(look, r)))
      .map((r) => `<figure><img src="${rel(png(look, r))}" width="220" height="220" alt="${esc(LABEL[r] ?? r)}"><figcaption>${esc(LABEL[r] ?? r)}</figcaption></figure>`)
      .join('')}</div>
      <div class="walls">${['light', 'dark']
        .map((w) => {
          const r = w === 'light' ? 'Default' : 'Dark';
          return `<div class="wall ${w}">${sizes.map((s) => `<figure><img src="${rel(png(look, r))}" width="${s / 2}" height="${s / 2}" alt=""><figcaption>${s}</figcaption></figure>`).join('')}</div>`;
        })
        .join('')}</div></section>`;
  };

  const webFiles = web && existsSync(web) ? ['apple-touch-icon.png', 'icon-512.png', 'maskable-512.png', 'icon-192.png', 'maskable-192.png', 'icon.svg'].filter((f) => existsSync(join(web, f))) : [];
  const webSection = webFiles.length
    ? `<section><h2>Web export</h2><p class="note">Maskable icons are shown inside Android's circle and rounded-square masks; the touch icon inside iOS's tile.</p><div class="grid web">${webFiles
        .map((f) => {
          const masks = f.startsWith('maskable') ? ['circle', 'squircle'] : f === 'apple-touch-icon.png' ? ['tile'] : ['none'];
          return masks.map((m) => `<figure><img class="mask-${m}" src="${rel(join(web, f))}" width="160" height="160" alt=""><figcaption>${esc(f)}${m === 'none' ? '' : ` · ${m}`}</figcaption></figure>`).join('');
        })
        .join('')}</div></section>`
    : '';

  const beforeSection = before && existsSync(before)
    ? `<section><h2>Before and after</h2><div class="grid"><figure><img src="${rel(before)}" width="180" height="180" class="mask-tile" alt=""><figcaption>before</figcaption></figure><figure><img src="${rel(png(looks[0], 'Default'))}" width="180" height="180" alt=""><figcaption>after (${esc(looks[0])})</figcaption></figure></div></section>`
    : '';

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(name)}: Apple renders</title><style>
  body { margin: 0; padding: 32px; font: 14px/1.4 -apple-system, system-ui, sans-serif; background: #8e8e93; color: #fff; }
  h1 { font-size: 20px; margin: 0 0 4px; } h2 { font-size: 16px; margin: 28px 0 12px; } .note { margin: 0 0 12px; opacity: .85; }
  .grid { display: flex; flex-wrap: wrap; gap: 20px; } figure { margin: 0; text-align: center; font-size: 12px; }
  figure img { display: block; margin: 0 auto 6px; }
  .walls { display: flex; gap: 20px; margin-top: 20px; flex-wrap: wrap; }
  .wall { display: flex; gap: 18px; align-items: flex-end; padding: 22px; border-radius: 18px; }
  .wall.light { background: linear-gradient(150deg, #9cc3e6, #f2c9bd 60%, #f7e6b5); color: #1c1c1e; }
  .wall.dark { background: linear-gradient(150deg, #0e1a2b, #2a1730 60%, #1a1a1a); }
  .mask-circle { border-radius: 50%; } .mask-squircle { border-radius: 30%; } .mask-tile { border-radius: 22.37%; }
  .web img { background: repeating-conic-gradient(#bbb 0 25%, #ddd 0 50%) 0 0 / 16px 16px; }
</style></head><body>
<h1>${esc(name)}: Apple's renders</h1>
<p class="note">Rendered by Apple's ictool. Score it against the checklist in references/design.md: shape at 29–60 px, silhouette in Clear and Tinted, depth order, glass only on large shapes.</p>
${beforeSection}${looks.map(lookSection).join('')}${webSection}
</body></html>`;
}

function main(argv) {
  const opt = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined);
  const values = new Set(['--out', '--web', '--before'].map(opt));
  const renders = argv.find((a) => !a.startsWith('--') && !values.has(a));
  const out = opt('--out');
  if (!renders || !out) {
    console.error('usage: node sheet.mjs <renders/Name> --out <sheet.html> [--web <dir>] [--before <old-icon.png>]');
    return 2;
  }
  try {
    const html = sheetHtml({ renders: resolve(renders), out: resolve(out), web: opt('--web') && resolve(opt('--web')), before: opt('--before') && resolve(opt('--before')) });
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html);
    console.log(`wrote ${out}`);
    return 0;
  } catch (e) {
    console.error(`✗ ${e.message}`);
    return 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2));

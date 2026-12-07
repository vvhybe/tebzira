#!/usr/bin/env node
// Checks an Icon Composer bundle (Name.icon/) before it goes to Apple's renderer.
// The rules follow what Icon Composer itself writes: keys, values and ranges were
// tallied from 503 real icon.json files in public repositories, not from a spec.
// Zero dependencies. Read-only.
//
//   node check-icon.mjs <Name.icon> [--json]
//
// Exit status: 0 when there are no errors (warnings allowed), 1 otherwise, 2 on bad usage.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, basename, extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const APPEARANCES = ['light', 'dark', 'tinted'];
const IDIOMS = ['square', 'iOS', 'macOS', 'watchOS'];
// The ten blend modes Icon Composer's reader accepts; any other name makes it refuse the file.
const BLEND_MODES = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'soft-light', 'hard-light', 'plus-darker', 'plus-lighter'];
const NAMED_FILLS = ['automatic', 'none', 'system-light', 'system-dark'];
const SHADOW_KINDS = ['neutral', 'layer-color', 'none'];
const SPECULAR_PLACES = ['inside', 'outside'];
const KNOWN_FEATURES = ['refractivity', 'specular-location'];
const MAX_GROUPS = 4;

// Keys that look right but that Icon Composer never writes, with what to write instead.
const MISTAKES = {
  'specular-highlight-placement': 'write "specular": "inside" or "outside" (and add "specular-location" to "features")',
  blur: 'write "blur-material" (a number from 0 to 1, or null)',
  'refractivity-strength': 'write "refractivity": { "enabled", "strength", "depth" }',
  'refractivity-depth': 'write "refractivity": { "enabled", "strength", "depth" }',
  'material-strength': 'Icon Composer has no such key; use "blur-material" or "translucency"',
  mono: 'Mono is written as the "tinted" appearance in *-specializations',
  appearances: 'variants go in "<key>-specializations" arrays with an "appearance" field',
};

const TOP_KEYS = ['fill', 'groups', 'supported-platforms', 'color-space-for-untagged-svg-colors', 'features'];
const GROUP_KEYS = [
  'layers', 'name', 'hidden', 'opacity', 'blend-mode', 'blur-material', 'lighting', 'shadow', 'specular',
  'translucency', 'position', 'refractivity',
];
const LAYER_KEYS = ['image-name', 'name', 'hidden', 'opacity', 'blend-mode', 'glass', 'fill', 'position'];
// Keys that may also appear as "<key>-specializations".
const SPECIALIZABLE = new Set([
  'fill', 'hidden', 'opacity', 'blend-mode', 'blur-material', 'lighting', 'shadow', 'specular', 'translucency',
  'position', 'refractivity', 'glass', 'image-name',
]);

const COLOR = /^(srgb|display-p3|extended-srgb|gray|extended-gray):(-?\d+(?:\.\d+)?)(?:,(-?\d+(?:\.\d+)?))+$/;

export function checkIconJson(doc) {
  const errors = [];
  const warnings = [];
  const notes = [];
  const err = (path, msg) => errors.push(`${path}: ${msg}`);
  const warn = (path, msg) => warnings.push(`${path}: ${msg}`);
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  let usesV2 = false;

  const color = (path, v) => {
    if (typeof v !== 'string') return err(path, `colour must be a string like "srgb:1.00000,0.50000,0.00000,1.00000"`);
    const m = v.match(COLOR);
    if (!m) return err(path, `"${v}" is not a colour string (space:components, e.g. "display-p3:0.1,0.2,0.3,1")`);
    const count = v.split(':')[1].split(',').length;
    const want = m[1].endsWith('gray') ? 2 : 4;
    if (count !== want) err(path, `"${m[1]}" takes ${want} components (${want === 2 ? 'white, alpha' : 'red, green, blue, alpha'}), got ${count}`);
  };

  const point = (path, v) => {
    if (!isObj(v) || !isNum(v.x) || !isNum(v.y)) err(path, 'must be { "x": number, "y": number }');
  };

  const fill = (path, v) => {
    if (typeof v === 'string') {
      if (!NAMED_FILLS.includes(v)) err(path, `"${v}" is not one of ${NAMED_FILLS.join(', ')}, or a solid, automatic-gradient or linear-gradient object`);
      return;
    }
    if (!isObj(v)) return err(path, 'fill must be a string or an object');
    const kinds = ['solid', 'automatic-gradient', 'linear-gradient'].filter((k) => k in v);
    if (kinds.length !== 1) return err(path, 'fill object needs exactly one of "solid", "automatic-gradient", "linear-gradient"');
    const kind = kinds[0];
    if (kind === 'linear-gradient') {
      if (!Array.isArray(v[kind]) || v[kind].length !== 2) err(`${path}.linear-gradient`, 'must be an array of exactly two colours');
      else v[kind].forEach((c, i) => color(`${path}.linear-gradient[${i}]`, c));
    } else color(`${path}.${kind}`, v[kind]);
    if ('orientation' in v) {
      if (!isObj(v.orientation)) err(`${path}.orientation`, 'must be { "start": {x,y}, "stop": {x,y} }');
      else {
        point(`${path}.orientation.start`, v.orientation.start);
        point(`${path}.orientation.stop`, v.orientation.stop);
      }
    }
    for (const k of Object.keys(v)) if (![kind, 'orientation'].includes(k)) warn(`${path}.${k}`, 'unknown fill key');
  };

  const unit = (path, v, { min = 0, max = 1 } = {}) => {
    if (!isNum(v)) return err(path, 'must be a number');
    if (v < min || v > max) err(path, `${v} is outside ${min}–${max}`);
  };

  const position = (path, v) => {
    if (!isObj(v)) return err(path, 'must be { "scale": number, "translation-in-points": [x, y] }');
    if (!isNum(v.scale) || v.scale <= 0) err(`${path}.scale`, 'must be a positive number (both keys are required)');
    const t = v['translation-in-points'];
    if (!Array.isArray(t) || t.length !== 2 || !t.every(isNum)) err(`${path}.translation-in-points`, 'must be [x, y] in points (both keys are required)');
  };

  const shadow = (path, v) => {
    if (!isObj(v)) return err(path, 'must be { "kind": "neutral" | "layer-color" | "none", "opacity": number }');
    if (!SHADOW_KINDS.includes(v.kind)) err(`${path}.kind`, `"${v.kind}" is not one of ${SHADOW_KINDS.join(', ')}`);
    // Icon Composer writes shadow opacities above 1 (up to 2.4 in saved files), so there is no ceiling.
    unit(`${path}.opacity`, v.opacity, { min: 0, max: Infinity });
  };

  const translucency = (path, v) => {
    if (!isObj(v) || typeof v.enabled !== 'boolean') return err(path, 'must be { "enabled": boolean, "value": number } (a variant replaces the whole object)');
    unit(`${path}.value`, v.value);
  };

  const refractivity = (path, v) => {
    usesV2 = true;
    if (!isObj(v) || typeof v.enabled !== 'boolean') return err(path, 'must be { "enabled": boolean, "strength": number, "depth": number }');
    unit(`${path}.strength`, v.strength, { min: -1, max: 1 });
    unit(`${path}.depth`, v.depth);
  };

  const specular = (path, v) => {
    if (typeof v === 'boolean') return;
    if (SPECULAR_PLACES.includes(v)) {
      usesV2 = true;
      return;
    }
    if (v === 'none') return; // seen once in a variant; treated as off
    err(path, `must be true, false, "inside" or "outside", got ${JSON.stringify(v)}`);
  };

  const blendMode = (path, v) => {
    if (!BLEND_MODES.includes(v)) err(path, `"${v}" is not a blend mode Icon Composer reads (${BLEND_MODES.join(', ')})`);
  };

  const bool = (path, v) => {
    if (typeof v !== 'boolean') err(path, 'must be true or false');
  };

  const VALUE_CHECKS = {
    fill,
    hidden: bool,
    glass: bool,
    opacity: (p, v) => unit(p, v),
    'blend-mode': blendMode,
    'blur-material': (p, v) => (v === null ? undefined : unit(p, v)),
    lighting: (p, v) => (['combined', 'individual'].includes(v) ? undefined : err(p, `"${v}" is not "combined" or "individual"`)),
    shadow,
    specular,
    translucency,
    position,
    refractivity,
    'image-name': (p, v) => (typeof v === 'string' ? undefined : err(p, 'must be a file name in Assets/')),
    name: (p, v) => (typeof v === 'string' ? undefined : err(p, 'must be a string')),
  };

  const specializations = (path, key, v) => {
    if (!Array.isArray(v)) return err(path, 'must be an array of { "appearance"?, "idiom"?, "value" }');
    v.forEach((entry, i) => {
      const p = `${path}[${i}]`;
      if (!isObj(entry) || !('value' in entry)) return err(p, 'each entry needs a "value"');
      if ('appearance' in entry && !APPEARANCES.includes(entry.appearance)) {
        err(`${p}.appearance`, `"${entry.appearance}" is not one of ${APPEARANCES.join(', ')} (Clear and Tinted both read "tinted"; there is no "mono" or "clear")`);
      }
      if ('idiom' in entry && !IDIOMS.includes(entry.idiom)) err(`${p}.idiom`, `"${entry.idiom}" is not one of ${IDIOMS.join(', ')}`);
      for (const k of Object.keys(entry)) if (!['appearance', 'idiom', 'value'].includes(k)) warn(`${p}.${k}`, 'unknown key in a variant');
      VALUE_CHECKS[key]?.(`${p}.value`, entry.value);
    });
  };

  const keys = (path, obj, allowed) => {
    for (const [k, v] of Object.entries(obj)) {
      const p = path ? `${path}.${k}` : k;
      if (k.endsWith('-specializations')) {
        const base = k.slice(0, -'-specializations'.length);
        if (!allowed.includes(base) || !SPECIALIZABLE.has(base)) warn(p, 'unknown specialization');
        else specializations(p, base, v);
        continue;
      }
      if (MISTAKES[k]) {
        err(p, `Icon Composer does not write this key: ${MISTAKES[k]}`);
        continue;
      }
      if (!allowed.includes(k)) {
        warn(p, 'unknown key (Icon Composer may ignore it)');
        continue;
      }
      if (k !== 'layers' && k !== 'groups') VALUE_CHECKS[k]?.(p, v);
    }
  };

  if (!isObj(doc)) return { errors: ['icon.json: must be a JSON object'], warnings, notes, images: [] };
  keys('', doc, TOP_KEYS);

  if (!('fill' in doc) && !('fill-specializations' in doc)) warn('fill', 'no background fill: Icon Composer draws white in light and tinted, the system dark background in dark. Set one');

  const sp = doc['supported-platforms'];
  if (sp === undefined) err('supported-platforms', 'is required, e.g. { "circles": ["watchOS"], "squares": "shared" }');
  else if (!isObj(sp)) err('supported-platforms', 'must be an object');
  else {
    if ('squares' in sp && sp.squares !== 'shared' && !(Array.isArray(sp.squares) && sp.squares.every((x) => ['iOS', 'macOS'].includes(x)))) {
      err('supported-platforms.squares', 'must be "shared" or a list of "iOS" and "macOS"');
    }
    if ('circles' in sp && !(Array.isArray(sp.circles) && sp.circles.every((x) => x === 'watchOS'))) {
      err('supported-platforms.circles', 'must be ["watchOS"]');
    }
    if (!('squares' in sp) && !('circles' in sp)) err('supported-platforms', 'needs "squares", "circles" or both');
    for (const k of Object.keys(sp)) if (!['squares', 'circles'].includes(k)) warn(`supported-platforms.${k}`, 'unknown key');
  }

  if ('color-space-for-untagged-svg-colors' in doc && doc['color-space-for-untagged-svg-colors'] !== 'display-p3') {
    err('color-space-for-untagged-svg-colors', 'must be "display-p3" (the only value Icon Composer writes; leave the key out for sRGB)');
  }

  const features = doc.features;
  if (features !== undefined) {
    if (!Array.isArray(features) || !features.every((f) => typeof f === 'string')) err('features', 'must be an array of strings');
    else {
      usesV2 = true;
      for (const f of features) if (!KNOWN_FEATURES.includes(f)) err('features', `"${f}" is not a feature Icon Composer knows (${KNOWN_FEATURES.join(', ')}); the reader refuses unknown features`);
    }
  }

  const images = [];
  const groups = doc.groups;
  if (!Array.isArray(groups) || groups.length === 0) err('groups', 'must be a non-empty array (first group is the front)');
  else {
    // Apple's guide says four groups at most; the app can still save more (one saved file has five).
    if (groups.length > MAX_GROUPS) warn('groups', `${groups.length} groups; Apple's guide allows ${MAX_GROUPS}. Merge layers that share glass settings`);
    groups.forEach((g, gi) => {
      const gp = `groups[${gi}]`;
      if (!isObj(g)) return err(gp, 'must be an object');
      keys(gp, g, GROUP_KEYS);
      if (!Array.isArray(g.layers)) return err(`${gp}.layers`, 'must be an array (first layer is the front)');
      if (g.layers.length === 0) warn(`${gp}.layers`, 'empty group: it draws nothing');
      g.layers.forEach((l, li) => {
        const lp = `${gp}.layers[${li}]`;
        if (!isObj(l)) return err(lp, 'must be an object');
        keys(lp, l, LAYER_KEYS);
        const named = typeof l['image-name'] === 'string' ? [l['image-name']] : [];
        const variants = Array.isArray(l['image-name-specializations']) ? l['image-name-specializations'].map((e) => e?.value).filter((x) => typeof x === 'string') : [];
        if (named.length + variants.length === 0) err(lp, 'needs an "image-name" (a file in Assets/)');
        for (const name of [...named, ...variants]) images.push({ path: `${lp}.image-name`, name });
      });
    });
  }

  if (usesV2) {
    notes.push('Uses Icon Composer 2 keys (features, refractivity, or specular "inside"/"outside"): it needs Xcode 27. Render on the xcode-27 runner; Xcode 26 cannot open the file.');
    const fs = Array.isArray(features) ? features : [];
    if (/"refractivity(-specializations)?":(\[[^\]]*)?\{[^}]*"enabled":true/.test(JSON.stringify(doc)) && !fs.includes('refractivity')) {
      warnings.push('features: refraction is turned on, so add "refractivity" to "features" as Icon Composer does');
    }
    if (/"specular(-specializations)?"\s*:\s*(\[[^\]]*"(inside|outside)"|"(inside|outside)")/.test(JSON.stringify(doc)) && !fs.includes('specular-location')) {
      warnings.push('features: specular "inside"/"outside" is used, so add "specular-location" to "features" as Icon Composer does');
    }
  }

  return { errors, warnings, notes, images };
}

// Asset checks need the bundle on disk.
export function checkBundle(dir) {
  const result = { errors: [], warnings: [], notes: [], images: [] };
  const abs = resolve(dir);
  if (!existsSync(abs) || !statSync(abs).isDirectory()) {
    result.errors.push(`${dir}: not a directory`);
    return result;
  }
  if (extname(abs) !== '.icon') result.warnings.push(`${basename(abs)}: an Icon Composer bundle's name ends in .icon`);
  const jsonPath = join(abs, 'icon.json');
  if (!existsSync(jsonPath)) {
    result.errors.push('icon.json: missing');
    return result;
  }
  let doc;
  try {
    doc = JSON.parse(readFileSync(jsonPath, 'utf8'));
  } catch (e) {
    result.errors.push(`icon.json: not valid JSON (${e.message})`);
    return result;
  }
  const r = checkIconJson(doc);
  Object.assign(result, r);

  const assets = join(abs, 'Assets');
  const present = existsSync(assets) ? readdirSync(assets) : [];
  const used = new Set();
  for (const { path, name } of r.images) {
    if (name.includes('/') || name.includes('\\') || name === '..' || name.startsWith('.')) {
      result.errors.push(`${path}: "${name}" must be a plain file name inside Assets/ (no folders)`);
      continue;
    }
    const ext = extname(name).toLowerCase();
    if (!['.svg', '.png'].includes(ext)) result.errors.push(`${path}: "${name}" must be an .svg or .png file, extension included`);
    if (!present.includes(name)) {
      result.errors.push(`${path}: Assets/${name} does not exist`);
      continue;
    }
    if (used.has(name)) continue;
    used.add(name);
    const file = join(assets, name);
    if (ext === '.svg') result.warnings.push(...checkSvg(file, name));
    if (ext === '.png') result.warnings.push(...checkPng(file, name));
  }
  for (const name of present) if (!used.has(name) && !name.startsWith('.')) result.warnings.push(`Assets/${name}: not used by any layer`);
  return result;
}

function checkSvg(file, name) {
  const out = [];
  const text = readFileSync(file, 'utf8');
  const tags = [
    ['<text', 'has live text: convert it to outlines (Icon Composer does not lay out SVG text reliably)'],
    ['<filter', 'has a filter: drop it, the system adds blur, shadow and glass'],
    ['<foreignObject', 'has foreignObject, which will not render'],
    ['<image', 'embeds a bitmap: export it as its own PNG layer instead'],
    ['<mask', 'has a mask: flatten it into the shape'],
  ];
  for (const [tag, msg] of tags) if (text.includes(tag)) out.push(`Assets/${name}: ${msg}`);
  if (/<(linear|radial)Gradient/.test(text)) out.push(`Assets/${name}: has a gradient; Apple asks for flat colour and lets the layer fill or the glass do the shading`);
  const vb = text.match(/viewBox\s*=\s*"([^"]+)"/);
  if (vb) {
    const [, , w, h] = vb[1].trim().split(/[\s,]+/).map(Number);
    if (![1024, 1088].includes(w) || w !== h) out.push(`Assets/${name}: viewBox is ${w}×${h}; layers drawn on the full 1024×1024 canvas (1088 for watchOS) line up without position tweaks`);
  } else out.push(`Assets/${name}: no viewBox; set viewBox="0 0 1024 1024"`);
  return out;
}

function checkPng(file, name) {
  const buf = readFileSync(file);
  if (buf.length < 33 || buf.toString('ascii', 1, 4) !== 'PNG') return [`Assets/${name}: not a PNG file`];
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  return w < 1024 || h < 1024 ? [`Assets/${name}: ${w}×${h}; bitmap layers should be at least 1024×1024 to stay sharp`] : [];
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  const asJson = argv.includes('--json');
  if (args.length !== 1) {
    console.error('usage: node check-icon.mjs <Name.icon> [--json]');
    return 2;
  }
  const r = checkBundle(args[0]);
  if (asJson) console.log(JSON.stringify(r, null, 2));
  else {
    for (const e of r.errors) console.log(`✗ ${e}`);
    for (const w of r.warnings) console.log(`! ${w}`);
    for (const n of r.notes) console.log(`· ${n}`);
    console.log(r.errors.length ? `${r.errors.length} error(s), ${r.warnings.length} warning(s)` : `ok: ${r.images.length} layer image(s), ${r.warnings.length} warning(s)`);
  }
  return r.errors.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2));

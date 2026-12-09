#!/usr/bin/env node
// Turns a captured clip (.webm) into what a reader opens: a GIF that loops in the web edition
// and in chat apps, and a small MP4 for the web page's video player.
// Usage: node encode.mjs <clip.webm>... [--no-gif] [--no-mp4] [--width 420]
//        node encode.mjs --manual <manual.json> [--lang xx]   every clip shots.json lists, as captured
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HOLD_CS = 150; // the result stays 1.5 s before the GIF loops

// What a clip may weigh, in MB: the page plays the MP4 on a phone's data, and the GIF is what
// staff pass on in chat. A 20 s clip of an app screen stays well under both (the demo's 6 s
// clip is a 396 KB GIF and a 40 KB MP4).
export const BUDGET_MB = { gif: 2, mp4: 1 };

function withinBudget(file, kind) {
  const mb = statSync(file).size / 1e6;
  if (mb > BUDGET_MB[kind]) {
    throw new Error(`${basename(file)} is ${mb.toFixed(1)} MB, over the ${BUDGET_MB[kind]} MB a clip's ${kind.toUpperCase()} may weigh; `
      + 'split the clip, or take out what does not move the job on');
  }
}

const found = (cmd, flag) => !spawnSync(cmd, [flag], { stdio: 'ignore' }).error;

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.error || r.status !== 0) {
    const why = (r.stderr || r.error?.message || `exit ${r.status}`).trim().split('\n').slice(-3).join(' ');
    throw new Error(`${cmd} failed: ${why}`);
  }
}

// The recordings capture.mjs left for a manual: build/clips/<lang>/<id>.webm for each clip shots.json
// lists, in the one language asked or in every language manual.json names.
export function recordings(manualPath, lang = null) {
  const dir = dirname(resolve(manualPath));
  const manual = JSON.parse(readFileSync(manualPath, 'utf8'));
  const { clips = [] } = JSON.parse(readFileSync(join(dir, 'shots.json'), 'utf8'));
  const langs = lang ? (manual.languages ?? []).filter((l) => l === lang) : (manual.languages ?? []);
  return langs.flatMap((l) => clips
    .map((c) => join(dir, 'build', 'clips', l, `${c?.id}.webm`))
    .filter((f) => existsSync(f)));
}

export function encodeClip(webm, { gif = true, mp4 = true, width = 420, fps = 12 } = {}) {
  if (!found('ffmpeg', '-version')) throw new Error('ffmpeg is required for clips; install it or build with --no-clips');
  if (!existsSync(webm)) throw new Error(`no clip at ${webm}`);
  const base = webm.replace(/\.webm$/, '');
  const made = {};
  if (gif) {
    const out = `${base}.gif`;
    const size = `fps=${fps},scale=${width}:-2:flags=lanczos`;
    if (found('gifski', '--version')) {
      const frames = mkdtempSync(join(dirname(webm), '.gif-'));
      try {
        run('ffmpeg', ['-v', 'error', '-y', '-i', webm, '-vf', size, join(frames, 'f%04d.png')]);
        const files = readdirSync(frames).filter((f) => f.endsWith('.png')).sort().map((f) => join(frames, f));
        const hold = Array(Math.round((fps * HOLD_CS) / 100)).fill(files.at(-1)); // gifski merges them into one long frame
        run('gifski', ['--quiet', '--fps', String(fps), '--width', String(width), '-o', out, ...files, ...hold]);
      } finally {
        rmSync(frames, { recursive: true, force: true });
      }
    } else {
      // The recording's compression noise changes every pixel of every frame, which defeats GIF's
      // frame-to-frame reuse: hqdn3d calms it, mpdecimate drops frames where nothing moved (their
      // time goes to the frame before), and app screens need no dithering. -final_delay keeps the
      // result on screen before the loop starts again.
      const palette = 'split[a][b];[a]palettegen=stats_mode=full:max_colors=128[p];[b][p]paletteuse=dither=none:diff_mode=rectangle';
      run('ffmpeg', [
        '-v', 'error', '-y', '-i', webm,
        '-vf', `${size},hqdn3d=4:3:6:4,mpdecimate,${palette}`,
        '-fps_mode', 'vfr', '-loop', '0', '-final_delay', String(HOLD_CS), out,
      ]);
    }
    withinBudget(out, 'gif');
    made.gif = out;
  }
  if (mp4) {
    const out = `${base}.mp4`;
    run('ffmpeg', [
      '-v', 'error', '-y', '-i', webm, '-an',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', out,
    ]);
    withinBudget(out, 'mp4');
    made.mp4 = out;
  }
  return made;
}

// Run as a script, also through a linked skill folder: Node resolves the link in import.meta.url.
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      'no-gif': { type: 'boolean' }, 'no-mp4': { type: 'boolean' }, width: { type: 'string' },
      manual: { type: 'string' }, lang: { type: 'string' },
    },
  });
  if (positionals.length === 0 && !values.manual) {
    console.error('usage: node encode.mjs <clip.webm>... [--no-gif] [--no-mp4] [--width 420]\n'
      + '       node encode.mjs --manual <manual.json> [--lang xx]');
    process.exit(2);
  }
  try {
    const webms = values.manual ? recordings(values.manual, values.lang) : positionals;
    if (webms.length === 0) console.log('no clips');
    for (const webm of webms) {
      const made = encodeClip(webm, { gif: !values['no-gif'], mp4: !values['no-mp4'], width: Number(values.width ?? 420) });
      console.log(Object.values(made).join('  '));
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

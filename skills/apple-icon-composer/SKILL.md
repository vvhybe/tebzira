---
name: apple-icon-composer
description: Designs Apple Liquid Glass app icons (iOS, iPadOS, macOS and watchOS 26 and 27) from any operating system, Linux included, the way Icon Composer does. It plans the art as flat vector layers in up to four glass groups, writes a valid Icon Composer .icon bundle checked against 454 files saved by Apple's app, renders every appearance (Default, Dark, Clear, Tinted) in the 26 and 27 looks with Apple's own ictool on a GitHub-hosted Mac, proves Xcode compiles it, and exports the icons a web app and Android need (apple-touch-icon, manifest, maskable, favicon) from those renders. Use when asked for an iOS 26 or 27 style icon, a Liquid Glass icon, an Icon Composer or .icon file, a PWA icon that should sit well among iOS icons, or to render or review a .icon without a Mac. Not for tvOS or visionOS icons, or Android-only adaptive icons.
license: MIT
metadata:
  version: 1.0.0
  author: vvhybe
---

# Apple Icon Composer

Produces, for one app:

- `<Name>.icon/`: the Icon Composer bundle (`icon.json` and flat SVG layers in `Assets/`). Xcode 26 and 27 build it into every appearance and every older iOS.
- Apple's renders of it: six appearances in the 26 and 27 looks, macOS and watchOS when supported, every export size, and Xcode's compile log.
- For a web app: `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-192.png`, `maskable-512.png`, `favicon.ico`, `icon.svg` and `icon-1024.png`, with the manifest entries and `<head>` tags to paste.
- A contact sheet of the renders, scored against Apple's rules before anyone calls the icon done.

Icon Composer only runs on a Mac. This skill does its job anywhere: the agent writes the file Icon Composer would write, and Apple's own renderer (`ictool`, inside Xcode) draws it on a GitHub-hosted macOS runner. Nothing imitates the glass.

## Ground rules

1. **Apple renders the glass.** Draw flat shapes only. Never paint highlights, gloss, shadows, blur or a rounded tile into the art, and never fake the look with CSS or filters. Without a runner or a Mac, stop at the layout preview and say the glass is not rendered yet.
2. **Write what Icon Composer writes.** Every key, value and range in [references/format.md](references/format.md) comes from files saved by the app. Run `scripts/check-icon.mjs` before every push; it must report no errors.
3. **Depth is the design.** One background fill, one to four groups, front to back. Large simple shapes take glass; thin lines and hatching don't. See [references/design.md](references/design.md).
4. **Look before you ship.** Build the contact sheet, screenshot it, look at every appearance at 29–180 px, and score it with the checklist in design.md. Ship at 9/10 or better, with checks 1, 2 and 10 passing.
5. **Never resize a render.** `ictool` draws each size itself; the workflow already renders every size the export needs.
6. **Icon Composer 2 keys only on Xcode 27.** Refraction and specular placement need Xcode 27; Xcode 26 cannot open such a file. Keep Icon Composer 1 keys when the project still builds with Xcode 26.
7. **Respect the art and the bill.** Unreleased art renders in a private repository. Private repositories pay for macOS minutes: batch changes, don't push every tweak.
8. **Follow the target repo.** Read its `AGENTS.md`, `CLAUDE.md` and `CONTRIBUTING.md` first, and follow its branch, commit and file-layout rules.

## Workflow

| Step | Do | Read |
| --- | --- | --- |
| 1. Brief | Read the brand: the existing mark, colours, what the app does, where the icon will live (native app, web app, both). Write a short brief | design.md § Planning |
| 2. Layer plan | Fill in the layer-plan table: the fill, then each group front to back with its art and glass settings, and why | design.md § Planning, § Anatomy |
| 3. Draw | One flat SVG per layer on the 1024 canvas (`viewBox="0 0 1024 1024"`; 1088 for watchOS). Reuse the existing mark's geometry; outline any text | design.md § Drawing rules |
| 4. Assemble | Copy `assets/icon.json` into `<Name>.icon/`, fill it in, put the SVGs in `Assets/`. Run `node <skill>/scripts/check-icon.mjs <Name>.icon` | format.md |
| 5. Preview | `node <skill>/scripts/preview.mjs <Name>.icon --out preview.html`; screenshot it. Check placement, the centre 80%, the safe circle and small sizes. Fix and repeat | design.md § Drawing rules |
| 6. Render | Copy `assets/render-icon.yml` to `.github/workflows/`, commit the `.icon` and the workflow on a branch, push, `gh run watch`, `gh run download <id> -n icon-renders -D <dir>` | [references/render.md](references/render.md) |
| 7. Review | `node <skill>/scripts/sheet.mjs <dir>/<Name> --out <dir>/sheet.html [--web <web dir>] [--before old.png]`; screenshot it full page; score it. Iterate from step 2 or 3 | design.md § Review checklist |
| 8. Export | Native app: add the `.icon` to the Xcode project (outside any `.xcassets`; App Icon = the bundle name). Web app: `node <skill>/scripts/web-icons.mjs <dir>/<Name> --out <public icons dir> --icon <Name>.icon --base /icons/`, then paste the manifest entries and `<head>` tags | [references/web.md](references/web.md) |
| 9. Check on a device | Web app: remove and re-add it on a phone (the icon is frozen at install), then look at it in Default, Dark, Clear and Tinted, next to native apps | web.md § The device check |

Show the owner the contact sheet before step 8, and say which look (26 or 27) the web icons bake in and why.

## Scripts

`<skill>` is this skill's folder. All scripts are Node 18+ with no dependencies, and write only where `--out` points.

- `scripts/check-icon.mjs <Name.icon> [--json]`: checks `icon.json` and its assets the way Icon Composer reads them; exit 1 on errors. Accepts all 454 files saved by the app in a public sample of 503 (the other 49 were hand-written).
- `scripts/preview.mjs <Name.icon> --out <file.html>`: the flat layout sheet (no glass).
- `scripts/sheet.mjs <renders/Name> --out <file.html> [--web <dir>] [--before <png>]`: the contact sheet of Apple's renders.
- `scripts/web-icons.mjs <renders/Name> --out <dir> [--look 27|26] [--icon <Name.icon>] [--base /icons/]`: the web export set; prints the manifest entries and `<head>` tags.
- `scripts/png.mjs`, `scripts/flat.mjs`: libraries for the above (PNG read and write, corner fill, centre crop, `.ico` packing; the flat SVG drawing).
- `assets/render-icon.yml`: the GitHub Actions workflow that runs Apple's `ictool` and `actool`.
- `assets/icon.json`: a starting `icon.json`. `assets/sample/`: the eight-point star, in Icon Composer 1 (`Sample.icon`) and 2 (`Sample27.icon`) form.

## Screenshots

The preview and the contact sheet are HTML files. Screenshot them full page with whatever browser tool is at hand, for example `npx playwright screenshot --full-page file://<absolute path> out.png`. If the tool refuses `file://`, serve the folder (`python3 -m http.server`) and open it over HTTP. Then look at the image: a sheet nobody looked at is not a review.

## Where it came from

- **The sample icon** (the eight-point star in `assets/sample/`), rendered on GitHub's `xcode-27` and `macos-26` runners on 2026-12-07. Those runs established every behaviour in render.md: the `ictool` path and flags, 16-bit output, the rounded tile on transparent corners, both looks, Xcode 26 refusing Icon Composer 2 files, and Xcode's flat fallbacks.
- **The format**, from 503 `icon.json` files in public repositories; the 454 saved by Icon Composer are the reference.
- **A web app's home-screen icon**, on 2026-12-07: a stock-replenishment PWA's letter mark, cut into three glass groups, two candidates rendered in one run, scored, and exported to the live app with `web-icons.mjs`. It showed that bold stripes take glass, that a cut-open counter needs one outline, and that an organisation's private repositories may not run Actions at all.

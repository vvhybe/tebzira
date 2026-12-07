# Web, PWA and Android icons

Read this at the ship step for a web app. Facts were current in December 2026. "Anecdotal" marks developer reports that no Apple, WebKit or Google document confirms.

## Contents

1. The short answer
2. Where each icon goes
3. The export set
4. Wiring it up
5. Appearances on the home screen
6. Android
7. Traps, with fixes
8. The device check
9. Sources

## 1. The short answer

- A web app cannot ship Apple's layered `.icon`. Every platform takes one flat bitmap per surface and applies its own mask.
- So let Apple render the glass once, with `ictool`, and bake it into the bitmaps. Never imitate glass with gradients.
- Bake one look for everyone: a web app cannot switch icons by OS version.
- Export look 27 (the default, `--look 27`): most iPhones run iOS 27. Pass `--look 26` when most of the audience is still on iOS 26.
- Apple renders every size directly (16, 32, 180, 512, 1024 and 1200 all work). Never resize a render: render the missing size instead.

## 2. Where each icon goes

| Surface | File used | What the platform does | What the user sees |
| --- | --- | --- | --- |
| iPhone and iPad home screen (Safari web app, iOS 26–27) | `apple-touch-icon.png`; the manifest `any` icon only when no `apple-touch-icon` link exists | Masks it to its squircle. Ignores `maskable` and `monochrome`. Makes its own Dark, Clear and Tinted versions. | Apple's tile, rim included, in Default. System-made versions in the other styles. |
| Mac, Safari "Add to Dock" (macOS 26–27) | Anecdotal: the manifest `any` icon, 512 px (WebKit bug 315573) | The Dock forces the squircle and puts icons that are not full-bleed on a grey plate. One 26.4 report: Safari adds no glass. | Unverified for Apple's full-canvas tile: check on a Mac. |
| Mac, Chrome installed app (macOS 26+) | `maskable-512.png`; the `any` icon only when no maskable exists | Chrome passes the maskable icon uncropped and macOS masks it (Chromium source). | The glass art at 80% on a full-bleed background, in the macOS squircle. |
| Windows and Linux, Chrome or Edge installed app | `icon-192.png`, `icon-512.png` | Shown as is, no mask: taskbar, start menu, app switcher. | Apple's rounded tile on transparent corners. |
| Android, Chrome installed app (WebAPK) | `maskable-192.png`, `maskable-512.png` | Used as the adaptive icon. The launcher's mask (circle, squircle, rounded square) may crop the outer 10%. | The glass art inside the launcher's shape, on a full-bleed background with no tile edge. |
| Browser tab, bookmarks | `icon.svg` where supported (Chrome, Firefox, Safari 26), else `favicon.ico` | Drawn at 16–32 px. | A flat tile; glass is invisible at that size. |

Anecdotal and conflicting: some developers report iOS 26 laying its own glass over a flat web-app icon, greying detail near the bottom edge; others report it behind. Neither has an Apple source.

## 3. The export set

`scripts/web-icons.mjs` writes these files from one look's renders, then prints the manifest `icons` array and the `<head>` tags to paste.

| File | Size | Corners | Why |
| --- | --- | --- | --- |
| `apple-touch-icon.png` | 180 | Opaque, filled | iOS fills transparency black or white. It masks the square to its own squircle, so only the tile shows, rim included. |
| `icon-192.png`, `icon-512.png` | 192, 512 | Transparent (Apple's render as is) | Purpose `any`. Shown unmasked on desktop and in app switchers, so the tile keeps its own shape. |
| `maskable-192.png`, `maskable-512.png` | 192, 512 | Opaque, full bleed | Purpose `maskable`. The workflow renders a variant with every group scaled to 0.8 × 8/11 at 11/8 of the size (704, 264); the script keeps the centre 8/11. The crop has no tile edge or rim, and the art sits at 80%, inside the safe circle (radius 40% of the width). |
| `favicon.ico` | 16, 32, 48 in one file | Transparent | Tabs in older browsers, and requests for `/favicon.ico`. |
| `icon.svg` | Vector | Flat | The fill and the layer SVGs, no glass. Glass is invisible at tab size. |
| `icon-1024.png` | 1024 | Transparent (Apple's render as is) | Stores, READMEs and social cards. Not wired into the page. |

- Every `ictool` render is the rounded tile on a transparent canvas, with a lit rim at the edge. At 180 px each corner is transparent for about 13 px along the diagonal.
- "Filled" means each transparent corner pixel takes the background colour of its own pixel row, so a gradient fill runs on into the corners.
- This is Apple's own model for a flat icon. Below an iOS 26 deployment target, Xcode's `actool` writes 120 and 152 px fallbacks as full squares: corners filled with the background, glass baked in. It writes no 180, so the script fills the 180 render the same way.

## 4. Wiring it up

Paste what the script prints. The shape, framework-neutral:

```json
"icons": [
  { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
  { "src": "/maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable" },
  { "src": "/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
]
```

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="/manifest.webmanifest">
```

- Serve the files from the site root (`public/` in most frameworks). Safari also requests `/apple-touch-icon.png` at the root when a page has no link.
- An `apple-touch-icon` link overrides the manifest icons on iOS. Safari ignores `maskable` and `monochrome`.
- Give each purpose its own entry. Never `"purpose": "any maskable"`: the `any` rendering then gets the shrunken art (web.dev).
- Keep `icon.svg` out of the manifest. Safari 26 takes SVG manifest icons and could install the flat favicon instead of the glass render.
- Put `sizes="32x32"` on the ICO link, not `any`: with `any`, Chrome downloaded both the ICO and the SVG (Evil Martians changelog).
- `theme_color` tints the browser UI, not the icon.

Next.js App Router (16.x), as one example:

- Static files: copy the set to `public/`, return the `icons` array from `app/manifest.ts`, and set `metadata.icons` in the root layout: `icon` for the ICO and SVG, `apple` for `/apple-touch-icon.png` with `sizes: "180x180"`.
- File conventions instead: `app/apple-icon.png` (PNG or JPG only, no SVG), `app/icon.svg` (emits `sizes="any"`), `app/favicon.ico` (root of `app/` only; emits `sizes="any"`).
- Next appends a content hash to file-convention URLs, so a changed icon gets a new URL.
- Use either the file conventions or `metadata.icons` for a given icon, not both. Seen (Next 16.5): with `metadata.icons` set to `apple` only, the page got no link for `app/icon.png`, while `app/favicon.ico` still got one.

## 5. Appearances on the home screen

- iOS 26–27 has four home-screen styles: Default, Dark, Clear and Tinted. In Dark, Clear and Tinted, iOS re-processes the web app's one flat icon on its own.
- Apple documents variants for native apps only. For a flat image "the system attempts to segment your icon, isolating the foreground elements from the background" (HIG).
- A web app cannot supply variants. WebKit passes `media` on `apple-touch-icon` to Safari, but no document or test shows Safari acting on it.
- A script that swaps the link by colour scheme before install freezes whichever icon was current at install time.
- Expect, from several anecdotal reports: Dark may darken the ground or recolour parts of the mark. Clear and Tinted can wash a low-contrast mark out until "you can hardly see anything".
- What helps: one bold, high-contrast mark on a uniform fill. The design rules in `references/design.md` already ask for this.
- Keep fine detail away from the bottom edge until the device check clears it.
- Check on a real phone in all four styles (section 8). Screenshots of native icons say nothing about a web app.

## 6. Android

- Chrome's installed app (WebAPK) uses the `maskable` icon as its adaptive icon. Without one, Chrome shrinks the `any` icon onto a white plate (web.dev). Always list the maskable entries.
- Safe zone: keep content inside a centred circle of radius 40% of the width. Launchers may crop the outer 10% (web.dev).
- The launcher picks the mask shape. Apple's rim sits at the tile edge, in the band masks crop: expect it cut or partial.
- `monochrome` is not used by Chrome for the launcher. Chromium's `webapk.proto`: "MONOCHROME = 2; This is not currently used, so ignore it." The skill writes no monochrome icon.
- Themed icons (Android 13+) need a monochrome layer, which a WebAPK lacks. From Android 16 QPR 2, Android themes apps that ship none, from their full-colour art, when the user turns themed icons on. Expect the glass and colour gone; only the mark's outline survives.
- A changed maskable icon is one of Chrome's WebAPK update reasons (`PRIMARY_ICON_MASKABLE_DIFFERS`). Chrome updates on its own schedule.

## 7. Traps, with fixes

- **Black (sometimes white) corners on the home screen**: the touch icon has transparency (anecdotal, iOS 26 and 27). Point the link at the opaque `apple-touch-icon.png`, never at `icon-192.png`. Check that its four corner pixels are opaque.
- **The old icon stays after a release**: iOS and Safari on Mac freeze the icon when the app is added. Tell users to remove the app and add it again.
- **The re-added app still shows the old icon**: a CDN, the browser cache or a service worker served the old file. Rename the file or add a query (`/apple-touch-icon.png?v=2`), and bump the service worker's precache revision. A worker that serves `/icons/` cache-first keeps the old files at the same address until its cache name changes.
- **Chrome desktop keeps the old icon**: reportedly it does not refresh an installed app's icon by itself. Reinstall to check the new one.
- **A soft icon on iPhone**: Safari chose a smaller touch icon. WebKit bug 315573 reports 120 px picked even when 180 was listed. Link only the 180, with `sizes="180x180"`; add no 120, 152 or 167 links.
- **A small icon on a grey plate in the Mac Dock**: macOS 26 treats icons that are not its squircle or a full-bleed square as legacy. Never ship a hand-rounded rectangle or a circle. Chrome gets the opaque maskable icon; check Safari's "Add to Dock" on a Mac.
- **An SVG `apple-touch-icon` is ignored**: iOS downloads it but does not use it, and Next's `apple-icon` rejects SVG. Use the PNG.
- **A coloured ring inside the mask**: an opaque icon with corners already rounded shows its corner colour inside the platform's mask. Ship the full square; every platform rounds it.
- **The art looks cramped or too small on Android**: adjust `maskable_scale` (default 0.8) in the workflow and rerun. Judge it on a phone with the launcher's own mask, not on the iOS contact sheet; the contact sheet's Web export row shows the circle and rounded-square masks first.
- **A blurred rim**: someone downscaled the 1024 render. Render each size with `ictool`; the script never resizes.

## 8. The device check

iPhone, on iOS 26 or 27:

1. Serve the site over HTTPS. Remove any earlier install of the app.
2. In Safari, tap Share, then Add to Home Screen. Check that the sheet's preview is the new icon and sharp.
3. On the home screen, place it next to native apps. Look at the mark's size, the rim, the corners (no black or white fringe), detail near the bottom edge, and sharpness.
4. Touch and hold an empty spot, tap Edit, then Customize. Switch through Default, Dark, Clear and Tinted; screenshot each.
5. In each style, check that the mark reads at arm's length. If it vanishes in Clear or Tinted, raise the mark's contrast in the design and render again.

Android phone, with Chrome:

1. Open the site, then menu, Install app. A Chrome badge on the home-screen icon means a shortcut, not a WebAPK: fix installability first.
2. Check the launcher icon: art inside the mask, no white plate, nothing clipped, how much rim shows.
3. On Android 16 QPR 2 or later, turn on themed icons and check the system-made version.

Mac, when the audience uses one: add the site with Safari's File, Add to Dock, and install it with Chrome. Look for the grey plate.

Attach the screenshots to the pull request.

## 9. Sources

- WebKit, Safari 26.0 features: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- WebKit, Safari 27 beta (no icon changes): https://webkit.org/blog/17967/news-from-wwdc26-webkit-in-safari-27-beta/
- WebKit bug 315573, touch icon size choice: https://bugs.webkit.org/show_bug.cgi?id=315573
- iOS PWA compatibility notes: https://firt.dev/notes/pwa-ios/
- Apple HIG, app icons: https://developer.apple.com/design/human-interface-guidelines/app-icons
- MDN, manifest `icons`: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/icons
- web.dev, maskable icons: https://web.dev/articles/maskable-icon
- Chromium, `webapk.proto`: https://chromium.googlesource.com/chromium/src/+/main/components/webapk/webapk.proto
- Chromium, Mac app icon masking: https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/web_applications/os_integration/mac/web_app_shortcut_creator.mm
- Android, adaptive and themed icons: https://developer.android.com/develop/ui/views/launch/icon_design_adaptive
- Next.js, app icons: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
- Next.js, manifest: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest
- Evil Martians, favicon set: https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs
- Maskable icon preview: https://maskable.app

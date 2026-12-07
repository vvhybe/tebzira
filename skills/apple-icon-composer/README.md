<p align="center">
  <img src="../../docs/apple-icon-composer/banner.png" alt="apple-icon-composer: Liquid Glass app icons from any machine. Flat layers, rendered by Apple's own tools in the cloud, shipped to iOS, the web and Android." width="100%">
</p>

<p align="center">
  <a href="https://github.com/vvhybe/tebzira/actions/workflows/check.yml"><img src="https://github.com/vvhybe/tebzira/actions/workflows/check.yml/badge.svg" alt="Check"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-MIT-0b0b0b?style=flat" alt="MIT license"></a>
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent%20Skills-compatible-0b0b0b?style=flat" alt="Agent Skills compatible"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Claude%20Code-plugin-0b0b0b?style=flat" alt="Claude Code plugin"></a>
  <a href="../../CHANGELOG.md"><img src="https://img.shields.io/badge/apple--icon--composer-v1.0.0-0b0b0b?style=flat" alt="apple-icon-composer v1.0.0"></a>
</p>

# apple-icon-composer

<sub>A recipe from [tebzira](../../README.md), the blend of agent skills I use in my own work.</sub>

The iOS 26 and 27 icons are made of glass: layers that catch the light, refract what's behind them, and change with Dark, Tinted and Clear. Apple's Icon Composer builds them, and it only runs on a Mac. **apple-icon-composer** does the same job from any machine. It doesn't imitate the glass, because Apple's own renderer draws it:

1. **plan** the icon as one background fill and up to four groups of flat shapes, front to back,
2. **draw** each layer as a flat SVG on Apple's 1024 canvas,
3. **write** the `.icon` bundle Icon Composer would save, and check it against 454 files the app saved,
4. **preview** the layout locally: centre, safe circle, small sizes,
5. **render** it on a GitHub-hosted Mac with Apple's `ictool`: six appearances, the 26 and 27 looks, every size, and an Xcode compile,
6. **review** a contact sheet of those renders against a ten-point checklist,
7. and **export** what each platform needs: the `.icon` for Xcode, and for a web app the touch icon, manifest icons, maskable icons and favicon, all cut from Apple's renders.

It wasn't written from theory. The sample icon was rendered on GitHub's Xcode 26 and 27 runners, the format was checked against 454 files Apple's app saved, and the whole route was proven on a stock-replenishment web app whose letter-mark icon it rebuilt in glass, from the layer plan to the icon on a phone's home screen.

## The showcase

<p>
  <img src="../../docs/apple-icon-composer/flow.webp" alt="Three flat layers (a dot, a red roundel and a cream eight-point star) in an Icon Composer file; the skill's flat layout preview of them on an orange tile; and Apple's render of the same file, with lit edges, depth and a soft shadow" width="100%">
</p>

<sub><b>You draw flat layers; Apple renders the glass.</b> The sample icon in <code>assets/sample/</code>: three flat SVGs and an orange fill. The middle tile is the skill's own preview, for checking the layout. The right one is Apple's <code>ictool</code> render of the same file.</sub>

<p>
  <img src="../../docs/apple-icon-composer/looks.webp" alt="The same icon rendered twelve times: Default, Dark, Tinted light, Tinted dark, Clear light and Clear dark, in the iOS 27 look on the top row and the iOS 26 look below" width="100%">
</p>

<sub><b>Every appearance, in both looks.</b> One file, rendered by Apple for iOS 27 (sharper, more opaque) and iOS 26 (glossier, more translucent). Nothing here was retouched.</sub>

## What makes it different

| Idea | In practice |
| --- | --- |
| **Apple draws the glass** | The art stays flat. `ictool`, the renderer inside Xcode, draws the highlights, refraction and shadows on a GitHub-hosted Mac. No CSS filter, no painted gloss, no guess at what the glass looks like. |
| **The file Icon Composer writes** | Every key, value and range comes from files the app saved. `check-icon.mjs` accepts all 454 Apple-saved files in a public sample of 503, and refuses the keys people invent (`blur`, `mono`, `appearances`). |
| **Both looks** | iOS 26 and 27 render the same file differently. The workflow renders both, and notes when a file uses Icon Composer 2 keys that only Xcode 27 opens. |
| **Proven to compile** | `actool` compiles the bundle as Xcode would, and keeps the flat fallbacks it makes for older iOS. |
| **Web icons from real renders** | The touch icon, manifest icons and favicon come from Apple's renders at their own sizes, never resized. The maskable icons are rendered larger and cropped, so Android's mask never cuts the art. |
| **No Mac, no dependencies** | The local scripts are Node 18+ with nothing to install. The Mac is the runner, billed by the minute only on private repositories. |

## How it works

```mermaid
flowchart TD
  B["1. Brief: the mark, colours, where the icon lives"] --> P["2. Layer plan: a fill and up to four groups"]
  P --> D["3. Draw: one flat SVG per layer"]
  D --> A["4. Assemble the .icon, check-icon.mjs"]
  A --> V["5. Preview the layout locally"]
  V --> R["6. Render on a GitHub-hosted Mac with ictool and actool"]
  R --> S{"7. Contact sheet, scored"}
  S -- "below 9/10" --> P
  S -- "ships" --> E["8. Export: Xcode, web, Android"]
  E --> X["9. Check on a device"]
```

[`SKILL.md`](SKILL.md) is the map; [`references/`](references) holds the detail: designing the layers, the file format, rendering, and the web export.

## Install

**Any agent that reads Agent Skills** (Claude Code, Codex, Cursor, Gemini CLI and others), with the [`skills` CLI](https://github.com/vercel-labs/skills):

```bash
npx skills add vvhybe/tebzira --skill apple-icon-composer
```

<details>
<summary><b>Claude Code plugin</b></summary>

```
/plugin marketplace add vvhybe/tebzira
/plugin install apple-icon-composer@tebzira
```

</details>

<details>
<summary><b>From a clone, linked so <code>git pull</code> updates it</b></summary>

```bash
git clone https://github.com/vvhybe/tebzira.git ~/src/tebzira
ln -s ~/src/tebzira/skills/apple-icon-composer ~/.claude/skills/apple-icon-composer
```

</details>

The local scripts need Node 18+. Rendering needs a GitHub repository with Actions and the [`gh` CLI](https://cli.github.com); a Mac with Xcode 26 or 27 can run the same commands instead.

## Use it

```text
Our PWA's home-screen icon looks flat next to iOS 26 apps. Make it a Liquid Glass icon.
```

```text
Make an Icon Composer .icon for the iOS app from our logo SVG, with Dark and Tinted looks.
```

```text
Here's an AppIcon.icon from the designer. Check it and show me every appearance without a Mac.
```

## The tools

**`check-icon.mjs`** reads a bundle the way Icon Composer does:

```text
$ node scripts/check-icon.mjs assets/sample/Sample27.icon
· Uses Icon Composer 2 keys (features, refractivity, or specular "inside"/"outside"): it needs Xcode 27. Render on the xcode-27 runner; Xcode 26 cannot open the file.
ok: 3 layer image(s), 0 warning(s)
```

**`render-icon.yml`** runs on GitHub's `xcode-27` runner, about half a minute per icon, and uploads every render as one artifact. **`web-icons.mjs`** turns those renders into a web app's icon set and prints what to paste:

```text
$ node scripts/web-icons.mjs renders/Sample --out public/icons --icon Sample.icon --base /icons/
look 27: wrote icon-1024.png, icon-512.png, icon-192.png, apple-touch-icon.png, maskable-512.png, maskable-192.png, favicon.ico, icon.svg to public/icons
```

**`preview.mjs`** draws the flat layout with Apple's guides, and **`sheet.mjs`** lays out the renders (every appearance, both looks, on light and dark wallpapers, at 180 down to 29 px) for review.

## What's in the box

```text
apple-icon-composer/
├── SKILL.md                  the map: rules, steps, scripts
├── references/
│   ├── design.md             planning layers, drawing rules, the review checklist
│   ├── format.md             icon.json key by key, as Icon Composer writes it
│   ├── render.md             the runner, ictool and actool, artifacts, cost, traps
│   └── web.md                touch icon, manifest, maskable, favicon, the device check
├── scripts/                  check-icon, preview, sheet, web-icons, and their PNG and SVG libraries
├── assets/                   the render workflow, a starting icon.json, the sample icon
└── evals/                    prompts and expectations for testing the skill
```

## Standing on shoulders

- Apple's [Human Interface Guidelines for app icons](https://developer.apple.com/design/human-interface-guidelines/app-icons) and the Icon Composer sessions from WWDC25, for the anatomy and the rules.
- The developers whose public repositories hold the `.icon` files this skill's format comes from.
- [giginet/apple-icon-composer-skill](https://github.com/giginet/apple-icon-composer-skill), the first skill to write `.icon` bundles, whose gaps showed what this one had to prove.
- GitHub's hosted macOS runners, which put Xcode within reach of any machine.

Not affiliated with or endorsed by Apple. Icon Composer, Xcode, iOS and Liquid Glass are Apple's trademarks; `ictool` and `actool` run inside the Xcode that GitHub installs on its macOS runners, and the skill ships none of Apple's software.

## Contributing

Shipped an icon with it? A [field report](https://github.com/vvhybe/tebzira/issues/new?template=field-report.yml) helps most: which look you chose, what the device showed that the renders didn't. See [CONTRIBUTING.md](../../CONTRIBUTING.md).

## License

[MIT](../../LICENSE) © [vvhybe](https://github.com/vvhybe).

# The .icon format, as Icon Composer writes it

Apple publishes no schema for `.icon`. Every key and value here comes from 503 `icon.json` files saved by Icon Composer in public repositories, from Apple's guide, and from renders on GitHub's macOS runners (December 2026). Write only what the app writes, then run [check-icon.mjs](../scripts/check-icon.mjs): `node scripts/check-icon.mjs AppIcon.icon`.

## Contents

1. Bundle layout
2. Order and coordinates
3. Top-level keys
4. Group and layer keys
5. Fills and colours
6. Variants
7. Icon Composer 1 and 2
8. Traps
9. Annotated example
10. Sources

## 1. Bundle layout

- `AppIcon.icon/` is a plain folder (macOS shows it as one file). It holds `icon.json` (required) and `Assets/`, a flat folder of SVG or PNG files with no subfolders.
- A layer names its file with `image-name`: the bare file name with its extension (`"star.svg"`, never `"Assets/star.svg"` or `"star"`). Spaces and Unicode are fine.
- Prefer SVG drawn on the full canvas (`viewBox="0 0 1024 1024"`), so each layer lands in place without `position`. Use PNG, at least 1024×1024, only for art SVG cannot hold.
- There is no version key. The app writes two-space indents, `"key" : value` and keys sorted at every level; any valid JSON loads, but match the style to keep diffs small.
- In Xcode, add the bundle to the app target, outside any `.xcassets` (the build ignores an `.icon` inside one). Set the App Icon field (`ASSETCATALOG_COMPILER_APPICON_NAME`) to the bundle name without `.icon`: `AppIcon.icon` → `AppIcon`.
- The `.icon` wins over an `.appiconset` of the same name, and Xcode builds flat images for older OS versions from it. tvOS and visionOS still need an asset catalog.

## 2. Order and coordinates

- `groups[0]` is the front group and `layers[0]` the front layer of its group. Design tools export back to front: reverse their order.
- Canvas: 1024×1024 points for iOS, iPadOS and macOS; 1088×1088 for watchOS. Origin top left, y down.
- A layer's natural size is the SVG's `width`/`height` (or `viewBox`) in points, or the PNG's pixel size (1 px = 1 pt).
- `position` is `{ "scale" : s, "translation-in-points" : [ x, y ] }`: drawn size = natural × `scale`, centre moved `x`, `y` points from the canvas centre. A group's `position` applies on top of its layers'.
- Write both keys or leave `position` out; leave it out for scale 1 at `[ 0, 0 ]`, the default.
- The system draws the mask (rounded square, circle on watchOS). Never draw it in the art.

## 3. Top-level keys

| Key | Type | Values | Notes |
| --- | --- | --- | --- |
| `groups` | array | group objects, front first | Required (503 of 503 files). Apple's guide allows four. |
| `supported-platforms` | object | `{ "circles" : [ "watchOS" ], "squares" : "shared" }` (320 files), `{ "squares" : [ "macOS" ] }` (86), `{ "squares" : "shared" }` (79), `{ "squares" : [ "iOS" ] }` (11) | Required by the checker. `squares` is `"shared"` or a list of `"iOS"`, `"macOS"`; `circles` is only `[ "watchOS" ]`. An editor setting: the build ignores it. |
| `fill` | string or object | section 5 | The background (378 files). |
| `fill-specializations` | array | section 6 | Replaces `fill` when the background varies (127 files). |
| `color-space-for-untagged-svg-colors` | string | `"display-p3"` | 124 files, always this value. Absent means sRGB. Write it only when the SVG colours are Display P3 values. |
| `features` | array of strings | `"refractivity"`, `"specular-location"` | Icon Composer 2 only (33 files). Section 7. |

## 4. Group and layer keys

Liquid Glass is set per group: all layers of a group share its shadow, translucency, blur, specular, lighting and refraction. A layer only turns glass on or off. Put art that needs different glass in different groups.

| Key | On | Type and values | Notes (app label; value when absent) |
| --- | --- | --- | --- |
| `layers` | group | array of layers, front first | Required. App-saved files hold empty arrays; they draw nothing. |
| `image-name` | layer | file name in `Assets/`, extension included | Required, unless `image-name-specializations` names the files. |
| `name` | both | string | Sidebar name. |
| `hidden`, `opacity` | both | boolean; number 0–1 | |
| `blend-mode` | both | string, see below | |
| `position` | both | `{ "scale", "translation-in-points" }` | Composition (section 2). |
| `glass` | layer | boolean: `true` (579), `false` (268) | Liquid Glass on this layer. Absent: true. |
| `fill` | layer | string or object (section 5) | Paints the layer's shape. Leave it out to keep the art's own colours. |
| `shadow` | group | `{ "kind" : "neutral" \| "layer-color" \| "none", "opacity" : n }` | Neutral, Chromatic, Off. Opacity seen 0–2.4; no ceiling. Absent: neutral at 0.5. |
| `translucency` | group | `{ "enabled" : bool, "value" : 0–1 }` | Absent: on at 0.3. The app usually saves 0.5. |
| `blur-material` | group | number 0–1, or `null` | Blur. `null` is app-written (222 files): keep it. |
| `specular` | group | `true`, `false`; IC2 adds `"inside"`, `"outside"` | Automatic, Off, Inside, Outside. Absent: on. Write `false` for Off. |
| `lighting` | group | `"individual"`, `"combined"` | Mode: light each layer apart, or the group as one object. Absent: individual. |
| `refractivity` | group | `{ "enabled" : bool, "strength" : −1 to 1, "depth" : 0–1 }` | IC2 only. Refraction; all three keys required. Seen: strength −0.92 to 1, depth 0–0.95. |

- Blend modes Apple's reader accepts: `normal`, `multiply`, `screen`, `overlay`, `darken`, `lighten`, `soft-light`, `hard-light`, `plus-darker`, `plus-lighter`. Any other name (`color-dodge`, `hue`, …) makes it refuse the file; the checker rejects them too.
- Every key except `layers` and `name` may also be written as `<key>-specializations` (section 6).

## 5. Fills and colours

| Fill | Example | Meaning |
| --- | --- | --- |
| `"automatic"` | `"fill" : "automatic"` | Document: a gradient from white to 92.5% white. Layer: the system picks the colour; common as the `tinted` entry. |
| `"system-light"`, `"system-dark"` | `"value" : "system-dark"` | The system's light or dark background. Seen at the document level only. |
| `"none"` | `"fill" : "none"` | Document: no background. Layer: no fill, the art keeps its colours. |
| solid | `{ "solid" : "display-p3:0.04723,0.05822,0.07563,1.00000" }` | One flat colour. A fill object holds exactly one of `solid`, `automatic-gradient`, `linear-gradient`. |
| automatic-gradient | `{ "automatic-gradient" : "srgb:0.91765,0.56078,0.17255,1.00000" }` | A gradient the system derives from one colour. |
| linear-gradient | `{ "linear-gradient" : [ "srgb:0.98824,0.70196,0.00000,1.00000", "srgb:0.83529,0.56863,0.00000,1.00000" ], "orientation" : { "start" : { "x" : 0, "y" : 0 }, "stop" : { "x" : 1, "y" : 1 } } }` | Exactly two colours. `orientation` is optional, in 0–1 canvas units from the top left; the default runs from (0.5, 0) to (0.5, 1). |

- Always write a document fill: with none, Apple's reader draws white in light and tinted and the system gradient in dark (the checker warns). Dark also ignores a plain `fill` and draws `system-dark`: set it with a `dark` entry in `fill-specializations`.
- A colour is a string, `"<space>:<components>"`, written with five decimals. Never hex, `rgb()` or a named colour (`system-red` exists in the framework, but its written form is unknown). Convert hex by dividing each byte by 255: `#EA8F2C` → `"srgb:0.91765,0.56078,0.17255,1.00000"`.

| Space | Components | Strings in the files |
| --- | --- | --- |
| `display-p3` | 4: red, green, blue, alpha | 1045 |
| `extended-gray` | 2: white, alpha | 476 |
| `srgb` | 4: red, green, blue, alpha | 419 |
| `extended-srgb` | 4; values may fall outside 0–1 | 144 |
| `gray` | 2: white, alpha | 133 |

## 6. Variants

- Write `<key>-specializations`: an array of `{ "appearance"?, "idiom"?, "value" }`. Each `value` replaces the whole value: a whole `shadow`, `translucency` or `position` object, a whole fill. Never a single field.
- The entry with no `appearance` and no `idiom` is the default. It applies wherever no other entry matches.
- When a key varies, write only `<key>-specializations`, default entry first, and drop the plain key, as the app does.

| `ictool` rendition | Reads the entry |
| --- | --- |
| Default | `light`, else the default |
| Dark | `dark`, else the default (document fill: `system-dark`) |
| TintedLight, TintedDark, ClearLight, ClearDark | `tinted`, else the default |

- Appearances are only `light`, `dark` and `tinted`. Icon Composer's Mono preview (Clear and Tinted) reads `tinted`. There is no `mono`, `clear`, `base` or `any`; such values make the whole file unreadable.
- A `dark` entry does not reach TintedDark or ClearDark: give `tinted` its own entry when that look must differ.
- Idioms: `square` (iOS and macOS), `iOS`, `macOS`, `watchOS`. Apple's UI varies colour and glass by appearance, and composition by platform. Files carry idioms in `position-`, `hidden-`, `glass-`, `fill-` and `image-name-specializations`.
- Which entry wins when an idiom entry and an appearance entry both match is untested: do not overlap them.

```json
"shadow-specializations" : [ { "value" : { "kind" : "neutral", "opacity" : 0.5 } },
  { "appearance" : "dark", "value" : { "kind" : "layer-color", "opacity" : 0.8 } } ],
"image-name-specializations" : [ { "value" : "glyph.svg" }, { "appearance" : "tinted", "value" : "glyph-mono.svg" } ],
"position-specializations" : [ { "idiom" : "watchOS", "value" : { "scale" : 1.08, "translation-in-points" : [ 0, 0 ] } } ]
```

## 7. Icon Composer 1 and 2

| | Icon Composer 1 | Icon Composer 2 |
| --- | --- | --- |
| Ships with | Xcode 26.0–26.6 (26.6: Icon Composer 1.6, bundle 99.1) | Xcode 27 (27.1: Icon Composer 27.1, build 129); standalone 2.0 |
| `specular` | `true`, `false` | also `"inside"`, `"outside"` |
| `refractivity`, `features` | never written | group object; top-level array |
| Builds and renders with | Xcode 26 and 27; runner `macos-26` | Xcode 27 only (runner `xcode-27`): Xcode 26's `actool` stops on these keys |

- `features` is a gate: it lists the capabilities the file needs, and a reader that does not know one refuses the file. Only two names are known. Seen: `[ "specular-location" ]` (14 files), `[ "refractivity", "specular-location" ]` (12), `[ "refractivity" ]` (7).
- List `"specular-location"` when any `specular` value or variant is `"inside"` or `"outside"`. List `"refractivity"` when refraction is on; the app leaves it out when every `refractivity` has `"enabled" : false`.
- Verified on 2026-12-07: Xcode 27.1's `ictool` renders all three keys, and its `actool` compiles them for an iOS 18 deployment target. On OS versions before 27, refraction has no visible effect and Inside or Outside shows as plain specular (Apple).
- Write IC2 keys only when the app builds with Xcode 27. Otherwise keep IC1 keys (boolean `specular`, no `refractivity`, no `features`): Xcode 26 accepts the file and Xcode 27 still draws it in the 27 look.
- `Sample27.icon` is the sample below with IC2 keys. It adds `"features" : [ "refractivity", "specular-location" ]`, gives each group `"refractivity" : { "depth" : 0.5, "enabled" : true, "strength" : -0.6 }`, and sets `specular` to `"outside"` on the front group and `"inside"` on the others.

## 8. Traps

- **`specular-highlight-placement`**: the app never writes it. Write `"specular" : "inside"` or `"outside"` and add `"specular-location"` to `features`. The checker: "Icon Composer does not write this key"; it also warns when `"specular-location"` is missing.
- **`blur`, `material-strength`, flat `refractivity-strength` or `refractivity-depth`**: write `blur-material` (0–1 or `null`), and one `refractivity` object with `enabled`, `strength` and `depth`.
- **A `mono` or `appearances` key, or `"appearance" : "mono"`, `"clear"`, `"base"`**: write `tinted` entries in `<key>-specializations`. The checker: `"mono" is not one of light, dark, tinted`. Idioms are only `square`, `iOS`, `macOS`, `watchOS` (no `visionOS`, `circle`).
- **`"automatic"` outside a fill**: write `"specular" : true`, `"lighting" : "individual"`, `"kind" : "neutral"`. The checker: `must be true, false, "inside" or "outside", got "automatic"`.
- **A missing colour component**: `"srgb:1,0.5,0"` fails with `"srgb" takes 4 components (red, green, blue, alpha), got 3`. Gray spaces take two. Convert hex (section 5).
- **`position` with one key**: the checker says "both keys are required". Write `scale` and `translation-in-points`, or neither.
- **A partial variant** (`{ "appearance" : "dark", "value" : 0.5 }` for translucency): write the whole object. The checker: "a variant replaces the whole object".
- **A folder or no extension in `image-name`** (`"Assets/star.svg"`, `"star"`): the checker says "must be a plain file name inside Assets/ (no folders)" or "must be an .svg or .png file, extension included".
- **Live SVG `<text>`**: "has live text: convert it to outlines". Flatten filters, masks, gradients and embedded bitmaps too.
- **More than 4 groups**: Apple's guide allows four; one app-saved file has five, so the checker only warns. Merge layers that share glass settings.
- **`"squares" : "iOS"`, `"circles" : "watchOS"`**: both take arrays, `[ "iOS" ]` and `[ "watchOS" ]`. `"shared"` is the only string.
- **Three gradient colours, or `"srgb"` as the untagged SVG colour space**: Apple's reader rejects both, and so does the checker. Use two colours; leave the key out for sRGB.
- **Trusting `ictool` to validate**: it ignores unknown and misspelt keys (`"is-glass"`) and skips missing images. A file it cannot read prints "Could not open …" and exits 255 (seen with Icon Composer 1.6 on an Icon Composer 2 file). Run the checker first (it warns "unknown key"), and check that each render exists.

## 9. Annotated example

[Sample.icon](../assets/sample/Sample.icon/icon.json) passes the checker with no warnings. The app writes one key per line; this compact copy holds the same JSON:

```json
{
  "fill-specializations" : [ { "value" : { "automatic-gradient" : "srgb:0.91765,0.56078,0.17255,1.00000" } },
    { "appearance" : "dark", "value" : "system-dark" } ],
  "groups" : [
    { "layers" : [ { "glass" : true, "image-name" : "dot.svg", "name" : "dot" } ],
      "name" : "Dot",
      "shadow" : { "kind" : "neutral", "opacity" : 0.5 },
      "translucency" : { "enabled" : true, "value" : 0.4 } },
    { "layers" : [ { "glass" : true, "image-name" : "roundel.svg", "name" : "roundel" } ],
      "name" : "Roundel",
      "shadow" : { "kind" : "layer-color", "opacity" : 0.5 },
      "translucency" : { "enabled" : true, "value" : 0.3 } },
    { "layers" : [ { "glass" : true, "image-name" : "star.svg", "name" : "star" } ],
      "name" : "Star",
      "shadow" : { "kind" : "neutral", "opacity" : 0.5 },
      "specular" : true,
      "translucency" : { "enabled" : true, "value" : 0.5 } }
  ],
  "supported-platforms" : { "circles" : [ "watchOS" ], "squares" : "shared" }
}
```

| Line | What it says |
| --- | --- |
| 2–3 | The background varies, so it is written only as `fill-specializations`. The first entry is the default: an orange gradient derived from `#EA8F2C`, for every rendition without its own entry. The second gives Dark the system's dark background. |
| 4–5 | Three groups, front first, one layer each, so each shape gets its own glass. Line 5 is the front layer: `Assets/dot.svg`, drawn on the 1024 canvas, glass on. No `position`: it sits where the SVG draws it. |
| 6–8 | The group's sidebar name; a grey shadow at half strength; translucency on at 0.4. |
| 9–12 | The middle group, the roundel: a shadow tinted by the art (`layer-color`), translucency 0.3. |
| 13–17 | The back group, the star, the largest shape: translucency 0.5. Line 16 writes `specular` explicitly; the other groups get the same default (on). No group sets `blur-material` or `lighting`: the defaults apply. |
| 19 | One square design shared by iOS and macOS, plus the watchOS circle. The build ignores this line. |

## 10. Sources

- Apple: [Creating your app icon using Icon Composer](https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer), [Human Interface Guidelines: App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons), [Xcode 27 release notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes) (Icon Composer 2.0).
- Ycode, reverse-engineered [`.icon` format](https://github.com/MarcoDotIO/Ycode/blob/HEAD/specs/formats/icon-format.md) and [compile](https://github.com/MarcoDotIO/Ycode/blob/HEAD/specs/formats/icon-compile.md) specs: reader behaviour, defaults, variant resolution, `actool`. Its specular placement key came from hand-written samples: follow this file there.
- GitHub runner images: [`macos-26`](https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md), [`xcode-27`](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md).
- The app-saved files: [GitHub code search](https://github.com/search?q=%22blur-material%22+filename%3Aicon.json&type=code) for `icon.json`.

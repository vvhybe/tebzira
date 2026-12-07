# The .icon format, as Icon Composer writes it

Apple publishes no schema for `.icon`. Every key and value here comes from 503 `icon.json` files saved by Icon Composer in public repositories, from Apple's guide, and from renders on GitHub's macOS runners (December 2026). Write only what the app writes. Then run [check-icon.mjs](../scripts/check-icon.mjs): `node scripts/check-icon.mjs AppIcon.icon`.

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

```
AppIcon.icon/        a plain folder (macOS shows it as one file)
  icon.json          required
  Assets/            flat: no subfolders; SVG or PNG
    dot.svg
    star.svg
```

- A layer names its file with `image-name`: the bare file name with its extension (`"star.svg"`, never `"Assets/star.svg"` or `"star"`). Spaces and Unicode are fine.
- Prefer SVG. Use PNG, at least 1024×1024, only for art SVG cannot hold. Outline all text.
- Draw each layer on the full canvas (`viewBox="0 0 1024 1024"`) so it lands in place without `position`.
- There is no version key. Apple's tools ignore unknown keys and skip a layer whose image is missing, silently.
- The app writes two-space indents, `"key" : value` and keys sorted at every level. Any valid JSON loads; match the style to keep diffs small.
- In Xcode, add the bundle to the app target, outside any `.xcassets` (the build ignores an `.icon` inside one). Set the App Icon field (`ASSETCATALOG_COMPILER_APPICON_NAME`) to the bundle name without `.icon`: `AppIcon.icon` → `AppIcon`.
- The `.icon` wins over an `.appiconset` of the same name. Xcode builds flat images for older OS versions from it. tvOS and visionOS still need an asset catalog.

## 2. Order and coordinates

- `groups[0]` is the front group. `layers[0]` is the front layer of its group. Design tools export back to front: reverse their order.
- Canvas: 1024×1024 points for iOS, iPadOS and macOS; 1088×1088 for watchOS. Origin top left, y down.
- A layer's natural size is the SVG's `width`/`height` (or `viewBox`) in points, or the PNG's pixel size (1 px = 1 pt).
- `position` is `{ "scale" : s, "translation-in-points" : [ x, y ] }`. The drawn size is natural × `scale`; the centre moves `x`, `y` points from the canvas centre.
- A group's `position` applies on top of its layers' positions.
- Write both keys or leave `position` out. Leave it out for scale 1 at `[ 0, 0 ]`: that is the default.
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

| Group key | Type | Values | Notes (app label; value when absent) |
| --- | --- | --- | --- |
| `layers` | array | layer objects, front first | Required. App-saved files hold empty arrays; they draw nothing. |
| `name` | string | any | Sidebar name. |
| `hidden` | boolean | `true`, `false` | |
| `opacity` | number | 0–1 | |
| `blend-mode` | string | see below | |
| `position` | object | `scale`, `translation-in-points` | Composition. |
| `shadow` | object | `{ "kind" : "neutral" \| "layer-color" \| "none", "opacity" : n }` | Neutral, Chromatic, Off. Opacity seen 0–2.4; no ceiling. Absent: neutral 0.5. |
| `translucency` | object | `{ "enabled" : bool, "value" : 0–1 }` | Absent: on at 0.3. The app usually saves 0.5. |
| `blur-material` | number or `null` | 0–1, or `null` | Blur. `null` is app-written (222 files): keep it. |
| `specular` | boolean or string | `true`, `false`; IC2 adds `"inside"`, `"outside"` | Automatic, Off, Inside, Outside. Absent: on. Write `false` for Off. |
| `lighting` | string | `"individual"`, `"combined"` | Mode: light each layer apart, or the group as one object. Absent: individual. |
| `refractivity` | object | `{ "enabled" : bool, "strength" : −1 to 1, "depth" : 0–1 }` | IC2 only. Refraction. All three keys required. Seen: strength −0.92 to 1, depth 0–0.95. |

| Layer key | Type | Values | Notes |
| --- | --- | --- | --- |
| `image-name` | string | a file in `Assets/`, extension included | Required, unless `image-name-specializations` names the files. |
| `name` | string | any | Sidebar name. |
| `glass` | boolean | `true` (579), `false` (268) | Liquid Glass on this layer. Absent: true. |
| `fill` | string or object | section 5 | Paints the layer's shape. Leave it out to keep the art's own colours. |
| `hidden` | boolean | `true`, `false` | |
| `opacity` | number | 0–1 | |
| `blend-mode` | string | see below | |
| `position` | object | `scale`, `translation-in-points` | |

- Blend modes the reader accepts: `normal`, `multiply`, `screen`, `overlay`, `darken`, `lighten`, `soft-light`, `hard-light`, `plus-darker`, `plus-lighter`. The checker also passes the other CSS names (`color-dodge`, `hue`, …): do not write them.
- Every key except `layers` and `name` may also be written as `<key>-specializations` (section 6).

## 5. Fills and colours

| Fill | Example | Meaning |
| --- | --- | --- |
| `"automatic"` | `"fill" : "automatic"` | Document: a gradient from white to 92.5% white. Layer: the system picks the colour; common as the `tinted` entry. |
| `"system-light"`, `"system-dark"` | `"value" : "system-dark"` | The system's light or dark background. Seen at the document level only. |
| `"none"` | `"fill" : "none"` | Document: no background. Layer: no fill, the art keeps its colours. |
| solid | `{ "solid" : "display-p3:0.04723,0.05822,0.07563,1.00000" }` | One flat colour. |
| automatic-gradient | `{ "automatic-gradient" : "srgb:0.91765,0.56078,0.17255,1.00000" }` | A gradient the system derives from one colour. |
| linear-gradient | `{ "linear-gradient" : [ "srgb:0.98824,0.70196,0.00000,1.00000", "srgb:0.83529,0.56863,0.00000,1.00000" ], "orientation" : { "start" : { "x" : 0, "y" : 0 }, "stop" : { "x" : 1, "y" : 1 } } }` | Exactly two colours. `orientation` is optional, in 0–1 canvas units from the top left; the default runs from (0.5, 0) to (0.5, 1). |

- A fill object holds exactly one of `solid`, `automatic-gradient`, `linear-gradient`, plus `orientation` for the gradient.
- Always write a document fill. With none, Apple's reader draws white in light and tinted and the system gradient in dark; the checker warns.
- Dark ignores a plain document `fill` and draws `system-dark`. To set the dark background, write a `dark` entry in `fill-specializations`.

A colour is a string, `"<space>:<components>"`, written with five decimals:

| Space | Components | Strings in the files |
| --- | --- | --- |
| `display-p3` | 4: red, green, blue, alpha | 1045 |
| `extended-gray` | 2: white, alpha | 476 |
| `srgb` | 4: red, green, blue, alpha | 419 |
| `extended-srgb` | 4; values may fall outside 0–1 | 144 |
| `gray` | 2: white, alpha | 133 |

- Convert hex by dividing each byte by 255: `#EA8F2C` → `"srgb:0.91765,0.56078,0.17255,1.00000"`.
- Never write hex, `rgb()` or a named colour. The framework knows names like `system-red`, but their written form is unknown.

## 6. Variants

- Write `<key>-specializations`: an array of `{ "appearance"?, "idiom"?, "value" }`.
- `value` replaces the whole value: a whole `shadow` object, a whole `translucency` object, a whole `position`, a whole fill. Never a single field.
- The entry with no `appearance` and no `idiom` is the default. It applies wherever no other entry matches.
- When a key varies, write only `<key>-specializations`, default entry first, and drop the plain key, as the app does.

| `ictool` rendition | Reads the entry |
| --- | --- |
| Default | `light`, else the default |
| Dark | `dark`, else the default (document fill: `system-dark`) |
| TintedLight, TintedDark, ClearLight, ClearDark | `tinted`, else the default |

- Appearances are only `light`, `dark` and `tinted`. Icon Composer's Mono preview (Clear and Tinted) reads `tinted`. There is no `mono`, `clear`, `base` or `any`; such values make the whole file unreadable.
- A `dark` entry does not reach TintedDark or ClearDark. Give `tinted` its own entry when that look must differ.
- Idioms: `square` (iOS and macOS), `iOS`, `macOS`, `watchOS`. Apple's UI varies colour and glass by appearance, and composition by platform. Files carry idioms in `position-`, `hidden-`, `glass-`, `fill-` and `image-name-specializations`.
- Which entry wins when an idiom entry and an appearance entry both match is untested: do not overlap them.

```json
"shadow-specializations" : [
  { "value" : { "kind" : "neutral", "opacity" : 0.5 } },
  { "appearance" : "dark", "value" : { "kind" : "layer-color", "opacity" : 0.8 } }
],
"image-name-specializations" : [ { "value" : "glyph.svg" }, { "appearance" : "tinted", "value" : "glyph-mono.svg" } ],
"position-specializations" : [ { "idiom" : "watchOS", "value" : { "scale" : 1.08, "translation-in-points" : [ 0, 0 ] } } ]
```

## 7. Icon Composer 1 and 2

| | Icon Composer 1 | Icon Composer 2 |
| --- | --- | --- |
| Ships with | Xcode 26.0–26.6 (26.6: Icon Composer 1.6, bundle 99.1) | Xcode 27 (27.1: Icon Composer 27.1, build 129); standalone 2.0 |
| GitHub runner | `macos-26` | `xcode-27` |
| `specular` | `true`, `false` | also `"inside"`, `"outside"` |
| `refractivity`, `features` | never written | group object; top-level array |
| Builds with | Xcode 26 and 27 | Xcode 27 only: Xcode 26's `actool` stops on these keys |

- `features` is a gate: it lists the capabilities the file needs, and a reader that does not know one refuses the file.
- List `"specular-location"` when any `specular` value or variant is `"inside"` or `"outside"`. List `"refractivity"` when refraction is on; the app leaves it out when every `refractivity` has `"enabled" : false`.
- Never list another name. Seen: `[ "specular-location" ]` (14 files), `[ "refractivity", "specular-location" ]` (12), `[ "refractivity" ]` (7).
- Verified on 2026-12-07: Xcode 27.1 renders all three keys, and its `actool` compiles them for an iOS 18 deployment target.
- On OS versions before 27, refraction has no visible effect and Inside or Outside shows as plain specular (Apple).
- Write IC2 keys only when the app builds with Xcode 27. Otherwise keep IC1 keys (boolean `specular`, no `refractivity`, no `features`): Xcode 26 accepts the file and Xcode 27 still draws it in the 27 look.
- `Sample27.icon` is the sample with IC2 keys. It adds `"features" : [ "refractivity", "specular-location" ]`, gives each group `"refractivity" : { "depth" : 0.5, "enabled" : true, "strength" : -0.6 }`, and sets `specular` to `"outside"` on the front group and `"inside"` on the others.

## 8. Traps

- **`specular-highlight-placement`**: the app never writes it. Write `"specular" : "inside"` or `"outside"` and add `"specular-location"` to `features`. The checker: "Icon Composer does not write this key".
- **`blur`, `material-strength`**: write `blur-material` (0–1 or `null`).
- **Flat `refractivity-strength`, `refractivity-depth`**: write one `refractivity` object with `enabled`, `strength` and `depth`.
- **A `mono` or `appearances` key**: write `tinted` entries in `<key>-specializations`.
- **`"appearance" : "mono"`, `"clear"`, `"base"`**: use `tinted`, or drop `appearance` for the default. The checker: `"mono" is not one of light, dark, tinted`.
- **`"idiom" : "visionOS"`, `"tvOS"`, `"circle"`**: use `square`, `iOS`, `macOS` or `watchOS`.
- **`"automatic"` outside a fill**: `"specular" : true`, `"lighting" : "individual"`, `"kind" : "neutral"`. The checker: `must be true, false, "inside" or "outside", got "automatic"`.
- **A missing component**: `"srgb:1,0.5,0"` fails with `"srgb" takes 4 components (red, green, blue, alpha), got 3`. Gray spaces take two.
- **Hex colours** (`"#ff8800"`): convert them (section 5).
- **`position` with one key**: the checker says "both keys are required". Write `scale` and `translation-in-points`, or neither.
- **A partial variant** (`{ "appearance" : "dark", "value" : 0.5 }` for translucency): write the whole object. The checker: "a variant replaces the whole object".
- **A folder in `image-name`** (`"Assets/star.svg"`): the checker says "must be a plain file name inside Assets/ (no folders)". Keep `Assets/` flat.
- **No extension** (`"star"`): "must be an .svg or .png file, extension included".
- **Live SVG `<text>`**: "has live text: convert it to outlines". Flatten filters, masks, gradients and embedded bitmaps too.
- **Art on a small canvas**: a `viewBox` other than 1024 (1088 on watchOS) draws off place. Redraw it on the full canvas.
- **More than 4 groups**: Apple's guide allows four; one app-saved file has five, so the checker only warns. Merge layers that share glass settings.
- **Layers in design-tool order**: reverse them, front first.
- **`"squares" : "iOS"`, `"circles" : "watchOS"`**: both take arrays, `[ "iOS" ]` and `[ "watchOS" ]`. `"squares" : "shared"` is the only string.
- **IC2 keys in a project built with Xcode 26**: `actool` stops. Drop them, or build with Xcode 27.
- **`"inside"`/`"outside"` without `"specular-location"` in `features`**: the checker warns. Add it.
- **More than two gradient colours, or `"srgb"` as the untagged SVG colour space**: Apple's reader rejects both, but the checker passes them. Use two colours; leave the key out for sRGB.
- **A misspelt key** (`"is-glass"`): Apple's tools ignore it silently. The checker warns "unknown key".
- **Trusting `ictool` to validate**: it ignores unknown keys, skips missing images and exits 0 on errors. Run the checker first; check the render exists (`render.md`).

## 9. Annotated example

[Sample.icon](../assets/sample/Sample.icon/icon.json) passes the checker with no warnings. The app writes one key per line; this compact copy has the same content:

```json
{
  "fill-specializations" : [
    { "value" : { "automatic-gradient" : "srgb:0.91765,0.56078,0.17255,1.00000" } },
    { "appearance" : "dark", "value" : "system-dark" }
  ],
  "groups" : [
    {
      "layers" : [ { "glass" : true, "image-name" : "dot.svg", "name" : "dot" } ],
      "name" : "Dot",
      "shadow" : { "kind" : "neutral", "opacity" : 0.5 },
      "translucency" : { "enabled" : true, "value" : 0.4 }
    },
    {
      "layers" : [ { "glass" : true, "image-name" : "roundel.svg", "name" : "roundel" } ],
      "name" : "Roundel",
      "shadow" : { "kind" : "layer-color", "opacity" : 0.5 },
      "translucency" : { "enabled" : true, "value" : 0.3 }
    },
    {
      "layers" : [ { "glass" : true, "image-name" : "star.svg", "name" : "star" } ],
      "name" : "Star",
      "shadow" : { "kind" : "neutral", "opacity" : 0.5 },
      "specular" : true,
      "translucency" : { "enabled" : true, "value" : 0.5 }
    }
  ],
  "supported-platforms" : { "circles" : [ "watchOS" ], "squares" : "shared" }
}
```

| Line | What it says |
| --- | --- |
| 2–5 | The background varies, so it is written only as `fill-specializations`. |
| 3 | The default entry: an orange gradient derived from `#EA8F2C`, for every rendition without its own entry. |
| 4 | Dark: the system's dark background. |
| 6 | Three groups, front first, one layer each, so each shape gets its own glass. |
| 8 | The front layer: `Assets/dot.svg`, drawn on the 1024 canvas, glass on. No `position`: it sits where the SVG draws it. |
| 9 | The group's name in Icon Composer's sidebar. |
| 10 | A grey shadow at half strength. |
| 11 | Translucency on at 0.4. |
| 14–17 | The middle group, the roundel: a shadow tinted by the art (`layer-color`), translucency 0.3. |
| 20–24 | The back group, the star: the largest shape, translucency 0.5. Line 23 writes `specular` explicitly; the other groups get the same default. |
| 7–25 | No `blur-material` or `lighting`: the defaults apply (individual lighting). |
| 27 | One square design for iOS and macOS, plus the watchOS circle. The build ignores this line. |

## 10. Sources

- Apple, Creating your app icon using Icon Composer: https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer
- Apple, Human Interface Guidelines, App icons: https://developer.apple.com/design/human-interface-guidelines/app-icons
- Apple, Xcode 27 release notes (Icon Composer 2.0): https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes
- Ycode `.icon` format spec, reverse-engineered against Icon Composer 27.1 (reader behaviour, defaults, variant resolution; its specular placement key comes from hand-written samples, so follow this file there): https://github.com/MarcoDotIO/Ycode/blob/HEAD/specs/formats/icon-format.md
- Ycode `.icon` compile spec (`actool` inputs and outputs): https://github.com/MarcoDotIO/Ycode/blob/HEAD/specs/formats/icon-compile.md
- GitHub runner images, `macos-26` and `xcode-27`: https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md, https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md
- The app-saved files, found with GitHub code search: https://github.com/search?q=%22blur-material%22+filename%3Aicon.json&type=code

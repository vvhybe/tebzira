# Design: plan, draw and review the icon

Read this before you plan the layers, and again when you score Apple's renders. Tags: **Apple** is Apple's published rule. **Seen** is what our `ictool` renders of the sample showed on 2026-12-07 (Xcode 27.1 with Icon Composer 27.1; Xcode 26.6 with Icon Composer 1.6). **Advice** is this skill's craft rule, not Apple's.

## Contents

1. What the system adds and what you draw
2. Anatomy
3. Planning the layers
4. Drawing rules
5. Appearances
6. The 26 look and the 27 look
7. Platform notes
8. Review checklist
9. Great and poor icons
10. Sources

## 1. What the system adds and what you draw

| You draw and set | The system adds |
| --- | --- |
| Flat, opaque vector shapes, one SVG per layer, one flat colour per shape | Specular highlights, and refraction of what sits behind a glass group |
| The stacking order: groups and layers, front to back | Translucency, blur and frost |
| The background fill, as a setting in `icon.json` | Shadows per group, neutral or chromatic |
| Each group's glass settings, and a colour variant per appearance | The tile mask (squircle or circle), its lit rim, and in iOS 26 a gyro edge light (reported gone in iOS 27 betas) |

- Apple: "Let the system handle blurring and other visual effects." Baked effects are "static, whereas the system supplies dynamic ones." A highlight you draw also sits under Apple's own and doubles it.
- Seen: `ictool` always draws the tile and lights its rim. That edge light is part of the look: never draw your own border or tile.

## 2. Anatomy

- **Background**: one opaque fill, set as the document `fill`: a solid colour, an `automatic-gradient` from one brand colour, a two-stop `linear-gradient`, `system-light` or `system-dark`. Never draw it as a layer.
- **Groups**: one to four, front first in `groups`. Apple: "a maximum of four groups." Write every setting explicitly; keys and defaults are in `format.md`.
- **Layers**: one SVG (or PNG) each, inside a group, front first. Apple sets no layer limit.

| Setting | Lives on | Key | Use |
| --- | --- | --- | --- |
| Liquid Glass | layer | `glass` | On for shapes 40 px wide or more, bold stripes included; off for thinner lines, hatching and small text |
| Fill, opacity, blend mode | layer | `fill`, `opacity`, `blend-mode` | Colour per appearance; transparency goes here, not in the art |
| Specular | group | `specular` | Leave on (Automatic) unless a render shows a hot spot |
| Shadow | group | `shadow` | `neutral`; `layer-color` (chromatic) suits colour on a light shape |
| Translucency | group | `translucency` | Keep low: Apple cut it in its own 27 icons |
| Blur (frost) | group | `blur-material` | Frosts what shows through the group |
| Lighting | group | `lighting` | `individual` lights each layer as its own glass; `combined` lights the group as one object |
| Refraction | group | `refractivity` | Icon Composer 2 only; shows in the 27 look only |

- Shadow, translucency, specular, blur and lighting apply to a whole group, so splitting the art into groups is the depth decision: each group is one piece of glass. Apple's Home icon uses four groups "so that I can make each layer its own unique piece of glass" (WWDC25 361).

## 3. Planning the layers

Turn an existing flat logo or letter mark into two to four groups:

1. Name the one idea in three words or fewer. If the mark carries two ideas, keep the one people recognise.
2. List every shape in the mark. Tag each one *large*, *accent* or *detail* (a line, hatch, small text or dot under about 40 px wide at 1024).
3. Put the biggest simple shape in the back group: it carries the silhouette once Clear and Tinted remove colour. Put the accent, where the eye should land, in the front group. A middle group holds the one shape between them in meaning.
4. Merge each detail into the solid it sits on, so both make one silhouette. If it must stay separate, make it a layer with `glass: false` in that solid's group. Otherwise drop it.
5. Split by depth and meaning, not by colour: two shapes at the same depth share one group, whatever their colours.
6. Reduce overlap. Apple redrew Photos with fewer overlapping petals so the edges "really shine."
7. For a letter mark, the outlined letter is the front group; a brand shape behind it, if one exists, is the back group.
8. Stop at three groups for most marks. Use a fourth only when a part must read as its own piece of glass.

Write the plan before you draw. Copy this template: one row per group, front first, then the background.

```markdown
| Group (front first) | What it holds | Glass | Shadow | Translucency | Specular | Why |
| --- | --- | --- | --- | --- | --- | --- |
| 1 <name> | <file>.svg: <shape, colour> | on/off | neutral/layer-color/none, 0–1 | 0–1 or off | on/off | <its role> |
| Background | <fill>; dark: <fill>; mono: <gray> | — | — | — | — | <its role> |
```

The sample (`assets/sample/Sample.icon`), filled in:

| Group (front first) | What it holds | Glass | Shadow | Translucency | Specular | Why |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Dot | `dot.svg`: cream circle, r 58 | on | neutral 0.5 | 0.4 | on | The accent; the eye lands here |
| 2 Roundel | `roundel.svg`: iron-red circle, r 168 | on | layer-color 0.5 | 0.3 | on | Colour on a light shape, so a chromatic shadow |
| 3 Star | `star.svg`: cream eight-point star | on | neutral 0.5 | 0.5 | on | Biggest shape; carries the silhouette |
| Background | orange `automatic-gradient`; dark: `system-dark` | — | — | — | — | Colour field |

## 4. Drawing rules

- Apple: the canvas is 1024×1024 px for iPhone, iPad and Mac, and 1088×1088 px for Apple Watch, square and unmasked. Draw every layer on the full canvas (`viewBox="0 0 1024 1024"`) at its final position, so it drops in with no offset. Use PNG (1024 px or more) only for mesh gradients or raster art.
- Apple publishes no numeric grid, corner radius or safe area: they exist only as drawings in its Figma, Sketch and Photoshop/Illustrator templates. The HIG adds only: "Keep primary content centered to avoid truncation."
- Advice: keep the main mark inside the centre 80% (102 to 922 on both axes at 1024), and check the flat preview at 29, 40 and 60 px before you render. The sample star spans 144 to 880.
- Use one flat, opaque colour per shape, with "clearly defined edges" (Apple). Draw no gradient as lighting, and no shadow, blur, glow, bevel, highlight, feathered edge or mask. Apple: pre-masked layers make "edges look jagged."
- Draw few, bold, rounded, filled shapes, not outlines. Apple: "rounder corners makes it easier for the light to seamlessly travel on the edges"; avoid "extremely thin line weights and sharp corners."
- Show a front-facing, flat view. Use perspective only when the angle carries meaning (Preview keeps it for its magnifier).
- Use text only when it is the brand, converted to outlines (SVG drops fonts); no "nonessential words" such as "Watch" or "Play" (Apple). Leave out photos, screenshots, UI replicas and Apple hardware.
- Apple: keep at least one foreground element white or near-white. It becomes the bright value in Mono.
- Colour the background or use a system gradient; never pure `#FFFFFF` or `#000000`. Apple: System Light and System Dark "should be used instead of pure white or black backgrounds", and coloured backgrounds separate the appearances better.
- Advice: keep every line and gap at least 40 px wide at 1024; at 29 px, one pixel covers about 35 canvas pixels. Soften sharp points with a stroke in the fill colour and `stroke-linejoin="round"`, as the sample star does (28 px).
- Seen: hatching redrawn as stripes 44 px wide, 40 px apart, took glass like the solid shapes beside it, each stripe with its own lit rim and shadow. The same stripes with `glass: false` looked stuck on. Widen hatching rather than turning its glass off.
- Advice: when a mark is cut into parts, draw each part as its own plain path: flatten the curves into short lines and clip the polygon, rather than relying on `clipPath` (untested in `ictool`). Remove any part of a cut under 40 px.
- When a cut opens a hole (a letter's counter), merge the hole into the outline as one path. Kept as a separate subpath, its round-join stroke draws a line across the opening.

## 5. Appearances

| You annotate | `appearance` value | `ictool` renditions | If you set nothing |
| --- | --- | --- | --- |
| Default | none (the base value) or `light` | `Default` | — |
| Dark | `dark` | `Dark` | The default art; the background falls back to `system-dark` (third-party reader notes) |
| Mono | `tinted` | `ClearLight`, `ClearDark`, `TintedLight`, `TintedDark` | Icon Composer converts your colours to gray |

- Apple: "the system automatically generates variants you don't provide", but automatic Mono needs tuning "to get the best contrast." Add a `dark` entry to the document `fill-specializations` yourself rather than rely on the fallback.
- A `dark` entry does not reach `ClearDark` or `TintedDark`: all four Mono renditions read `tinted` (third-party reader notes).
- Dark: keep the geometry. Swap the background to a deep tone of the brand colour or `system-dark` (Apple: "Color backgrounds generally offer the greatest contrast in dark icons"), and tone down bright foregrounds.
- Mono: use grays only. Make the main element white or near-white, map the rest to grays and use the full range. Apple (WWDC26): "dark darks, you have bright highlights."
- Every appearance: keep the same features. Apple: no "custom icon variants that swap elements in and out." Vary colour, never geometry.
- Seen: TintedLight drew the sample in light tints over a purple-ish tint colour, TintedDark in the tint colour over near-black, and ClearLight and ClearDark as frosted gray glass. Colour was gone in all four: make the icon read by shape and value alone.
- Apple pins Clear icon glass, so the iOS 27 transparency slider does not change icons. Add no variant for it.

## 6. The 26 look and the 27 look

- Apple (WWDC26 8012): specular in 27 is "a lot sharper and a lot crisper … and even has these dark parts"; shadows have "more definition around the edges" ("deeper shadows" in the Xcode 27 notes). Refraction now shows, and "very small moves in the refraction control can make a really big difference."
- Apple "reduced the use of translucency" in its own icons, and "that part doesn't happen automatically": lower it yourself. Existing `.icon` files re-render in the 27 look with no recompile.
- Press, beta 1 only: the gyro edge light is gone and highlights sit fixed at top and bottom. Do not design for tilt.
- Seen, 26 look: more translucent and glossier, a brighter lit rim around the tile, a softer frosted foreground; the roundel shows a visible glass rim.
- Seen, 27 look: sharper and more opaque, with crisper edges and highlights; the roundel reads as a solid disc. With `refractivity` (`Sample27.icon`), the front group visibly bends the background.
- Icon Composer 2 keys (`refractivity`, `"specular": "inside"` or `"outside"`, the `features` list) render only in the 27 look. Apple: below 27, Inside and Outside show as plain on, and refraction has "no visible effect." They need Xcode 27. Seen: Xcode 26.6 cannot open such a file at all (Icon Composer 1.6 says "Could not open", and its `actool` crashes).
- Advice: start with Icon Composer 1 keys, which build on Xcode 26 and 27. Add Icon Composer 2 keys only when the 27 render needs them and the app builds with Xcode 27. Apple: ship "when your icon looks great in both design generations."
- Bake one look when you need a flat PNG (web, store page, docs): 27 by default, for phones on iOS 27; 26 when the audience is still on iOS 26. When unsure, bake 27 once the 26 render also passes the checklist.

## 7. Platform notes

- iOS and iPadOS: rounded-rectangle mask, six appearances.
- macOS: since macOS 26 Tahoe the tile is a mask. Art that breaks out of it is shrunk onto a gray plate ("squircle jail"), and macOS 27 keeps the rule. Draw the Mac icon as a full tile with the art inside, as Apple redrew Photo Booth and Contacts.
- watchOS: circle mask on a 1088 canvas that overshoots the rounded rectangle; no appearances. If elements touch the canvas edge, scale them up "so they touch the edges again for Watch" (Apple), with a `watchOS` idiom `position` variant (`format.md`). Apple: "Avoid using black for your icon's background", or the icon disappears into the black watch face.
- `ictool` renders iOS, macOS and watchOS only. tvOS (800×480, layered parallax) and visionOS (circle, a background plus one or two layers) use Xcode image stacks; this skill does not make them.

## 8. Review checklist

Score the contact sheet of Apple's renders: six appearances × two looks, at 1024 and at home-screen sizes. A render takes 1–2 s per image and the 12-image set about 30 s, but each round costs a push and a runner start, so fix every failure before the next round.

Glance for one second and name what you saw; read the 29 px row before the 1024 row; squint at the four Mono renditions. Score each check 1 or 0. Ship at 9 or 10, and only with checks 1, 2 and 10 at 1. Write the score and the fixes in each round's report.

| # | Check | Fix to try |
| --- | --- | --- |
| 1 | Reads small: the idea is clear at 29, 40 and 60 px in Default and Dark | Drop details; widen lines to 40 px or more; scale the main mark up inside the 80% box |
| 2 | Silhouette survives: the mark stands apart in all four Clear and Tinted renders | In Mono, make the main element white and the background a darker gray; widen the value range |
| 3 | Depth order is right: the accent sits in front and shadows fall on the shape behind | Reorder `groups` (the first is the front); move the accent forward |
| 4 | Glass only where it holds: lines, hatching and text under 40 px show no rim or frost | Set `glass: false` on that layer, or merge the detail into the solid behind it |
| 5 | No muddy overlap: overlaps keep clean edges, with no gray or brown wash | Lower `translucency` and `blur-material`; reduce the overlap |
| 6 | Same features in all six appearances: nothing vanishes or swaps | Fix that element's fill in the failing appearance; never hide a layer per appearance |
| 7 | Edges clear of the rim: the mark keeps a visible margin from the lit tile edge | Scale the groups down, or redraw inside the centre 80% |
| 8 | Background is a colour or a system gradient in Default and Dark, not pure white or black | Use an `automatic-gradient` from the brand colour; add a `dark` fill entry |
| 9 | Both looks hold: the 26 render reads as well as the 27 | Lower translucency against the 26 frost; never carry meaning with refraction |
| 10 | Matches the brand: beside the current logo at 60 px, someone who knows the brand names it | Return to the layer plan; keep the brand's main shape and main colour |

## 9. Great and poor icons

Great, from Apple's redesigns (WWDC25 220 unless noted):

- Messages: one foreground layer; the translucent bubble's "subtle shadow gives it some extra lift."
- Chess: the 3D perspective became "a frontal view and a more flat appearance." Preview keeps its perspective because it shows the magnifier's focus: an exception with a reason.
- Photos: fewer overlapping petals so the "intersections and reflective edges" shine; more vivid colour; chromatic shadows.
- Home: fewer layers, rounder shapes, extra material effects removed. Settings: rounder gear wheels.
- macOS 27 (MacStories, Rogue Amoeba): Automator got crisper with extra glass removed; Finder got a rounder nose.

Poor, from critique:

- Opinion (Daring Fireball): macOS 26 utility icons share a wrench motif that leaves "maybe like 10 percent" of the icon for the app's purpose, with jaws "way too thin."
- Reports (MacRumors, 2025): iOS 26 icons looked blurry and mixed flat and glass parts unevenly; corner highlights made some look tilted, worst in Dark, Clear and Tinted.
- Opinion (vendor guides): baked shine and shadows "compound and look heavy"; untuned Clear and Tinted go "muddy"; reviewing only at 1024 hides small-size failures.

## 10. Sources

- [Apple HIG: App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons)
- WWDC25: [220, Say hello to the new look of app icons](https://developer.apple.com/videos/play/wwdc2025/220/); [361, Create icons with Icon Composer](https://developer.apple.com/videos/play/wwdc2025/361/)
- Apple: [Icon Composer](https://developer.apple.com/icon-composer/); [Creating your app icon using Icon Composer](https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer); [Xcode 27 release notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes)
- WWDC26: [Group Lab 8012](https://developer.apple.com/videos/play/wwdc2026/8012/); [What's new in Design](https://developer.apple.com/wwdc26/guides/design/)
- Critique and third-party notes: [Daring Fireball](https://daringfireball.net/2025/08/macos_26_tahoes_dead_canary_utility_app_icons); [MacRumors on iOS 27 icons](https://www.macrumors.com/2026/06/16/ios-27-revamps-app-icons/); [MacStories macOS 27 review](https://www.macstories.net/stories/macos-27-the-macstories-review/2/); [Ycode icon format spec](https://github.com/MarcoDotIO/Ycode/blob/HEAD/specs/formats/icon-format.md) (the fallbacks in section 5)

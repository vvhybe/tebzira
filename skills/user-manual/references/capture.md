# Capture: every picture from the real app, by script

Read this at stage 6, when you write `shots.json`. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what building the demo calculator's manual showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. Which pictures to take
2. shots.json
3. Targets
4. Stills
5. Clips
6. Running the capture
7. When it fails
8. Sources

## 1. Which pictures to take

- Research: pictures in procedures raise accuracy and speed up both reading and doing (Meng 2023; CHI 1995; van der Meij). They pay off where words cannot find the control: a small or subtle element, one hidden in a menu, one among several look-alikes (GitHub Docs).
- Research: "No information should appear only in the image" (GitHub). The steps must work with the pictures removed.
- Research: for learning, full-screen pictures beat partial ones (Gellevij); tight crops also go stale faster (Mintlify). Show the whole screen first; crop later pictures of the same job to the part that matters.
- One orientation picture per job: the screen where the job happens, with the step's target marked. Further pictures only for a control that is hard to find or a result the words cannot show.
- A clip only where the order of several actions on screen is the point: a sheet that opens, a list that changes, a drag. Never a clip of typing.

## 2. shots.json

One file beside `manual.json`. A minimal one:

```json
{
  "device": { "width": 390, "height": 844, "scale": 3, "mobile": true },
  "clock": "2026-06-13T08:30:00",
  "timezone": "Europe/Paris",
  "shots": [
    {
      "id": "split-1",
      "route": "?lang={lang}",
      "actions": [{ "tap": { "role": "button", "name": "key.nine.name" } }, { "tap": { "role": "button", "name": "key.six.name" } }],
      "highlight": [{ "target": { "role": "button", "name": "key.divide.name" }, "n": 2 }],
      "crop": null,
      "mask": []
    }
  ],
  "clips": [
    {
      "id": "reuse",
      "route": "?lang={lang}",
      "before": [{ "tap": { "role": "button", "name": "key.clear.name" } }],
      "actions": [
        { "tap": { "role": "button", "name": "history.open" }, "frame": true },
        { "tap": { "role": "button", "text": "150 × 20 % = 30" }, "frame": true }
      ]
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `device` | The viewport in CSS pixels, the pixel ratio (`scale`, 2 or 3; under 2 is a warning, because the pictures print soft), and `mobile` (touch, no cursor). Phone apps: 390×844 at 3. Desk apps: 1280×800 at 2 |
| `clock`, `timezone` | The frozen instant every capture runs at, a date and time like `2026-06-13T08:30:00` (demo-world.md § 4) |
| `id` | a-z, 0-9 and `-`; unique across shots and clips. Pages cite it as `shot:<id>` or `clip:<id>` |
| `route` | The path from `app_url`; `{lang}` becomes the language being captured |
| `actions` | What a member of staff does to reach the state: `tap`, `type` (text), `wait` (ms, up to 10000), `goto` (a route) |
| `highlight` | Targets to mark with the accent box; `n` adds a numbered badge, the number of the step it shows |
| `crop` | `{ "target": ..., "pad": 16 }`: cut the picture to one element and a margin |
| `mask` | Targets covered with a solid paper-coloured box (demo-world.md § 5) |
| `before` (clips) | Actions run off camera: the recording starts where the job starts |
| `frame` (clip actions) | Take a frame for the printed strip just before this action. 2 or 3 marks; the result frame is added |

`node <skill>/scripts/manifest.mjs docs/manual/manual.json` checks both files, every target's message key in every language, and every picture a page cites. It warns about a shot or clip no page shows: it is still captured on every build.

## 3. Targets

| Form | Use it for |
| --- | --- |
| `{ "role": "button", "name": "history.open" }` | The default. `name` is a message key: it resolves to "History" in English and "Historique" in French, so one manifest serves every language |
| `{ "role": "button", "text": "150 × 20 % = 30" }` | A name built from data, the same in every language |
| `{ "testId": "basket-send" }` | Two elements with the same name on one screen, or an element with no accessible name |

- Roles are ARIA roles as Playwright reads them: `button`, `link`, `textbox`, `checkbox`, `tab`, `dialog`, `group`, `listitem`, `heading`...
- A target must match exactly one visible element. Two matches stop the capture and ask for a `testId`.
- Research: role-and-name locators break across languages unless the names come from the app's catalogue; test ids are the fallback (Playwright; the localisation section of the research).
- Advice: the app must load in the language asked. Use its own switch (a `?lang=` parameter, a `/fr` path, a cookie set by a `goto`), because the browser's locale alone rarely changes the interface.

## 4. Stills

- Taken at `scale` (3 for phones), PNG, with no cursor, no caret and reduced motion. The capture waits for the network, the fonts and any finite animation, then two frames.
- Highlights are not drawn into the image. The capture saves each target's box beside the PNG, and the build draws the boxes as vector SVG over the picture, so they stay sharp in print and follow the brand colour.
- Seen: a highlight in the brand colour vanished on a key of nearly the same colour; the build now draws a paper halo under every box.
- A highlight number is the number of the step the picture shows. A trouble page has no numbered steps, so its highlights have no number.
- Crop only to one element (`crop.target`): a panel, a dialog, a row. Never crop a phone screen to a sliver.

## 5. Clips

- Research: keep clips under 20 seconds, with 2 to 4 actions, a hold of 1 to 2 seconds before each tap and on the result, and no sound (MDN; Splunk).
- The capture records the screen with Playwright's screencast, holds 1.2 s before each action and on the result, shows an accent tap mark on phones (a pointer on desks), and refuses a clip over 20 s. A clip's files go into place only once it is whole, so a clip that fails leaves the last good one.
- Use `before` to set the scene off camera: earlier sums in the history, a filled basket, a signed-in user. Seen: the demo's reuse clip spent 10 of its 17 seconds typing the sum it reused; with `before`, it runs 5.6 s.
- Mark 2 or 3 actions with `"frame": true`: each gives a frame taken just before it, with the tap marked; the result frame is added. In print, the frames become a strip read left to right.
- Encoding (`scripts/encode.mjs`, run by the build): MP4 (H.264, for every browser), the WebM recording as a fallback, and a GIF for sharing on its own. gifski makes the GIF when installed; otherwise ffmpeg with a two-pass palette. A GIF over 2 MB or an MP4 over 1 MB stops the build: split the clip.
- Research: an animation that weighs 3.7 MB as a GIF is 551 KB as MP4 (web.dev); GIFs and video freeze or fail in almost every PDF viewer, so the PDF gets the frame strip and a QR code to the clip instead (build.md).

## 6. Running the capture

`build.sh` runs it. To run it alone:

```bash
node <skill>/scripts/capture.mjs docs/manual/manual.json [--lang fr] [--only split-1] [--out docs/manual/build]
```

- It uses the app's own Playwright when the app has one (`playwright` or `@playwright/test`) at 1.65 or later, otherwise the copy `setup.sh` installs in `~/.cache/user-manual/node`. `USER_MANUAL_PLAYWRIGHT` overrides both. An older copy is passed over, because clips need `page.screencast`; with no recent copy anywhere, capture names the versions it found and asks for `setup.sh`.
- With `serve` set in manual.json, it serves that folder itself at `app_url`, on this computer only (127.0.0.1 or localhost) and never its hidden files (`.env`, `.git`); otherwise the app must already answer at `app_url`.
- Outputs: `build/shots/<lang>/<id>.png` and `.json` (size, scale, highlight and mask boxes); `build/clips/<lang>/<id>.webm`, its frames `<id>-<k>.png` and `.json`, and `<id>.json` (frames, duration).

## 7. When it fails

| Message | Meaning | Fix |
| --- | --- | --- |
| `shot split-1 (fr): no button named "Divisé par"` | The target is not on screen in that language | The label changed in the app, or the actions do not reach the screen. Fix the manifest or the page, never the app |
| `... 2 matches for button named "Send"; give the target a testId` | The name is not unique on screen | Use `{ "testId": ... }` |
| `the app does not answer at <url>` | Nothing is running there | Start the app, or set `serve` |
| `clip reuse (en): runs 21.4 s` | Too long to follow | Move set-up into `before`, or split the clip |
| `unknown message key "history.opn"` | A typo, or a key missing in one language | Fix the key; add the missing translation to the app's catalogue only with the owner |

Research: a step whose locator no longer resolves should fail the build, so pictures never go stale (GitLab generates its documentation screenshots from specs for the same reason).

## 8. Sources

- Meng (2023), pictures in software procedures: https://procomm.ieee.org/wp-content/uploads/2023/03/Meng.pdf
- CHI 1995, visuals in online help: https://www.chi1995.chistatic.hosting.acm.org/proceedings/papers/smh_bdy.htm
- van der Meij, screen images in software documentation: https://research.utwente.nl/en/publications/the-role-and-design-of-screen-images-in-software-documentation/
- GitHub Docs, creating screenshots: https://docs.github.com/en/contributing/writing-for-github-docs/creating-screenshots
- GitLab, images and generated screenshots: https://docs.gitlab.com/development/documentation/styleguide/images_and_diagrams/
- Splunk, GIFs: https://help.splunk.com/en/splunk-style-guide/images/gifs
- web.dev, replace GIFs with videos: https://web.dev/articles/replace-gifs-with-videos
- Playwright, screencast, clock and emulation: https://playwright.dev/docs/api/class-screencast, https://playwright.dev/docs/clock, https://playwright.dev/docs/emulation
- Bœsch, high-quality GIF with ffmpeg: https://blog.pkh.me/p/21-high-quality-gif-with-ffmpeg.html

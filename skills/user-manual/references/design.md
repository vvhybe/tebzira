# Design: the client's book, not a template

Read this at stage 7, and again when you review the contact sheet. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what building the demo calculator's manual showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. Where the look comes from
2. The page
3. The pictures on the page
4. Type and words on the page
5. The cover and the back
6. The web edition
7. What makes a manual look generated
8. Sources

## 1. Where the look comes from

The look is the client's app, not the skill's. Take it from the code:

| manual.json | Take it from |
| --- | --- |
| `brand.accent` | The app's primary colour: its main button, its active tab. It marks step numbers, highlights, tap marks, the cover |
| `brand.ink` | The app's text colour |
| `brand.paper` | White for print, unless the client's printed material uses a tinted stock |
| `brand.logo` | The client's logo, an SVG or a large PNG, from the app or from the owner. It goes on the cover |
| `brand.fonts` | The app's own font files, when its licence allows embedding (OFL, or a licence the client holds). Otherwise Inter, which ships with the skill |

- The accent must reach 3:1 against white, or highlights vanish: the build refuses an accent below that and says so. Research: WCAG 1.4.11 asks for 3:1 for graphics needed to understand the content.
- The logo and fonts are paths from `manual.json`, and may sit anywhere in the app's repository (`../../public/logo.svg`). A logo is `.svg`, `.png`, `.jpg` or `.webp`; a font is `.ttf`, `.otf`, `.woff` or `.woff2`. The validator and the build refuse anything else, and anything outside the repository: the PDF reads these files and the web edition publishes them. From the owner instead? Put it in `docs/manual/brand/`.
- Muted text, rules and note tints are mixed from ink, paper and accent, so they always belong to the palette.
- Advice: never invent brand colours. If the app has no clear accent, ask the owner, and show the cover in two candidates.

## 2. The page

- **Size from where staff work:** A5 for phone apps (it sits beside a till or in a pocket, and prints two to a sheet of A4), A4 for desk apps. `page` in manual.json overrides it, `letter` included.
- **One job per page.** Every job starts on a new page; the running head names its chapter, the page number sits at the foot.
- **Step numerals carry the accent,** large, hung in the margin of the steps. Results are muted, with an accent arrow. Everything else stays quiet.
- **Notes:** "If you see" notes are a rule down the left, with the message in bold. "Good to know", "Tip", "Important" and "Careful" notes are tinted boxes.
- Research: one accent and one shape for annotations keep them from looking like part of the interface (GitHub, GitLab and Adobe each fix a single style).

## 3. The pictures on the page

- **One print scale.** Every screenshot of the same device prints at the same millimetres per pixel, so the app's text is the same size on every page. A crop is smaller because it shows less, not because it was shrunk.
- **A full phone screen stands beside the steps** (100 mm tall on A5), from the first step, and the job keeps to one page. Its numbered badge says which step it shows. Seen: placed below the steps, the same pictures split every job over two or three pages, leaving pages that held one note.
- **Highlights:** a rounded box in the accent, 3.5 px at capture scale, over a paper halo, with a numbered badge only where the picture belongs to a numbered step. No arrows, no spotlights, no text inside the picture. Research: Google allows numbered callouts but no annotation text inside images.
- **Tap marks in clip frames:** a ring on a key, a pill around a wide button or a list row. Seen: a ring on a labelled button ran through its label.
- **Frame strips:** 3 or 4 frames in a row, read left to right, the QR code in the last cell, the typeable link under it.
- **Frames and borders:** a thin rule and rounded corners on every screenshot, so a white screen does not melt into the white page.

## 4. Type and words on the page

- Inter by default: a tailed l and a serifed I keep "Il" and "1l" apart in labels and numbers. A client font replaces it everywhere.
- A label of one or two signs prints as a key cap, as on the keypad: `+`, `=`, `⌫`, `AC`. Seen: "touch **1**, **2**, **,** and **5**" read as punctuation until the keys became caps.
- Sentence case everywhere, as the app writes it. No capitals for emphasis, no letter-spaced labels.
- Running heads, page numbers and the contents use the book's language: « Sommaire », « Guide d’utilisation ».

## 5. The cover and the back

- **The cover is the app.** The accent fills the page; the app's name, "User manual" in the book's language, the client and the month sit at the top; a phone (or a desk screen) shows the app on the demo world's best screen, `cover_shot` in manual.json, bleeding off the foot.
- Pick a cover shot with a result on it (a total, a confirmed order), not an empty form.
- **The back page:** the QR code to the web edition when there is one, the note that names and numbers are examples, the app's name and version (`version` in manual.json), the client, the month.

## 6. The web edition

- Built from the same HTML, phone first: one column, pictures at their place in the steps, the same key caps and notes.
- Clips are videos with controls and a poster; the GIF is a download link. A clip plays on its own only when its QR code opened the page, and not even then when the phone asks for reduced motion: it waits for a tap. Research: WCAG 2.2.2 asks for a way to pause anything that moves for over 5 seconds, and the controls give it.
- A QR code lands on its clip, outlined in the accent.
- Pictures are WebP; the page works from any static host, offline once loaded.

## 7. What makes a manual look generated

Check the contact sheet for these before you call the design done:

- A cover that could belong to any client: a stock gradient, a clip-art device, no screenshot of the real app.
- Every heading in capitals, labels letter-spaced, numbered markers on things that are not steps.
- Cards and shadows around every block.
- Pictures at a different size on every page; highlights in a colour from nowhere.
- A tour of the screens before the first job.

## 8. Sources

- WCAG 2.2, non-text contrast (1.4.11) and use of colour (1.4.1): https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html, https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
- WCAG 2.2, pause, stop, hide (2.2.2): https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- GitHub Docs, screenshots and annotation style: https://docs.github.com/en/contributing/writing-for-github-docs/creating-screenshots
- GitLab, images: https://docs.gitlab.com/development/documentation/styleguide/images_and_diagrams/
- Adobe, screenshots: https://experienceleague.adobe.com/en/docs/authoring-guide/using/style-guide/screenshots
- Google, images: https://developers.google.com/style/images
- MDN, prefers-reduced-motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion

---
name: user-manual
description: Writes the user manual a client's staff need for an app built for them, as a designed PDF with an optional phone-first web edition. One page per job of their day, named in their words, with numbered steps of one action each and the screen's result after each. Real screenshots of the real app on made-up demo data, one highlight style, short clips that print as frame strips with a QR code to the playing clip, a chapter titled with the app's exact error messages, and a glossary. It learns the app from its code (routes, roles, message catalogue), captures every picture by script so the manual rebuilds when the app changes, checks plain language and every bold label against the app, and typesets a tagged PDF in the client's own colours. English and French rules ship with it. Use when asked for a user manual, user guide, staff guide or how-to PDF for an app's end users, or to update one after the app changed. Not for developer docs, API references, release notes or marketing.
license: MIT
metadata:
  version: 1.0.1
  author: vvhybe
---

# User manual

Produces, for one app and the staff who use it:

- `docs/manual/` in the app's repository: one Markdown page per job, per language, and `shots.json`, the script of every picture and clip.
- A tagged PDF per language in the client's colours: cover, contents, one job per page, the troubleshooting chapter, the glossary.
- A web edition when asked for: the same pages for a phone, with the clips playing, where each printed QR code lands.
- Each clip as a GIF and an MP4, and a contact sheet of every page, scored before anyone calls the book done.
- A test kit for the owner to try the manual with 3 to 5 real staff.

The reader is a member of the client's staff, doing their job in the app: not technical, not reading cover to cover, opening the manual in the middle of a task to learn "how do I do this?" or "why did that happen?". Everything here serves that person.

## Ground rules

1. **Jobs, not screens.** Every page is a job of the staff's day, titled in their words ("Split a bill", « Partager une addition »). No welcome chapter, no tour of the screens, no feature list.
2. **The app's own words.** Every bold label is the app's label, exactly, in every language; one name per thing; the troubleshooting chapter quotes each message exactly. The scripts check every label against the app's message catalogue.
3. **Plain words in the staff's language.** Sentences of 20 words or fewer, commands in steps, the result after each step, help for a mistake at the step that causes it. Each language is written in its own right, never translated line by line. See [references/writing.md](references/writing.md).
4. **Real screens, made-up data.** Every picture comes from the running app through `capture.mjs`, on one consistent demo world. No real customer, staff member, amount or order, ever; anything sensitive is masked with a solid fill, never blurred.
5. **Pictures earn their place.** One picture per job where the control is hard to find; a clip only where the order of actions on screen is the point. Nothing lives only in a picture.
6. **The client's book.** Their colours, their fonts when the licence allows, their logo, their app on the cover. Two clients' manuals must not look alike.
7. **Rebuildable.** One command retakes every picture and rebuilds every edition. A picture whose target is gone fails the build instead of going stale. Never place an image by hand.
8. **Look, then test with people.** Score the contact sheet with [references/review.md](references/review.md); ship at 9/10 or better with every must-pass check met. Then hand the owner the staff test kit. A manual nobody tried with a real member of staff is not done, unless the owner waives the test.
9. **Never touch the app to suit the manual.** Add demo data or a capture-only fixture only where the repository's rules allow it, after the owner agrees. Follow the app repository's `AGENTS.md`, `CLAUDE.md` and `CONTRIBUTING.md`.

## The two questions

Ask these before anything else, in one message, and wait for the answers:

1. **Which languages?** One or several. The app must already have them. English and French rules ship with the skill; other left-to-right languages follow the same principles with the owner's review. Right-to-left languages are not supported yet.
2. **A web edition, or the PDF only?** With one: where it will be served (the default is with the app, at `/manual`) and who may open it. Every QR code points there, so the address must stay stable. Without one: frame strips carry no QR code, and the GIFs ship as files beside the PDF.

Then find in the workspace, or ask: the client's name and logo, the roles that use the app, and where staff use it (desk, phone, both).

## Stages

| Stage | Do | Gate | Read |
| --- | --- | --- | --- |
| 1. Rules | Read the app repository's agent and contribution rules | — | — |
| 2. Learn the app | Map routes, roles, every label and message staff can see, the data, how to run it. Write `docs/manual/app-map.md` | Every route and role accounted for | [learn-the-app.md](references/learn-the-app.md) |
| 3. The jobs | List each role's jobs in the staff's words, grouped by moment of the day. Show the owner the list | Owner confirms the list | [jobs.md](references/jobs.md) |
| 4. Demo world | One fictional, consistent world; the app running on it locally. Write `docs/manual/demo-world.md` | The app runs on it; no real data | [demo-world.md](references/demo-world.md) |
| 5. Write | `manual.json`, then one page per job and language, the trouble pages, the glossary | `lint.mjs` and `labels.mjs` pass | [writing.md](references/writing.md) |
| 6. Capture | `shots.json`: each picture and clip, its actions and highlights | Every target found | [capture.md](references/capture.md) |
| 7. Design | Brand colours, fonts, logo and cover shot from the app; page size from where staff work | Accent reaches 3:1 | [design.md](references/design.md) |
| 8. Build | `build.sh`: checks, pictures, clips, tagged PDF, web edition, contact sheets | Every stage passes | [build.md](references/build.md) |
| 9. Review | Look at every page at full size and the web edition on a phone; score; fix; rebuild | 9/10 or better, must-pass checks met | [review.md](references/review.md) |
| 10. Test with staff | Hand the owner the test kit; fold the findings back in | Test logged, or the owner waives it | [review.md § 5](references/review.md) |
| 11. Ship | A pull request to the app's repository with the source and the builds; say how to rebuild | — | [build.md § 8](references/build.md) |

Show the owner the job list at stage 3 and the contact sheets at stage 9, before stage 11.

## Scripts

`<skill>` is this skill's folder. Run `bash <skill>/scripts/setup.sh` once: it installs the Python environment and Playwright into `~/.cache/user-manual/` and reports ffmpeg, gifski and veraPDF.

- `scripts/build.sh <manual.json> [--lang xx] [--no-capture] [--no-clips] [--no-pdf]`: the whole build in nine stages; stops at the first failure and names it.
- `scripts/manifest.mjs <manual.json>`: checks manual.json and shots.json, every message key in every language, every picture a page cites.
- `scripts/lint.mjs <manual.json> [--fix]`: the prose rules; `--fix` corrects French spacing and apostrophes.
- `scripts/labels.mjs <manual.json>`: every bold label exists in the app.
- `scripts/capture.mjs <manual.json> [--lang xx] [--only id] [--out dir]`: stills and clips from the running app.
- `scripts/encode.mjs <webm>...` or `--manual <manual.json> [--lang xx]`: MP4 and GIF from clip recordings, within their size budget.
- `scripts/build.py <manual.json> [--lang xx] [--no-pdf] [--no-web] [--no-clips]`: the HTML, the tagged PDF and the web edition.
- `scripts/contact_sheet.py <pdf> <png>`: every page on one image.
- `assets/templates/`: a starting `manual.json` and `shots.json`.
- `assets/demo/calculator/`: a small calculator app in English and French, and its complete manual in `docs/manual/`. Build it to see every feature: `bash <skill>/scripts/build.sh <skill>/assets/demo/calculator/docs/manual/manual.json`.

## Looking at the result

The contact sheets are PNGs and the PDFs open anywhere: look at them, then at each page at full size (`pypdfium2` renders a page to PNG). Open the web edition at 390 px wide with any browser tool, for example `npx playwright screenshot --viewport-size=390,844 file://<absolute path>/build/web/en/index.html out.png`. A page nobody looked at is not reviewed.

## Where it came from

- **The research,** on 2026-12-07: minimalism and task-based writing (Carroll, Diátaxis, GitLab, Microsoft), plain language at B1 (ISO 24495-1, Canada.ca, GOV.UK), information for use (IEC/IEEE 82079-1), screenshot and annotation practice (GitHub, GitLab, Adobe, Google), motion in PDF and on the web, and Playwright 1.65's capture tools. Each reference cites its sources.
- **The demo calculator,** built for this skill on 2026-12-07: a market stall's day in English and French. Its first builds showed the rules now in the references: full phone screens beside the steps so each job keeps to one page, key caps for signs, a halo under highlights, pills for wide tap targets, and clips that set their scene off camera.

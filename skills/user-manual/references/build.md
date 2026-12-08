# Build and ship: one command, then a pull request

Read this at stage 8, and again at stage 11. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what building the demo calculator's manual showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. Setup
2. The manual's folder
3. manual.json
4. One command
5. What it makes
6. PDF, and why not GIFs in it
7. The web edition
8. Shipping
9. When the app changes
10. Sources

## 1. Setup

```bash
bash <skill>/scripts/setup.sh
```

It creates a Python environment in `~/.cache/user-manual/venv` (WeasyPrint, markdown-it-py, segno, pypdfium2, Pillow), installs Playwright and Chromium in `~/.cache/user-manual/node`, and reports the optional tools:

| Tool | For | Without it |
| --- | --- | --- |
| ffmpeg | Encoding clips (MP4, GIF) | Build with `--no-clips`: the PDF keeps its frame strips, but there is no web edition |
| gifski | Finer GIF colours | ffmpeg makes the GIF |
| veraPDF | Checking the PDF against PDF/UA | The PDF is still tagged; the check is skipped and the build says so |

Needs Linux or macOS with Node 18+, Python 3.10+ and bash. No paid tool, no API key. `USER_MANUAL_CACHE` moves the cache.

## 2. The manual's folder

In the app's repository, under `docs/manual/` unless its rules say otherwise:

```text
docs/manual/
  manual.json        the book: languages, chapters, brand, web edition
  shots.json         every picture and clip, and how to reach it
  app-map.md         stage 2
  demo-world.md      stage 4
  en/<page>.md       one file per page, per language
  fr/<page>.md
  build/             made by the build; ignored by git, or committed only when the repo's rules ask for it
```

Start from `<skill>/assets/templates/manual.json` and `shots.json`. The demo calculator's manual (`<skill>/assets/demo/calculator/docs/manual/`) is a complete worked example.

## 3. manual.json

| Field | Meaning |
| --- | --- |
| `app` | The app's name as staff say it: one string, or one per language |
| `client` | The client's name, for the cover and the back page |
| `version` | Optional: the app's version, printed on the back page |
| `languages` | The languages asked for at the start; each needs a message catalogue |
| `audience` | `phone` or `desk`: decides the page size and the capture device |
| `page` | `null` (A5 for phone, A4 for desk), or `A5`, `A4`, `letter` |
| `messages` | Per language, the path to the app's JSON message catalogue |
| `app_url` | Where the running app answers |
| `serve` | Optional: a folder the capture serves itself at `app_url` (static apps) |
| `brand` | `accent`, `ink`, `paper`, `logo`, `fonts` (design.md § 1) |
| `web` | `{ "enabled": true, "base": "https://…/manual/" }`, or `{ "enabled": false }` |
| `cover_shot` | The shot the cover shows |
| `chapters` | In order: `id`, `title` per language, `kind` (`job`, `trouble`, `glossary`), `pages` |
| `terms` | Words to bold that are not in the app's catalogue |

Paths are relative to manual.json.

## 4. One command

```bash
bash <skill>/scripts/build.sh docs/manual/manual.json [--lang fr] [--no-capture] [--no-clips] [--no-pdf]
```

| Stage | Does | Stops when |
| --- | --- | --- |
| 1/9 setup | Finds the environment, ffmpeg | setup.sh was not run; clips asked for without ffmpeg |
| 2/9 manifests | `manifest.mjs`: both files, every key, every picture a page cites | Any error |
| 3/9 writing | `lint.mjs`: the prose rules (writing.md § 8) | Any error |
| 4/9 labels | `labels.mjs`: every bold label exists in the app | Any unknown label |
| 5/9 pictures | `capture.mjs`: stills and clip recordings, per language | A target is missing, the app does not answer, a clip runs over 20 s (the last good clip stays) |
| 6/9 clips | `encode.mjs`: MP4 and GIF for each clip shots.json lists, in the languages being built | ffmpeg fails; a GIF over 2 MB or an MP4 over 1 MB |
| 7/9 book | `build.py`: HTML, tagged PDF, web edition, per language | A missing picture, an accent under 3:1, a PDF over 10 MB, a WeasyPrint error |
| 8/9 accessibility | veraPDF against PDF/UA-1, when installed | A failed rule, or a report without a pass (veraPDF could not check) |
| 9/9 contact sheets | `contact_sheet.py`: every page on one image, per language | — |

It stops at the first stage that fails and names it (`stopped at: 5/9 pictures`). `--no-capture` rebuilds the book from the pictures already in `build/`, without running the app. `--no-clips` on a manual with a web edition warns that the PDF's QR codes still open `web.base`: they work only once a full build's web edition is published there.

## 5. What it makes

| File | What it is |
| --- | --- |
| `build/<lang>/<app>-manual-<lang>.pdf` | The book, tagged, fonts embedded, with a title and a language |
| `build/<lang>/manual.html` | The HTML the PDF is made from |
| `build/<lang>/contact-sheet.png` | Every page on one image, for the review |
| `build/web/` | The web edition: `index.html` (the language choice), `<lang>/index.html` and its media |
| `build/clips/<lang>/<id>.gif`, `.mp4` | Each clip, to share on its own |
| `build/shots/<lang>/<id>.png` | Each screenshot at full resolution |

Each build leaves only what it made: a picture no page shows leaves `build/web/<lang>/media`, a manual whose web edition is off has no `build/web`, the root page links only the languages built, and a renamed app leaves one PDF per language.

Seen: the demo's books are 11 A5 pages and 1.2 MB each; its clip is a 40 KB MP4 and a 396 KB GIF. The budgets: a book up to 10 MB (it travels by email and messaging apps), a clip's GIF up to 2 MB and its MP4 up to 1 MB.

## 6. PDF, and why not GIFs in it

- The PDF is built with WeasyPrint as PDF/UA-1: tagged, with a structure tree, bookmarks from the headings, alt text on every picture, the title and language set, fonts embedded. A WeasyPrint too old for PDF/UA writes an untagged PDF and says so; `setup.sh` installs one that tags it.
- Research: in a PDF, an animated GIF shows its first frame in Acrobat and is frozen in browser viewers; embedded video plays only in desktop Acrobat and never on mobile; PDF 2.0 deprecates movie annotations. Staff who read on a phone or get the file by WhatsApp would see a still picture with nothing to say it moves.
- So each clip becomes a strip of its frames, read left to right, with the tap marked in each; with a web edition, a QR code and a short link open the clip itself. Without one, the GIFs and MP4s ship as files beside the PDF.
- When someone asks for "GIFs inside the PDF", say this plainly and offer the strip and the web edition.

## 7. The web edition

- Asked about at the start (SKILL.md § The two questions). With it, `web.base` is the address it will be served at, ending in `/`; every QR code points under it.
- Publish `build/web/` at that address. The default is with the app itself, at `/manual`, so it lives and moves with the app. It holds only the demo world, so it may be public unless the client says otherwise.
- Advice: keep one stable address. A printed manual cannot be reprinted when a link moves; if the address must change, redirect the old one.
- Without a web edition (`"enabled": false`), the strips carry no QR code and the build makes no `build/web/`.

## 8. Shipping

- Follow the app repository's rules for branches, commits and pull requests.
- The pull request holds the source (`docs/manual/` without `build/`) and, when the repo's rules allow binaries, the PDFs. Attach the PDFs and the contact sheets to the pull request otherwise.
- Its description says how to rebuild (the command in § 4), what the review scored (review.md § 3), and whether the staff test ran or the owner waived it.
- Never commit real data, secrets or a password, even in a fixture.

## 9. When the app changes

```bash
bash <skill>/scripts/build.sh docs/manual/manual.json
```

- Every picture and clip is taken again from the app as it is now.
- A label the app renamed fails stage 4 with its page; a control that moved or vanished fails stage 5 with its shot. Fix the page or the manifest, rebuild, and review the pages that changed.
- A new screen or job is a new page: stages 3 to 9 for that page.
- Research: GitLab generates its documentation screenshots from specs and names them by product version, because screenshots go out of date.

## 10. Sources

- WeasyPrint, PDF/UA and tagged PDF: https://doc.courtbouillon.org/weasyprint/stable/
- PDF Association, Figure tags: https://taggedpdfschool.pdfa.org/tags/Figure
- PDF Association, rich media in PDF 2.0: https://github.com/pdf-association/pdf-issues/discussions/175
- Adobe Community, embedded GIFs in PDF: https://community.adobe.com/t5/acrobat-discussions/adobe-pdf-with-embedded-gifs/m-p/14496358
- veraPDF: https://verapdf.org/
- GitLab, generated screenshots: https://docs.gitlab.com/development/documentation/styleguide/images_and_diagrams/
- QR codes on instruction manuals: https://www.qr-code-generator.com/blog/qr-codes-on-instruction-manuals/

<p align="center">
  <img src="../../docs/user-manual/banner.png" alt="user-manual: a manual your client's staff can follow on the first try. Real screens from the running app, plain steps, a PDF and a web edition." width="100%">
</p>

<p align="center">
  <a href="https://github.com/vvhybe/tebzira/actions/workflows/check.yml"><img src="https://github.com/vvhybe/tebzira/actions/workflows/check.yml/badge.svg" alt="Check"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-MIT-0b0b0b?style=flat" alt="MIT license"></a>
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent%20Skills-compatible-0b0b0b?style=flat" alt="Agent Skills compatible"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Claude%20Code-plugin-0b0b0b?style=flat" alt="Claude Code plugin"></a>
  <a href="../../CHANGELOG.md"><img src="https://img.shields.io/badge/user--manual-v1.0.0-0b0b0b?style=flat" alt="user-manual v1.0.0"></a>
</p>

# user-manual

<sub>A recipe from [tebzira](../../README.md), the blend of agent skills I use in my own work.</sub>

You built an app for a client, and their staff will use it all day. They won't read a manual cover to cover. They'll open it in the middle of a job, with a customer waiting, to find out how to do one thing or why the screen just said no. **user-manual** writes the manual for that moment:

1. **ask** which languages, and whether the manual gets a web edition as well as the PDF,
2. **learn** the app from its code: the routes, the roles, every label and message the staff can see,
3. **list the jobs** of the staff's day, in their words, and check the list with the owner,
4. **set up a demo world**, one made-up business with made-up data, and run the app on it,
5. **write** one page per job: numbered steps of one action each, what the screen shows after each, help where a mistake happens,
6. **capture** every picture and clip from the running app by script, so the manual rebuilds when the app changes,
7. **typeset** a tagged PDF in the client's own colours, and a web edition for phones where the clips play,
8. **review** every page at full size against ten checks, and fix anything below 9/10,
9. and **test** it with three to five real staff before it ships.

It was proven on a demo calculator built for it, in English and French, whose complete manual ships with the skill. Build it and you get the two PDFs and the web edition shown here.

## The showcase

<p>
  <img src="../../docs/user-manual/pages.webp" alt="Two spreads from the demo calculator's manual. In English: Add up a list of amounts and Work out a percentage, numbered steps beside a full phone screen with the key to touch ringed. In French: Réutiliser un résultat, with three frames from a clip and a QR code, and Division par zéro impossible, the app's own error as the page title." width="100%">
</p>

<sub><b>One job per page, in the staff's words.</b> The English spread has two everyday jobs, each with its result after the step. The French one is written in French, not translated line by line: a job made of three frames and a code, and a trouble page titled with the app's own message.</sub>

<p>
  <img src="../../docs/user-manual/strip.webp" alt="Left: the printed steps for reusing an earlier result, with three frames from the clip, a QR code and its address. Right: a phone playing the same clip: History opens, the sum 150 × 20 % is touched, and the screen shows 30." width="100%">
</p>

<sub><b>A GIF can't play inside a PDF.</b> So a clip prints as its key frames, numbered like the steps, with a QR code beside them. Scanned, the code opens the web edition on the same job, where the clip plays.</sub>

## What makes it different

| Idea | In practice |
| --- | --- |
| **Jobs, not screens** | Every page is a job of the staff's day, titled the way they'd say it ("Split a bill"). No welcome chapter, no tour of the menus. Troubleshooting pages are titled with the app's exact error message, because that's what the reader has in front of them. |
| **The app's own words** | `labels.mjs` checks every bold label in every language against the app's message catalogue. If the button says **Historique**, the manual says **Historique**. |
| **Plain words, checked** | `lint.mjs` holds each page to plain-language rules (sentence and step length, banned filler, titles that name a job, alt text, French spacing) and `--fix` corrects the typography. |
| **Real screens, made-up data** | Every picture comes from the running app, on one demo world where the numbers add up across pages. No real customer, staff member or order, ever. Highlights are drawn by the script on the real control, one style throughout. |
| **Rebuilt, never pasted** | `shots.json` scripts every picture and clip: where to go, what to tap, what to mark. When the app changes, one command retakes them all, and a picture whose button is gone stops the build instead of going stale. |
| **The client's book** | Their colours, fonts and logo, their app on the cover, a page size that suits where the staff work. A tagged PDF that a screen reader can follow, every picture with alt text in the book's language. |
| **Tested with people** | The review is ten checks scored on the contact sheet, six of them must-pass. Then the owner gets a test kit to watch three to five staff do real jobs with the manual. |

## How it works

```mermaid
flowchart TD
  Q["1. Two questions: languages, web edition"] --> L["2. Learn the app from its code"]
  L --> J["3. The staff's jobs, confirmed by the owner"]
  J --> D["4. A demo world, the app running on it"]
  D --> W["5. Write a page per job and language"]
  W --> C["6. Script every picture and clip"]
  C --> B["7. Build: checks, pictures, clips, PDF, web edition"]
  B --> R{"8. Contact sheet, scored"}
  R -- "below 9/10" --> W
  R -- "ships" --> T["9. Test with real staff"]
  T --> S["10. Pull request to the app's repository"]
```

[`SKILL.md`](SKILL.md) is the map; [`references/`](references) holds the detail: learning the app, finding the jobs, writing in English and French, the demo world, capture, design, the build and the review.

## Install

**Any agent that reads Agent Skills** (Claude Code, Codex, Cursor, Gemini CLI and others), with the [`skills` CLI](https://github.com/vercel-labs/skills):

```bash
npx skills add vvhybe/tebzira --skill user-manual
```

<details>
<summary><b>Claude Code plugin</b></summary>

```
/plugin marketplace add vvhybe/tebzira
/plugin install user-manual@tebzira
```

</details>

<details>
<summary><b>From a clone, linked so <code>git pull</code> updates it</b></summary>

```bash
git clone https://github.com/vvhybe/tebzira.git ~/src/tebzira
ln -s ~/src/tebzira/skills/user-manual ~/.claude/skills/user-manual
```

</details>

The scripts need Python 3.10+ and Node 18+. `bash scripts/setup.sh` installs WeasyPrint, Playwright and the rest into `~/.cache/user-manual/`, and nowhere else. Clips need ffmpeg; gifski (finer GIFs) and veraPDF (a PDF/UA check) are optional.

## Use it

```text
Write a user manual for our app's staff, in French, as a PDF.
```

```text
The cashiers keep asking how to refund an order. Make them a manual for the till app, with a web version they can open on their phones.
```

```text
The app changed last sprint. Update the manual's screenshots and anything the new screens broke.
```

## The tools

**`build.sh`** runs the whole build in nine stages and stops at the first that fails, naming it: setup, manifests, writing, labels, pictures, clips, the book, the accessibility check, and the contact sheets to look at.

**`lint.mjs`** and **`labels.mjs`** catch what a reviewer would, before anyone has to:

```text
$ node scripts/lint.mjs docs/manual/manual.json
error en/split.md:6 banned-word: "Simply": delete it: the step reads the same without it
error en/split.md:6 sentence-length: 26 words in one sentence; keep it to 20 or fewer
2 errors, 0 warnings

$ node scripts/labels.mjs docs/manual/manual.json
en/split.md: "Share" is not a label in the app
Quote the app exactly, or add the text to "terms" in manual.json when it is not a label.
```

**`capture.mjs`** drives the app with Playwright: a fixed clock and time zone, the phone's size, every action from `shots.json`, the highlight drawn on the control's real position. A clip can set its scene off camera, so it records only the job. **`build.py`** turns the pages into the PDF and the web edition, and **`contact_sheet.py`** puts every page on one image for the review.

## What's in the box

```text
user-manual/
├── SKILL.md                  the map: ground rules, the two questions, eleven stages, scripts
├── references/
│   ├── learn-the-app.md      reading routes, roles and the message catalogue
│   ├── jobs.md               finding the staff's jobs and naming them
│   ├── writing.md            the page, the step, plain words in English and French
│   ├── demo-world.md         one made-up business, consistent across every page
│   ├── capture.md            shots.json, highlights, clips, masks
│   ├── design.md             the client's colours and type, page size, the cover
│   ├── build.md              the build, the PDF, the web edition, shipping
│   └── review.md             the ten checks, scoring, and the staff test kit
├── scripts/                  build, manifest, lint, labels, capture, encode, contact sheet, setup
├── assets/                   the book's stylesheet and fonts, templates, the demo calculator and its manual
└── evals/                    prompts and expectations for testing the skill
```

## Standing on shoulders

- John Carroll's minimalism, and [Diátaxis](https://diataxis.fr/how-to-guides/) on how-to guides: start with real work, let people act, help them recover.
- Plain language as [ISO 24495-1](https://www.iso.org/standard/78907.html), [GOV.UK](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/) and [Canada.ca](https://conception.canada.ca/guide-redaction) write it, and IEC/IEEE 82079-1 on information for use.
- The style guides of [Microsoft](https://learn.microsoft.com/en-us/style-guide/procedures-instructions/writing-step-by-step-instructions), [GitLab](https://docs.gitlab.com/development/documentation/topic_types/task/), [GitHub](https://docs.github.com/en/contributing/writing-for-github-docs/creating-screenshots) and [Google](https://developers.google.com/style/images), for steps and screenshots.
- [Playwright](https://playwright.dev), [WeasyPrint](https://doc.courtbouillon.org/weasyprint/stable/), [markdown-it-py](https://github.com/executablebooks/markdown-it-py) and [segno](https://github.com/heuer/segno), which do the heavy lifting.

## Contributing

Shipped a manual with it? A [field report](https://github.com/vvhybe/tebzira/issues/new?template=field-report.yml) helps most: what the staff test showed that the review didn't. See [CONTRIBUTING.md](../../CONTRIBUTING.md).

## License

[MIT](../../LICENSE) © [vvhybe](https://github.com/vvhybe).

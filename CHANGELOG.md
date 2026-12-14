# Changelog

All notable changes to the skills in this repository. Versions follow [Semantic Versioning](https://semver.org/) per skill.

## Unreleased

### Breaking

- **site-upgrade is now site-of-the-day (3.0.0).** It makes sites from scratch as well as upgrading them, aims at a site worthy of a day on Awwwards, and calls companion skills at their phase. Reinstall it: `/plugin uninstall site-upgrade@tebzira`, then `/plugin install site-of-the-day@tebzira`; with a linked clone, link `skills/site-of-the-day` instead of `skills/site-upgrade`. The scanner's new exception markers are `site-of-the-day-allow` and `.site-of-the-day-allow`; the old ones keep working.

### Added

- **user-manual 1.0.0**, the fifth recipe: the user manual a client's staff need for an app built for them. It asks two questions first (which languages; a web edition or the PDF only), learns the app from its code, lists the staff's jobs in their words for the owner to confirm, and writes one page per job and language with numbered steps, the screen's result after each, and help where a mistake happens. `capture.mjs` takes every picture and clip from the running app with Playwright 1.65 on a made-up demo world, with a fixed clock, highlights drawn on the real control, and clips that set their scene off camera. `lint.mjs` and `labels.mjs` check the plain-language rules and every bold label against the app's message catalogue. `build.py` typesets a tagged PDF in the client's colours (phone screens beside their steps, key caps for signs, clips printed as frame strips with a QR code) and a phone-first web edition where the clips play. A ten-check review with six must-pass checks, a staff test kit, English and French writing rules, a demo calculator in both languages with its complete manual, tests and evals. The build keeps to size budgets (a book up to 10 MB, a clip's GIF up to 2 MB and its MP4 up to 1 MB), and a CI job installs the skill's tools and runs its PDF and capture tests.
- **site-of-the-day**, from a developer's portfolio rebuilt as rooms (the work as an investigation, the photographs as a street, the biography as a read): `experience-mode.md` for portfolios, galleries and biographies (rooms each with a device of their own, the work as a world, a photo gallery you steal from, a biography read beside a name that rewrites itself, hand-offs between rooms, writing in the owner's voice, privacy on a personal site); `companions.md`, the specialist skills it calls at each phase and what to refuse from them; ground rule 12, same craft, never the same device; owner-feedback rows ("I'm just a copy, a Frankenstein", "that floating style only works for pictures", "it's called the work for a reason", "something that brings dimensions"), working habits and approvals; gotchas from social cards, static exports, layout measurement, image scripts, tests and zsh; verification of geometry without a browser, sharpness, stillness and no-script pages, and confirming a deploy after merge; delivery notes on noreply commits and PRs that carry another; two evals; a case study.
- **apple-icon-composer 1.0.0**, the fourth recipe: Liquid Glass app icons for iOS, iPadOS, macOS and watchOS 26 and 27 from any machine. The agent plans the icon as flat layers in up to four glass groups and writes the `.icon` bundle Icon Composer would save; `check-icon.mjs` reads it the way the app does (it accepts all 454 Apple-saved files in a public sample of 503). `render-icon.yml` renders every appearance in both looks with Apple's own `ictool` on GitHub's `xcode-27` runner and compiles the bundle with `actool`. `preview.mjs` and `sheet.mjs` lay out the flat preview and the contact sheet, and `web-icons.mjs` cuts a web app's touch, manifest, maskable and favicon icons from the renders, never resized. Zero-dependency Node scripts, tests and evals.
- **dashboard-upgrade 2.0.0**, the third recipe: upgrades a dashboard or back office built for one operator into a reliable, premium tool. Reliability first (money and action bugs with tests, a hotfix PR when production is broken), shared foundations (a form sheet that never loses input, one data table, coded errors the operator can report), screens shaped around the operator's day, one signature moment, and verification in a real browser and against a local database. Version 1 was a private skill; 2.0 names its public reference implementation ([jnaninyoga/dashboard](https://github.com/jnaninyoga/dashboard)), adds the 9/10 rule, a feedback decoder, evals and a README.

### Fixed

- **user-manual 1.0.2**: the web edition squashed every full phone screenshot. A rule meant for the PDF capped a tall picture's height at 100 mm in both editions, while the web edition sets each picture's width, so a screenshot shown 242 px wide but capped near 378 px high lost a third of its height. The cap now lives only in the print edition's page style, and a test keeps any height cap on a picture out of the web edition.
- **user-manual 1.0.1**: a skill installed through a link (`~/.claude/skills/user-manual` pointing at a clone) ran none of its checks. Each script compared the path it was called by with the path Node had resolved, so `lint.mjs`, `labels.mjs`, `manifest.mjs`, `capture.mjs` and `encode.mjs` exited 0 having checked nothing, and `build.sh` reported a build that never looked at the pages. The scripts now resolve the link before comparing, `build.sh` finds its folder with `pwd -P`, and a test runs every script through a link.

### Changed

- **site-of-the-day 3.1.0**, from a review of its own output. Three agents ran phases 1 and 2 on three made-up clients (a customs-clearance app, a bilingual pediatric dental practice, a game composer's portfolio) and a fourth read the skill cold. Each run fit its client, but type, grid, motion values and loudness came from the agent's habits, not from the skill: all three used the same entrance curve, two the same grid, one took its idea straight from the logo, every 404 was a game, and every contract ran twice its word budget. Direction now sets a register (energy, density, boldness, play) before the idea; finds the idea among three candidates, at most one from the name or logo, through a new visitor test; chooses type by procedure (rule out the references' and competitors' faces, shortlist three, set real words, check the licence), as the portfolio changed its face; sets the grid from the content's frames and a one-line motion character from how the brand's real thing moves; and counts signatures, the live thing, the 404 and section devices once. Discovery studies the category when there is no site yet, and lists the brand's verb and voice, what it would never be, a person's own rows and the visitor's jobs. A second round on the same clients closed what the first left open: what each register level allows, a fallback when no competitor is named or no font can be rendered, a face found in product code, brands whose colors all carry meanings, a brand with no logo, feedback outside the motion line, and a stack for a site with no repo. Also: right to left and Arabic, contact without a form, a player for work that plays, one sound rule (no sound the visitor didn't start), the recipes marked as one brand's devices, the photo audit on every site, a register check and cap in the critique, a second agent's score, ground rule 13, a fuller contract, DESIGN.md drafted in phase 2 as the build spec, and three evals.
- **site-of-the-day 3.1.0**, inspiration first: before the audit, the agent searches Awwwards for award sites in the client's business and in its nearest neighbours (for a yoga studio, fitness and beauty), reads eight to twelve of them on the same axes (register, faces, palette, layout, motion, signature) on a new board template, refuses any device three of them share, rules out their faces and names the sites the build has to beat; the critique holds the page against the board. A toolkit lists the galleries, type sources, motion and 3D materials, mockup and film tools, and UI libraries that hold up, with what each costs and when to reach for it; a paid one is the owner's call. Libraries supply behaviour and the contract supplies the look: an untouched component kit and an effect collection's moments dropped in as they ship are new tells, and `pick-ui-library` joins the companions for phase 3. Ground rule 14 and one eval.
- **site-upgrade**, from a yoga studio redesign where the owner rejected a hero that scored 8.7 from screenshots: a feel gate (the owner scrolls the first screen before the rest is built); discovery starts with the brand file and the owner's other products; scroll never drives video frames, pinned scenes stay near two screens, and no generated sound; people come from real footage and logos are never redrawn; the 404's idea goes in the direction contract; new critique caps, gotchas, owner-feedback rows, a trail-map recipe and WebGL-scene recipes. A film the visitor watches now gets its own player, with a timeline built from what the film is about, instead of the browser default.
- **site-upgrade**, from the same studio after launch: phone layouts are checked at the heights real phone browsers leave; a signature the visitor can do gets its own page, a door on the home page and the 404 (a new building block); pinned scenes need a clean stop and threshold hand-overs; sound made in the browser for experiences the visitor starts; recipes for a real sky, noise to clarity, depth from the brand's geometry and a scroll sensor; one pause control for everything that moves; owner-feedback rows and approvals; and new gotchas (cropped marks, scrollbars in generated images, `@property`, non-scaling strokes and draw-ins, partial staging, Cloudflare preview aliases).
- **site-upgrade** tools: `sprite-from-video.py` cuts a walking person out of footage into a sticker sprite; `page-audit.js` reports descenders running into the next block and captions drifting off their pictures; `slop-scan` adds `scroll-scrub` and `generated-audio`.
- The collection is now **tebzira** (Marrakchi Darija for spices, and a cook's blend): the repo is `vvhybe/tebzira`, the plugin marketplace is `tebzira` (`/plugin install site-upgrade@tebzira`), and each skill is presented as a recipe. Skill names are unchanged; GitHub redirects the old URL.

### Docs

- New banners for the collection and every recipe, drawn from the vintage porcelain tea set of a Marrakchi home: banded rims with gold ribbons and flower cartouches, a rust lattice, an iron-red roundel with the eight-point star, the spices as glazes.
- Each skill has its own README (showcase, how it works, install, tools), with its media under `docs/<skill>/`. The root README presents the collection. apple-icon-composer's banner and showcase use its sample icon, the porcelain set's eight-point star, as rendered by Apple.

## dev-guide 2.0.0 (2026-11-03)

The second skill: a developer guide for any repository, written as a learning book and typeset as one. Version 1 was a private skill built on three related repositories; its instructions had been truncated and its references lost, so 2.0 reconstructs them from the guides it produced and generalizes the pipeline.

### Added

- **Publisher-grade covers.** A public-domain plate (engraving, technical or botanical plate) printed in one ink above a panel in the volume's colour, set in EB Garamond, with a series line and volume number. `find_plate.py` searches open collections and records each plate's credit; `make_cover.py` cleans old scans to the cover's paper and previews the cover in seconds. The credit prints on the back cover.
- **Series.** Sibling repositories become volumes of one series.
- **A cover image** next to the PDF, for READMEs and link previews; the Word edition opens on the same cover.
- **References** for research, writing (Diátaxis, the chapter anatomy, callouts, quizzes, diagrams), the cover, and build and verification. **Templates** for the config, home page, chapter and glossary.
- `DEV_GUIDE_OUT` to build previews without touching the repository; evals; cover regression tests.
- **Safe builds of untrusted repositories:** one parser-based enforcement pass over the finished book (tag and attribute allowlists, every fetchable URL confined to the guide, the skill's assets and the work dir, no attachments), a WeasyPrint fetcher with the same limits and no network, outputs confined to the repository, cover colours and plate paths validated, and every config or page-derived string escaped.

### Changed

- The Word edition no longer needs PrinceXML: figures rasterize with WeasyPrint and poppler.
- The Word builder is `build_docx.cjs`, so it runs inside projects whose `package.json` sets `"type": "module"`.
- The illustrated cover styles are gone, replaced by the plate and type styles.
- Montserrat's licence text now ships with the fonts.

## site-upgrade 2.0.0 (2026-11-03)

The first public release. Version 1 was a private skill distilled from one marketing-site upgrade; 2.0 folds in two more projects (a B2B company site taken through two full directions, and a help center built from scratch), every piece of owner feedback from all three, and ideas from the best open design skills.

### Added

- **Surface modes:** Persuade (product and company sites), Read (help centers, docs, changelogs) and Experience (portfolios), each with its own rules. New `read-mode.md`.
- **The idea sentence and the competitor test** in `direction.md`, with examples from shipped sites; a single "live thing" per site; palette by color theory (temperature contrast, 60/30/10, accents with one job).
- **The direction contract** template, written before code and audited in the critique.
- **The 9/10 rule** and a scored critique with caps and a written round format (`critique.md`, `assets/templates/critique-round.md`).
- **`tells.md`:** a dated registry of what reads as generated, with an explicit rule for earned exceptions that come from the brand.
- **`feedback.md`:** a decoder from what owners say ("not enough spice", "colors out of balance", "cheap replica") to what to change.
- **`three-d.md`:** when 3D earns its place, the source ladder (owner's model, procedural reconstruction, generators), the exactness gate, a headless Blender to glTF pipeline and runtime rules.
- **`slop-scan.mjs`:** a zero-dependency source scanner for tells, invented proof, genre copy, dead links, secrets and known traps, with named exceptions.
- **`page-audit.js`:** an in-browser frame check (one h1, heading length, small text, tap targets, unnamed controls, untitled sections, browser surfaces).
- **Templates:** claims ledger, direction contract, critique round, DESIGN.md, team update.
- B2B building blocks: catalog with real logos and lead prefill, problem-to-answer illustrations, honest comparison, own booking UI. Pricing presentation, changelog page, Experience mode notes.
- Media: device-frame compositing, brand-logo CDN gotchas, QR codes with a logo done properly, protecting proprietary assets.
- SEO: 2026 updates (FAQ rich results retired, real per-page lastmod, preview noindex), static exports on Cloudflare Pages, after-launch steps.
- Delivery: the before/after report, DESIGN.md at the end, repo hygiene.
- Evals, a repo validator, regression tests and CI.

### Changed

- The skill is self-contained: every recipe it needs is in its references, with original snippets, instead of pointers into a private reference repo.
- `ssr-audit.sh` also checks the canonical link and `og:image` per page.
- `ScrollTriggerRefresh.tsx` rewritten without template-specific references.

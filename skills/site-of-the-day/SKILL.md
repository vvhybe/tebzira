---
name: site-of-the-day
description: Creates or upgrades a website to Awwwards level, end to end, with taste and without a single untrue word. It audits what is true, finds an idea only this brand could own, derives the design from the brand's own material, gives each section a device of its own, builds one or two signature moments (motion, a live demo, a gallery, a biography, optional 3D), wires a contact form that delivers, ships SEO, social cards and web standards, verifies in a real browser with a scored self-critique, and lands the work as reviewable PRs. Calls the best companion skills at each phase when they are installed (design taste, motion, performance, SEO). Covers marketing and product sites, company and B2B sites, help centers and docs, and portfolios. Use when asked to build, redesign, upgrade, "spice up" or make premium a website, or to run an SEO or Open Graph pass on one. Not for app dashboards or admin tools (use dashboard-upgrade), motion-graphics films, or single-component tweaks.
license: MIT
metadata:
  version: 3.1.0
  author: vvhybe
---

# Site of the day

A method for making a site its owner is proud to show, whether you start from nothing or from one that looks assembled. The bar is a site that could win a day on Awwwards, and every word on it is true. It was distilled from real sites that shipped and that owners and their teams rated highly: a mobile app's marketing site, a B2B cloud company's site taken through two complete directions, a help center built from nothing, a yoga studio's site, and a developer's portfolio rebuilt as a set of rooms (the work as an investigation, the photographs as a street, the biography as a read). Reuse the **method, recipes and traps**. Never reuse a look: every site takes its direction from its own brand, product and audience.

## What "done" means

The site is finished when all of these hold, and not before:

- Every claim on the site traces to a source you can name: product code, legal text, the billing system, or the owner's written answer.
- It started from an inspiration board: award sites in the client's business and its nearest neighbours, read on the same axes. No section takes a device from the board or a trend it counted ([inspiration.md](references/inspiration.md)).
- The design comes from the brand's own material; its idea fails the competitor test and passes the visitor test; its register, type, grid and motion each have a reason from this brand ([direction.md](references/direction.md)).
- The brand is exact: the name as the brand file writes it, the real logo at every size, the owner's own fonts and colors where they exist.
- One or two signature moments at the register the direction contract sets (something the visitor does, watches or stops at); everything else is disciplined. Each section's device comes from its own content: no two sections share one.
- Nothing needs motion to be seen. With reduced motion, final states show.
- It was checked in a real browser at the widths and phone heights of [verification.md](references/verification.md) § 3, in every theme, with reduced motion, on a production build.
- On a production build with a phone profile, the largest paint comes under 2.5 s, layout shift under 0.1 and interaction under 200 ms, or the report says what misses. Axe finds nothing serious, every text passes its contrast, and the keyboard reaches everything ([verification.md](references/verification.md) § 10).
- The owner has scrolled the first screen in their own browser and approved how it feels, not only how it looks ([direction.md](references/direction.md) § 12).
- Your written critique scores it a Site of the Day on the Awwwards jury's scale, placed between scored winners, or your report says plainly where it falls short ([critique.md](references/critique.md)).
- On a personal site, nothing on it helps anyone find, impersonate or defraud the owner ([experience-mode.md](references/experience-mode.md) § 7).
- It lands as PRs the team can review, with a short update they can paste.

## Ground rules

1. **Truth before design.** Every feature, number, price, availability date and piece of social proof traces to a source. The product's own onboarding and paywall copy often overpromises: check it in code. "Unknown" is a valid answer: make the slot optional and ask, never fill it with a plausible number. Remove fabricated proof. Copy you write in the owner's voice says only what the material shows or what they said, and a date nobody recorded stays out.
2. **The brand decides the look.** Derive palette, type and the signature device from the brand's own material: logo, name, product UI, videos, place. Find the brand file and the owner's other products first: they settle the exact name and logo, and often hold the best idea. A device that reads as generated ([tells.md](references/tells.md)) is allowed only when the brand's material or the owner puts it there, and the direction contract names it.
3. **The product is the hero.** Real UI and real artifacts beat icons, stock 3D and abstractions. A demo looks like the real thing: a real A4 invoice, a real rendered template, the real catalog. A person on the site comes from real footage or photographs, never from drawn primitives.
4. **A website, not a slide deck.** Avoid stacks of centered heading-plus-image blocks that each fade in. Compose each section from its content and what the visitor does there (compare, choose, try, read, look): the form follows that verb (direction.md § 6).
5. **Never hide content behind motion.** A reveal that never fires leaves a blank page. Respect `prefers-reduced-motion` by showing final states.
6. **Owner in the loop, not in the way.** Show the direction before the full build, then let them feel the first screen and first scroll before you build the rest. Do the home page first and widen to the other pages once it is approved. Ask each open question once, with options, and keep building around it.
7. **Configuration holds values.** Environment variables carry a URL, an ID or a token, never on/off switches or hardcoded constants. Derive dependent values from them. Commit only `.env.example`.
8. **Follow the target repo.** Read its README, CONTRIBUTING, AGENTS.md and commitlint config. Use its package manager. Match its framework versions (Next 14 vs 16, Tailwind 3 vs 4, React 18 vs 19).
9. **Secrets, internals and people stay out.** Never print, commit or echo a token the owner pastes. Public commits and PRs carry no client names, private prices or unfixed security gaps. Audit every photograph before it ships, the owner's own included: whatever ties a third party to the site comes out (a client's or a carrier's name, a container or plate number, a stranger's face as the subject, someone else's document; a crowd at the client's own event is the owner's call, asked once). A maker's name on a tool can stay. On a personal site, nothing places, identifies or impersonates the owner or anyone else (experience-mode.md § 7).
10. **Never call it done below a Site of the Day's score.** Score the work from screenshots before you report it, as one Awwwards juror would and beside winners whose scores are published: 7.4 or more, the vote half the jurors gave recent winners (critique.md § 2). A low self-rating offered after "done" is the sign of skipped work.
11. **Feel outranks screenshots.** Scroll moves transforms and cameras, never video frames. Pinned scenes stay near two screens. No sound the visitor didn't start. When an owner likes the idea and rejects how it behaves, keep the idea and change the mechanism.
12. **Same craft, never the same device.** When the owner points at a finished section as the bar ("do it like that one"), they mean its level, not its mechanism. A gallery is browsed, a biography is read, a body of work is investigated: each gets a device made from its own content. A device that fits one section reads as a copy in the next. A device is how a section's content is arranged and handled, not an effect: a table set well is one. Sections differ in device and share one language (type, palette, spacing, the motion line).
13. **Taste is decided, not defaulted.** The register, the type, the grid and the motion are written in the direction contract before code, each with a reason from this brand. An agent's defaults are the same on every brief, which is why sites built on them look alike: a value with no reason is one of them.
14. **Inspiration first.** Once you know the client, and before the audit, search Awwwards for sites in its business, then in its nearest neighbours (for yoga: fitness and beauty), and read each one on the same axes. The board sets the bar and names what to refuse, the trends and each site's own signature; it never supplies a device. Every later choice is made knowing it. A new site, a redesign, a new surface or a new direction starts here; a job that changes no design (an SEO pass, an owner's correction, new content for a finished room) starts at its own phase.

## First, pick the mode

What the visitor came to do decides how far the design may go. One project can hold several surfaces in different modes; give each its own.

| Mode | Surfaces | The visitor | What leads | Read in phase 3 |
| --- | --- | --- | --- | --- |
| **Persuade** | product, marketing, company, campaign, pricing | decides and acts | the product proving itself; a real action on the first screen | [building-blocks.md](references/building-blocks.md) |
| **Read** | help center, docs, changelog, blog | understands something | the reader's question; the brand owns the frame, never the reading column | [read-mode.md](references/read-mode.md) |
| **Experience** | portfolio, showcase, gallery, biography | explores the work and the person | the work itself, from the first viewport; each room its own device | [experience-mode.md](references/experience-mode.md) |

A product's marketing site is Persuade even though it shows the app. Its help center is Read even when it is beautiful.

## Workflow

Work through the phases in order. Read each reference when you reach its phase, not before; a pointer from the file you are reading is a reason to read that section now.

| Phase | Do | Read |
| --- | --- | --- |
| First. Inspiration | Name the client's business and its two or three nearest neighbours, search Awwwards for each, read 8 to 12 live sites on the same axes, count the trends and each site's own signature | [inspiration.md](references/inspiration.md) |
| 0. Kickoff | Branch off the default branch, start the dev server (note the real port), capture the "before" set for the report when there is a site already. With no repo yet, work in a scratchpad folder until the feel gate passes | [verification.md](references/verification.md) § 1 |
| 1. Discovery | Audit the site (with none, the board is the study), find the truth sources, write the claims ledger, the subject inventory and the visitor's jobs, collect brand material, report findings | [discovery.md](references/discovery.md) |
| 2. Direction | Set the register, find the idea among three candidates, set palette, type (from rendered specimens), composition and the motion line, pick the signature moments, write the direction contract and a first DESIGN.md, show it and go on to the gate unless the owner redirects | [direction.md](references/direction.md), [tells.md](references/tells.md), [toolkit.md](references/toolkit.md) § 3 |
| 2b. Feel gate | Build only the first screen and first scroll on the real stack; the owner opens it and scrolls it; change the mechanism, not the idea | [direction.md](references/direction.md) § 12 |
| 3. Build it still | Tokens, the hero, each act with real content, the inner pages. Motion off in your head | [building-blocks.md](references/building-blocks.md) (the blocks the contract names), [media.md](references/media.md), [read-mode.md](references/read-mode.md), [experience-mode.md](references/experience-mode.md), [toolkit.md](references/toolkit.md) § 6 |
| 4. Motion and signature | One choreographed intro, state-driven moments, the signature. 3D only when it earns its place | [motion.md](references/motion.md), [three-d.md](references/three-d.md), [toolkit.md](references/toolkit.md) § 4 and 5 |
| 5. Contact and conversion | Shared validation, the form, an edge route, a designed notification email, booking or lead prefill | [contact-email.md](references/contact-email.md) |
| 6. SEO and standards | Server rendering, metadata, social cards, structured data, crawler files, headers. Its own stacked PR | [seo-standards.md](references/seo-standards.md) |
| 7. Verify and critique | Browser loops at every width and theme, the scripted checks, a production build, then the scored critique, up to three rounds | [verification.md](references/verification.md), [critique.md](references/critique.md) |
| 8. Ship | Commits, PRs, the team update, the before/after report, DESIGN.md, memory notes | [delivery.md](references/delivery.md) |

Check [gotchas.md](references/gotchas.md) whenever something behaves oddly. Read [feedback.md](references/feedback.md) whenever the owner reacts: it turns what owners say ("not enough spice", "colors out of balance", "cheap replica") into what to change.

## Companion skills

This skill runs the whole job and calls specialists for range. At each phase, if one of these is installed and the phase has its job, invoke it with the Skill tool and bring back what it gives; if none is, the references here cover the phase. Companions widen the options, and this skill's gates stay in charge: the claims ledger, the direction contract, the feel gate and the scored critique. No companion's default palette, face or layout overrides the brand. Read [companions.md](references/companions.md) for what to take from each and what to refuse.

| Phase | Companions, if installed |
| --- | --- |
| 1 Discovery, 2 Direction | `superpowers:brainstorming` (the owner's intent), `frontend-design`, `impeccable`, `taste-skill`, `ui-ux-pro-max` (range and critique) |
| 3 Build it still | `pick-ui-library` (which library for a dialog, a drawer, a toast, a command menu, a changing number) |
| 4 Motion and signature | `motionmaxxing` (a film, a reel, an intro sting) |
| 6 SEO and standards | `seo-audit`, `seo-page`, `seo-images`, `seo-geo` (claude-seo) |
| 7 Verify | `web-perf` or `performance-optimization`, `browser-testing-with-devtools`, `superpowers:verification-before-completion` |
| 8 Ship | `commit-commands`, `/ship` when the owner types it |

**Stack.** The recipes shipped on Next.js, React, Tailwind and GSAP, hosted on Cloudflare Pages, and the snippets show that stack. The method, the checks and most scripts don't depend on it: on Astro, SvelteKit, Nuxt or plain HTML, keep the rule and translate the recipe to the target's own framework and versions. With no repo yet, pick the lightest stack that carries the signature and say why in the contract: this one is a default to justify, not a given.

**Tools.** [toolkit.md](references/toolkit.md) lists the galleries, type sources, motion and 3D materials, mockup and film tools, and UI libraries that hold up, with what each costs. Its galleries and type sources serve the inspiration board and the type step; anything that makes something (a material, a component, a mockup, a film) waits until the direction contract names what it builds. A paid one is the owner's call.

## Scripts

Run from the target repo's root. `<skill>` is this skill's folder.

- `node <skill>/scripts/slop-scan.mjs [dir] [--json] [--strict] [--allow <rules>] [--list-rules]`: scans source for generated-site tells, invented proof, genre copy, dead links, secrets and known traps. Exits 1 on errors (or on warnings with `--strict`). Name an earned exception with a `site-of-the-day-allow: <rule> <reason>` comment (it covers the lines below it up to the next blank line) or a `.site-of-the-day-allow` file at the repo root. Node 18+, no dependencies.
- `<skill>/scripts/ssr-audit.sh <base-url> [path]...`: per page (every sitemap page when no paths are given): status, `<h1>` count, JSON-LD blocks, canonical, social image, client-rendering bailouts and the title; then security headers and crawler files. Exits 1 when a page fails. Run it against a production server.
- `<skill>/scripts/video-prep.sh <source> <out-dir> [name] [poster-second]`: prints scene cuts as chapter candidates and writes silent web encodes with keyframes at each cut, a poster and a square preview clip. Falls back to the `imageio_ffmpeg` binary.
- `<skill>/scripts/sprite-from-video.py <video> <start> <seconds> <out.webp> --model <file>`: cuts a walking person out of footage with a local segmentation model, finds where the stride loops, and writes a sticker sprite sheet and a preview (media.md § 10). Needs Python with numpy, Pillow and onnxruntime.
- `<skill>/scripts/playwright/*.js`: for the Playwright MCP `browser_run_code_unsafe` tool. The MCP reads only files inside the workspace, so copy them first (`mkdir -p .playwright-mcp && cp <skill>/scripts/playwright/*.js .playwright-mcp/`) and pass `filename: ".playwright-mcp/<name>.js"`. Keep `.playwright-mcp/` out of git. Each file is an `async (page) => {}` expression: outside the MCP, run it from a plain Playwright script with `await eval(source)(page)`.
  - `reveal-scroll.js` scrolls so every reveal fires before a screenshot and lists text still hidden afterwards.
  - `page-audit.js` measures the frame: one `<h1>`, headings over two lines, small text, small tap targets, unnamed controls, images without `alt`, untitled sections, unthemed browser surfaces, display-type descenders running into the next block, and captions floating off their pictures.
  - `overflow.js` finds what causes horizontal scroll from 320 to 1440 px and names the outermost culprits.
  - `board-read.js` reads an inspiration-board site the same way every time: the faces it loads (by file), the motion libraries on the page, the curves its CSS declares, its ground and text colours by area, and its height in screens.
  - `console-scan.js` visits every sitemap URL and reports console errors, page errors, failed requests, 4xx/5xx and CSP violations.

## Assets and templates

Copy into the target repo or the scratchpad and adapt:

- `assets/render-email.ts`: renders React Email templates to HTML without `react-dom/server`, for edge routes.
- `assets/JsonLd.tsx`: a JSON-LD script tag that is safe to embed.
- `assets/ScrollTriggerRefresh.tsx`: re-measures GSAP scroll triggers whenever the page height changes.
- `assets/templates/inspiration-board.md`: one row per site on the same axes, then the trends to refuse, the faces taken and the bar (first step).
- `assets/templates/claims-ledger.md`: shipped, not shipped, unknown and numbers, each with a source (phase 1).
- `assets/templates/direction-contract.md`: the register, the idea and the two that lost, type, grid and motion with their reasons, the first viewport, the signatures and the brand exceptions (phase 2).
- `assets/templates/critique-round.md`: the scored critique, one block per round (phase 7).
- `assets/templates/DESIGN.md`: the design system. Drafted in phase 2 as the build spec (tokens, type scale, grid, motion line), brought up to date in phase 8 so later agents stay on brand.
- `assets/templates/team-update.md`: the copy-paste update for the team chat (phase 8).

## Owner checkpoints

Confirm these before publishing anything that depends on them. Ask once with options; don't stall the build:

- the brand file: the exact written name, the logo source, the fonts, and the owner's other products
- the inspiration board, the nearest competitors and any site the owner points to as a reference: their faces and devices are ruled out, not borrowed
- any paid tool or asset, with its price and licence, before you use it
- launch status and store availability, from the live store listing rather than env flags
- prices and plans, and their source
- a professional code (medicine, law, finance) that limits what the site may say or show
- for a second language, which form the audience reads (for Arabic: Modern Standard or Darija), and who checks the translation
- figures nobody can source yet (uptime, data centers, customer counts): leave them out until someone signs them off
- the contact inbox, and an inbox the owner can read for tests
- items not released yet in any list, catalog or carousel
- legal identity, address and phone, identical everywhere they appear
- any third party that would receive visitor data (analytics, embeds, fonts, email), and the privacy policy lines it needs
- the source files for any mascot, 3D model or video before you rebuild one
- every production step: domains, DNS, deploy settings, migrations. The owner runs or approves them
- on a personal site: what must never show (home, school, hometown, faces, signatures, ID numbers), which people the owner names and where, and which past names may be linked to the current one

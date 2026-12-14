# Phase 1: Discovery

Goal: know what the company or product really is before designing anything. End the phase with a short findings report to the owner (problems, opportunities, truth gaps, the direction you propose), then continue unless they redirect.

## Contents

1. Audit the current site
2. Find the truth sources
3. Write the claims ledger
4. Build the subject inventory
5. Collect brand material
6. Report

## 1. Audit the current site

**No site yet?** Skip the audit and study the category instead. Take three to five sites: the nearest competitors and any the owner points to. For each, note its face, its palette and its signature device. A device three of them share is this year's trend, so refuse it: one portfolio's study found three of five references showing work on curved 3D screens, and stayed off them. Their faces go on the ruled-out list of the type step (direction.md § 5), and the nearest competitor's name goes into the competitor test (direction.md § 2). When the owner names none, search as a customer would (the job and the city, in their language) and take the first real businesses. With no network, write the category's habits from memory, mark them unchecked, and ask the owner for two names.

With a site:

- Start the dev server and note the actual port (`pnpm dev`, `yarn dev`, `npm run dev`). If 3000 is taken, Next picks 3001; the owner often has their own server running, so leave it alone.
- Capture the **before** set as verification.md § 1 describes (reveal-scroll first: template reveals leave content invisible until scrolled).
- Run `scripts/playwright/overflow.js` and `scripts/playwright/page-audit.js` on each page. Fanned or rotated cards in fixed-width boxes are the usual cause of horizontal scroll on phones.
- Run `node <skill>/scripts/slop-scan.mjs src` for a baseline of tells, dead links and invented proof.
- Build for production and run `scripts/ssr-audit.sh` against the production server. Template layouts often wrap everything in `<Suspense>` around `useSearchParams()`, so every page ships "Loading..." HTML (see gotchas.md).
- List what is wrong:
  - dead links left over from the template (`/features-01`, `href="#"`)
  - placeholder or fabricated social proof ("Join thousands…", fake ratings, a logo wall, "#1 private cloud")
  - free trials, newsletters and plans that don't exist
  - forms that post nowhere
  - stock gradients, 3D blobs, icon-card grids
  - the old accent color: check whether it came from the brand or from the template it was built on. A template's yellow is not a brand color.
  - unused template pages, components and images

## 2. Find the truth sources

Ask the owner where these live if they aren't obvious.

- **The brand file and the owner's other products.** Do this first. Ask where the brand file is and which other repos or products exist (an app, a dashboard, an admin, a login screen), then read them for:
  - **The exact written name,** casing included. A caption, a domain or a map listing is a weak source: on a yoga studio site the agent took a shortened name from a video caption, and the owner had to correct it after the build. Never split a brand name, translate it or explain what it means unless the owner wrote that.
  - **The logo source** and its layers, at the highest resolution there is.
  - **Fonts and palette** as they exist in code, often with a comment saying where they came from.
  - **Art already built:** login screens, error pages, illustrations. That studio's admin login was a dawn scene over the local mountains, and it became the site's hero. The owner's taste is already built somewhere.
- **Product source code.** Launch a read-only exploration agent in the background with a concrete brief and a word limit, asking for file paths with every answer:
  - stack and platforms; what the product does (for an app: the document types and what converts into what)
  - customization options and the brand palette and fonts
  - calculations, limits and counts, with the data file each count comes from
  - sharing and export; data model entities; payments and status tracking
  - monetization tiers and what is gated
  - languages, offline support and sign-in
  - reusable visual assets with paths and dimensions; distinctive delights
  - and, explicitly: **what is unfinished, behind a flag or unreachable, and where the product's own copy overpromises**
- **Release history.** Git tags, the CHANGELOG and milestones give a truthful changelog page. Check the live store listing for versions and dates (for the App Store: `https://itunes.apple.com/lookup?id=<id>`).
- **Legal documents** (privacy policy, terms): legal entity, address, emails, data practices, retention, subscription, refund and cancellation rules. They are the authority for FAQ answers. Note where they conflict with what the product does; flag it, don't paper over it.
- **Pricing** comes from the billing system at build time (RevenueCat, Stripe, Paddle), never typed into the page. Quote the base price the owner sets, not one storefront's localized price, and say that the store shows the visitor's own price.
- **Name, address and phone.** A public business profile (Google Business Profile) is usually the authority. Keep them identical in the contact data, the JSON-LD and the profile.
- **Launch status and availability.** Confirm with the owner and the live listing, not with env flags. A store button for a store that isn't live is greyed out as "Coming soon".
- **No product code?** A services company, a studio or a shop has no repo to read. Then the truth sources are the owner's written answers, contracts and brochures, the legal documents, the public business profile, real invoices or menus, and photographs of the real place and work. The fact-check form (§ 3) becomes the main tool rather than the fallback.
- **Proprietary assets** (templates, designs, datasets): find out what may be published and at what size before you put any of it on a public site (media.md § Protecting proprietary assets).
- **Art by someone other than the owner** (a printmaker's posters, an illustrator's characters) carries the site only with that artist's permission and credit. Ask before the idea rests on it.

## 3. Write the claims ledger

Copy `assets/templates/claims-ledger.md` into the scratchpad and fill it as you read. Four lists:

- **Shipped**: what you may market, each with its source file or document.
- **Not shipped**: never market. Features behind flags; screens nothing links to; buttons that only toast "coming soon"; roadmap items; the paywall's promises the code doesn't keep. On a new site, add the claims the category tempts you to make (a speed, a count, a guarantee) that no source gives you.
- **Unknown**: claims the old site made that nobody can source (SLA, uptime, data-center count, customer numbers). Take them off the site. Build their components so the figure is optional and can return later without a redesign.
- **Numbers**: each figure with the file it comes from. Import counts from data ("17 systems" is `systems.length`), never type them.

When the owner doesn't know the answers, someone else in the company does. Build them a **fact-check form**: one question per claim, with the current wording, a few answer options and a free-text field, plus a sign-off. A shared doc or a small form page works; collect the answers before publishing those claims. Save durable facts to memory: what's shipped, what isn't, launch status, and decisions such as "paid only, never say free".

## 4. Build the subject inventory

List eight to twelve things that belong to this company and no competitor. The idea for the design comes from this list (direction.md § 2), and so do the picture searches and the copy. Start with what the customer touches, and reach the name and the logo last: they are where every agent looks first.

- **The output.** What the product produces, as a real artifact: an A4 invoice, a rendered PDF template, a deployed subdomain address.
- **The ritual.** A sequence the visitor can walk through: an onboarding countdown, a provisioning flow, the steps from quote to paid.
- **The place.** City, street, light, materials, the time zone the team works in.
- **The customers' pain in their words.** Servers, patches, backups; chasing invoices on a phone.
- **The verb.** What the real thing does, physically: a stamp slams, a breath rises and falls, a teacher walks a trail. It sets how the site moves (direction.md § 7).
- **The numbers** from the ledger.
- **The constraint** it lives with: by appointment only, one batch a month, a single platform at launch.
- **The printed things of its world:** a receipt, a ticket, a stamp, a mission patch.
- **The art they already made:** login and error screens, illustrations and mascots in their other products.
- **The voice.** How the business already speaks: the owner's messages, its signs, its captions.
- **What it would never be,** in the owner's words ("the terminal style is outdated").
- **The name,** as the owner explains it. Only a meaning the owner wrote down, never one you worked out (§ 2).
- **The logo's shape,** as geometry first: a curve, an angle, a proportion. A character only when the logo already is a figure, like a cloud company's astronaut that became its mascot.

**For a person** (Experience mode), the rows become the work itself, the tools, the habit before working (a notebook, a sketch, a ritual), the hand (handwriting and drawings, never a real signature), the names they have gone by, the places they may show, and their own lines.

**Then list the visitor's jobs:** the three things visitors most often come to do or find, in their words, from the owner, the inbox or the business profile's questions. Each is one action from the first screen on a phone, and the page's order follows them and their proof. When the action is a call or a message, plan no form (contact-email.md, top).

## 5. Collect brand material

- **Videos.** Run `scripts/video-prep.sh`. Study the contact sheet for palette, typography (an italic serif accent word in a product reel can become the site's accent face), story structure and scene cuts.
- **Brand colors.** Sample frames and logos with PIL (`Image.getpixel` at a few points per frame); name 4 to 6 candidates.
- **Rendered product artifacts.** Real exports, real templates, mockups. These usually make the strongest pictures on the site.
- **App screenshots.** When a release brings a new set of captures, map each file to its screen name by downscaled pixel difference against an already-named set instead of guessing; a difference of 0 to 1 is the match.
- **Logo layers.** Foreground and background PNGs make a proper maskable icon; an SVG logo serves BIMI and favicons.
- **No logo?** Set the name in the site's face as the wordmark and make the icon from it. Propose a mark only if the owner asks; never invent one.
- **3D and character sources.** Before building a mascot or a 3D object, ask whether the owner has a source model (`.blend`, `.glb`, `.fbx`). Owners reject approximations of their own brand (three-d.md).
- **Inspiration the owner names.** Study what those sites do well (an illustration language, a frame system, density, tone), not their look. Write down what transfers.

## 6. Report

Before the big build, tell the owner in a few lines:

- what's broken on the site now
- what's inaccurate, and what you will remove until it is sourced
- which assets you found, and which you still need
- your proposed direction, in one or two sentences and a rough sketch of the home page's acts
- on a new site, what the category does that you will refuse

Then proceed unless they redirect. Questions that block nothing ride along with options; they don't stop the build.

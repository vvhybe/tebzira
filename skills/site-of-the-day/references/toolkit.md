# Toolkit: sources and tools that hold up

What to reach for, by job, when a premium result needs more than code. Each entry says what it does and what it costs, as its own page said on 2026-12-14; check again before you rely on a price or a limit.

## Contents

1. The rules
2. Inspiration
3. Type
4. Motion, 3D and materials
5. Mockups and launch films
6. Components and UI libraries
7. This skill's own scripts

## 1. The rules

- **A tool serves the idea; it never supplies it.** Reach for a tool once the direction contract names the device it builds. A gallery's look, a kit's layout or a template's motion is someone else's device (tells.md § Borrowed devices).
- **Free first. A paid tool is the owner's call:** name it, its price and what it buys, and ask once, with a no-tool fallback (feedback.md § 2).
- **Every output's licence is checked before it ships,** and credited where the tool asks. A subscription's licence may end with the subscription.
- **Real screens only.** Mockups and launch films show the product's real UI and real output, never a fake interface.
- **Say what you used.** The report names each tool and what it made.

## 2. Inspiration

The procedure is in inspiration.md; these are its sources.

| Source | What it gives | Cost |
| --- | --- | --- |
| [Awwwards](https://www.awwwards.com) | Juried sites of the day, honorable mentions and developer awards; search by keyword (`/inspiration_search/<keyword>/`); each site's palette and technologies; single elements (404s, pricing, loaders) | Free to browse |
| [recent.design](https://recent.design) | A feed across web, interface, branding, motion, illustration and print, with sections for launch videos, websites, social images, app screenshots and app icons. `godly.website` now redirects here | Free to browse |
| [Siteinspire](https://www.siteinspire.com) | A curated showcase of websites | Free to browse |
| [Minimal Gallery](https://minimal.gallery) | Curated website inspiration since 2013, for restraint | Free to browse |
| [CSS Design Awards](https://www.cssdesignawards.com) | A daily website of the day | Free to browse |
| [The FWA](https://thefwa.com) | Daily awards for digital work since 2000 | Free to browse |
| [Codrops Discover](https://tympanus.net/codrops/) | Over 2,000 sites collected by a front-end tutorial site | Free |
| [Mobbin](https://mobbin.com) | Real app and website screens and flows, searchable: for a live thing or a product's UI | Free tier is limited; paid plans |
| [launchvideos.gallery](https://launchvideos.gallery) | Product launch films posted on X, updated daily, to search and sort. The clips belong to their posters | Free to browse |

## 3. Type

For the type procedure (direction.md § 5): checking what a face already means, then finding a shortlist from more than one source.

| Source | Use it to | Cost |
| --- | --- | --- |
| [Fonts In Use](https://fontsinuse.com) | See where a face is already used, by typeface, topic and format: a face a competitor or a famous brand wears goes on the ruled-out list | Free |
| [Typewolf](https://www.typewolf.com) | A site of the day with its fonts named: see which faces strong sites use now | Free to browse; some paid guides |
| [Google Fonts](https://fonts.google.com) | A large library under open licences, many scripts | Free (mostly SIL OFL) |
| [Fontshare](https://www.fontshare.com) | Quality fonts, free | Free |
| [Uncut](https://uncut.wtf) | A catalogue of free typefaces, free for commercial use as its page says | Free |
| [Velvetyne](https://velvetyne.fr) | A libre type foundry with faces no kit carries | Free, open licences |
| [Collletttivo](https://www.collletttivo.it) | An open-source type foundry and network | Free, open source |
| [29LT](https://www.29lt.com) | A commercial foundry for Arabic and other scripts beside Latin, when a free face can't carry both | Paid |

## 4. Motion, 3D and materials

| Source | Use it for | Cost |
| --- | --- | --- |
| [GSAP showcase](https://gsap.com/showcase/) | Sites built with the motion library the recipes use: study the timing, never the device | Free |
| [Codrops](https://tympanus.net/codrops/) | Tutorials and demos with code, for a technique the contract already named | Free |
| [holo.spot](https://www.holo.spot) | Holographic foil on 3D objects (a card, a sticker, a cloth), with colours worked out from how real foil splits light. Tune a look on the site, copy its settings, and render it with the open-source `holospot` kit in an existing three.js scene (WebGL 2). Heavy: the lowest quality on phones | Kit open source |
| [HorizonX](https://horizonx.so) | A library of textures, shaders, mockups (MP4 too), 3D environments, cursors and UI kits, as Figma or code. Take materials from it, never a kit's layout: a kit's page reads as assembled | Paid: from $24.99 a month, monthly download caps; commercial licence while subscribed |

## 5. Mockups and launch films

For a film the visitor watches, call the `motionmaxxing` companion first (companions.md); these make the pieces.

| Tool | What goes in, what comes out | Cost |
| --- | --- | --- |
| [Free Mockup Video](https://www.freemockup.video/app/) | A free 3D mockup video editor in the browser: the product's real screens on a device, exported as a video | Free |
| [Bloop](https://bloop.wtf) | Motion and promo videos in the browser: shapes, text, 3D and a keyframed camera; templates for your own images and video; a camera mode that turns a screenshot or a screen recording into a 3D device promo. Russian by default, English at `/en/` | Pricing not stated |
| [Image to Paper](https://imagetopaper.com) | A PNG, JPG or WebP in, its background removed, out as an MP4 of the image unfolding on paper over a green screen, to key in a video editor | Free, no sign-up |

## 6. Components and UI libraries

For phase 3. A library supplies behaviour (focus, keyboard, screen readers, gestures); the look comes from the direction contract. Prefer code copied into the repo (the shadcn CLI and the registries that use it), so every part can be restyled. Read a library's README before adding it: a notice that it is unmaintained rules it out, however good it was. When the `pick-ui-library` skill is installed, ask it first (companions.md): it names one library per job from a short list its author keeps current.

| Job | Library | Note |
| --- | --- | --- |
| Accessible parts with no style: dialog, popover, menu, select, drawer | [Base UI](https://base-ui.com), [Radix Primitives](https://www.radix-ui.com/primitives) | Base UI is MIT, from the team behind Radix, Floating UI and Material UI. Take its Drawer for a bottom sheet: Vaul's README says it is unmaintained |
| A starting set of parts, copied into the repo | [shadcn/ui](https://ui.shadcn.com) | Its untouched look (one radius on everything, neutral greys, its default face) now reads as generated: set radius, tones and type from the contract before the first section ships (tells.md) |
| Toasts | [Sonner](https://sonner.emilkowal.ski) | |
| A command menu (⌘K) | `cmdk` | |
| A number that changes in place (a price, a count) | [NumberFlow](https://number-flow.barvian.me) | No dependencies, accessible |
| An AI product's own screens: streaming text with sources, tool calls, approval cards, diffs | [Beautiful UI](https://www.beautifului.dev), by Shane Levine and Turbo | MIT, but its sidebar uses a commercial icon set that needs a licence key: the owner's call |

**Effect collections** sell finished moments: [Magic UI](https://magicui.design) (over 150 free animated components on top of shadcn), [Aceternity UI](https://ui.aceternity.com) (landing-page effects; free components and paid tiers), [React Bits](https://reactbits.dev) (animated text, backgrounds and small interactions, installed as source), [RareUI](https://github.com/Codewithswappy/RareUI) (animated buttons, text effects, WebGL backgrounds) and [21st.dev](https://21st.dev) (a community registry of components by design engineers; two free copies a day). Today's generated look is assembled from them: a beam background, a shimmer button or a tilt card dropped in as it ships is a tell (tells.md § Motion) and someone else's device. Browse them as you browse a gallery, to see what is common and refuse it. Take one only as the start of the signature the contract already names, rebuilt on the brand's palette, type and motion line, one per page at most, with its licence checked.

## 7. This skill's own scripts

The checks that run on every site (slop-scan, ssr-audit, video-prep, the sprite cutter and the Playwright audits) are in SKILL.md § Scripts.

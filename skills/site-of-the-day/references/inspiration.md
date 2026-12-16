# First: inspiration

The first thing to do once you know the client, before the audit, the ledger or any idea: see what the best sites in the client's business, and in the businesses nearest it, already do. The study sets the bar, shows the trends to refuse, and lists the faces already taken. It is never a source of devices to copy (tells.md § Borrowed devices). A job that changes no design (an SEO pass, a correction, new content for a finished room) skips it.

## Contents

1. Name the business and its neighbours
2. Search Awwwards
3. Pick the sites
4. Read each site the same way
5. What the board gives the rest of the job
6. When Awwwards falls short

## 1. Name the business and its neighbours

- **The business**, in the words a gallery would use: "yoga", not "wellness studio offering classes".
- **Its nearest neighbours**: two or three businesses that share the visitor, the ritual or the promise. For a yoga studio they are fitness and beauty. Say why each is near: a neighbour picked for its looks brings its looks.
- **Any site the owner points to** joins the board as it is.

## 2. Search Awwwards

[Awwwards](https://www.awwwards.com) is the first gallery: its juries score design, usability, creativity and content, the weights this skill's critique uses (critique.md § 2).

- **Search by keyword:** `https://www.awwwards.com/inspiration_search/<keyword>/`, once for the business and once for each neighbour (`/inspiration_search/yoga/`, then `/fitness/`, then `/beauty/`). Its categories have no health, beauty or fitness, so the keyword search is the way in. It mixes nominees with winners, and its award links don't narrow it: read each result's badge and date in the listing.
- **Winners only:** `/websites/sites_of_the_day/`, `/websites/honorable/` (honorable mentions), `/websites/developer/`, `/websites/sites_of_the_month/`, `/websites/sites_of_the_year/`.
- **Categories**, where one fits: `/websites/<slug>/` with slugs such as `sports`, `fashion`, `luxury`, `hotel-restaurant`, `food-drink`, `architecture`, `events`, `music-sound`, `real-estate`, `startups`, `technology`, `business-corporate`.
- **A site's page** (`/sites/<slug>`) links to the live site and lists its color palette, its technologies and the jury's votes.
- **Elements** (`/inspiration/<slug>`) are single pieces from a site: a yoga studio's 404, a pricing page, a loader, a scroll progress. Search them when a section or the 404 needs range.

## 3. Pick the sites

- Eight to twelve sites: about half from the business, the rest from the neighbours.
- Award winners first (site of the day, honorable mention, developer award), the last three years first. An older winner shows what has aged.
- Keep only results in the client's business or its neighbours: a keyword also finds hotels, apartments and templates. A template for sale is not a site, even with a badge.
- Count the winners before you pick. A local trade often has few: "yoga" had three sites of the day in all in December 2026. With fewer than four from the business in five years, say so on the board and fill that half from the galleries in § 6 and from the two best real businesses of its kind you can find, marked `no award`. A nominee can show a habit; it never sets the bar.
- Open each live site, not its thumbnail, in a real browser (the Playwright MCP, or the browser the owner connects): a page fetch reads the text, not the design. Look at 1440 and 390 px, scroll it, and use what it lets you do. Decline cookie banners with their own reject button; go through a loader or a sound gate, and note it.
- Read six sites in full and the rest to their third screen, and say which.
- Awwwards may refuse a headless browser (a 403): read its listings with a page fetch for names, badges and links, and open the live sites in the browser.
- A site behind an age gate or a login stays unseen: note it and take the next one; never answer the gate for anyone.
- A winner that no longer loads, or now redirects to something else, is dead: note it and take the next one.

## 4. Read each site the same way

Read every site on the same axes, so the board can be compared and counted like vectors rather than remembered as moods. Copy `assets/templates/inspiration-board.md` into the scratchpad and fill one row per site. Run `scripts/playwright/board-read.js` on each (SKILL.md § Scripts): it reads the faces, the libraries, the curves and the colours the same way every time, so the rows can be counted.

- **Register:** energy, density, boldness, play, each low, middle or high against the web at large, not against the other rows (direction.md § 1). Energy: nothing moves without input, something moves on arrival, things move on most screens. Density: one thing per screen, a few, many facts per screen. Boldness: the category's own forms, one step out, forms the category never used. Play: none, a joke, toys and hidden things. Where the category sits comes out of the count.
- **Type:** its faces, from the font files it loads (`document.fonts`, or the network panel's `.woff2` requests). A computed `font-family` is often a hashed name; then read the file's own name table (`fc-scan` or fontTools), or mark it unchecked.
- **Palette:** ground, text and accents, and how much of each: quantize a full-page screenshot to eight colours (Pillow's `quantize`) and read the shares, with banners closed. Where photographs fill the page, read the ground and the text by eye and say so.
- **Layout:** the grid, and the verb and leading thing of its first three sections.
- **Motion:** what moves on arrival and what the scroll drives, as you saw it. A curve only when the code shows it (a `cubic-bezier`, a GSAP `ease`); never guessed from a screenshot.
- **Signature:** the one moment it is remembered for.
- **Jury score:** a Site of the Day's Awwwards page shows the jury's average and its four criteria (a page fetch reads it); copy them into the row. Honorable Mentions and nominees publish none: write "not published". The critique places the finished site between these scores (critique.md § 2).
- **Its quality:** what it does better than the rest, in a sentence (a discipline, a pace, a way of showing the product). This is the only thing you may carry.
- **Tags:** its devices, its ground and its pictures from the list below, so the count runs on the same words. Add a tag when a device has none, and reuse it on later rows.

`smooth-scroll`, `pinned-scene`, `horizontal-scroll`, `masked-line-reveal`, `loader`, `custom-cursor`, `magnetic-button`, `pointer-parallax`, `marquee`, `video-hero`, `oversized-wordmark`, `scroll-scrubbed-media`, `webgl-scene`, `image-hover-distortion`, `page-transition`, `sound-gate`, `sticky-stack-cards`, `bento`, `accordion-list`, `footer-giant-type`, `dark-ground`, `beige-ground`, `bright-field`, `photo-hero`, `still-life-photo`, `lifestyle-photo`, `founder-portrait`, `serif-display`, `grotesk-display`, `mono-labels`, `3d-object`, `game-404`.

Anything you couldn't see is marked unchecked, never filled from memory. Screenshots stay in the scratchpad. They are other people's work: never commit or publish them.

## 5. What the board gives the rest of the job

Count the tags and the faces down the rows, then write the counted section under them. Later phases read only that section; the rows stay as evidence.

- **Trends to refuse:** a tag on three or more sites is this year's habit, not this brand's. Name each one; the critique checks the build against them (critique.md § 1).
- **Theirs:** a device on one or two sites is that site's signature, and the likeliest to be copied because it is striking. Name each so no section rebuilds it.
- **Faces already taken:** every face a board site sets its own text in goes on the type step's ruled-out list (direction.md § 5); the system fallbacks named in its font stack don't.
- **The nearest competitor** for the competitor test (direction.md § 2): the closest site in the client's own business and city. When the owner names none and the board has none, search as a customer would (the job and the city, in each language the client's visitors search in) and take the first real businesses; a directory is not a competitor. With no network, write the category's habits from memory, mark them unchecked, and ask the owner for two names.
- **The register's range:** where the category sits on each axis, so the boldness level is set knowingly (direction.md § 1).
- **The bar:** the two or three sites the build has to beat, named in the report.
- **Qualities to carry:** at most one per site, written as a quality, never as a mechanism.
- **Gaps:** what no site on the board does for its visitor. A gap is a question for discovery; once discovery confirms the fact it rests on, it may become an idea candidate (direction.md § 2).

A convention of the job is not a device: a booking form that asks which artist, a price list, opening hours. Share it. When the client's own material leads to a device, a colour or a face that the board counted (a studio whose artists draw flash; a logo's own green), the material decides, and the contract names the board sites and how this one differs.

Then go on with discovery. The counted section reaches the owner in its findings report (discovery.md § 6): the trends refused, the bar and the gaps.

## 6. When Awwwards falls short

Thin results for the business, or a page that won't load: widen with the galleries in toolkit.md § 2 (recent.design, Siteinspire, Minimal Gallery, CSS Design Awards, The FWA, Codrops Discover), and keep the same axes. If no gallery can be reached from where you work, ask the owner to open the search and send the links.

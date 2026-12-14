# Experience mode: portfolios, showcases and the person behind them

The visitor came to explore someone's work and to meet them. Most of this file comes from one developer's portfolio rebuilt as a set of rooms: the work as an investigation, the drawings as a manga chapter, the photographs as a street, the biography as a read. The owner approved each room in their own browser, and stopped two that reused another room's device.

## Contents

1. Rooms, each with its own device
2. The work as a world
3. Photographs: a street you steal from
4. A biography is read
5. Hand-offs between rooms
6. Writing in the owner's voice
7. Privacy on a personal site
8. Basics that hold everywhere

## 1. Rooms, each with its own device

- A portfolio holds different kinds of content: the work, the art, the photographs, the person. Give each a room whose device comes from what it holds, and tie the rooms with one language (type, palette, one accent with one job).
- **Keep each room to its subject.** Drawings hung on the work's wall came down: "it's called the work for a reason." Art goes to the art's room, the person to the biography.
- **Content that outgrows its room gets its own.** Photographs squeezed into a comic's panels left for a section under it: "the comic style can and will not contain my photos."
- **A finished room sets the level, never the device** (SKILL.md, ground rule 12). Asked for the biography "in the same style" as the photo gallery, a first pass reused the floating field and the lightbox; the owner stopped it: "that floating style only works for pictures."
- **A genre can carry a room when the owner chooses one.** The owner chose crime for the work: every project a case (open, closed, cold), a case file per project, an archive of drawers. Don't bring a genre by default; when the owner wants one, keep it to the room it fits.

## 2. The work as a world

- **Every claim on the wall is a fact.** Each project's file has its sheets (the brief, the identity, the presentation, the build, the verdict) only when sourced facts fill them.
- **Two voices, never mixed.** The owner's handwriting, cut out of photographed pages, carries only facts the owner wrote. When the wall needs a line the owner didn't write, type it in the room's own voice (an investigator's typed tag), never in a faked hand.
- **A real page under the 3D.** Keep the DOM wall in place under a WebGL scene, invisible but live: every print stays a button where it's seen, keyboard focus shows a frame, and the page works without WebGL, with a software renderer or under reduced motion.
- **Hidden layers reward the curious and carry nothing required.** Ink only a held UV light shows (a line across the investigator's file, a circle round a mark on an old banner) adds suspense. Nothing a visitor needs lives only there.
- **Suspense from the owner's own past.** A chapter "before the name" (the first logo, the page it was used on, the mark already on an old stream banner, a thread from that banner to the person of interest tagged "the same mark, before the name") made the wall a story without inventing anything.
- **Geometry is a pure function with tests.** Where pieces hang, where threads run and where tags fall: a module with no DOM, tested for overlaps, for staying inside the board, and for each tag landing in open wall, at desktop and phone layouts (verification.md § 4).
- **A changed status ripples.** Closing a case meant changing its verdict ("still growing" became "shipped"), the about page's "right now" line, the timeline's last entry, and a config field nothing read any more (gotchas.md § Copy and claims).

## 3. Photographs: a street you steal from

The device came from the section's own line, "candid frames, taken before anyone notices the camera": the photographs drift past like people in a street, and you steal one.

- **Depth and pace.** Three depth layers drift sideways at their own speed on a board that wraps; the pointer leans them apart. A drag moves the street with inertia. The wheel always scrolls the page: the section is never a scroll trap.
- **The title stays legible.** Only landscapes and squares take the near layer, which passes in front of the title and keeps out of its band; the rest pass behind it. The section's line and its hint sit in a strip at the foot, clear of the photographs, and the field starts under the site's bar.
- **Noticed, then stolen.** Pointing at a photograph holds it still, lean included, and lifts it in front of the title. A click steals it: the others streak away along the street, and it flies into its view (a FLIP of its frame with the Web Animations API).
- **The view.** The photograph as large as the screen allows, uncropped, never blown past its own pixels (a `srcset` up to 2400 px on the long side, a test that the file is at least as wide as it is shown at the screen's pixel ratio). Beside it: the roll and "frame 7 of 20", the title, where and when, a few lines, the camera's settings when the original kept them, its post. Arrows walk, Esc gives focus back, each photograph has its own link (`#moment-<slug>`).
- **Rolls.** One trip or one outing per roll, newest first. A field that isn't known (a place, a month) stays empty rather than guessed.
- **Phones, reduced motion, no script.** A two-column collage that drifts apart a little with the scroll, a tap opening the view as a sheet; under reduced motion nothing moves on its own; without script, a list with every story in the HTML.
- **Audit every batch like a critic.** A verdict per frame (keep or cut, and why), the privacy catch (§ 7), the better crop, and the honest correction ("that's the sun, not the moon"). The owner welcomed it.

## 4. A biography is read

- **Passages, not pieces.** The life in short dated passages, first person, a few sentences each.
- **A column that keeps time.** Beside the passages, a pinned column follows the one being read: the name as it was then, the year rolling forward like a counter, and the one piece of evidence for that passage (its own, or the last one before it). The passage being read is lit; the others wait, dimmed.
- **The name rewrites itself.** When the owner went by several names, let each glyph keep its identity from one name to the next: shared letters slide, new ones rise in, a dropped one falls away, one letter can come apart into two. Measure where each glyph sits from hidden rulers set in the same face, after `document.fonts.ready`, and test the pure frame function: at each name, exactly its letters show.
- **Names follow evidence.** Each name starts where its first evidence does (a first commit, a signed card, a package). When nobody recorded when a name changed, no passage dates the change.
- **Phones, reduced motion, no script.** The name and the year ride a bar under the site's header and the evidence sits in each passage; under reduced motion the name changes at once; without script each passage says its name and shows its evidence.
- **Keep the data.** The biography replaced a dry year-by-year list on the page; the list itself kept feeding the places that read it.

## 5. Hand-offs between rooms

When a room ends in a pinned scene, let the next one rise over it rather than cut:

- Give the pinned stage one more screen of scroll. Over that screen, sink the scene (scale it down about the screen's middle and fade it) and expose the state for tests (`data-exit="sinking"`, then `"gone"`).
- Pull the next section up over that screen with a negative margin and a transparent ground, so the sinking scene shows behind it while it rises.
- Only where the pinned scene runs (wide screens, motion allowed, script on). Elsewhere one section simply follows the other.

## 6. Writing in the owner's voice

- **When the owner hands you the words** ("I trust you to rename the ones I don't have names for and to write lines for me"), write only what the picture shows or what they have said. "We walked it" was allowed because the owner had named the file for a trek; nothing else was invented.
- **Say who wrote it.** A comment in the content file records that the lines were written for the owner, at their word, and when.
- **Titles in the site's own voice:** its case and rhythm. A piece without a title gets one from what it shows.
- **Third parties stay unnamed by default.** The owner may name one for one place ("in this case you can mention him, as a quote"): name them there only, the way the rest of the site credits them, and record the exception in the content rules.
- **Show what's known.** Optional fields for place, month, settings and story; the view shows what exists and nothing else.

## 7. Privacy on a personal site

A personal portfolio is an OSINT target. One owner put it plainly: scammers would find it "an Eldorado. Be sharp with me and take precautions." Audit every image, scan and line before it ships:

- **No place that leads home:** no street address, hometown or school name, nothing in a frame that places home. A photograph taken from home says `~` for its place, and a neighbourhood tower at its edge is cropped off.
- **No strangers' names:** first names and dates scratched into a clock in a travel photo were blurred out of the original before publishing. Credit people by role.
- **No signatures, stamps, ID or bank numbers.** Blur them on certificate scans. Sign art with a brand signature, never a handwritten name.
- **No car plates, and no stranger's face as the subject.**
- **No metadata.** Strip GPS, camera and dates from every served file, keep only a copyright stamp, and check with a script. File names carry slugs only: they reach URLs.
- **No contact details in plain HTML.** Encode them and decode in the browser; keep them out of `sameAs` lists and other structured data.
- **No old identities linked** unless the owner says so.
- **Public repos commit as a noreply address**, set per repo before the first commit or tag. A hosting platform's merge button may author the merge commit with the account's primary email (delivery.md § 1).

## 8. Basics that hold everywhere

- The work leads from the first viewport. The interface recedes.
- A cover treatment can carry the identity (a 1-bit cover that develops into the project's native colours on hover), but on a project's own page the screens show in their native colours.
- Each project page is a case study: a short summary, chapters, each screen explained as a numbered figure with a note, and a story built only from verified facts. Dates come from git history and releases.
- Carousels of shots scroll gently and loop without a seam, holding each shot long enough to see.
- **Work that plays** (music, sound design, film): the player is the room's device. Design it from what the work is about, the way a film got its own player with a timeline built from its chapters, never the browser's default or a list of embeds. Nothing plays until asked, one source plays at a time, nothing advances to the next on its own, and no file loads before the press. The transport is a real control with a label, keyboard steps and the time; without script, the native control is the fallback. A picture drawn from the signal (a waveform, a spectrum) is the category's default: use it only when the owner asks.
- Personality lives in small, optional places, as far as the register's play level allows (direction.md § 1): a console easter egg, keyboard navigation for the curious, a 404 that is a toy. None of it blocks the work.
- Client work follows the client's disclosure rules: product-level descriptions for employer-owned products, credits to roles when names are off limits, no links to private tools.

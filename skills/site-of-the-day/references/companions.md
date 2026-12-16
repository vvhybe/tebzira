# Companion skills: what to take from each, and what to refuse

This skill runs the whole job; companions add range at one phase. Call one with the Skill tool when it is installed and the phase reaches it, take what it is good at, and bring it back through this skill's gates. When none is installed, the references here cover the phase on their own.

## Contents

1. The rules
2. By phase
3. When a companion and this skill disagree
4. What has held up

## 1. The rules

- **One phase, one question.** None is required: call one when the phase has its job. Call a companion for a specific job ("three directions for this idea", "audit the structured data"), not to run the project. Its output is material for the phase, never the deliverable.
- **The gates stay here.** Every companion's output still passes the claims ledger (discovery.md § 3), the direction contract (direction.md § 10), the feel gate (direction.md § 12) and the scored critique (critique.md).
- **The brand outranks the catalog.** A style database, a palette list or a font pairing table is range, not a source. A colour or face comes from the brand's material (discovery.md § 5); a companion may help relate them, never replace them.
- **The owner outranks every skill.** When an owner says "I won't read the plan, I need to see it", a companion's design-doc gate yields: write the short design for the record and build (feedback.md § 2).
- **Say which you used.** The report names each companion called and what it changed, so the owner knows where an idea came from.

## 2. By phase

| Phase | Companion | Take | Refuse |
| --- | --- | --- | --- |
| 1 Discovery | `superpowers:brainstorming` | the owner's intent in their words; approaches laid out with one recommendation; a fresh-eyes check on the design (its builder check found the facts only the owner could give) | its hard gate when the owner has handed you the lead |
| 2 Direction | `frontend-design` | the calibration list of generated defaults; the "spend boldness in one place" discipline | any look it would reach for on every brief |
| 2 Direction | `impeccable`, `taste-skill` | critique vocabulary, anti-pattern lists, type and spacing range | a house style |
| 2 Direction | `ui-ux-pro-max` | UX checklists, stack-specific guidance, chart and component patterns | picking a palette or a pairing from its database over the brand's own |
| 3 Build | `pick-ui-library` (emilkowalski/skills) | one library per job (a dialog, a drawer, a toast, a command menu, a changing number) from a short list its author keeps current, with a reason. It runs only when called by name | an installed component in place of the signature, which is built from the brand (toolkit.md § 6) |
| 4 Motion | `motionmaxxing` | a film the visitor watches (a reel, a launch film, an intro sting): its idea from the brand, its measured curves, its honest review of the render | scroll-driven motion on the page itself, which follows motion.md |
| 6 SEO | `seo-audit`, `seo-page`, `seo-images`, `seo-geo` (claude-seo) | a second audit of metadata, images, structured data and AI-search readiness | ratings, reviews or counts in JSON-LD that the ledger can't source |
| 7 Verify | `web-perf`, `performance-optimization` | Core Web Vitals, what blocks paint, what costs a frame | buying speed with pixels: cut work, never resolution (feedback.md § 1) |
| 7 Verify | `browser-testing-with-devtools` | console, network and DOM evidence in a real browser | replacing the scripted checks in verification.md § 4 |
| 7 Verify | `superpowers:verification-before-completion` | the habit: run the command and read its output before saying it passes | nothing |
| 8 Ship | `commit-commands`, `/ship` (only when the owner types it) | commits and PRs in the repo's conventions | merging: that stays the owner's step |

A dashboard or back office is `dashboard-upgrade`'s job, not this skill's; a developer guide is `dev-guide`'s.

## 3. When a companion and this skill disagree

- **On truth:** this skill wins. Nothing ships that the ledger can't source, however good it sounds.
- **On taste:** the brand's material wins, then the owner, then the companion. A companion's "bold" choice that the brand can't carry is a tell (tells.md).
- **On process:** the owner's stated way of working wins over both.
- **On motion budgets and performance:** the stricter rule wins, unless it costs resolution or content.

## 4. What has held up

The evidence rule (CONTRIBUTING.md) applies to companions too. Used on shipped sites:

- `superpowers:brainstorming`: on a portfolio's photo gallery and its biography. The owner picked an approach from three, then skipped the plan; the builder check on the design caught the facts only the owner could give (dates, places, posts), which became optional fields.
- `frontend-design`: on the same portfolio, for direction and the calibration list.
- `motionmaxxing`: for a yoga studio's case-file trailer and logo sting.

The others are named for range and haven't been tried in this method yet. Report what they did in a field report.

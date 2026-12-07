# Learn the app: map it from the code

Read this at stage 2, before you write a word of the manual. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what building the demo calculator's manual showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. Why the code comes first
2. What to find
3. Labels and messages
4. Roles and permissions
5. Running it locally
6. The app map
7. Sources

## 1. Why the code comes first

- Advice: a manual written from the screens alone misses what the screens hide: the error a rare input triggers, the button a role cannot see, the label that changes with the data. The code holds all of them. Read it first, then run the app to see it.
- Research: click recorders capture "whatever real data was on screen" and nothing that updates when the app changes; working from the app's own sources of truth is what lets labels stay exact and the manual rebuild.
- The workspace is the owner's to give. Never change the app's code to make the manual easier, except to add demo data or a capture-only fixture where the repository's rules allow it. Ask the owner when that is not obvious.

## 2. What to find

Work through the workspace in this order, and write what you find into the app map (section 6) as you go.

1. **The rules.** `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, the README. They say where docs live, how branches and commits are named, and what may be touched.
2. **How it runs.** The package manager, the dev command, the port, the environment it needs, the database or API it calls. Find the test or end-to-end setup: it usually already knows how to run the app against fake data.
3. **The screens.** Every route or page (`app/`, `pages/`, a router file, a navigation config). Note which ones staff reach, and from where.
4. **The words.** The message catalogue, or the strings in the components (section 3).
5. **Who does what.** Roles, permissions, feature flags, what each role sees (section 4).
6. **What can go wrong.** Every error and warning a member of staff can see: validation messages, failed requests, empty states, offline states, confirmation prompts. List each with the condition that causes it.
7. **The data.** The objects staff work with, in their words: an order, a delivery, a customer, an amount. Note the fields that appear on screen and what makes a value realistic.
8. **The device.** Desk, phone or both, from the layout code and from the owner. This decides the page size and the capture viewport.

Advice: open the running app beside the code and walk each job once as a member of staff would. Keep notes in the staff's words, not the component names.

## 3. Labels and messages

The manual's bold labels must match the app's exactly, in every language. The scripts check this against a JSON message catalogue, one per language (`manual.json` → `messages`).

- **The app has JSON catalogues** (next-intl, i18next, react-intl, vue-i18n): point `messages` at them. Nested keys are flattened with dots (`history.open`). This is the best case: every label and every target in `shots.json` resolves through the same keys the app uses.
- **The app has another format** (gettext `.po`, `.xliff`, `.strings`, a TypeScript object): export each language to a JSON file in `docs/manual/messages/`, with a small script kept beside the manual, so the export reruns when the app changes.
- **The strings are hard-coded in the components:** collect the labels staff see into `docs/manual/messages/<lang>.json`, grouped by screen. Say in the app map that this catalogue is hand-made, and check it against the running app at every rebuild: here the label check proves only that the manual agrees with the catalogue.
- Labels built from data (`{count} items`) match their filled form: the label check accepts `3 items` for `{count} items`.
- Words the manual must bold that are not in the catalogue (a key on a hardware scanner, a printed form) go in `manual.json` → `terms`.

Seen: a key whose visible label is a sign (`⌫`) has a spoken name too (`Delete`). Targets use the accessible name (`key.delete.name`); the text bolds the visible label (`**⌫**`). Find both.

## 4. Roles and permissions

- List every role and what it can see and do, from the permission checks in the code, not from the role's name.
- Research: roles belong in each job's "Before you start" line, not in separate manuals; when audiences conflict, the primary audience's needs come first (ISO 24495-1). Put the shop-floor jobs first, mark manager-only jobs, and never document a button a reader's role cannot see without saying who can.
- A screen that calls the server before it knows the user may do the job is a finding for the owner, not something to document around.

## 5. Running it locally

The captures need the app running on this machine with the demo world (see demo-world.md). Find the cheapest path, in this order:

1. **A static app** (plain HTML and JavaScript): `manual.json` → `serve` points at the folder, and the capture serves it itself.
2. **The app's own dev or preview server** with its own seed or fixtures: start it, then set `app_url`.
3. **The app's end-to-end setup:** if its tests already answer the network from fixtures or run a fake backend, reuse that.
4. **A capture-only fixture:** a small fake API or seeded database that the app reads in development. It lives where the repository's rules allow, and the owner agrees to it first.

Never point the capture at production, and never at a server holding real data. Check which ports are free first (`ss -ltn`), and never reuse a port someone else's server runs on.

## 6. The app map

Write `docs/manual/app-map.md` in the app's repository. It is the brief for every later stage, and the record of what was checked.

```markdown
# <App>: app map

Run: <command>, at <url>. Demo data: <how>.
Device: phone | desk | both. Languages: <the catalogue's languages>.

## Roles
| Role | Can | Cannot |

## Screens
| Route | What staff do here | Roles |

## Messages staff can see
| Message (exact) | When | Fix | Who can fix it |

## Data
| Thing (staff word) | Fields on screen | Realistic values |
```

Gate: every route and every role in the code appears in the map, and every message staff can see is in the messages table.

## 7. Sources

- Minimalism and working from tasks (Carroll), via EduTech Wiki: https://edutechwiki.unige.ch/en/Minimalist_instruction
- ISO 24495-1:2023 (plain language) sample: https://cdn.standards.iteh.ai/samples/78907/43608e20875f4928a5b6aa27fa1630ce/ISO-FDIS-24495-1.pdf
- GitLab, task topics and roles first: https://docs.gitlab.com/development/documentation/topic_types/task/
- IEC/IEEE 82079-1:2019 preview (fault indications, terminology): https://assets.vde-verlag.de/iec-normen/preview-pdf/info_iecieee82079-1%7Bed2.0%7Db.pdf

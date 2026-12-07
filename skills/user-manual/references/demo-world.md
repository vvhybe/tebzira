# The demo world: made-up data that adds up

Read this at stage 4, before the first capture. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what building the demo calculator's manual showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. Why one world
2. Building it
3. Running the app on it
4. Freezing time
5. What may never appear
6. The calculator's world
7. Sources

## 1. Why one world

- Research: documentation teams agree that data in pictures is realistic but fictional: GitLab bans lorem ipsum, Adobe bans customer data, GitHub uses a placeholder persona.
- Advice: a reader trusts a manual whose numbers agree. When page 3 shows a total of 44.25, the reuse page brings back 44.25, not 37.10. One world, written down once, keeps every page and every language in step.
- The back page says the names and numbers are examples, so nobody mistakes them for real records.

## 2. Building it

Write `docs/manual/demo-world.md` in the app's repository before any capture:

```markdown
# Demo world

The business: <a fictional name>, <what it does, where>.
The day: <the frozen date and time>, in <time zone>.

## People
| Name | Role in the app | Appears in |

## Things
| Thing | Values | Why these values |

## The story of the day
1. <What happens first, with the figures>
2. ...
```

- **A business like the client's, never the client.** Same trade, same scale, a made-up name. Never a real company, a real shop or a real person's name.
- **Names that read naturally in every language of the manual,** and that no member of staff shares. First names alone are often enough.
- **Figures that a member of staff finds plausible:** prices that end in .50 or .99 where theirs do, VAT at the real rate, quantities their shelves hold. Check them with the owner.
- **Figures that add up across pages:** write the day as a story, then take each page's numbers from it.
- **Edge cases on purpose:** the one product out of stock, the bill that does not split evenly. They are what the trouble chapter needs.
- **Dates and times the reader can read:** a weekday morning, not midnight on 1 January.

## 3. Running the app on it

The cheapest path that keeps the app's own code untouched, in this order:

1. **The app's own seed or fixtures,** if it has them: point them at the demo world.
2. **A seeded local database** created by a script kept beside the manual.
3. **The network answered from fixtures:** for an app that calls an API, a small fake server, or the app's own end-to-end mocks, serving the demo world.
4. **A capture-only fixture inside the app** (a demo mode flag, a seed route): only where the repository's rules allow it, and only after the owner agrees.

The capture never logs in to production, never uses a real account, and never runs against a server that holds real data. A test account on a staging server still shows whatever that server holds: use it only with the owner's agreement, and check every picture for real data by eye.

## 4. Freezing time

- Set `clock` in shots.json (an ISO date and time) and `timezone` (an IANA zone like `Europe/Paris`). Every capture runs at that instant, so "Today", "2 minutes ago" and dates on screen are the same on every rebuild.
- The clock is fixed, not paused: the app's timers still run, so spinners and debounces settle.
- Seen: a capture taken a second too early catches a sheet half open. The capture waits for the network, fonts and animations to settle, and stills run with reduced motion; a screen that still moves needs a `wait` action.

## 5. What may never appear

- A real customer, member of staff, supplier, address, phone number, email, amount or order: in a picture, an example or a file name.
- The client's own data, even "old" or "test" data copied from production.
- Anything secret: tokens, passwords, keys, internal URLs. Passwords for a demo account come from the environment, never from a file in the repository.
- When something sensitive must appear (an account number on a receipt), mask it: `mask` in shots.json draws a solid fill in the paper colour over the element. Never blur or pixelate.
- Research: Google covers sensitive data with a 100% opaque fill, because blur and pixelation "can be reversed".

## 6. The calculator's world

The demo manual in `assets/demo/calculator/docs/manual/` uses one day at a market stall:

| Page | Figures | Why |
| --- | --- | --- |
| Do your first sum | 12.50 + 8.75 = 21.25 | Two sales: teaches type, operator, equals |
| Add up a list of amounts | 12.50 + 8.75 + 23.00 = 44.25 | The day's takings; the cover shows 44.25 |
| Work out a percentage | 20% of 150 = 30; 150 + 20% = 180; 150 − 20% = 120 | VAT and a discount on one price |
| Split a bill | 96 ÷ 4 = 24; 100 ÷ 3 = 33.3333333333 | Even and uneven splits |
| Correct a wrong digit | 8.57 typed for 8.75 | The second sale, mistyped |
| Reuse an earlier result | The VAT, 30, brought back from History | Set off camera, then recorded |
| Cannot divide by zero | 96 ÷ 0 | A split with 0 people |

The clock is a Saturday morning in June (`2026-06-13T08:30:00`, Europe/Paris), market day.

## 7. Sources

- GitLab, images and diagrams: https://docs.gitlab.com/development/documentation/styleguide/images_and_diagrams/
- Adobe, screenshots: https://experienceleague.adobe.com/en/docs/authoring-guide/using/style-guide/screenshots
- GitHub Docs, creating screenshots: https://docs.github.com/en/contributing/writing-for-github-docs/creating-screenshots
- Google, images: https://developers.google.com/style/images

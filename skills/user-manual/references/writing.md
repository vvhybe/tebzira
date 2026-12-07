# Writing: the pages, in plain words

Read this at stage 5, before the first page, and keep it open while you write. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what building the demo calculator's manual showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. A job page
2. A step
3. The Markdown the build reads
4. Plain words, in every language
5. English
6. French
7. Templates
8. What the scripts check
9. Sources

## 1. A job page

```text
Title            a verb phrase (EN) or an infinitive (FR), in the staff's words
When             one sentence: when to do this job, and what for
Before you start only when something must be true first: a role, an open file, data
Steps            numbered, one action each, 3 to 7 of them, 9 at most
A picture        one, where the control is hard to find
Notes            only what changes what the reader does: a fix, a limit, a warning
```

- The "when" sentence is required: the lint fails a job with no line between its title and its first step (`no-intro`).
- Research: name the normal result after the step that produces it, so readers can check before going on; error recovery is the one place to write more, and it goes at the step that causes the error (Carroll; Microsoft; 82079-1 §8.3.4).
- Research: a warning goes before the irreversible step, not after it (ISO 24495-1): "Sending cannot be undone" sits in or before the step that sends.
- Advice: a job past 7 steps is often two jobs. Past 9, the lint warns (`too-many-steps`): split it.

## 2. A step

A step is a place, a verb, a bold label, and the result on its own line.

```markdown
2. In the basket, touch **Send**.
   → The basket empties and « Sent » shows at the top.
```

- One action per step. Two actions in the same place may share a step ("Type the rate, then touch **%**").
- The place first, when the reader has to find it: "In the basket", "At the top of the screen".
- The label in bold, exactly as on screen, with the app's capitals. No quotes, no trailing colon or ellipsis, no "button" unless it helps.
- The result after `→`, in the present tense, saying what the reader now sees. It prints as its own muted line.
- Optional steps start "Optional:" / « Facultatif : ».
- A label of one or two signs (`**+**`, `**⌫**`, `**AC**`) prints as a key cap, like the key on screen.
- Research: Microsoft puts the location before the action and keeps UI labels bold and in the UI's capitals; Google states "the action first and the result second" in the same step.

## 3. The Markdown the build reads

| Write | You get |
| --- | --- |
| `# Title` | The page title. One per page, first line |
| `## Heading` | A section of the page: a second way to do the job, or one trouble entry |
| `1. Step` | A numbered step with a large accent numeral |
| `   → What you see` | A result line under its step (indent it into the step), or on its own after a paragraph |
| `**Label**` | A UI label; one or two signs become a key cap |
| `![alt](shot:<id>)` | A screenshot from shots.json, with its highlights |
| `![alt](clip:<id>)` | A clip: a frame strip and QR code in the PDF, a video in the web edition |
| `> [!IF] « Message »` then `> What to do` | An "If you see" note, quoting the message exactly |
| `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` | A boxed note: Good to know, Tip, Important, Careful |
| A table | A table; the glossary page is one |

- Pictures come only from `shots.json`: any other image source stops the build, because a picture nobody can retake goes stale.
- Raw HTML is shown as text, never rendered.
- Put a picture inside the step it belongs to (indent it 3 spaces), or right after the steps. On paper, a full phone screen moves to the side of the steps; in the web edition it stays where you put it.
- Put an `[!IF]` note inside the step that can cause the message (indent it 3 spaces).

## 4. Plain words, in every language

- **One name per thing:** the app's own label, everywhere, in every page. Never a synonym for variety.
- **Sentences of 20 words or fewer,** 12 to 15 in steps, one idea each. Paragraphs of three sentences at most.
- **The reader is "you"; steps are commands.** No "the user", no passive voice for what the reader does.
- **What the app does, said as fact:** "The list closes", not "should close".
- **Digits for numbers,** amounts and times, in the language's own format (12.50 / 12,50).
- **No feature words, no marketing, no jargon explained with more jargon.** No "simply", "easily", "intuitive", "powerful".
- **Each language written in its own right.** Write the French page as a French writer would, not the English page in French words. Sentence order, examples and idioms may differ; the facts, labels and pictures do not.
- **No "above", "below", "here":** pages reflow. Name the thing or the picture.
- Research: Canada.ca's French guide keeps sentences under 20 words with one idea each; GOV.UK splits sentences over 25 words and reports that 80% of people prefer clear English; Google's global-audience rules ask for one term per thing. The target is plain language at about B1, not easy-to-read (FALC), which is a separate deliverable.

## 5. English

- Imperative steps: "Touch **History**." On touch apps "touch" or "tap"; on desk apps "select" or "click". Pick one and keep it.
- Titles: "Split a bill", not "Splitting a bill" or "Bill splitting".
- Banned by the lint: "simply", "just", "please", "click here", "easy", "easily", "above", "below".
- Quote messages in double quotes in running text: "Cannot divide by zero".

## 6. French

- « Vous » and the imperative: « Touchez **Historique**. » Never « on », never « veuillez », never « il suffit de ».
- Touch apps: « Touchez » (or « Appuyez sur »). Desk apps: « Sélectionnez » or « Choisissez ». Never « Cliquez » on a phone; the lint fails every form of « cliquer ».
- Titles: an infinitive phrase, « Partager une addition ». The lint fails a title that does not start with an infinitive.
- Typography, fixed by `lint.mjs --fix`: a non-breaking space before `:` and inside « », a narrow non-breaking space before `; ! ?`, the typographic apostrophe ’. Type `20 %` with a non-breaking space yourself.
- Decimal comma, in the text and in the pictures: 12,50.
- Banned by the lint: « on », « cliquez », « simplement », « il suffit », « veuillez », « facile », « facilement ».
- Research: Microsoft's French style guide asks for verbs that work with any input (« Sélectionnez »), « vous » not « on », one verb per sentence; Canada.ca keeps lists imperative throughout and at seven items or fewer.

## 7. Templates

### A job

```markdown
# <Verb> <thing>

Use this when <the moment in the day>, to <the result>.

**Before you start:** <the role, the open file, the data>. (Only when something must be true.)

1. <Place>, touch **<Label>**.
   → <What the screen now shows.>

   ![<What the picture shows for this step>](shot:<id>)

2. Type <what>, then touch **<Label>**.
3. Touch **<Label>**.
   → <The finished result.>

   > [!IF] « <Message exactly as on screen> »
   > <Why, in one sentence.> <The fix, as a command.>

> [!NOTE]
> <A limit or a rule that changes what the reader does.>
```

### A trouble page

```markdown
# <The message, exactly as on screen>

This message shows when <the cause>. <What still works and what does not.>

> [!IF] « <The message> »
> <The fix, as commands.> <When to call a manager, if a manager must fix it.>

![<The message on screen, the control that fixes it marked>](shot:<id>)

<When it happens most often, in the staff's terms.>
```

Research: GitLab titles each troubleshooting entry with the message, says when it occurs, and separates a workaround from a permanent fix; 82079-1 asks for troubleshooting split by who can fix it.

### First steps

The first job page: sign in when the app needs it, then the one core job of the day, to its result. No welcome, no tour.

### The glossary

```markdown
# Words used in this manual

| Word | What it means |
| --- | --- |
| **<Label>** | <What it does or is, in one sentence.> |
| <A term the pages use> | <Its meaning.> |
```

Bold the terms that are labels in the app; leave plain the words the manual itself uses.

## 8. What the scripts check

`node scripts/lint.mjs docs/manual/manual.json [--fix]` and `node scripts/labels.mjs docs/manual/manual.json` run on every build.

| Rule | Level | What it catches |
| --- | --- | --- |
| `no-title` | error | A page without one `#` title |
| `title-noun` | error | A job title that is not a verb phrase (EN) or an infinitive (FR) |
| `no-intro` | error | A job with no "when" line before its first step |
| `no-steps` | error | A job page with no numbered steps |
| `too-many-steps` | warning | More than 9 steps |
| `sentence-length` | error | A sentence over 20 words |
| `step-length` | warning | A step sentence over 15 words |
| `banned-word` | error | A word from the lists in sections 5 and 6 |
| `fr-typography` | error | French spacing or apostrophes that `--fix` would change |
| `alt-missing` | error | A picture with no alt text |
| label check | error | A bold word that is not a label in the message catalogue or in `terms` |

Seen: the label check proves a bold word exists in the app, not that it is the right control for the step. That is the reviewer's job (review.md § 4).

## 9. Sources

- Microsoft Writing Style Guide, procedures: https://learn.microsoft.com/en-us/style-guide/procedures-instructions/writing-step-by-step-instructions
- Microsoft, formatting text in instructions: https://learn.microsoft.com/en-us/style-guide/procedures-instructions/formatting-text-in-instructions
- Microsoft French style guide: https://download.microsoft.com/download/c/7/9/c7921dbd-4531-4a4e-8490-e4656d739f3d/fra-fra-StyleGuide.pdf
- Canada.ca, guide de rédaction: https://conception.canada.ca/guide-redaction
- GOV.UK, clear language: https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/
- Google, writing for a global audience: https://developers.google.com/style/translation
- ISO 24495-1:2023 sample: https://cdn.standards.iteh.ai/samples/78907/43608e20875f4928a5b6aa27fa1630ce/ISO-FDIS-24495-1.pdf
- GitLab, troubleshooting topics: https://docs.gitlab.com/development/documentation/topic_types/troubleshooting/
- Graham (2000), reconstructing minimalism: https://static.aminer.org/pdf/PDF/000/591/907/reconstructing_minimalism.pdf

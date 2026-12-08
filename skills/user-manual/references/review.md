# Review: score the book, then test it with staff

Read this at stage 9, once the build passes, and again at stage 10. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what our builds of the demo calculator showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. How to review
2. The ten checks
3. Scoring
4. Faults the build cannot see
5. The staff test kit
6. Sources

## 1. How to review

- Open `build/<lang>/contact-sheet.png` first: it shows rhythm, empty pages, pictures that crowd a page, and a heading stranded at a page foot.
- Then read every page at full size in a PDF viewer, at 100% zoom, as a member of staff would on a phone or on paper. A contact sheet hides small type and weak highlights.
- Open the web edition on a phone-sized window (390 px wide) and play one clip.
- Score each language on its own. A good English book does not make the French one good.
- Advice: review as the newest member of staff, the one who has used the app twice. Read the steps with the app open beside you and do them. A step you have to guess is a fault, even if the words are right.

## 2. The ten checks

**M** marks a must-pass check: the book does not ship while it scores below 1.

### 1. The book starts with work (M)

- The first page after the contents is a job that ends in a real result. No welcome, no feature tour, no "about this app".
- Every page opens with one sentence on when to do the job, then "Before you start" only when something must be true first.
- Research: minimalism puts readers to work at once; ISO 24495-1 and Canada.ca ban welcome text.

### 2. Titles name jobs, in the staff's words

- English: a verb phrase ("Split a bill"). French: an infinitive phrase (« Partager une addition »).
- A member of staff with a job in mind finds its page from the contents alone, without knowing the app's words.
- The trouble chapter titles each entry with the exact message on screen.

### 3. Every step is a place, a verb, a bold label and a result (M)

- One action per step. The label is bold and exactly as on screen (`labels.mjs` proves it exists; you check it is the right one).
- A step that changes the screen is followed by its result line, so the reader can check before going on.
- No page has more than 9 steps; most have 3 to 6.
- Research: Microsoft and Google put the place before the action and the result after it; 82079-1 asks for results that look distinct from steps.

### 4. Plain words, one name per thing (M)

- The prose lint passes with no errors in every language.
- Each thing has one name everywhere, the app's own label, and the glossary lists the labels a new member of staff might not know.
- Each language reads as if written in it. French uses « vous », the imperative, « Touchez » on touch apps, and French typography. Nothing reads as translated word for word.
- Research: sentences of 20 words or fewer, 12–15 in steps; "Don't use the same word to mean different things".

### 5. Pictures earn their place

- One orientation picture per job. Further pictures only where a control is hard to find, or to show a result the words cannot.
- No information lives only in a picture: the steps work with the pictures removed.
- Each highlight marks the target of its step. Numbered badges match step numbers.
- Alt text says what the picture shows for the step, in the book's language, under about 155 characters, never "Image of".
- Research: pictures speed up tasks and raise accuracy; GitHub, Google and GitLab all keep them to what words cannot do.

### 6. Pictures look like the phone in the reader's hand (M)

- Every picture comes from the real app, through `capture.mjs`, in the book's language.
- The demo world is fictional and consistent: the same figures, names and dates across pages. No real customer, no lorem ipsum.
- Anything sensitive that must appear is masked with a solid fill, never a blur.
- No cursor, hover or focus in stills; every picture of a screen is drawn at the same scale, so the app's type looks the same size on every page.
- The highlight stands out on every background: it reaches 3:1 against what it sits on.
- Seen: a highlight in the brand colour vanished on a key of nearly the same colour until it got a paper halo under the stroke.

### 7. Motion only where the order is the point

- A clip shows 2 to 4 actions in under 20 seconds, holds 1–2 seconds before each tap and on the result, and has no sound.
- In the PDF, its frame strip reads left to right, the tap ring sits on the right control in each frame, and the last frame shows the result. The QR code opens the clip in the web edition.
- In the web edition, a clip has controls and waits for a tap, unless its QR code opened the page; with reduced motion on, it always waits. The GIF is offered as a download, not shown.
- Research: GIFs and video freeze or fail in PDF viewers, so the PDF gets a strip and a link; WCAG 2.2.2 asks for a way to pause anything that moves for over 5 seconds.

### 8. Failures are covered (M)

- Every error message the app can show this audience has an entry: the message quoted exactly, when it happens, and the fix, in steps.
- A fix that needs a manager says so.
- The step that can cause an error carries the "If you see" note.
- Research: 82079-1 §7.10.8 asks for every fault indication; GitLab's troubleshooting pattern titles each entry with the message.

### 9. The book works as a book

- The cover names the app and the client and shows the app. The contents has page numbers that match the pages.
- Running heads name the chapter; page numbers appear on every page but the cover.
- No heading sits alone at a page foot; no picture or frame strip splits across pages; no near-empty page except chapter ends.
- The back page says which version of the app the book describes, and the date.

### 10. Everyone can open and use it (M)

- The PDF is tagged, has a title and a language, embeds its fonts, and has bookmarks. veraPDF passes when installed.
- Every picture has alt text in the book’s language.
- The PDF stays under 10 MB, so it travels by messaging apps and email (the build stops above it).
- The web edition reads at 390 px wide with no sideways scrolling, and respects reduced motion.
- Research: tagged PDF with Figure alt text (PDF Association, W3C PDF1).

## 3. Scoring

- Score each check 1 (met), 0.5 (one fault a reader could work around) or 0 (a fault that stops a reader, or several faults).
- The score is the sum, out of 10. Ship at 9 or better, with every **M** check at 1.
- Write the score in the commit message, one line per language: `review: en 9.5/10, fr 9.5/10 (5: one extra picture on correct)`. Name every check below 1 and why.
- Fix, rebuild and rescore until the book passes. Do not round up.

## 4. Faults the build cannot see

The lint, the label check and the build catch measurable faults. These they cannot catch; look for them every time.

- A bold label that exists in the app but is the wrong control for this step.
- A result line that is not what the screen shows. Compare it with the picture.
- A picture taken at the wrong moment: before the screen settled, or with a sheet half open.
- A step a role cannot do because a permission hides the control, with no word on who can.
- A French page that is the English page in French words: same sentence order, same idioms, "Cliquez".
- An amount, date or name that contradicts another page of the demo world.

## 5. The staff test kit

Only a test with real staff proves the book works (Research: ISO 24495-1 asks writers to evaluate with readers; Fechter's protocol). The skill cannot run it: hand the owner this kit at stage 10, and record the result or the owner's explicit waiver.

### Who

- 3 to 5 people who match the readers: staff who are new to the app, or who use it least. Not the people who asked for it, not managers, not developers.
- Fresh people for each round: someone who has seen the book once learns from the first round.

### What

- 5 to 8 jobs per role, the most frequent and the riskiest first.
- Each job is a real situation in shop language, with none of the app's words. Not "Use History to reuse a result", but: "A customer comes back for a second bag. Add it to the total you worked out a minute ago."
- Each person gets a demo account or the demo app, the book (PDF on a phone or printed, as staff will really get it), and nothing else.

### Watch and record

For each person and each job:

| Job | Done? (yes / with help / no) | Time | First page opened | Hesitations, in their words | Confidence 1–5 |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

- Say nothing while they work. If they ask, answer "What would you do if I were not here?"
- Afterwards, hand them the pages they used and a pen: a plus beside what helped, a minus beside what confused or slowed them.
- One paraphrase check on the riskiest page: "In your own words, what does this page tell you to do?"

### Act on it

- A job fewer than 4 people in 5 finish without help is a fault in the book or the app. Fix the page first; report the app fault to the owner.
- Every minus gets a change or a written reason it stays.
- Rebuild, rescore, and test again with fresh people when the fixes were large.
- Keep the filled tables beside the manual's source: they are the evaluation record 82079-1 expects.

## 6. Sources

- Minimalism (Carroll), via EduTech Wiki: https://edutechwiki.unige.ch/en/Minimalist_instruction
- ISO 24495-1:2023 sample: https://cdn.standards.iteh.ai/samples/78907/43608e20875f4928a5b6aa27fa1630ce/ISO-FDIS-24495-1.pdf
- IEC/IEEE 82079-1:2019 preview: https://assets.vde-verlag.de/iec-normen/preview-pdf/info_iecieee82079-1%7Bed2.0%7Db.pdf
- Microsoft, step-by-step instructions: https://learn.microsoft.com/en-us/style-guide/procedures-instructions/writing-step-by-step-instructions
- Canada.ca writing guide: https://conception.canada.ca/guide-redaction
- Google, writing for a global audience: https://developers.google.com/style/translation
- GitHub Docs, screenshots: https://docs.github.com/en/contributing/writing-for-github-docs/creating-screenshots
- GitLab, troubleshooting topics: https://docs.gitlab.com/development/documentation/topic_types/troubleshooting/
- Splunk, GIFs: https://help.splunk.com/en/splunk-style-guide/images/gifs
- WCAG 2.2, 1.4.11 and 2.2.2: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html, https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- PDF Association, Figure tags: https://taggedpdfschool.pdfa.org/tags/Figure
- Technical Writer HQ (Fechter), testing documentation: https://technicalwriterhq.com/documentation/how-to-test-documentation-usability/
- Ubuntu, designing usability tasks: https://ubuntu.com/blog/usability-testing-how-do-we-design-effective-tasks

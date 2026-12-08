# The jobs: what staff do, in their words

Read this at stage 3, with the app map open. Tags: **Research** is a sourced rule (sources at the end). **Seen** is what building the demo calculator's manual showed on 2026-12-07. **Advice** is this skill's craft rule.

## Contents

1. A job, not a screen
2. Finding the jobs
3. Naming them
4. The shape of the book
5. The job list for the owner
6. Sources

## 1. A job, not a screen

- Research: readers "want to do things"; they skip overviews, jump around, and spend 25–50% of their time making and recovering from errors (Carroll, via Graham). Give them less to read and more to do.
- Research: how-to pages are written "from the perspective of the user, not of the machinery" (Diátaxis). A page per screen is a tour; a page per job is a manual.
- A job is something a member of staff sets out to finish, with a result they can see: a sum on the screen, a request sent, a delivery received. "The History screen" is not a job. "Reuse an earlier result" is.
- Every job page stands alone. Readers arrive from the contents, a search or a QR code, in the middle of their work, so each page restates what must be true before it starts.

## 2. Finding the jobs

Work from three sources, and keep the staff's words as you go.

1. **The code:** each action that changes something (a form that submits, a button that sends, a status that moves) is a candidate job. Each error in the app map belongs to the job that can cause it.
2. **The running app:** walk each candidate as a member of staff. Merge two candidates that are one job to the person doing it; split one that has two finished results.
3. **The owner:** they know the staff, their day and their words. The job list is theirs to confirm (section 5).

For each job, note:

| Field | Example (the demo calculator) |
| --- | --- |
| Who does it | Anyone on the stall |
| When in the day | End of the day |
| The job, in their words | Add up the takings |
| What must be true first | Nothing; the app is open |
| The finished result | The day's total on the screen |
| What can go wrong | Nothing for a sum; "Cannot divide by zero" for a split |
| How often, how risky | Every day; a wrong total costs money |

Advice: frequent and risky jobs come first and get the most care. A job done once a year can be one short page near the end, or a line in a related job.

## 3. Naming them

- **English:** a verb phrase in the imperative, with what it acts on: "Split a bill", "Correct a wrong digit". Never a bare noun ("History"), never "-ing" ("Splitting a bill"), never "How to …".
- **French:** an infinitive phrase: « Partager une addition », « Corriger un chiffre ». Never a noun alone (« Historique »).
- Use the staff's words for the thing, which are often not the app's feature names: « Envoyer une demande au dépôt », not « Créer un transfert ».
- The prose lint fails a job title that is a bare noun or starts with a determiner (`title-noun`).
- Research: Diátaxis grades "How to integrate …" good, "Integrating …" bad and the bare noun "very bad"; GitLab requires an active verb and a noun, followed by a purpose line.

## 4. The shape of the book

| Part | What it holds | `kind` in manual.json |
| --- | --- | --- |
| First steps | One page: sign in if the app needs it, then finish the one core job of the day | `job` |
| The day's work | Chapters by moment of the day or by goal ("Start of the day", "Everyday sums", "Fix and reuse"), one page per job | `job` |
| When something goes wrong | One page per message staff can see, titled with the message exactly as on screen | `trouble` |
| Words used in this manual | A table of the app's own terms a new member of staff might not know | `glossary` |

- Research: open with a first-steps page that ends in real work, follow with jobs grouped by goal, then the failure chapter, then reference (the skeleton the research settled on; GitLab's troubleshooting pattern for the failures).
- No welcome chapter, no "about this app", no tour of the screens before the first job.
- Manager-only jobs get their own chapter near the end, or a "Before you start: managers only" line, never mixed in silently.
- A chapter whose only page has the chapter's title becomes that page: the build merges them.
- Seen: eight pages made the demo an 11-page A5 book, cover and back included. Most real apps land at 15 to 40 job pages; past 60, split the book by role.

## 5. The job list for the owner

Before writing any page, show the owner the list, in this form, and wait for their answer:

```markdown
| Chapter | Job (staff's words) | Who | When | Risk |
| --- | --- | --- | --- | --- |
| First steps | Do your first sum | Everyone | First day | Low |
| Everyday sums | Add up a list of amounts | Everyone | End of day | High: the takings |
```

Ask two things: is any job missing or wrongly named, and which words do the staff really use for these things. Their corrections outrank anything found in the code.

Gate: the owner confirms the job list.

## 6. Sources

- Graham (2000), reconstructing minimalism, Carroll's IBM observations: https://static.aminer.org/pdf/PDF/000/591/907/reconstructing_minimalism.pdf
- Minimalist instruction, EduTech Wiki: https://edutechwiki.unige.ch/en/Minimalist_instruction
- NN/g, the paradox of the active user: https://www.nngroup.com/articles/paradox-of-the-active-user/
- Diátaxis, how-to guides: https://diataxis.fr/how-to-guides/
- GitLab, task topics: https://docs.gitlab.com/development/documentation/topic_types/task/
- GitLab, troubleshooting topics: https://docs.gitlab.com/development/documentation/topic_types/troubleshooting/
- Microsoft Writing Style Guide, procedures: https://learn.microsoft.com/en-us/style-guide/procedures-instructions/writing-step-by-step-instructions

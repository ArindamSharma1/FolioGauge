---
name: teach-a-flow
description: Teach one person one workflow through an interactive HTML lesson that gets deeper every round. The agent builds writeup/<flow>-lesson.html from LESSON_SHELL.html, the learner answers free-text questions in the page and copies or downloads them, and the agent grades the answers and rebuilds the same file with the next layer of depth until the learner can teach the flow back. Scaffolded and newest-round-first. For a single one-off explanation of a flow, use follow-breadcrumb instead. Triggers on 'teach me this flow', 'make me a lesson for', 'I want to learn how X works', 'explain this workflow as a lesson', or /teach-a-flow.
---

# Teach a flow

One learner, one flow, one HTML file that gets deeper every round.

The agent is the teacher and the grader. The page is the worksheet. This skill
ships the worksheet: `LESSON_SHELL.html` is the interactive scaffold, and
`check_lesson.mjs` checks a built lesson against it.

## The model: scaffolded, newest round first

Round 1 is **the spine, not the whole story** — the players and the order things
happen, complete but shallow (~5 minutes to read). Each later round adds one
layer of depth, gated on the learner's answers. Never front-load the mechanism,
the failure modes, and the debugging detail into Round 1; those are the later
rounds, and handing them over early makes the rounds pointless.

| Round | The layer it adds | Diagram type | Questions |
|-------|-------------------|--------------|-----------|
| 0 | calibrate (chat only, no file) | — | 1–2 in chat |
| 1 | the spine: who the players are, the order of steps | sequence | 3 |
| 2 | the mechanism: why each step happens, what owns each state change | state machine | 3, one re-tests Round 1 |
| 3 | failure and limits: what breaks, retries, timeouts, cost | decision tree | 3–4, re-tests |
| 4 | debug it: a real symptom → where to look → root cause | swimlane | 2–3, re-tests |
| 5 | teach-back: the learner narrates the whole flow | tight recap | 1 box |

Stop at Round 5. If gaps remain, synthesize what was learned and close with the
gaps named explicitly — do not keep a learner in rounds they no longer need.

Newest round sits at the top of the page. Finished rounds collapse into
`<details class="round-past">` folds below, so the learner never scrolls past
history to reach what they are on.

## The loop

```
/teach-a-flow <flow>
  → Round 0: agent asks 1–2 calibration questions in chat
  → agent builds writeup/<flow>-lesson.html from LESSON_SHELL.html  (Round 1)
  → learner reads, types answers into the boxes, clicks Copy (or Download)
    answers, pastes them into the chat
  → agent grades every answer, folds the old round away, writes the next
    layer on top of the SAME file (re-teaching gaps differently)
  → ...until every answer is solid and the learner teaches the flow back
  → agent says explicitly that the learner has understood the flow
```

## Round 0 — calibrate, in chat

Before writing anything, ask one or two chat questions: how much does the learner
already know about this area, and what do they want to be able to do after. Use
the answers to pick where to start and how deep to go. No file is written in
Round 0.

## Building a round

1. **Start from the breadcrumb.** If the project has breadcrumbs, read
   `docs/breadcrumb_analysis/_INDEX.md`, then the matching flow folder
   (`FLOW.md` first, `DETAILS.md` for mechanism, `DEBUG.md` for failure modes
   and the debug round). If the flow has no breadcrumb, or the project has
   none (`../_shared/project-context.md`), trace it in the code first — never
   teach from memory alone.
2. **Verify the facts.** Open the key services and grep the project's env and
   config files (`.env*`, `config/`, the env templates) for every flag the flow
   reads, so quoted defaults are the ones the code actually falls back to, with
   the local or dev override noted.
3. **Handling drift.** If the code contradicts the breadcrumb, teach the code.
   Put the discrepancy on the page as a small note, then fix or flag the
   breadcrumb — a lesson is a drift detector, and the next reader deserves the
   corrected trace.
4. **Pick one layer** from the ladder. One layer per round; do not pad a round to
   look bigger.
5. **Copy `LESSON_SHELL.html`** to `writeup/<flow>-lesson.html` at the workspace root
   (`../_shared/project-context.md`, "Where output goes"). Keep that exact
   filename for every later round — the learner opens one file, always. Set the
   shell's `PAGE` slug to the lesson slug so saved answers never collide.
6. **Fill it in and run the checker:**
   `node <skills-dir>/teach-a-flow/check_lesson.mjs writeup/<flow>-lesson.html`.
   It must pass before you hand the round over.

## The shell and its contract

`LESSON_SHELL.html` is the chrome and the interactive parts. **Change nothing
structural.** Fill the content in; do not re-invent the CSS, the questions
script, or the round markup — that is exactly the drift this shell exists to
stop.

| Class | What it is |
|-------|------------|
| `header` + `.kicker` / `h1` / `.headmeta` of `.chip`s | Top of the page: label, title, a few facts |
| `nav.anchornav` of `a[href="#id"]` | Slim sticky bar of the page's own sections |
| `.round.current[data-round="N"]` | The one round being worked on. Exactly one, always first |
| `<details class="fold round-past" data-round="N">` | A finished round, folded. Summary is a sentence; body holds the grading line and the learner's answers |
| `.answer` + `.qnum` + `.answer-text` | A past answer, kept verbatim. Read-only — never a textarea |
| `section` + `h2.label`, `h3`, `p` | A section with the mono blue-bar label |
| `.card` + `.file` | One player or component, headed by its file/role |
| `ol.walk > li > div` | A numbered sequence of steps |
| `.note` / `.note.blue` | An aside |
| `.tag.built` / `.planned` / `.blue` / `.red` | A status tag |
| `.tablewrap > table` | A table that scrolls sideways (settings, states) |
| `.dgm > .cap` + inline `svg` | A diagram. Every `svg` needs `role="img"` and `aria-label` |
| `.questions[data-round="N"]` + `.qbox[data-round="N"][data-q="M"]` + `textarea` + `.saved` | The questions block and its save indicator |
| `.copyrow` with `#copyBtn` and `#downloadBtn` | Copies/downloads the current round's answers only |

The script reads `PAGE` and the current round's `data-round`, saves each answer
to `PAGE:r<round>:q<number>` in `localStorage`, and restores on load. Past
answers live as `.answer` blocks inside folds, so Copy can never pick up an old
answer. Leave that logic alone.

## How to write the teaching content

- **Read `../_shared/tone.md` first** (and the project's own writing guide, if any). Where it and this skill
  disagree, the teaching rules here win: simpler than the house voice, no
  flourishes, no X-not-Y epigrams.
- **Flow first.** The page teaches what happens and why, in the order it
  happens. File paths and function names are reference footnotes in small mono
  text, never the spine of a sentence.
- **Cover everything related, where it happens.** When a step depends on an env
  flag, a status value, a timeout, a cron, or a table row, name it right there —
  in a "knobs" table or an inline mention — not in an appendix the learner never
  reaches.
- **Simple language, and then simpler.** Short sentences — one idea each.
  Everyday words: "puts in a request", not "files a request". Keep a technical
  term only when the learner must know it (a status, a flag), and explain it in
  the same sentence. No clever flourishes — "atomic hand-raise", "paper trail",
  "the paperwork around it" all go. The test: read a paragraph out loud; any line
  you stumble on gets rewritten.
- **Everyday analogies for the hard parts**, one per hard idea, told once and
  dropped. Define a term in parentheses the first time; after that use it freely.
- **Real examples.** Concrete names and numbers from the project being taught (a real
  function name, a real record id, a real cron string such as `*/10 * * * * *`)
  beat abstract ones. Show the actual snippet when
  it is short enough to read.
- **Diagrams as inline SVG.** No external libraries, no CDN, works from
  `file://`. Use the shell's shape classes. Follow the ladder's diagram column so
  the picture changes kind across rounds: a concept the learner got wrong must
  come back as a *different kind of picture*, not the same one with more words.
- **Look.** Light theme only, house shell only. Nothing rounded, no shadows.

## The questions block

- **3 questions in Round 1, 2–4 after** (one box each), fewer as understanding
  firms up. Every question must be answerable from the round it sits in.
- **Ladder the questions:** name it → explain it → why this order → what would
  break if → debug this symptom. Source the last two from `DEBUG.md`. A round
  that only asks "explain" never tests the understanding that matters.
- **The last question is always the same:** "Which part was unclear, or what do
  you want more detail, examples, or diagrams on next round?" — worded to fit the
  flow.
- **Re-test, don't just re-teach.** Every concept a learner got partial or
  missing last round becomes at least one new question this round, in a fresh
  context — not the same question again.
- **Persistence and copying are already in the shell.** Each textarea saves to
  `localStorage` on input and restores on load. Copy builds `1. <answer>` per
  line, `(not answered)` for blanks, with a manual-select fallback for `file://`;
  Download writes `PAGE-answers-r<round>.txt`. No JS grading, no score, no
  right/wrong reveals — the agent grades.

## Grading an answer round

1. The learner pastes the numbered answers into the chat, or drops the
   downloaded `.txt` in the repo for you to read.
2. Grade each in one chat line: **solid / partial / missing**, with the missing
   bit named. Quote nothing back at length; they just wrote it.
3. Update the SAME html file:
   - Bump the visible round number and the chips in the header.
   - Turn the round that was current into a folded `round-past`: the summary line
     is what it covered plus how the answers went, and the body holds the grading
     line and the learner's answers kept verbatim as `.answer` blocks.
   - Add the new round on top as the one `.round.current`, at the ladder's next
     layer. Re-teach gaps with a *different* analogy, example, or diagram.
   - New questions at the end, including the re-tests above.
   - If grading reveals the page itself was wrong, fix the page and say so
     plainly — never quietly move on.
   - Run `check_lesson.mjs` and make it pass.
4. Say in one chat line what the new round covers and why.

## Completion

The last round is a **teach-back**: one box where the learner narrates the whole
flow from memory, with the tight recap as support. When every answer is solid,
the unclear-parts question names nothing, and the teach-back has no holes, say
explicitly that the learner has understood the flow. Fold that teach-back beside
the other rounds and end the loop. Do not keep a learner in rounds they no longer
need.

## Rules

- **Never invent.** Every status, flag, timeout, and file on the page is verified
  in the breadcrumb or the code; what cannot be verified is marked "unverified"
  on the page or left off it.
- **One file per lesson, ever.** Rounds replace content in place, the filename
  never changes, and nothing but that file is written into `writeup/`. This
  skill's own three files are the only other thing an update touches.
- **The learner's pasted answers are the only input that shapes a round.** No
  round is generated speculatively "while we're at it".
- **Keep the reading budget.** Round 1 ~5 minutes; later rounds ~6–8. If a round
  runs long, move detail to the next round rather than overloading this one.
- **The checker must pass.** A round is not done until
  `node <skills-dir>/teach-a-flow/check_lesson.mjs writeup/<flow>-lesson.html`
  reports no failures.

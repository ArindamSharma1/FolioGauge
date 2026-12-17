# PR review — Reference

## Which repo

The change may live in one repo, or in several repos side by side in one workspace (see
`../_shared/project-context.md`). Find them, do not assume them — which repos are checked out
differs from machine to machine:

```bash
ROOT=$(git rev-parse --show-toplevel)
for d in "$ROOT"/*/; do
  if [ -d "$d/.git" ]; then
    printf '%s\t%s\n' "$(basename "$d")" "$(git -C "$d" remote -v | awk '/\(fetch\)/{print $1"="$2}' | paste -sd' ')"
  fi
done
```

For a single-repo project the loop prints nothing; use the git root itself. Derive the `--repo`
value from the remote URL you actually read, never from a remembered list.

**Pass `--repo` on every `gh` call regardless.** A repo may carry more than one fetch remote —
the same PR number then means two different changes depending which you ask — and `gh` picks a
default you did not choose. If a directory has two fetch remotes, resolve the number against
each and ask which one was meant rather than guessing.

## Several PRs are one change

When more than one PR is handed over, they are one piece of work split across repos, and the
review covers the set. One intent, one page, one overall score, plus a score for each PR so you
can see which repo is holding it up.

This is the only way some findings are visible at all. An enum the web app declares and the API
rejects, a field the frontend reads that only the backend PR creates, a response shape one side
changed and the other still expects. Reviewing each PR alone cannot see any of them.

If the PRs turn out to be unrelated work, say so and review them separately rather than forcing
one intent over the top.

## Keep it short

The page is read in about a minute or it does not get read. Every field has a word cap:

| Field | Cap | Field | Cap |
|---|---|---|---|
| `readiness.why` | 20 | `summary.headline` | 20 |
| dimension `why` | 12 | `summary.body` | 45 |
| PR `readiness.why` | 15 | `out_of_scope` | 30 |
| finding `title` | 10 | `testing.automated` | 30 |
| finding `what` | 20 | `testing.cannot_test` | 25 |
| finding `why` | 45 | step `do` | 20 |
| finding `fix` | 30 | step `expect` | 20 |

A worked review lands near 1,200 words total and under 400 visible before anyone clicks
anything. If a `why` will not fit in 45 words, the finding is two findings or you do not
understand it yet.

**Plain words.** `../_shared/tone.md` governs (and the project's own writing guide, if it has one), and these are the ones that actually showed up and had to
be cut: "vestigial", "canonical", "mock theatre", "backdoors", "surfaces", "materialized". If a
word would make you pause reading the sentence aloud to a teammate, it is the wrong word. Say
"left over", "the standard unit", "tests that only test the mocks", "ways around the check".

## Severity, 1 to 5

Graded against the lines this change touched, not the state of the repo. **5 is worst.**

**5 — Ships broken or unsafe.** A migration that cannot run or loses rows, a dropped auth or
tenant check, a secret in the diff, an endpoint returning another user's data, a crash on the
main path. Someone gets paged.

**4 — Wrong for a real case this change is meant to handle.** A migration with no way back, a
security setting changed with no reason given, an unawaited promise so the error vanishes, a
swallowed error, a caller not updated after a signature change, a comment that documents a check
the code no longer performs so the next person trusts a guard that isn't there. Works in the demo,
fails in the week.

**3 — Real problem, small blast radius.** A bug on a rare path, no test on new branching logic,
a new guard nothing covers, dead code this change added, a comment block this change added that
restates the code line by line, a pattern break that skips something load-bearing like tenant
scoping.

**2 — Friction, not a defect.** Naming that misleads, a long file that got longer, a comment
that no longer matches the code under it, a branch nothing can reach.

**1 — Nit.** A leftover `console.log`, a stray import, a typo in a string nobody sees.

### Error reporting

When changed code fails, the caller, log, or user should receive enough useful available context
to identify what operation or resource failed and, where appropriate, the underlying cause. A
generic message or status such as `failed` or `exit code 1` can be a bug finding when it hides
that context and leaves someone unable to diagnose the failure. Do not flag a generic boundary
message when the caller adds the missing context, and do not recommend exposing secrets or
sensitive inputs. Judge the impact using the severity anchors above; do not assign severity from
wording alone.

### The three bands

Severity says how bad one finding is. The band says what it means for merging, which is the
question people open the page with. **Derived from `sev`, never stored**, so the two cannot drift
apart. The page groups the findings under these headings.

| Band | Severity | Heading says |
|---|---|---|
| Blockers | 5 and 4 | Fix these before this merges. |
| Major | 3 | Real problems. Fix them, here or in a follow-up you have already agreed. |
| Minor | 2 and 1 | Friction and nits. Merging over them is fine. |

The bands are not new judgment, they are the anchors read back. A sev 4 already says "fix in this
change" and a sev 2 already says "ship it, clean it later". Grouping them means a reader does not
have to know the scale to act.

This is also the sharpest check on whether a severity is right. If a finding sits in Blockers and
you would honestly merge without fixing it, it is not a 4. If something is in Minor and you would
hold the merge for it, it is not a 2. Read the bands back before publishing and move anything
that sits under the wrong heading.

Two rules that keep the numbers honest:

- Severity is about the changed lines, not the file's history. A 700-line file that grew by
  four lines is a 2. If this change created the file, it counts at full weight.
- **If you would have to run the system to be sure, it cannot go above 3.** Certainty is part of
  the score. That is the `[Assumption]` rule said in numbers.

## Kinds

Nine, in the order they are read. The dimension is **derived from the kind, never stored**, so
the two cannot drift apart:

| Kind | Dimension | It means |
|---|---|---|
| `migration` | Migrations | A schema change that will not apply, cannot be undone, or loses data |
| `scope` | Scope | A change that does not belong to the stated intent |
| `bug` | Correctness | It does the wrong thing, now or soon |
| `test` | Tests | Nothing would catch it if this broke, or its registry row does not say `implemented` |
| `convention` | Conventions | It ignores the pattern the rest of the repo follows |
| `docs` | Docs | The change moved code without its breadcrumb or contract doc moving with it |
| `dead` | Clarity | Code nothing can reach |
| `slop` | Clarity | Left behind: prints, temp files, stale comments, bloated or misleading comments this change added, committed secrets |
| `improve` | Clarity | Naming, shape, a message that will not help |

**Some kinds have a severity cap, because without them everything drifts to 3.** On a real run,
nine of twelve findings came back sev 3, which is a default rather than a judgment.

- **`improve` never goes above 2.** A suggestion is friction by definition. If it is worse than
  friction it is not an improvement, it is a `bug` or a `convention` finding, so file it as one.
  A comment that only restates the code stays an `improve` finding at 2; one that asserts
  something false or unsafe is a `slop` finding and can reach 4.
- **`convention` sits at 2 unless the deviation causes real risk**, and then it can reach 3. "It
  does not match the other services" is a 2. "It does not match the other services, and the
  thing it skips is where the tenant scoping lives" is a 3.
- **Deployment shape is a `bug`, not a `convention`.** Code that works from a checkout and fails on
  the server (a file read at runtime that the build never copies into `dist/`, Python 3.10 syntax
  for a 3.9 image, a tool the image lacks) is the wrong behavior, so file it under Correctness.
  Look at the project's deployment checklist (or "Server shape" in `../_shared/working-rules.md`)
  and name the question. Raise it as a 3 only when
  the first deployed request would fail; otherwise a 2. **Begin the finding's `summary` with
  "Server:"** and, when any exist, put a line on the page's opening verdict saying how many
  server-shape findings there are and whether any would fail on the first request, so a reader
  sees it without scanning the list.
- **`docs` follows the same shape.** A stale breadcrumb nobody reads is a 2. A contract doc the
  change contradicts without opening is a 3 — someone trusts that doc and it is now wrong. Drive
  the severity from what the stale doc will do to the next person who opens it.

## Readiness, 1 to 5

Severity says how bad one finding is. Readiness says whether the whole thing can go in.
**Here 5 is best.** The two scales point opposite ways because "a sev 5" and "5 out of 5 ready"
are both how people already talk. The colour is what stays constant: red is bad on both.

| Score | Means |
|---|---|
| 4.5 and up | Ready |
| 3.5 to 4.4 | Close |
| 2.5 to 3.4 | Needs another pass |
| 1.5 to 2.4 | A lot to fix |
| under 1.5 | Do not merge |

**The findings set a ceiling. Judgment can only lower it, never raise it.**

| Findings in that dimension | Ceiling |
|---|---|
| any sev 5 | 1 |
| three or more sev 4 | 2 |
| one or two sev 4 | 3 |
| three or more sev 3 | 3 |
| one or two sev 3 | 4 |
| nothing above sev 2 | 5 |

That table is deliberately gentler than it looks like it should be. An earlier version capped a
dimension at 2 for a single sev 4, and the result was that a 3,500-line feature with a thousand
lines of new tests scored a 2. Every real change of any size has a sev 4 somewhere, so that rule
pushed everything into the bottom half and 4 and 5 became unreachable. A scale nothing can score
well on is not measuring anything.

Score below the ceiling when something real is not captured by any single finding, and say what
in the `why`. "Three tests exist and none touch what this changed" is a reason. "It feels risky"
is not. Never score above the ceiling, because that is how a review gets talked into being
kinder than its own evidence.

**A dimension that does not apply gets `score: null`** and drops out of the maths. A docs-only
change is not held back for having no tests, and a change with no schema work is not held back
on Migrations.

A dimension with **no findings** scores 5. A dimension the change **does not touch at all** gets
`null`. Those are different things: tests that exist and are fine is a 5, a docs-only change
that could not have tests is a `null`.

**Overall readiness is the mean of the dimensions that apply**, to one decimal, across every PR
in the set. Write `4.0`, not `4`. It is the average of the seven meters printed right under it, so
anyone can check the headline against them by eye and argue with it.

Two overrides sit on top of the mean, because averaging seven dimensions dilutes a problem that
lives in one of them:

- **Any sev 5 anywhere sets the overall to 1.** Something that ships broken or unsafe is not
  averaged away by six good dimensions.
- **Any sev 4 anywhere caps the overall at 4.4**, so it can never read "Ready". A sev 4 means
  fix it in this change, and a change with one open cannot also be finished. Without this a
  single sev-4 bug in an otherwise clean change averages to 4.6 and calls itself ready.

The mean answers "how good is this work". It deliberately does not answer "can I merge right
now", because one weak dimension no longer drags the headline down. So **name the weakest
dimension separately** — the page prints "Fix first: correctness" under the meters. That is
where the blocking information lives now.

**Each PR also gets its own score**, the same mean over only its own findings.

There is no separate verdict field. The score, its word, and the fix-first line say everything a
verdict enum used to, without a second thing to keep in step.

## Ranking

Deterministic, so two runs produce the same page:

1. Higher `sev`.
2. `traced` before `suspected`.
3. Kind order: `migration`, `scope`, `bug`, `test`, `convention`, `docs`, `dead`, `slop`, `improve`.
4. More `callers` first.
5. File path A to Z, then line ascending.

Write the result into `rank` from 1. **The page renders in array order and never re-sorts**, so
`findings` must arrive sorted.

## Verify before reporting

Nothing a reader hands you goes in unchecked.

- Group the findings by file and open each file **once**, checking every finding that cites it in
  the same pass. A busy file draws four or five findings, and going one at a time reopens it
  every time.
- Re-open the cited `file:line`. Does it say what the finding claims? If not, drop it.
- Is the line in the diff? If not it was already there. Set `in_diff: false` and drop the
  severity by one, or cut it. A PR review is not a codebase audit. (The one exception is a
  `docs` finding — see below. A doc that should have moved with the code is expected to be out
  of the diff; that is the defect, not a reason to down-rank it.)
- Before calling anything dead, check dynamic imports, reflection, string-keyed registries, DI
  containers, decorator-driven routes, and barrel re-exports. Frameworks such as NestJS, Spring,
  Django and React hide callers this way. Check the other repos in the set too.
- Misplaced file? List the sibling directories first. Three files living the same way makes it
  the convention, not slop.
- Never flag test fixtures, examples, templates, generated files, or lockfiles.
- Read the PR's comments. If a person already raised it, set `raised_already: true`. It still
  ranks, but the page says someone got there first.
- Merge duplicates on `file:line` plus root cause. Keep the clearest wording, take the higher
  severity.
- Count what you drop into `checked`. It renders, so a short report reads as deliberately short.

A clean PR is a real result. If nothing survives, the page still gets the summary, the test
steps, and a findings section that says so.

### Migrations get read, never skipped

Migrations are the highest blast radius file in any change, so they are the one thing that never
gets waved through. For every migration in the diff:

- **Does it run on a table that already has rows?** A non-null column with no default, or a
  narrowing type change, fails on real data.
- **Is there a down step**, and does it actually undo the up step?
- **Does anything backfill** the rows that already exist, and does the backfill run before the
  constraint is added?
- **Does it drop or rewrite data** that cannot be recovered?
- **Will it lock a big table** long enough to matter?

The trap worth naming on the page: **CI migrates an empty database.** Every bug in this list
passes CI and fails the first time it meets production data, which is why "the checks are
green" says nothing here.

### Docs and test cases move with the code

Two things a reviewer has to check that a linter cannot: the docs that describe the changed
flow, and the test-registry row that claims a test exists. Check each half only when the project
has that convention (`../_shared/project-context.md`, "Optional conventions"); a project with no
breadcrumbs or no registry gets no finding for lacking them.

The docs half, a `docs` finding feeding the Docs dimension:

- **A breadcrumb tracks every cross-layer flow.** In a project with breadcrumbs
  (`docs/breadcrumb_analysis/`), a documented flow's breadcrumb must move with the code. A change
  that alters a flow and leaves its `FLOW.md`/`DETAILS.md`/`DEBUG.md` behind is a `docs`
  finding — the next person follows the breadcrumb and lands a step early. The same holds for a
  README or doc that documents the changed route, command or setting.
- **A contract doc governs some surfaces, and the change has to open it.** When the project's
  instruction files pair a surface with a doc that governs it ("before changing X, read Y": a
  test dashboard and its spec, the test suites and the testing strategy, the house voice), a
  change to that surface that never touched its contract doc is a finding.

A docs finding is a `docs` kind, so it feeds the Docs dimension and the severity rules above,
not Conventions. Where the change also *ignores* a repo pattern, that is the Conventions
dimension and a separate finding. A docs-only change is still reviewed: that it updates the
right doc, and does not contradict the one it edits.

The test-case half is a `test` finding feeding the Tests dimension, and the tests reader owns it:

- **A test is not real until its registry row says so** (projects with a test registry only; see
  `../_shared/testing.md`): "A test is not real until its row says `status=implemented` and names
  the file. Everything else is a plan, not a claim." A change that adds a test or a behaviour and
  leaves the row `planned` (or adds no row) is a finding, kind `test`, on the Tests dimension. A row that says
  `implemented` with no `test_file` is the same finding. The row and the code move in the same
  change.

A `docs` finding does not obey the usual `in_diff` rule, because its whole point is usually that
the doc did **not** move. The doc it names is rarely in the diff — that is the defect. Keep
`in_diff: false` and do not drop the severity for it; the root cause is the changed code that
should have pulled the doc along. The one case where `in_diff` matters as usual is a doc that
*was* edited and edited wrong, where `in_diff: true` and the usual severity holds.

## The `[Assumption]` convention

Most of a review is fact. The useful parts, what will break and who it hurts, are a reading of
the diff. A reader cannot tell them apart unless you say so.

Prefix any inferred sentence with `[Assumption]`. The page turns the marker into a small tag so
the sentence still reads, and the literal string stays in the JSON so it stays greppable.

- **Fact, stays bare:** what a changed line does, an enum value, a file location, a call site
  you grepped and read, a config default, a test that exists.
- **Inference, gets marked:** what will break, who it affects, why the author probably did it,
  what to look at next.

Rule of thumb: if you would have to run the system to be sure, mark it. A bug you traced through
the diff is a fact. A bug you suspect is not.

## Schema

```json
{
  "product": "short name for the whole change",
  "reviewed": "How this was made and how much to trust it.",
  "model": "Exact model ID that wrote the review, plus the readers' model when it differs.",

  "readiness": {
    "score": 4.0,
    "why": "One spoken sentence, 20 words.",
    "dimensions": [
      { "id": "correctness", "label": "Correctness", "score": 2, "why": "12 words naming what set it." },
      { "id": "scope",       "label": "Scope",       "score": 2, "why": "..." },
      { "id": "migrations",  "label": "Migrations",  "score": null, "why": "No migration in this change." },
      { "id": "conventions", "label": "Conventions", "score": 3, "why": "..." },
      { "id": "tests",       "label": "Tests",       "score": 2, "why": "..." },
      { "id": "docs",        "label": "Docs",        "score": 4, "why": "The breadcrumb and registry row moved with the code." },
      { "id": "clarity",     "label": "Clarity",     "score": 4, "why": "..." }
    ]
  },

  "prs": [
    { "number": 39, "title": "…", "url": "…", "repo": "owner/name", "author": "…",
      "base": "main", "head": "feat/…", "merge_base": "520c369",
      "state": "open", "draft": false,
      "files_changed": 7, "added": 1337, "removed": 90,
      "checks": "passing | failing | none",
      "readiness": { "score": 1, "why": "15 words." } }
  ],

  "summary": {
    "headline": "One sentence. A non-author reads it and knows what changed.",
    "body": "Up to 45 words, including the part that will surprise someone.",
    "changes": [ { "id": "…", "area": "…", "repo": "owner/name", "what": "One sentence.",
                   "files": ["…"] } ],
    "out_of_scope": "Optional. What this does not do that someone will assume it does."
  },

  "testing": {
    "setup": [ { "repo": "owner/name", "cmd": "npm run start:dev" } ],
    "steps": [ { "id": "…", "n": 1, "do": "…", "expect": "…",
                 "where": "http://localhost:3000/…", "covers": ["finding-id"] } ],
    "automated": "What the tests do and do not cover, 30 words.",
    "cannot_test": "Optional. What you cannot check by hand, and why."
  },

  "findings": [
    { "id": "migration-non-null-no-default", "rank": 1, "sev": 5,
      "kind": "migration", "confidence": "traced", "repo": "owner/name",
      "title": "10 words. A statement, not a label.",
      "file": "src/migrations/…", "line": 11, "lines": "9-14", "fn": "up",
      "evidence": "the literal line, byte for byte",
      "what": "One spoken sentence, factual only, never carries [Assumption].",
      "why": "Up to 45 words. Inferred sentences carry [Assumption].",
      "fix": "What to do, 30 words, actionable without a follow-up question.",
      "in_diff": true, "callers": 0, "raised_already": false }
  ],

  "checked": { "raised": 34, "kept": 10, "dropped": 24 }
}
```

## Field rules

| Field | Marked? | Notes |
|---|---|---|
| `id` | — | **Permanent.** Keys the reader's saved notes. File basename plus the problem. Never rename after publishing. |
| `rank` | — | Integer from 1. The page renders in this order. |
| `sev` | — | 1 to 5, 5 worst. `suspected` caps it at 3. |
| `kind` | — | One of the nine. The dimension follows from it, so there is no `dimension` field. |
| `repo` | — | Which repo the finding is in. Shown only when the set has more than one. |
| `confidence` | — | `traced` means you followed it in the code. `suspected` means you would have to run it. |
| `title` | — | A statement. If it needs a comma it is too long. |
| `file` `line` `lines` `fn` | — | **Copied, not recalled.** `fn` is the anchor of record, `line` drifts. A `docs` finding cites a doc, not a function — use the doc's heading as `fn`, or `null` when none applies. |
| `evidence` | — | **The literal line, byte for byte.** Never paraphrase. This is what makes the finding checkable in ten seconds. |
| `what` | never | One sentence. **Factual only.** This is the line the drawer leads with. |
| `why` | yes | Consequences, intent, advice. All marked. |
| `fix` | yes | Usually part inference. Mark the inferred half. |
| `in_diff` | — | `false` means it was already there. Drops severity by one — except for `docs` findings, where a missing doc is the point (see "Docs and test cases"). |
| `callers` | — | From the one-hop grep. Breaks ranking ties. |
| `raised_already` | — | Someone already said it on the PR. Ranks normally, shows in the facts table. |
| `readiness.score` | — | 1 to 5, **5 best**, one decimal. Mean of the dimensions that apply. A sev 5 anywhere forces 1. |
| `prs[].readiness` | — | Same mean over that PR's own findings. |
| `covers` | — | Finding ids a test step would catch. Renders as a link into that finding. |
| `checked` | — | Honesty counters. Renders in the footer. |

## Page anatomy

The page is built by the `writeup` skill and looks like every other writeup: one column, plain
HTML with its own `<style>` per writeup's "How it looks", no scripts, nothing interactive. Everything is visible on the
page — no drawers, no meters, no badges. `<details>` is allowed only for the test steps when the
page runs long.

Top to bottom: the score and its one sentence, a line per PR with its own score, the seven
dimensions as a small table, the findings grouped under Blockers / Major / Minor, what changed,
how to test, and a footer sentence naming the merge-base SHAs and saying nothing was run.

Each finding is a short run of prose in this order, so a reader can stop anywhere and still have
got something:

1. **The title** as a heading, with severity and kind said in words ("severity 3, bug")
2. **The short version** — `what`, one factual sentence
3. **Why it matters** — `why`, with `[Assumption]` kept inline as plain text
4. **The code** — the `evidence` line in a `<pre>`, so the claim is checkable without leaving
   the page
5. **What to do** — `fix`
6. `file:line`, and confidence when it is `suspected`

## Structural guidance

- **Fewer findings, better checked.** Six real ones beat twenty nobody reads. Past about a
  dozen, the low end is padding.
- **Every finding needs `evidence`.** No line quoted means it did not get verified.
- **At least one test step should try to break it.** The happy path is not how anyone meets a
  bug.
- **A step with `covers` is worth more than one without**, because it ties the two halves of the
  page together.
- **Name real things.** Real files, real endpoints, real env vars.

## Worked example

`review.example.json` is a complete two-PR review: thirteen findings across seven kinds and five
severities, one `raised_already`, a dimension scored `null`, five test steps, and per-PR scores.
Every field is inside its cap, so it doubles as proof the caps are livable. It is the working
shape for the verify and scoring steps — the finished page is prose built from it by the
`writeup` skill, and the JSON itself never ships.

---
name: testing-score-audit
description: Judge the test suites in this project and write it up as one HTML page a person reads in a few minutes — a score out of 5 per codebase, six dimension scores (untested surface, assertion strength, failure coverage, honesty, isolation, speed), a run line showing what actually passed and failed, and a ranked list of findings each pointing at the test file to open. Reads the tests and runs the suites. Never writes a test, fixes a test, updates a snapshot, or changes a source file. Triggers on - 'audit our tests', 'how good is our test suite', 'testing audit', 'test quality', 'what isn't tested', or /testing-score-audit.
---

# Testing score audit

Reads the test suites behind this project, runs them, and writes up how good each one is, what
the biggest gaps are, and what to do first. The score comes first, per codebase, because the
question is "can we trust these tests", and the rest of the page explains the number.

It reads test files and it runs the suites. It never writes a test, fixes a failing one, updates
a snapshot, passes `-u`, or touches a source file. Every finding is derived from a test file it
read and a command it ran, nothing else.

Four files in this skill's base directory drive it, plus the house voice doc:

- `../_shared/tone.md` — the house writing voice (plus the project's own writing guide, if any). Read it
  before writing any prose. It governs every string that lands on the page.
- `TASTE.md` — the failure modes specific to a testing report: say the fact not the jargon, one
  fact is one finding, the cold-reader gate, the pixel gate. Read it before you build the page
  and before you sign off on it.
- `REFERENCE.md` — the standard the score is read against, the rubric anchors, the likelihood ×
  risk severity grid, the overrides, the word caps, the verify gate, and the schema. Read it
  before writing the audit data.
- `audit.example.json` — a complete two-codebase audit, one scored and one unscored, every field
  inside its cap. It is the working shape for the scoring and verify steps, not a file that ships.
- `../writeup/SKILL.md` — the page. Step 9 cannot run without it.
- `../_shared/project-context.md` — how to find the repos, commands and logs without asking.

The finished page is built by the `writeup` skill, so this audit looks, feels and reads like
every other writeup: same shell, same type, same voice. This skill produces the
content; writeup produces the page.

## What this is not

Not a coverage tool and not a rubber stamp. It does not write tests, fix failing ones, update
snapshots, or change a line of source. It runs the suites to see what passes and fails — that is
the whole point, it is what a static read cannot do — but it changes nothing while doing it. It
is not a code review either: a bug in the source is only this audit's finding if no test would
catch it. If a suite is in good shape it says so, and that is a finished audit.

## Step 0 — ask which repos, say what will happen, then stop

Hard stop before anything runs.

Ask which repos to audit. Do not assume a set. A repo the person names is in scope; a repo added
next year should just work. For each named repo, discover before you run anything:

- the test runner and its version, from `package.json` and the config file
- the real test script names, read off `package.json`, not assumed
- whether the runner is actually installed (`node_modules/.bin`)

Then say plainly, before running a thing: which repos, which commands, roughly how long each
takes. If a suite needs a database or a service that is not up, say so and **do not hang waiting
for it.** The backend e2e config is exactly this case — its `globalSetup` runs `migration:run`
then `seed:run` against `DB_DATABASE`, so it cannot run without a dedicated test database. Report
that as a fact and move on; do not try to start one.

## Step 1 — decide whether each codebase can be scored

Two conditions, checked per repo:

1. **Does the test command actually run.**
2. **Is there enough of a suite to measure** — meaningful test files against source files, not a
   handful of helper tests against several hundred source files.

Pass both → **scored.** Full six dimensions, findings, run strip, the works.

Fail either → **unscored.** That codebase gets a short section instead: what the test command
does, what actually runs, what fraction of the code is touched, and what would have to happen
before a score would mean anything. Four sentences and stop. No findings list, no dimension scores, no
number.

This is a condition you check, not a fact you hardcode. Do not write "the frontend is unscored"
into the skill or the page logic. When a repo that fails today grows a real suite, the same rule
should start scoring it without anyone editing anything. Rediscover it every run.

## Workflow

**1. Discover the runners.** `REFERENCE.md` says how to find the service repos and read each
one's runner, version, real script names, and whether it is installed. Read, do not assume.

**2. Run the suites.** This is the part a static read cannot do, and it is where most findings
become evidence instead of judgment. Per scored repo:

- Run the suite. Record total, passed, failed, skipped, wall clock.
- **Run it twice.** Anything that changes result between the two runs passed once and failed
  once, and that is a finding. Do not call it "flaky" on the page — say what happened.
- Record per-file timing. A uniform floor under every file is compile overhead, not test work,
  and it is **one** finding, not one per file.
- **Do not run coverage as a blocker.** If `--coverage` does not finish quickly, record that it
  did not and move on. That nobody can casually check coverage here is itself worth saying.
- **Never fix a failing test. Never update a snapshot. Never pass `-u`.**

**3. Build the test map.** One structure, built once, that every reader works from. Nothing
downstream re-runs the suite or re-greps the tree. `REFERENCE.md` has the two halves — per test
file (path, repo, unit or e2e, case count, assertion count, matcher breakdown, pass/fail/skip
from the real run, wall clock, what it imports and stubs) and per source area (classes, guards,
interceptors, pipes, services, components — which have a test and which do not, error assertions
against total). **Every count records the command that produced it.** That is what makes the
provenance rule enforceable — every number on the page traces to a row here.

**4. Six readers in parallel.** Launch six sub-agents at once, on a mid-tier model ("Delegation" in `../_shared/working-rules.md`; without sub-agents, run the six readers yourself one after another and say so on the page). Each gets the test-map
slice it needs, the rubric, `../_shared/tone.md`, the word caps, and nothing else.

| Reader | Looks for |
|---|---|
| **untested surface** | Guards, interceptors, pipes, injectables, background jobs, components with no test. Permission and auth checks first — a later refactor deletes them silently and nothing notices. |
| **assertion strength** | Tests that assert nothing, assert only on their own mock, or assert existence rather than value. Expect a low count on a good backend — a reader that invents findings to look useful is the failure mode. |
| **failure coverage** | Are errors, guards, empty and boundary cases tested, or only the happy path. Are the error assertions on the paths that matter. |
| **honesty** | Does a passing test mean what its name says. Failing tests nobody fixed, skipped tests, snapshots updated blindly, documented commands that do not work. |
| **isolation** | Order dependence, shared state, real clocks with no fake timers, real network, real database. |
| **speed and ergonomics** | Is the suite fast enough that people run it. Compile overhead, coverage that will not finish, anything that makes running tests a chore. |

Tell every reader plainly: **an empty list is a correct answer.** Report only genuine findings.
Do not pad to reach a count and do not drop a real one to fit under a cap. If three exist, report
three.

**5. Verify, a file at a time.** Group findings by test file, open each file once, check every
finding citing it in the same pass. Duplicates collapse here. Each finding gets `traced` or
`suspected`, and `suspected` caps at severity 3. **One fact is one finding** — eighty-five
untested injectables is one finding carrying a count, not eighty-five findings; a compile cost
paid by every suite is one finding. The characteristic slop of a testing report is the same
sentence repeated with different paths. Count what you dropped into `checked`.

**6. Score.** Severity is derived, not asserted. Each finding carries two axes — **likelihood**
(how likely this code is to break) and **risk** (how bad it is when it does) — and the severity
falls out of the grid in `REFERENCE.md`. Show both axes on the finding, so someone who disagrees
argues with an axis, not with the number. Then six dimensions, each out of 5, `null` for one that
does not apply: untested surface, assertion strength, failure coverage, honesty, isolation,
speed. **Overall is the mean of the ones that apply, to one decimal, per repo. No combined
average across repos.** Then the overrides in `REFERENCE.md`: a sev 5 forces that repo to 1, a
sev 4 caps it at 4.4, and **any failing test caps the overall at 2 with the finding itself at
sev 5** — a skipped test counts as failing. Name the weakest dimension as what to fix first.

**7. Read the bands back, then cut.** Blockers (5 and 4), Major (3), Minor (2 and 1). Ask the
plain question at each heading — would you honestly ship without fixing what is under Blockers,
would you hold a release for anything under Minor. Then enforce the word caps from `REFERENCE.md`
and read the page out loud; any word you would not say to a teammate comes out.

**8. Run the cold-reader gate.** From `TASTE.md`. One pass reads only the page — no code, no test
output, no memory of this conversation — and has to answer two questions: what is wrong with
these test suites, and what do I do first. Where it stumbles, fix the page.

**9. Build the page with the `writeup` skill.** Invoke `writeup` and follow it: read
`../_shared/tone.md`, build one self-contained HTML page with its own `<style>`, following "How it looks" in `../writeup/SKILL.md`, and set the `<title>`.
The audit JSON is the working shape you scored against — it never ships, and there is no JSON
island on the page.

One of writeup's rules bends here, deliberately, and only this far: writeup bans scores,
severities and next-steps sections **nobody asked for**. This audit is asked for exactly those —
the score out of 5, the per-dimension scores, the severity per finding and the run results ARE
the content. They go on the page as plain sentences and plain tables, not as meters, badges,
drawers or colour-coded chips.

For every finding, **read the exact lines named in `location` off disk and quote them in a
`<pre>`** — nobody retypes source into a report, so nothing on the page can be subtly wrong and
every finding is checkable by opening the file. Escape `<` as `&lt;` in that block, or a
TypeScript generic disappears into the markup.

Then **open it in a browser and look at it.** Not review the HTML — look at the rendered result.
The page is not done until someone has (`TASTE.md`, the pixel gate).

Output goes to **`docs/testing-audit/<name>-<date>-<time>.html`** under the workspace root
(`../_shared/project-context.md`). Create the directory if it is not there. `<name>` is the joined repo names, `<date>` is `YYYY-MM-DD`, and
`<time>` is `HHMM` (24-hour, local), so re-running on the same day never overwrites the last page
— e.g. `api+web-2026-08-09-1847.html`. Build the path with
`date +%Y-%m-%d-%H%M`, never a typed-in timestamp. Never write into an audited repo — one page
covers the set and does not belong in any one of them. That HTML file is the only artifact
this skill produces — no JSON, no markdown summary, no scratch notes left behind anywhere in
the repo.

**10. Report back.** Where the file went, each repo's score and the one sentence behind it,
findings per severity, and plainly, anything you could not follow or could not run.

## How fixes are written

Every finding ends in a test someone writes, never a source change. A `fix` names the test file
to open or create, the behaviour to assert, and where — not "add a null check to the service".
This audit judges tests; the fix is always a test. The page carries one copy-pasteable
remediation prompt at the end, keyed to the finding ids, so the report turns straight into the
next task.

## Honesty rules that go on the page

Each appears **once**, near the top, not repeated per finding:

- The suites were run, but nothing was fixed. No test was written, no snapshot updated, no source
  changed.
- Coverage was not measured, and why (it did not finish, or it is not wired). A coverage number,
  if one appears at all, appears next to what it does not tell you.
- Which repos were audited and which were not, and which were scored versus set aside as
  unscored.

## Cadence

- Finding `id` values are permanent. Add findings freely, never rename, delete when fixed rather
  than marking them done. An old finding sitting in a report is how people stop trusting it.
- `ran` names the day the suites were run, because a passing or failing count is only true for
  the commit it ran on. A stale page is then obvious.
- Say plainly, on the page, that the suites were run and nothing was changed.

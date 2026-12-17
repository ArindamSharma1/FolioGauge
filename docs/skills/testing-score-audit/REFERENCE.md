# Testing score audit — Reference

## Which repos

The project may be one repo, a monorepo, or several repos side by side in one workspace
(`../_shared/project-context.md`). Find the repos (or packages), do not assume them — a fresh
checkout can have a different set than one that has been running a while. For nested repos:

```bash
ROOT=$(git rev-parse --show-toplevel)
for d in "$ROOT"/*/; do
  [ -f "$d/package.json" ] && echo "node: $(basename "$d")"
  [ -f "$d/pyproject.toml" -o -f "$d/setup.py" ] && echo "python: $(basename "$d")"
done
```

For a single repo the loop prints nothing; check the git root itself (and, in a monorepo, each
package folder) the same way. The worked rules below are for Jest/Vitest and pytest; for another runner
(`go test`, `cargo test`, JUnit), read its config and scripts the same way.

For each repo the person names, read four things before you run anything, and record the command
for each:

- **Runner and version** — the `jest`/`vitest`/`react-scripts` line in `package.json`
  dependencies, and the config file (`jest` block in `package.json`, `jest.config.*`,
  `vitest.config.*`).
- **The real script names** — read the `scripts` block. Do not assume `npm test` maps to the
  runner you expect. It may call `react-scripts test` while the app builds with Vite.
- **Is the runner installed** — `ls node_modules/.bin | grep -E 'jest|vitest|react-scripts'`. A
  script that names a runner that is not on disk cannot run, and that is the first thing to know.
- **What needs a service** — an e2e config with a `globalSetup` that runs migrations or seeds
  needs a database. Read the config, name the requirement, and do not try to start one.

Typical surprises worth checking for: a web app whose `npm test` calls `react-scripts` that is
not installed, an e2e suite that silently needs a database, a Python package with no test
runner configured. Rediscover the set every run.

## Running the suites

Everything a static read cannot tell you comes from here, so run, but change nothing.

- Run each scored suite with the runner's non-interactive flag (`jest --ci`, `vitest run`) so it
  exits instead of watching. Record total, passed, failed, skipped, wall clock (`/usr/bin/time
  -v` gives the wall clock).
- **Run it twice.** A test that passes once and fails once is a finding — say exactly that on the
  page, never "flaky".
- Record per-file wall clock. A near-identical floor under every file is compile overhead
  (`ts-jest` transforming on the fly), not test work. One finding, carrying the floor and the
  file count, never one per file.
- **Coverage is not a blocker.** Run it once if it is wired, but give it a bound. If it does not
  finish inside a couple of minutes, record that it did not finish and the command you ran, and
  move on. Coverage that nobody can casually run is itself a finding.
- **Never** fix a failing test, update a snapshot, pass `-u`, or edit source to make a suite go
  green. If a suite is red, the red is the result.

## Building the test map

One structure, built once. Every reader works off it and nothing re-runs the suite or re-greps
the tree. Every count carries the command that produced it, so the provenance rule downstream is
enforceable.

**Per test file:**

| Field | From |
|---|---|
| path, repo, `unit`/`e2e` | the file list and the config's `testRegex` |
| test case count | the runner's own report (authoritative), not a grep — `it.each` fools a grep |
| assertion count, assertions per case | `grep -c 'expect(' <file>` |
| matcher breakdown | which are argument-checked (`toHaveBeenCalledWith`, `toEqual`) vs bare (`toHaveBeenCalled`, `toBeTruthy`, `toBeDefined`) |
| pass / fail / skip | the real run, per file |
| wall clock | the real run, per file |
| imports and stubs | what the file pulls in and what it replaces with a mock |

**Per source area:**

| Field | From |
|---|---|
| classes, guards, interceptors, pipes, services, components | `grep -rl '@Injectable'`, `*.guard.ts`, `*.tsx`, and the like |
| which have a matching test file and which do not | the test-file list against the source list |
| error assertions against total assertions | `grep -c 'toThrow\|\.rejects'` against `grep -c 'expect('` |

## The standard the score is read against

This is the most valuable thing the skill produces. The score is a reading against it. Someone
who disagrees with a finding should be able to read the rubric and argue with it, not with the
tool.

**The spine of all six dimensions is one question: would this test fail if the thing it tests
were broken?** Each dimension is a different way that goes wrong.

| Dimension | 1 (bad) looks like | 5 (good) looks like |
|---|---|---|
| **untested surface** | The guards, the injectables, the components that carry the risk have no test at all. A refactor deletes an auth check and every suite stays green. | The load-bearing code — permission checks, money, the paths a person hits — each has a test that would go red if it broke. |
| **assertion strength** | Tests that assert nothing, assert only that a mock was called, or assert a value exists rather than that it is right. A receipt, not a test. | Tests assert the actual value — the transformed output, the payload sent, the thrown error's body. `blockly-migration.service.spec.ts` asserts the exact XML; that is a 5. |
| **failure coverage** | Only the happy path. No error case, no empty input, no boundary, no guard-denies-access test. | The error paths that matter are tested. `python-template.util.spec.ts` asserts both the rendered output and the thrown error's payload; that is a 5. |
| **honesty** | Failing tests nobody fixed, skipped tests hiding a gap, snapshots updated blindly, a documented `npm test` that does not run. | Every passing test means what its name says. Zero skips. The documented commands work. Red is fixed, not deleted. |
| **isolation** | Tests depend on order, share mutable state, use the real clock, hit a real network or database. | Each test stands alone. Collaborators are stubbed, time is controlled where it matters, no suite needs the outside world. |
| **speed** | The suite is slow enough or awkward enough that people stop running it. Coverage never finishes. | Fast enough to run on every change. `instrument-routing.spec.ts` is red right now precisely because someone ran it and it caught a regression — a suite people run. |

**Bless the house conventions rather than fighting them.** Most specs here construct the class
directly with hand-built stubs (`stubRepo`, `stubModuleRef`) instead of using
`createTestingModule`. That is the pattern, it is consistent, and the standard describes it
rather than pushing people toward what the Nest docs show. A hand-built stub that asserts the
right value is a 5; a `createTestingModule` that asserts nothing is a 1.

**Name the stack-specific failures separately** — they differ:

- **NestJS:** a testing module mocked so thoroughly the test exercises nothing real. A controller
  test that checks routing and never the guard. A repository call asserted as "was called" rather
  than "produced the right row".
- **React:** assertions on implementation rather than on what a person sees. Queries by test id
  and class name instead of role and text. Network mocked so completely that a changed API field
  breaks production while every test stays green.

One principle carries even where this codebase has no instance of it: **a test that asserts the
write happened, rather than that the written thing is right, is not a test — it is a receipt.**
Keep the rule. Do not hunt for a shape that is not there.

## Severity — derived from a grid, never asserted

Every finding carries two axes. The severity falls out of the grid, and both axes go on the page
so someone who disagrees argues with an axis rather than the number.

- **Likelihood** — how likely is this code to break. `high` / `medium` / `low`.
- **Risk** — how bad is it when it does. `high` / `medium` / `low`.

| | Risk: high | Risk: medium | Risk: low |
|---|---|---|---|
| **Likelihood: high** | 5 | 4 | 3 |
| **Likelihood: medium** | 4 | 3 | 2 |
| **Likelihood: low** | 4 | 2 | 1 |

Read the corners. High risk and high likelihood is a **5** — the thing breaks often and hurts
when it does. High risk and low likelihood is a **4**, which is right: an untested admin guard
rarely changes, but when a refactor drops it, someone sees another tenant's data. It should read
as serious. Low risk and low likelihood is a **1** — a nit.

**5 is worst.** Leaving severity to judgment is how everything drifts to 3, so derive it from the
grid every time.

Two rules on top:

- **`suspected` caps at 3.** If you would have to run the app or watch production to be sure the
  finding is real, it cannot go above 3. Certainty is part of the score.
- **A failing or skipped test is always a sev 5.** Not a judgment — a red test caps the whole
  repo (see the overrides), and the finding that carries it is a 5. A skipped test counts the
  same, because deleting the red test is the most common way to dodge the cap.

### The three bands

Derived from `sev`, never stored, so the two cannot drift apart:

| Band | Severity | Means |
|---|---|---|
| Blockers | 5 and 4 | Fix before the next release. The thing this does not test will bite. |
| Major | 3 | Real gaps. Fix them, here or in a follow-up you have agreed. |
| Minor | 2 and 1 | Friction and nits. Living with them is fine. |

Read the bands back before publishing. If something sits in Blockers and you would ship the next
release without writing that test, it is not a 4.

## Kinds and dimensions

The kind and the dimension are one-to-one here, but `dimension` is still stored on the finding so
the renderer never has to compute it.

| Kind | Dimension | It means |
|---|---|---|
| `untested` | untested surface | Code that carries risk has no test that would catch it breaking |
| `assertion` | assertion strength | A test that asserts nothing, asserts a mock, or asserts existence not value |
| `failure_coverage` | failure coverage | Only the happy path is tested; errors, guards, boundaries are not |
| `honesty` | honesty | A passing test does not mean what its name says, or a red/skipped test is hiding a gap |
| `isolation` | isolation | Order dependence, shared state, real clock, real network, real database |
| `speed` | speed | The suite is slow or awkward enough that people stop running it |

## Scoring — per repo, never combined

Averaging two unrelated suites gives a number that means nothing, so each repo keeps its own
score and its own six dimension scores.

- Six dimensions, each out of 5. A dimension the suite does not touch gets `score: null` and
  drops out of the maths. A dimension with no findings scores 5.
- **Overall is the mean of the dimensions that apply, to one decimal.** Write `3.0`, not `3`. It
  is the average of the six dimension scores printed under it, so anyone can check it by eye.
- Three overrides on top, all of them:
  - **Any sev 5 in that repo forces its overall to 1.**
  - **Any sev 4 in that repo caps its overall at 4.4**, so it can never read "In good shape" with
    an open blocker.
  - **Any failing or skipped test caps the overall at 2**, and the finding that carries it is a
    sev 5 — which, with the first override, drives the repo to 1. The two say the same thing from
    both ends: a suite with red in it cannot score well, and you cannot dodge that by deleting the
    red test, because a skip caps it too.
- **Name the weakest dimension** per repo — the page prints "Fix first: failure coverage" under
  that card. The mean says how the suite reads; the weakest says where to start.

The findings set a ceiling and judgment can only lower it. Score below the ceiling when something
real is not captured by any single finding, and say what in the dimension `why`. Never above it.

## Unscored repos

A repo that fails either step-1 condition is **not** given a low score — a low score is a bad
measurement, and this is the absence of one. It gets a short section: what the test command does,
what actually runs, what fraction of the code is touched, and what would have to change before a
score means anything. Four sentences. No dimension scores, no findings, no number. Say plainly it is set
aside, not failing.

## Keep it short

The page is read in a few minutes or it does not get read. Every field has a word cap:

| Field | Cap | Field | Cap |
|---|---|---|---|
| repo `verdict` | 18 | finding `title` | 10 |
| dimension `why` | 12 | finding `what` | 20 |
| honesty line | 30 | finding `why` | 45 |
| unscored `note` (each) | 25 | finding `fix` | 30 |
| `remediation.intro` | 30 | finding `evidence` | 25 |

**Plain words.** `../_shared/tone.md` governs. Say "this test passed in one run and failed in the next", not
"the suite is flaky". Say "three tests are failing", not "the suite is unstable". If a word would
make you pause reading the sentence aloud to a teammate, it is the wrong word.

## Verify before reporting

Nothing a reader hands you goes in unchecked.

- Group findings by test file and open each file **once**, checking every finding that cites it in
  the same pass.
- Re-open the cited `location`. Does the file really say what the finding claims? If not, drop it.
- **One fact is one finding.** Eighty-five untested injectables is one finding with `count: 85`,
  not eighty-five findings. A compile cost paid by every suite is one finding. Merge duplicates on
  root cause, keep the clearest wording, take the higher severity.
- **An empty list is correct.** A reader that invented findings to look useful gets its findings
  dropped here. Do not pad.
- Each finding gets `traced` or `suspected`. `suspected` caps at 3.
- Count what you drop into `checked`. It renders, so a short report reads as deliberately short.

A suite in good shape is a real result. If nothing survives for a repo, its card still scores and
the findings list says so.

## The `[Assumption]` convention

Most of an audit is fact — a pass count, an assertion count, a missing test are all read straight
off the run or the tree. The useful parts, what breaks and who it hurts, are a reading of that. A
reader cannot tell them apart unless you say so.

Prefix any inferred sentence with `[Assumption]`. The page turns the marker into a small tag. "246
of 249 tests pass" is a fact. "This guard will be dropped in a refactor and nothing will notice"
is an assumption.

## Schema

```json
{
  "audited": "How this was made and how much to trust it.",
  "ran": "2026-08-09",
  "honesty": [
    "The suites were run, but nothing was fixed. No test written, no snapshot updated, no source changed.",
    "Coverage was not measured — jest --coverage did not finish inside three minutes. No coverage number is claimed.",
    "Two backends were audited and scored. The React app was set aside as unscored. The Python SDK was out of scope."
  ],

  "repos": [
    {
      "id": "inventory-api",
      "name": "inventory-api",
      "scored": true,
      "runner": "Jest 29 + ts-jest",
      "score": 2.0,
      "verdict": "One spoken sentence, 18 words.",
      "fix_first": "honesty",
      "run": {
        "tests": 249, "passed": 246, "failed": 3, "skipped": 0,
        "wall": "24.5s", "cmd": "npx jest --ci",
        "note": "Same 3 failures in both runs — deterministic, not flaky."
      },
      "dimensions": [
        { "id": "untested",         "label": "Untested surface", "score": 2,    "why": "12 words naming what set it." },
        { "id": "assertion",        "label": "Assertion strength","score": 4,    "why": "..." },
        { "id": "failure_coverage", "label": "Failure coverage",  "score": 3,    "why": "..." },
        { "id": "honesty",          "label": "Honesty",           "score": 1,    "why": "Three tests are failing." },
        { "id": "isolation",        "label": "Isolation",         "score": 4,    "why": "..." },
        { "id": "speed",            "label": "Speed",             "score": 2,    "why": "..." }
      ]
    },
    {
      "id": "inventory-web",
      "name": "inventory-web",
      "scored": false,
      "runner": "react-scripts (not installed); app is Vite 6",
      "notes": [
        "npm test runs react-scripts test, and react-scripts is not in node_modules.",
        "The only real tests are three hand-rolled .mjs files covering Blockly helpers.",
        "Two of those three fail when run with node; one passes.",
        "A real runner and tests on the components would have to exist before a score means anything."
      ]
    }
  ],

  "findings": [
    {
      "id": "nest-migration-registry-red", "rank": 1, "sev": 5,
      "kind": "honesty", "dimension": "honesty", "confidence": "traced",
      "repo": "inventory-api",
      "test_file": "test/migration-registry.spec.ts",
      "location": "test/migration-registry.spec.ts:40-44",
      "likelihood": "high", "risk": "high", "count": null,
      "title": "A test has been red for a while",
      "code": "expect(derived).toEqual([]);  // real json now yields [\"load\"]",
      "evidence": "1 of 249 fails both runs, npx jest --ci, migration-registry.spec.ts",
      "what": "The test expects an empty array; the real migration-rules.json now yields one entry.",
      "why": "The rules file changed and the test's hardcoded expectation did not. [Assumption] Nobody has run this suite green in a while, so it no longer guards the registry.",
      "fix": "Update the expected constant in migration-registry.spec.ts to match the current migration-rules.json, then confirm the suite is green."
    }
  ],

  "remediation": {
    "intro": "Paste this to a coding agent. Keyed to the finding ids above.",
    "prompt": "Write the missing tests below. Do not change source to make them pass. ..."
  },

  "checked": { "raised": 22, "kept": 9, "dropped": 13 }
}
```

## Field rules

| Field | Marked? | Notes |
|---|---|---|
| `id` | — | **Permanent.** `<repo-short>-<file>-<problem>`. Never rename after publishing. |
| `rank` | — | Integer from 1. The page renders in this order, never re-sorts. |
| `sev` | — | 1 to 5, 5 worst. Derived from the grid. `suspected` caps at 3. A red/skipped test is 5. |
| `kind` | — | One of the six. |
| `dimension` | — | Which dimension it feeds. Stored so nothing on the page has to compute it. |
| `repo` | — | Which repo. Drives which card it scores against. |
| `test_file` / `source_file` | — | The file the finding is about. A `untested` finding names the source file with no test. |
| `location` | — | `path:startLine-endLine`. The build reads these exact lines into `code`. |
| `likelihood` `risk` | — | `high`/`medium`/`low`. Both render on the finding. The grid derives `sev` from them. |
| `count` | — | For a finding carrying many instances (85 untested injectables). `null` when it is one thing. |
| `confidence` | — | `traced` read off the file and the run. `suspected` would need running the app. |
| `code` | yes-ish | The exact source lines from `location`, **read off disk at build, never retyped.** Escape `<` as `\u003c`. |
| `evidence` | — | The numbers, each traceable to a command. 25 words. |
| `what` | never | One factual sentence. **Never carries `[Assumption]`.** |
| `why` | yes | Consequences and intent. Inferred sentences marked. Ends with the so-what — what breaks if this stays untested. |
| `fix` | yes | The test to write and where. **Always a test, never a source change.** 30 words. |
| `checked` | — | Honesty counters. Renders in the footer. |

## Page anatomy

Built by the `writeup` skill (own `<style>`, per "How it looks"): one column, plain HTML, no scripts, nothing
interactive. Everything is on the page — no drawers, no meters, no badges.

A `<div class="card">` per repo at the top, each with its own score, its six dimension scores as
a small table, its one-sentence verdict, and — for a scored repo — its **run line**: tests run,
passed, failed, skipped, wall clock, written as a sentence. Failing tests are named, not counted
only. **No combined average.** An unscored repo says in words that it was not measured, so nobody
reads the gap as a low score.

Then the honesty lines, once. Then the findings, **grouped by test file** — someone opens one
spec and clears several things. Each finding says its two axes (likelihood, risk) and its
severity in words, and quotes the `code` read off disk so the claim is checkable without leaving
the page.

Then a **remediation** section: one copy-pasteable prompt for a coding agent, keyed to the
finding ids, saying which tests to write and where. This turns the report into the next task.

Each finding is a short run of prose in this order, so a reader can stop anywhere and still
have got something: the title as a heading with the severity said in words, the short version
(`what`) as one factual sentence, why it matters (`why`), the code or evidence line in a `<pre>`,
the fix, then `location` and the facts. Where the page runs long a finding's evidence goes in a
`<details class="fold">` whose closed summary already states the outcome as a full sentence.

## Worked example

`audit.example.json` is a complete two-codebase audit: one scored backend with findings across
every kind and severity — including a red-test honesty finding at sev 5 and an untested-surface
finding carrying a count — and one unscored frontend with its four-sentence note. Every field is
inside its cap, so it doubles as proof the caps are livable. It is the working shape for the
scoring and verify steps — drop
it into the template and every branch of the renderer runs.

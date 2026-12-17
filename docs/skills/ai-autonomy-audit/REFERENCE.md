# AI autonomy audit — Reference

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
package folder) the same way. For each repo, note which instruction files it has (`CLAUDE.md`, `AGENTS.md`, `README.md`) —
that is the first thing an agent landing there reads. List what you found and ask which repos
are in scope before running anything; rediscover the set each run.

Find where each running service writes its logs (instruction files, process-manager config, a
`logs/` folder; see `../_shared/project-context.md`). A library or SDK is a package, not a
running service, so it has no log file — that is expected, not a gap.

## The ladder

Printed on the report next to the level, so anyone who disagrees with the number can read the
definition and argue with it instead.

**L0 — An agent cannot work here alone.**
No entrypoint file, or one that misinforms. Commands live in someone's head. An agent landing in
the repo does not know what it is.

**L1 — It can find its way around and change things.**
Gates: a true entrypoint file per repo. A documented install-and-run path. A change surface an
agent can locate. A human still says whether the change worked.

**L2 — It can find and diagnose a problem.**
Gates: logs an agent can reach and read. Error messages that name what failed. A documented path
from symptom to cause. It can say what is broken and why. It still cannot confirm its own fix.

**L3 — It closes the loop on known problems.**
Gates: everything above, plus one command per repo that runs everything and exits non-zero on
red, **that command actually passing**, and written success criteria. Symptom to verified fix
with no human in the middle, for a kind of problem that has happened before.

**L4 — It closes the loop on novel problems, and the learning survives.**
Gates: everything above, plus somewhere patterns accumulate, an error ledger that gets appended
to, and entrypoints that stay true as code moves. The next agent starts ahead of the last one.

**L5 — The workspace improves without being asked.**
Gates: docs verified against code automatically, patterns applied without prompting, the audit
itself running on a cadence.

### Levels are gated, not averaged

A workspace is at the highest level where it clears **every** gate at that level and below.
Check the gates in order and stop at the first failure — do not average. A workspace with
excellent docs and no verify gate is not "L3 with a soft spot". It is L2, because an agent still
cannot confirm its own fix on its own, and averaging would hide the exact thing that blocks the
loop. Same logic as the slop audit's worst-repo rule: one real failure is not diluted by four
things that are fine.

**A workspace level is the level the worst repo clears.** If three repos are L2 and one has no
entrypoint file at all, the workspace is L0 or L1 depending on that repo's other gates, named
plainly — do not let three good repos hide the one that stops an agent cold.

## Step 1 — cheap checks run, expensive ones get listed

**Run these, per repo, when they exist:** `npm test` / `pytest`, `npm run lint`, `npm run
check-types` / `tsc`, any `verify.sh` or `healthcheck` script, anything that finishes in a
couple of minutes with no external services. Typically that is `test`, `test:e2e`
(check whether it needs a live database before running it), `lint`, and `check-types` /
`tsc` per Node repo, and `pytest` per Python package that has tests.

**List these, with the exact command, never run them:** anything needing a database, a running
backend, a private registry, or real credentials. An e2e suite that needs a live test
database is the usual case — list the command, do not boot the stack to run it.

**Never** fix, install into an audited repo, or write a config file to make a check pass.

### Present-but-unproven

A thing that exists on disk but was not run is scored **present-but-unproven** and does **not**
clear a gate. A script nobody has run this session does not clear L3. Say so per item, with the
exact command that would prove it, in the not-verified section.

## Step 2 — the nine dimensions, anchored to this workspace

Six loop stages plus three compounding. Each scored 1–5 per repo, `null` where it does not
apply. Rate the **weakest realistic scenario**, not the happy path — one working diagnostic
script does not make the whole dimension a 5 if a different failure mode in the same area has
nothing.

| | Dimension | Question | 1 (bad) here looks like | 5 (good) here looks like |
|---|---|---|---|---|
| Loop | **discover** | Can an agent tell something is wrong? | A backend has no `CLAUDE.md`/`AGENTS.md`/README line pointing at its log files; an agent does not know the logs exist. | A named log path per running service, an error that states what failed, a health-check command documented next to it. |
| | **diagnose** | Can it find the cause? | No diagnostic command beyond "read the source"; a stack trace with no map from module to symptom. | A documented command that narrows a symptom to a file or a query, for more than one failure mode in the area. |
| | **hypothesize** | Does it have the why, not just the what? | Code with no comment on a non-obvious constraint; no doc explaining why a pattern exists. | Breadcrumb docs like `docs/breadcrumb_analysis/*/DEBUG.md` that carry design reasoning and known gotchas for a flow. |
| | **fix** | Can it change things safely? | No guard rail; the change surface is "anywhere in a 500-file `src/`" with nothing bounding it. | A bounded module, a lint/type gate that runs on save, an example of a similar past change nearby. |
| | **verify** | Can it confirm the fix without a human? | No single command; the e2e suite needs a live database nobody scripted access to, so "run the tests" is not one command. | One command per repo, exits non-zero on red, and it actually passes when run. |
| | **document** | Can it record what happened? | No place to write a learning down; a fix lives only in a commit message. | A discoverable doc habit — flow docs (breadcrumbs or equivalent) get updated after a flow changes, and the instruction file says so. |
| Compounding | **patterns** | Do solutions accumulate somewhere reusable? | Nothing like a patterns directory or solved-problems log exists in any repo. | A directory of past fixes or an error ledger a new agent is told to check first. |
| | **truth** | Do entrypoints and docs stay true as code moves? | A documented route, script, or command that grep cannot find in `src`. | Every documented command and path resolves to something real, checked recently. |
| | **reuse** | Does the next agent start ahead of the last one? | Nothing changes between agent runs — same blind spots every time. | A memory, breadcrumb, or pattern file written by one run measurably shortens the next. |

Verify is the usual gate — give it the most careful reading. A script that exists but was never
run (`present_but_unproven`) does not raise this dimension, and neither does a test suite that
needs infrastructure nobody can reach in this pass.

## Severity — likelihood × risk, 1 to 5

Every finding carries two axes, shown on the page so a disagreement is with an axis, not a
number.

| | Risk: high | Risk: medium | Risk: low |
|---|---|---|---|
| **Likelihood: high** | 5 | 4 | 3 |
| **Likelihood: medium** | 4 | 3 | 2 |
| **Likelihood: low** | 4 | 2 | 1 |

**5 is worst.** A gap an agent hits on nearly every task, that fully blocks it (no entrypoint at
all) is a 5. A gap that only bites on rare novel problems but blocks the loop completely when it
does is a 4. `suspected` caps at 3 regardless of the grid — if you would have to run something
you could not run to be sure, the finding cannot go higher.

### The three bands

Derived from `sev`, never stored:

| Band | Severity | Means |
|---|---|---|
| Blockers | 5 and 4 | Stops an agent cold, or will the next time this kind of problem shows up. |
| Major | 3 | Real friction — an agent gets there, slower, or with a wrong turn first. |
| Minor | 2 and 1 | Rough edges. Living with them costs little. |

## Scoring — per repo, workspace headline, and the level

- **Per repo.** Mean of the dimensions that apply, to one decimal. A dimension with no finding
  scores 5. A dimension that does not apply (e.g. `verify` for a package with no running
  service) gets `null` and drops from the mean.
- **Overrides**, both, per repo: any sev 5 forces that repo's overall to 1; any sev 4 caps it at
  4.4.
- **Workspace headline.** Each of the nine dimensions scored by its **worst repo**, named on the
  tile, then the full per-repo grid underneath so the strong repos are not hidden. Same shape as
  the slop audit.
- **The level is separate from the score and is derived by gating, not the mean.** Walk the
  ladder's gates in order, stop at the first one the workspace fails, report that level and name
  the gate. The score shows movement between levels over time; the level is the plain answer to
  "what can an agent do here".

## Keep it short

| Field | Cap | Field | Cap |
|---|---|---|---|
| level `sentence` | 30 | finding `what` | 20 |
| repo `verdict` | 18 | finding `why` | 45 |
| dimension `why` | 12 | finding `fix` | 30 |
| headline dimension `note` | 14 | not-verified `what` | 20 |
| repo strength (each) | 16 | path-to-next-level `item` | 20 |
| finding `title` | 10 | honesty line (each) | 30 |

**Plain words.** `../_shared/tone.md` governs. No "loop closure", "agent-sufficient", "readiness posture" —
say what an agent can and cannot do. "Nothing here can confirm a fix worked without a person
looking" beats "verification tooling is immature".

## Verify before reporting

- Group findings by repo and file, open each file once, check every finding citing it in the
  same pass. Duplicates collapse here.
- Each finding gets `traced` (proven by a command that ran) or `suspected` (reading only),
  capped at severity 3.
- **One fact is one finding.** "No verify gate in any of the four repos" is one finding with a
  `count`, not four.
- **A gap needs a fix someone could execute without a follow-up question.** "Docs are
  insufficient" is not a finding. Name the doc to write, the script to add, the command to
  document.
- Count what you drop into `checked`.

## The `[Assumption]` convention

Prefix any inferred sentence with `[Assumption]`. "No `verify.sh` exists in any of the four
repos" is a fact. "A new agent would spend an hour re-deriving how to run the e2e suite" is an
assumption.

## Schema

```json
{
  "audited": "How this was made and how much to trust it — which commands ran, which were listed only, and that nothing was fixed.",
  "ran": "2026-08-09",
  "cost": { "tokens": "~150k", "tool_calls": 90, "note": "Estimates." },
  "honesty": [
    "The workspace was read and cheap checks were run. Nothing was fixed, installed, or configured in any audited repo.",
    "test:e2e in both NestJS backends needs a live MySQL test database and was listed, not run.",
    "This audit measures whether an agent can work here alone. It is not a code-quality or security audit."
  ],

  "level": {
    "value": "L1",
    "sentence": "An agent can find its way around and change files, but nothing here confirms a fix worked without a person looking.",
    "blocked_by_gate": "verify",
    "blocked_by_reason": "No repo has one command that runs everything and exits non-zero on red.",
    "ladder": [
      { "id": "L0", "title": "An agent cannot work here alone.", "detail": "No entrypoint file, or one that misinforms." },
      { "id": "L1", "title": "It can find its way around and change things.", "detail": "A true entrypoint per repo, a documented install-and-run path, a bounded change surface. A human still says whether the change worked." },
      { "id": "L2", "title": "It can find and diagnose a problem.", "detail": "Reachable logs, error messages that name what failed, a documented symptom-to-cause path. Still cannot confirm its own fix." },
      { "id": "L3", "title": "It closes the loop on known problems.", "detail": "One command per repo that runs everything, exits non-zero on red, and actually passes. Written success criteria." },
      { "id": "L4", "title": "It closes the loop on novel problems, and the learning survives.", "detail": "Patterns accumulate, an error ledger gets appended to, entrypoints stay true as code moves." },
      { "id": "L5", "title": "The workspace improves without being asked.", "detail": "Docs verified against code automatically, patterns applied without prompting, the audit runs on a cadence." }
    ]
  },

  "headline": {
    "score": 2.1,
    "dimensions": [
      { "id": "discover", "label": "Discover", "score": 3, "worst_repo": "auth-api", "note": "No doc names the log path." }
    ]
  },

  "repos": [
    {
      "id": "auth-api", "name": "auth-api", "stack": "NestJS · TypeScript",
      "score": 1.4, "fix_first": "discover",
      "verdict": "One spoken sentence, 18 words.",
      "strengths": ["Real jest suite with e2e config already wired."],
      "dimensions": [
        { "id": "discover", "label": "Discover", "score": 2, "why": "12 words." }
      ]
    }
  ],

  "findings": [
    {
      "id": "no-verify-gate-any-repo", "rank": 1, "sev": 5,
      "dimension": "verify", "blocks_level": "L3",
      "repo": "workspace", "location": null,
      "likelihood": "high", "risk": "high", "count": 4,
      "confidence": "traced", "proven": "not_run", "command": null,
      "title": "No repo has one pass/fail command",
      "what": "None of the four repos has a single command that runs everything and exits non-zero on red.",
      "why": "An agent that just made a change has no way to confirm it worked without a person reading output by eye.",
      "fix": "Add a verify.sh per repo that chains lint, typecheck and unit tests and exits non-zero on any failure."
    },
    {
      "id": "core-verify-script-unproven", "rank": 2, "sev": 3,
      "dimension": "verify", "blocks_level": "L3",
      "repo": "auth-api", "location": "package.json:1-40",
      "likelihood": "medium", "risk": "medium", "count": null,
      "confidence": "suspected", "proven": "present_but_unproven",
      "command": "cd auth-api && npm test",
      "title": "A test script exists, never run this pass",
      "what": "package.json defines a jest test script, but it was not run in this audit.",
      "why": "[Assumption] Whether it passes on this checkout is unknown, so it cannot be counted as working proof.",
      "fix": "Run npm test and record whether it passes before treating this as evidence for L3."
    }
  ],

  "not_verified": [
    { "what": "Whether the backend test suites pass on a clean checkout.", "cmd": "cd auth-api && npm test", "why": "Time-boxed; listed for someone to run." }
  ],

  "path_to_next_level": {
    "gate": "verify",
    "items": [
      { "item": "Add a verify.sh to auth-api chaining lint + test + typecheck.", "effort": "medium", "ids": ["no-verify-gate-any-repo"] }
    ],
    "reachable_soon": "L3 is mechanical work — a verify script per repo, entrypoints that tell the truth.",
    "not_soon": "L4 needs a patterns habit that accumulates over months and cannot be built in a sprint."
  },

  "checked": { "raised": 40, "kept": 14, "dropped": 26 }
}
```

## Field rules

| Field | Marked? | Notes |
|---|---|---|
| `id` | — | **Permanent.** `<repo-short>-<gap>`, or `workspace-<gap>` for a cross-repo fact. Never rename. |
| `rank` | — | Integer from 1. Page renders in this order. |
| `sev` | — | 1–5, from the grid. `suspected` caps at 3. |
| `dimension` | — | One of the nine. Stored, never recomputed by the renderer. |
| `blocks_level` | — | Which gate this finding blocks (`L1`…`L5`), or `null` if it is friction below the blocking gate. |
| `repo` | — | Which repo, or `workspace` for a fact true of all of them (do not repeat it four times). |
| `location` | — | `path:startLine-endLine`, or `null` for a workspace-level fact with no single file. |
| `likelihood` `risk` | — | `high`/`medium`/`low`. Both render. |
| `count` | — | How many repos/instances one fact covers. `null` for a single instance. |
| `confidence` | — | `traced` (a command ran and proved it) or `suspected` (read only), caps at 3. |
| `proven` | — | `ran`, `present_but_unproven`, or `not_run`. Independent of `confidence` — a present-but-unproven script is still `suspected` until it runs. |
| `command` | — | The exact command that would prove it, when `proven` is not `ran`. |
| `what` | never | One factual sentence. |
| `why` | yes | Consequence. Inferred parts carry `[Assumption]`. |
| `fix` | yes | Executable without a follow-up question. |

## Page anatomy

Built by the `writeup` skill (own `<style>`, per "How it looks"): one column, plain HTML, no scripts, nothing
interactive. Everything is on the page — no drawers, no meters, no badges.

The level, large, with its plain sentence and the gate that stopped it. **The full ladder**
printed underneath, current level marked — the one thing nothing else in the family does. Then
the nine dimensions as a small table, worst repo named per dimension, and the full per-repo grid
as a second table underneath. Then present-but-unproven, then not-verified, then findings grouped
by dimension with both axes and `traced`/`suspected` said in words. Then the shortest path to the
next level, ordered, with effort. Then strengths, the decisions table, and a read-only footer.

Each finding is a short run of prose in this order, so a reader can stop anywhere and still
have got something: the title as a heading with the severity said in words, the short version
(`what`) as one factual sentence, why it matters (`why`), the code or evidence line in a `<pre>`,
the fix, then `location` and the facts. Where the page runs long a finding's evidence goes in a
`<details class="fold">` whose closed summary already states the outcome as a full sentence.

## Worked example

`audit.example.json` is a complete four-repo audit: a level with its gate, the full ladder, all
nine dimensions per repo plus the worst-repo headline, a `present_but_unproven` finding, a
`suspected` finding capped at 3, a not-verified item, and the path to the next level. Every field
is inside its cap. It is the working shape for the scoring and verify steps — the finished page
is prose built from it by the `writeup` skill, and the JSON itself never ships.

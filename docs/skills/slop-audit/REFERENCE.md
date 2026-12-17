# Slop audit — Reference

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
package folder) the same way. Rediscover the set every run, list what you found, and ask which of them are in scope before
running anything (a typical set: one or two backends, a web app, an SDK).

For each repo the person names, read before you run:

- **Language and package manager** — `package.json` (npm/pnpm/yarn) or `pyproject.toml` / `setup.py`.
- **What lint and type tooling is configured** — `.eslintrc*` / `eslint.config.*`, `tsconfig.json`
  (`strict`, `noUnusedLocals`), `ruff.toml` / the `[tool.ruff]` block, `mypy.ini`.
- **What analysis tools exist on the machine** — `command -v jscpd knip ts-prune vulture ruff`,
  and `ls node_modules/.bin` per repo. A tool that is not installed is not a blocker; it changes
  the finding to `suspected` and lands its command in the not-verified section.

## The read-only promise

The analysis tools are almost certainly not in these repos' dependencies. **Installing one into an
audited repo modifies the thing being audited.** Never do it. Two paths, in order:

1. **Run without touching the repo.** `npx --yes <tool>` runs from a cache outside the repo and
   saves nothing to its `package.json`. Point the tool at the repo from outside where you can
   (`jscpd <path>`), or `cd` in and run a tool that writes no files. For Python, a `venv` or
   `pipx` outside the repo, never `pip install` into it.
2. **Skip and hand it over.** If the tool cannot run, mark every finding that would have used it
   `suspected`, and put the exact command in `not_verified` so the person runs it themselves.

Record the path per repo in `audited`. Never add a dependency, write a config, or commit anything
into an audited repo.

## Gathering evidence

Reading is the base. A tool upgrades a finding from judgment to evidence. Every count carries the
command that produced it, so the provenance rule is enforceable — every number on the page traces
to something someone can re-run.

| Evidence | From | Command shape | Gives |
|---|---|---|---|
| Duplication | `jscpd` | `npx --yes jscpd --min-lines 8 --min-tokens 70 --reporters console <path>` | Real percentages and the exact duplicated ranges |
| Unused exports (TS) | `knip`, `ts-prune` | `npx --yes ts-prune -p tsconfig.json` | Exports nothing imports, not guesses |
| Unused code (Py) | `vulture` | `vulture <pkg> --min-confidence 80` | Dead functions, imports, variables |
| Suppressions | `grep` | `grep -rn 'eslint-disable\|@ts-ignore\|@ts-expect-error\|# noqa\|# type: ignore' src` | Counts per repo, per file, and what each silences |
| `any` / loose typing | `grep` + `tsc` | `grep -rn ': any\|as any\|<any>' src`, plus the `strict` flags in `tsconfig.json` | Where types were switched off rather than solved |
| Debris | `ls`, `git`, `find` | `find . -type f -empty`, `git ls-files` for committed build output | Zero-byte files, committed artifacts, empty scaffolds |
| Doc claims | reading | `CLAUDE.md`, `AGENTS.md`, `README.md` against `src` — grep each documented route/command for a real handler | Documented things that do not exist |

A finding backed by a tool is `traced`. A finding from reading alone is `suspected` and caps at
severity 3. The page never blurs the two.

## The nine kinds — and what 1 and 5 look like here

The kind and the dimension are one-to-one; `dimension` is still stored on the finding so the
renderer never computes it. Write the anchors against these repos, not the abstract.

| Kind | Dimension | 1 (bad) here | 5 (good) here |
|---|---|---|---|
| `duplication` | Duplication | The same non-trivial logic (a date format, an auth check, a fetch wrapper) copied across many files with no shared function. A fix has to be made in every copy and one gets missed. | Shared logic lives in one place the siblings import. `jscpd` reports a low duplicated fraction. |
| `template_repetition` | Template repetition | A directory of files that are one file copied with the names changed — same imports, same shape, same boilerplate, differing in a string. | Repeated shapes are generated or come from a base class, so the boilerplate exists once. |
| `dead_weight` | Dead weight | Exports nothing imports, unreachable branches, files no entrypoint reaches, imports never used. Readers waste time on code that never runs. | `ts-prune` / `knip` / `vulture` come back near-empty. What is in the tree is what runs. |
| `suppressed` | Suppressed warnings | `eslint-disable`, `@ts-ignore`, `# type: ignore`, `as any` used to silence a real warning rather than fix it — the check exists but has been switched off exactly where it would have caught something. | Suppressions are rare, each has a one-line reason, and none sits over an auth or money path. |
| `cargo_cult` | Cargo cult | A pattern copied without its reason — a `try/catch` that swallows the error, a wrapper that wraps nothing, an `async` with nothing to await, config copied from another repo that does not apply here. | Patterns are used where they pay. No empty ceremony. |
| `noise_comments` | Noise comments | Comments that restate the line below (`// increment i`), commented-out code left in, `TODO`s with no owner or date going stale. | Comments say why, not what. No dead code in comments. |
| `inconsistency` | Inconsistency | Sibling files solving the same problem three different ways for no reason — three error shapes, three ways to read config, three fetch styles — so the next person cannot tell which is the pattern. | Siblings solve the same problem the same way. There is one obvious pattern to copy. |
| `untrue_docs` | Untrue docs | `CLAUDE.md` / `README.md` documents a route, file, or command that does not exist in `src`, so an agent or a new hire follows it into a wall. | The docs match the code. Spot-checked claims hold. |
| `debris` | Debris | Zero-byte files, committed build artifacts (`dist/`, a `.whl`), empty scaffolds (`CHANGELOG.md` with nothing in it), stray dumps. Each one makes a reader trust the repo a little less. | The tree is what the project needs and nothing else. |

**Two of these carry a hard cap** (below): `noise_comments` never exceeds severity 2, and
`inconsistency` sits at 2 unless what it diverges from is load-bearing. Without them everything
drifts to 3.

## Severity — derived from a grid, never asserted

Every finding carries two axes. The severity falls out of the grid, and both axes go on the page
so someone who disagrees argues with an axis rather than the number.

- **Likelihood** — how likely this is to cause a problem. `high` / `medium` / `low`.
- **Risk** — how bad it is when it does. `high` / `medium` / `low`.

| | Risk: high | Risk: medium | Risk: low |
|---|---|---|---|
| **Likelihood: high** | 5 | 4 | 3 |
| **Likelihood: medium** | 4 | 3 | 2 |
| **Likelihood: low** | 4 | 2 | 1 |

Read the corners. High and high is a **5** — it breaks often and hurts when it does, like a
duplicated auth check that a fix will miss in one copy. High risk and low likelihood is a **4**: a
suppressed type error over a money path rarely fires but is serious when it does. Low and low is a
**1** — a nit. **5 is worst.** Leaving severity to judgment is how everything drifts to 3, so
derive it from the grid every time.

Two rules on top:

- **`suspected` caps at 3.** If you would have to run a tool you could not run to be sure, the
  finding cannot go above 3. Certainty is part of the score.
- **The two kind caps.** `noise_comments` never above 2. `inconsistency` at 2 unless what it
  diverges from is load-bearing (an auth shape, a money path, a public contract), in which case it
  may rise. These stop the two most-inventable kinds from inflating the page.

### The three bands

Derived from `sev`, never stored, so the two cannot drift apart:

| Band | Severity | Means |
|---|---|---|
| Blockers | 5 and 4 | Worth a focused day soon. Left alone this costs real time or breaks something. |
| Major | 3 | Real cleanup. Do it here or in a follow-up you have agreed. |
| Minor | 2 and 1 | Friction and nits. Living with them is fine. |

Read the bands back before publishing. If something sits in Blockers and you would not spend a day
on it, it is not a 4.

## Scoring — per repo and one headline

Averaging unrelated repos gives a number that means nothing, so each repo keeps its own score.
The headline is built a different way, on purpose.

- **Per repo.** Nine dimensions, each out of 5. A dimension with no finding scores 5. A dimension
  that does not apply to that repo gets `score: null` and drops out of the maths. **Overall is the
  mean of the dimensions that apply, to one decimal** — write `3.0`, not `3`.
- **Two overrides**, both of them, per repo: **any sev 5 forces that repo's overall to 1**; **any
  sev 4 caps it at 4.4**, so a repo can never read "in good shape" with an open blocker.
- **Name the weakest dimension** per repo — the page prints "Fix first: duplication" on that card.
- **Workspace headline.** For each of the nine dimensions, the headline score is the **worst
  repo's** score on that dimension, and the page names that repo. The headline number is the mean
  of those nine worst-repo scores, to one decimal. Underneath, the **full per-repo grid** shows
  all repos across all nine dimensions, so a strong repo is never hidden behind a weak one.

The worst-repo rule is the good idea from the adoption audit: it stops a healthy repo averaging
away a bad one, while the grid stops the bad one dragging the healthy one down. Keep both halves.

The findings set a ceiling and judgment can only lower it. Score below the ceiling when something
real is not captured by any single finding, and say what in the dimension `why`. Never above it.

## Keep it short

The page is read in a few minutes or it does not get read. Every field has a word cap:

| Field | Cap | Field | Cap |
|---|---|---|---|
| headline `verdict` | 18 | finding `title` | 10 |
| repo `verdict` | 18 | finding `what` | 20 |
| dimension `why` | 12 | finding `why` | 45 |
| headline dimension `note` | 14 | finding `fix` | 30 |
| repo strength (each) | 16 | finding `evidence` | 25 |
| `not_verified` `what` | 20 | top-five item | 18 |
| decision `what` / `why` | 20 | honesty line (each) | 30 |

**Plain words.** `../_shared/tone.md` governs. Say "the same date logic in 14 places, so a timezone fix has
to be made 14 times and one gets missed", not "violates DRY". Say what breaks, not the name of the
rule. No toolchain jargon a non-technical stakeholder would not follow. If a word would make you
pause reading the sentence aloud to a teammate, it is the wrong word.

## Verify before reporting

Nothing a reader hands you goes in unchecked.

- Group findings by file and open each file **once**, checking every finding that cites it in the
  same pass.
- Re-open the cited `location`. Does the file really say what the finding claims? If not, drop it.
- **One pattern is one finding.** Fourteen instances of one duplication is one finding with
  `count: 14` and its worst instances, not fourteen findings. Merge duplicates on the pattern,
  keep the clearest wording, take the higher severity.
- **A nit is not a finding.** If nobody would act on it, drop it. This audit's characteristic
  failure is inventing work to look thorough. An empty list is correct.
- **No finding names or implies an author.** Not "generated", not "copy-pasted in a hurry". The
  evidence is the finding. Drop any finding that leans on a guess about who wrote it or how.
- Each finding gets `traced` or `suspected`. `suspected` caps at 3.
- Count what you drop into `checked`. It renders, so a short report reads as deliberately short.

## The `[Assumption]` convention

Most of an audit is fact — a duplication percentage, a suppression count, a missing route are read
straight off a tool or the tree. The useful parts, what breaks and who it hurts, are a reading of
that. A reader cannot tell them apart unless you say so.

Prefix any inferred sentence with `[Assumption]`. The page turns the marker into a small tag. "The
same block appears in 14 files" is a fact. "A timezone fix will miss one of them" is an assumption.

## Schema

```json
{
  "audited": "How this was made and how much to trust it — which tools ran, which were skipped, and that nothing was changed.",
  "ran": "2026-08-09",
  "cost": { "tokens": "~180k", "tool_calls": 240, "note": "Estimates." },
  "honesty": [
    "The codebases were read and analysis tools were run, but nothing was changed. No file written, no dependency installed, no config touched.",
    "jscpd and ts-prune ran on the two Node backends. The Python SDK got vulture; knip and ts-prune do not apply to it.",
    "Missing tests are the testing audit's job and schema drift is the db audit's — neither is reported here."
  ],

  "headline": {
    "score": 2.3,
    "verdict": "One spoken sentence, 18 words, the single most important thing.",
    "dimensions": [
      { "id": "duplication",        "label": "Duplication",         "score": 2, "worst_repo": "inventory-web", "note": "14 places share one date format." },
      { "id": "template_repetition","label": "Template repetition",  "score": 3, "worst_repo": "inventory-api", "note": "..." },
      { "id": "dead_weight",        "label": "Dead weight",          "score": 3, "worst_repo": "auth-api", "note": "..." },
      { "id": "suppressed",         "label": "Suppressed warnings",  "score": 2, "worst_repo": "inventory-web", "note": "..." },
      { "id": "cargo_cult",         "label": "Cargo cult",           "score": 4, "worst_repo": "inventory-api", "note": "..." },
      { "id": "noise_comments",     "label": "Noise comments",       "score": 4, "worst_repo": "auth-api", "note": "..." },
      { "id": "inconsistency",      "label": "Inconsistency",        "score": 3, "worst_repo": "inventory-web", "note": "..." },
      { "id": "untrue_docs",        "label": "Untrue docs",          "score": 1, "worst_repo": "inventory-api", "note": "Documented /ping route not in src." },
      { "id": "debris",             "label": "Debris",               "score": 2, "worst_repo": "inventory-sdk", "note": "Committed .whl and empty files." }
    ]
  },

  "repos": [
    {
      "id": "inventory-api",
      "name": "inventory-api",
      "stack": "NestJS · TypeScript",
      "tools": "jscpd + ts-prune ran via npx; eslint config read, not run",
      "score": 1.0,
      "verdict": "One spoken sentence, 18 words.",
      "fix_first": "untrue_docs",
      "strengths": [
        "One error shape across every controller — easy to copy.",
        "No committed build output; the tree is clean."
      ],
      "dimensions": [
        { "id": "duplication",         "label": "Duplication",        "score": 3, "why": "12 words." },
        { "id": "template_repetition", "label": "Template repetition","score": 3, "why": "..." },
        { "id": "dead_weight",         "label": "Dead weight",        "score": 4, "why": "..." },
        { "id": "suppressed",          "label": "Suppressed warnings","score": 4, "why": "..." },
        { "id": "cargo_cult",          "label": "Cargo cult",         "score": 4, "why": "..." },
        { "id": "noise_comments",      "label": "Noise comments",     "score": 5, "why": "..." },
        { "id": "inconsistency",       "label": "Inconsistency",      "score": 4, "why": "..." },
        { "id": "untrue_docs",         "label": "Untrue docs",        "score": 1, "why": "Documented route not in src." },
        { "id": "debris",              "label": "Debris",             "score": 5, "why": "..." }
      ]
    }
  ],

  "findings": [
    {
      "id": "react-date-format-dup", "rank": 1, "sev": 4,
      "kind": "duplication", "dimension": "duplication", "confidence": "traced",
      "repo": "inventory-web",
      "location": "src/utils/date.ts:4-11",
      "worst_instances": [
        "src/pages/Runs.tsx:52-58",
        "src/pages/Experiments.tsx:88-94",
        "src/components/RunCard.tsx:31-37"
      ],
      "likelihood": "high", "risk": "medium", "count": 14,
      "evidence_source": "jscpd --min-lines 8, 14 clones, src/",
      "title": "One date format, copied 14 times",
      "code": "const fmt = (d) => new Date(d).toLocaleString('en-US', { hour12: false });",
      "evidence": "jscpd: 14 clones of this block across 11 files, 3.1% of src",
      "what": "The same date-formatting block appears in 14 files with no shared helper.",
      "why": "A timezone or locale change has to be made in 14 places. [Assumption] One gets missed and two screens show different times for the same run.",
      "fix": "Move the formatter into src/utils/date.ts and import it in the 14 call sites. No behaviour change."
    }
  ],

  "not_verified": [
    {
      "what": "Whether these exports are truly unused across the app.",
      "cmd": "cd inventory-web && npx --yes ts-prune -p tsconfig.json",
      "why": "ts-prune could not run here; knip is not installed. Findings from reading are marked suspected."
    }
  ],

  "top_five": [
    { "text": "Pull the date formatter into one helper and import it in 14 places.", "effort": "small", "ids": ["react-date-format-dup"] }
  ],

  "decisions": {
    "intro": "Decide what you want done and hand this back to an agent. Nothing changes until you do.",
    "rows": [
      { "n": 1, "what": "Fix the untrue /ping route in the docs.", "why": "An agent follows it into a wall.", "effort": "small", "rec": "yes, first" }
    ]
  },

  "checked": { "raised": 34, "kept": 11, "dropped": 23 }
}
```

## Field rules

| Field | Marked? | Notes |
|---|---|---|
| `id` | — | **Permanent.** `<repo-short>-<pattern>`. Never rename after publishing. |
| `rank` | — | Integer from 1. The page renders in this order, never re-sorts. |
| `sev` | — | 1 to 5, 5 worst. Derived from the grid. `suspected` caps at 3. Kind caps apply. |
| `kind` | — | One of the nine. |
| `dimension` | — | Which dimension it feeds. Stored so nothing on the page has to compute it. |
| `title` | never | One line naming the pattern, not the file. 10 words. Never names an author. |
| `repo` | — | Which repo. Drives which card it scores against. |
| `location` | — | `path:startLine-endLine`. The build reads these exact lines into `code`. |
| `worst_instances` | — | Two or three more locations for a pattern finding. `null` when it is one place. |
| `likelihood` `risk` | — | `high`/`medium`/`low`. Both render. The grid derives `sev` from them. |
| `count` | — | Instances a pattern finding carries (14 duplicated blocks). `null` when it is one thing. |
| `confidence` | — | `traced` backed by a tool. `suspected` from reading, caps at 3. |
| `evidence_source` | — | The tool and command, or `reading`. |
| `code` | yes-ish | The exact source lines from `location`, **read off disk at build, never retyped.** Escape `<` as `\u003c`. |
| `evidence` | — | The numbers, each traceable to a command. 25 words. |
| `what` | never | One factual sentence. **Never carries `[Assumption]`. Never names an author.** |
| `why` | yes | Consequences and intent. Inferred sentences marked. Ends with the so-what — what breaks if this stays. |
| `fix` | yes | The concrete change and where. Never names an author. 30 words. |
| `checked` | — | Honesty counters. Renders in the footer. |

## Page anatomy

Built by the `writeup` skill (own `<style>`, per "How it looks"): one column, plain HTML, no scripts, nothing
interactive. Everything is on the page — no drawers, no meters, no badges.

A headline block at the top: the workspace score, the one-sentence verdict, a cost line (tokens
and tool calls, labelled estimates), and the nine dimensions as a small table where each row is
the worst repo's score with that repo named. Then the **per-repo grid** as a second table — every
repo across all nine dimensions, each repo with its own overall, verdict, two or three strengths,
and "fix first".

Then the honesty lines, once. Then a **not-verified** section: everything the audit saw but could
not prove, each with the exact command to run — the honesty rule turned into furniture, better
than a disclaimer because it hands the person the next action. Then the findings, **grouped by
repo, worst first** — each shows its two axes (likelihood, risk), the severity, and `traced` or
`suspected`, said in words. Each finding is a short run of prose in this order, so a reader can
stop anywhere and still have got something: the title as a heading with the severity in words,
`what` as one factual sentence, `why`, the code read off disk in a `<pre>`, the evidence, the
fix, then the location, the worst instances and notes. Where the page runs long a finding's
evidence goes in a `<details class="fold">` whose closed summary already states the outcome as a
full sentence.

Then a **top-five** list with effort labels in priority order, and a **decisions** block —
the same checklist rendered as a table, with a recommendation per row — that says nothing changes
in any repo until the person acts. A **read-only footer** naming exactly what the audit did and
did not do.

## Worked example

`audit.example.json` is a complete four-repo audit: findings across every kind and severity, one
`suspected` finding capped at 3, one pattern finding carrying a count and its worst instances, the
worst-repo headline strip, the full grid, the not-verified section, the top-five, and the
decisions block. Every field is inside its cap, so it doubles as proof the caps are livable, and
it is the working shape for the scoring and verify steps — every branch of the schema appears in
it at least once. The JSON itself never ships.

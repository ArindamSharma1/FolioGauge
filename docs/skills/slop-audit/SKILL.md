---
name: slop-audit
description: Read the codebases in this project and write up the slop worth cleaning — duplication, dead weight, silenced warnings, copied patterns, docs that say untrue things, and debris — as one HTML page a person reads in a few minutes. A headline score set by the worst repo per area, a per-repo grid so the strong repos still show, findings each pointing at the exact lines to open, and a decisions table ranking what to do first so the person can decide what actually gets done. Reads and runs analysis tools. Never writes a file, installs into an audited repo, or fixes anything. Triggers on - 'slop audit', 'find refactoring work', 'what needs cleaning up', 'audit the codebase', "where's the tech debt", or /slop-audit.
---

# Slop audit

Reads the codebases behind this project and writes up what is worth cleaning — the duplicated
logic, the dead files, the silenced warnings, the copied patterns, the docs that lie, the debris.
The score comes first, per repo and as one headline, because the question is "how much of this
needs work and where do I start", and the rest of the page explains the number.

It reads files and it runs analysis tools. It never writes a file into an audited repo, installs
a dependency into one, writes a config, commits anything, or fixes a single thing it finds. Every
finding is derived from a file it read or a tool it ran, nothing else.

Four files in this skill's base directory drive it, plus the house voice doc:

- `../_shared/tone.md` — the house writing voice (plus the project's own writing guide, if any), shared
  by every skill. Read it before writing any prose. It governs every string that lands on the
  page.
- `TASTE.md` — the failure modes specific to a slop report: judge the code not its origin, a nit
  is not a finding, one pattern is one finding, the cold-reader gate, the pixel gate. Read it
  before you build the page and before you sign off on it.
- `REFERENCE.md` — the nine kinds, the rubric anchors, the likelihood × risk severity grid, the
  overrides and caps, the tools and how to run them without touching the repo, the word caps, and
  the schema. Read it before writing the audit data.
- `audit.example.json` — a complete four-repo audit, every field inside its cap. It is the working
  shape for the scoring and verify steps, not a file that ships.
- `../writeup/SKILL.md` — the page. Step 9 cannot run without it.
- `../_shared/project-context.md` — how to find the repos, commands and logs without asking.

The finished page is built by the `writeup` skill, so this audit looks, feels and reads like
every other writeup: same shell, same type, same voice. This skill produces the
content; writeup produces the page.

## The rule that shapes everything: judge the code, not its origin

You cannot tell whether a human or a model wrote a block of code. Repetitive structures, generic
comments and copy-pasted config predate LLMs by decades, and every signal that suggests a model
equally suggests a tired person on a Friday or a junior following an example. A finding that says
"this looks generated" cannot be confirmed or refuted, and it puts a guess about a person's
process into a document their team reads. The origin also changes nothing — duplicated logic
across four files is worth fixing whoever wrote it.

So **no finding names or implies an author, human or machine** — not in the title, not in the
`why`, not in the `fix`. Every finding stands on evidence anyone can check by opening the file.
This is the first rule in `TASTE.md` and it is not negotiable.

## What this is not

Four audits in one family, so the boundaries have to be explicit — a person who reads the same
finding in three reports stops reading all three.

- **pr-review** judges the lines a branch touched. This skill judges what is already there and
  does not care about branches.
- **testing-score-audit** owns everything test-shaped. This skill does not report missing tests,
  weak assertions, or test quality. When a reader finds one, it says the testing audit covers it
  and moves on.
- **db-audit** owns the schema — entities, columns, migrations, indexes. Same rule.

It is also **not a linter.** It does not report what eslint already flags on every save. It
reports the patterns a linter cannot see and the things a linter has been told to ignore. And it
is not a rubber stamp: if a repo is clean it says so, and that is a finished audit.

## Step 0 — ask which repos, then discover the tooling

Hard stop before anything runs.

Ask which repos to audit. Do not assume a set. The default is the repos in this workspace —
`REFERENCE.md` says how to find them, do not work from a memorised list — but ask, so a fifth
repo next year needs no edit. Then, per repo, discover before you run anything:

- language and package manager
- whether `eslint`, `tsc`, or `ruff` are configured and runnable
- whether `jscpd`, `knip`, `ts-prune`, or `vulture` exist anywhere on the machine

The repos do not share tooling — a TypeScript-and-Node backend, a React app, and a Python SDK all
need different tools, and the Python one has no `knip` or `ts-prune`, its equivalents are `ruff`
and `vulture`. Say plainly, before running a thing: which repos, which tools are available, which
are not, and roughly how long.

## Step 1 — the read-only promise, and what it costs

The analysis tools almost certainly are not in these repos' dependencies. **Installing them into
an audited repo would make the skill modify the thing it is auditing.** That is not allowed. Two
acceptable paths, in order:

1. Run via `npx` without saving, or via a temp environment outside the audited repo.
2. Skip the tool, mark every finding that would have used it as `suspected`, and put the exact
   command in the not-verified section so the person can run it themselves.

Never add a dependency, never write a config file, never commit anything into an audited repo.
**Record which path was taken per repo** — it changes what the confidence levels on the page
mean, and it is the honest thing to show.

## Step 2 — gather evidence

Reading is the base. Tools upgrade a finding from judgment to evidence, exactly as the live
database did for the db-audit and running the suites did for the testing audit. `REFERENCE.md`
has the table of evidence, tool by tool, with the command for each. A finding backed by a tool is
`traced`; a finding from reading alone is `suspected` and caps at severity 3. The page shows
which is which — a `jscpd` percentage and an eyeball are not the same claim, and flattening them
is dishonest.

## Step 3 — the nine kinds

The nine dimensions, one per kind. `REFERENCE.md` has the anchors for what 1 and 5 look like in
these repos. In short: **duplication** (same logic in several places), **template repetition**
(one file copied N times with the names changed), **dead weight** (unused imports, unreachable
code, files nothing imports), **suppressed** (`eslint-disable`, `@ts-ignore`, `any` used to
silence rather than solve), **cargo cult** (a pattern copied without its reason), **noise
comments** (comments that restate the line below), **inconsistency** (sibling files solving the
same problem differently for no reason), **untrue docs** (a documented route or command that does
not exist in `src`), **debris** (zero-byte files, committed build artifacts, empty scaffolds).

The last two matter more than they look. They are not code quality — they are the things that
make a reader stop trusting the repo.

## Step 4 — six readers in parallel

Launch six sub-agents at once, on a mid-tier model ("Delegation" in `../_shared/working-rules.md`; without sub-agents, run the six readers yourself one after another and say so on the page). Each gets the file inventory it needs, the tool output
for its area, the rubric, `../_shared/tone.md`, the word caps, and nothing else. **Never paste whole source
files into a prompt** — give each reader a file list and let it read what it needs.

| Reader | Covers |
|---|---|
| **duplication** | duplication, template repetition |
| **dead weight** | dead weight, unused exports, unreachable paths |
| **suppressed** | suppressions, `any`, silenced type errors — and what each one is hiding |
| **shape** | cargo cult, inconsistency across siblings, noise comments |
| **truth** | untrue docs, stale commands, entrypoint files that misinform |
| **debris** | zero-byte files, committed artifacts, empty scaffolds, version drift |

Tell every reader plainly: **an empty list is a correct answer.** Report only genuine findings.
Do not pad and do not drop a real one to fit a count. This skill is the most exposed of the four
to inventing work to look useful, because slop is a matter of degree and there is always
something to complain about. A nit nobody would act on is not a finding.

## Step 5 — verify, then collapse by pattern

Group findings by file, open each file once, check every finding citing it in the same pass.
Duplicates collapse here. Each finding gets `traced` or `suspected`. Count what you dropped into
`checked` and say so.

**Then collapse by pattern, and this matters more here than in the other skills.** Slop is
unbounded — a 500-file frontend yields hundreds of instances. A hard cap of ten findings forces
you to drop something real, which is the same dishonesty as padding pointed the other way. The
honest way to a readable page is **one finding per pattern, carrying a count and its worst
instances**: "the same date-formatting logic appears in 14 places, worst in these three" is one
finding, not fourteen. No hard cap. If a repo genuinely has three findings, report three.

## Step 6 — score

Severity is derived, not asserted. Each finding carries two axes — **likelihood** (how likely
this is to cause a problem) and **risk** (how bad it is when it does) — and the severity falls
out of the grid in `REFERENCE.md`. Show both axes on the finding, so someone who disagrees argues
with an axis, not with the number.

Nine dimensions, each out of 5, `null` for one that does not apply. **Two levels of score, taken
from the adoption audit's structure:**

- **Per repo.** Mean of the dimensions that apply, to one decimal.
- **Workspace headline.** Each dimension scored by its **worst repo**, with that repo named. Then
  the full per-repo grid underneath so the strong repos are not hidden.

The worst-repo rule stops a healthy repo averaging away a bad one; the grid stops the bad one
dragging the healthy one's reputation down. Keep both halves — the headline is useless without
the grid, the grid unreadable without the headline.

Then the overrides in `REFERENCE.md`: a sev 5 anywhere forces that repo's overall to 1, a sev 4
caps it at 4.4. And the caps: `noise comments` never above 2, `inconsistency` sits at 2 unless
what it diverges from is load-bearing. Without those, everything drifts to 3. Name the weakest
dimension as what to fix first.

## Step 7 — read the bands back, then cut

Blockers (5 and 4), Major (3), Minor (2 and 1). Ask the plain question at each heading — would
you spend a day on anything under Blockers, would you leave anything under Minor alone for a year.
Then enforce the word caps from `REFERENCE.md` and read the page out loud; any word you would not
say to a teammate comes out.

## Step 8 — the cold-reader gate

From `TASTE.md`. One pass reads only the page — no code, no tool output, no memory of this
conversation — and has to answer two questions: what is worth cleaning up here, and what do I do
first. Where it stumbles, fix the page.

## Step 9 — build the page, then look at it

Invoke the `writeup` skill and follow it: read `../_shared/tone.md`, build one self-contained HTML page with its own `<style>`, following "How it looks" in `../writeup/SKILL.md`, and set the `<title>`. The audit JSON is the working shape you
scored against — it never ships, and there is no JSON island on the page.

One of writeup's rules bends here, deliberately, and only this far: writeup bans scores,
severities and next-steps sections **nobody asked for**. This audit is asked for exactly those —
the score out of 5, the per-dimension scores, the severity per finding and the decisions table
ARE the content. They go on the page as plain sentences and plain tables, not as meters, badges,
drawers or colour-coded chips.

For every finding, **read the exact lines named in `location` off disk and quote them in a
`<pre>`** — nobody retypes source into a report, so nothing on the page can be subtly wrong and
every finding is checkable by opening the file. Escape `<` as `&lt;` in that block, or a
TypeScript generic and a JSX tag disappear into the markup.

The schema's `decisions` block — what each item is, why it matters here, effort, and a
recommendation — is a `<div class="tablewrap"><table>` on the page itself. There is no separate
file to hand off: the table is what the person decides against, and it says nothing changes in
any repo until they act.

Then **open it in a browser and look at it.** Not review the HTML — look at the rendered result.
The page is not done until someone has (`TASTE.md`, the pixel gate).

Output goes to **`docs/slop-audit/<name>-<date>-<time>.html`** under the workspace root
(`../_shared/project-context.md`). Create the directory if it is not there. `<name>` is the joined repo names, `<date>` is `YYYY-MM-DD`, and `<time>` is
`HHMM` (24-hour, local), so re-running on the same day never overwrites the last page — e.g.
`api+web-2026-08-09-1847.html`. Build the path with
`date +%Y-%m-%d-%H%M`, never a typed-in timestamp. Never write into an audited repo — one page
covers the set and does not belong in any one of them. That HTML file is the only artifact
this skill produces — no JSON, no markdown summary, no scratch notes left behind anywhere in
the repo.

## Step 10 — report back

Where the file went, each repo's score and the one sentence behind it, findings per severity,
which tools ran and which did not, and plainly, anything you could not follow or could not run.

## Cadence

- Finding `id` values are permanent. Add findings freely, never rename, delete when fixed rather
  than marking them done. An old finding sitting in a report is how people stop trusting it.
- `ran` names the day the audit was made, because slop moves — a count is only true for the
  commit it was read on. A stale page is then obvious.
- Say plainly, on the page, that this was read and analysed and **nothing was changed.**

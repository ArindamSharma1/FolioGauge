---
name: ai-autonomy-audit
description: Measure whether an AI agent can work in this workspace on its own — find a problem, diagnose it, fix it, prove the fix worked, and leave the place better for the next agent. Reports a level on a written ladder (L0 to L5) and the shortest path to the next level, not a target score. Reads and runs cheap verification commands. Never fixes anything it finds, and never modifies a file in an audited repo. Triggers on - 'autonomy audit', 'can an agent work here', 'agent readiness', 'what level are we at', 'is this debuggable', or /ai-autonomy-audit.
---

# AI autonomy audit

Measures whether an agent can close the loop in this workspace alone — discover a problem,
diagnose it, fix it, prove the fix worked, and leave a trace the next agent starts ahead of. The
level comes first, because the question is "what can an agent actually do here", and the rest of
the page is the evidence and the shortest path to the next rung.

Four files in this skill's base directory drive it, plus the house voice doc:

- `../_shared/tone.md` — the house writing voice (plus the project's own writing guide, if any), shared
  by every skill. Read it before writing any prose. It governs every string that lands on the
  page.
- `TASTE.md` — the failure modes specific to an autonomy report: report the level found, not the
  level wanted; present-but-unproven said out loud; rate the weakest scenario; no manufactured
  gaps; the cold-reader gate; the pixel gate. Read it before you build the page and before you
  sign off on it.
- `REFERENCE.md` — the ladder, the gates, the nine dimension anchors, the likelihood × risk
  severity grid, the word caps, and the schema. Read it before writing the audit data.
- `audit.example.json` — a complete four-repo audit, every field inside its cap. It is the working
  shape for the scoring and verify steps, not a file that ships.
- `../writeup/SKILL.md` — the page. Step 9 cannot run without it.
- `../_shared/project-context.md` — how to find the repos, commands and logs without asking.

The finished page is built by the `writeup` skill, so this audit looks, feels and reads like
every other writeup: same shell, same type, same voice. This skill produces the
content; writeup produces the page.

## The rule that shapes everything: measure, do not aim

The request that starts this audit is often a sprint goal — "get us to L3 by end of the sprint".
That is a fine goal for a person and a bad spec for an instrument. An audit built to return a
particular level is a certificate, and the first person who pokes at it will find it does not
survive contact.

So **the audit reports the level it finds.** If the workspace is L1, the page says L1. What
serves the sprint goal is the second half of the page: exactly what would clear the next gate, in
order, with effort. The sprint gets a checklist instead of a target, and the second run says
honestly whether the checklist worked.

## What this is not

Five audits in one family now, so the boundary has to be explicit.

- **slop-audit** judges what is already there for cleanliness. This skill judges whether an agent
  can operate the workspace at all — a clean repo with no verify command still scores low here.
- **testing-score-audit** judges how good the tests are. This skill only asks whether running
  them proves a fix worked, not whether the assertions are strong.
- **db-audit** judges the schema. Not this skill's concern.
- **pr-review** judges a branch. This skill judges the standing workspace, not a diff.

It is not a code-quality audit and not a security review. It never fixes anything it finds, never
installs into an audited repo, and never writes a file into one. It reads, and it runs cheap
verification commands.

## Step 0 — ask which repos, then say what will run

Hard stop before anything runs.

Ask which repos to audit. Default is every repo (or package) found in this workspace —
`REFERENCE.md` says how to find them; list what you found, do not work from a memorised set,
and ask so a new repo next year needs no edit.

Then say plainly, before running anything: which repos, which commands will actually be run,
which will only be listed, and roughly how long.

## Step 1 — cheap checks run, expensive ones get listed

This is the one audit in the family where reading is not enough. An agent's ability to close a
loop is proven by closing it, not by reading about it. `REFERENCE.md` has the exact commands for
this workspace and the present-but-unproven rule: something that exists on disk but was not run
this pass does not clear a gate, and the page says which command would prove it.

**Run:** test suites, lint, type checks, any `verify.sh` or health-check script, anything that
finishes in a couple of minutes with no external services.

**List, with the exact command, never run:** anything needing a database, a running backend, a
private registry, or real credentials. Booting the stack is not this audit's job.

**Never** fix, install into an audited repo, or write a config file to make a check pass.

## Step 2 — the nine dimensions

Six loop stages plus three compounding, each scored 1–5 per repo, `null` where it does not
apply. `REFERENCE.md` has the anchors for what 1 and 5 look like in these four repos specifically.

| | Dimension | Question |
|---|---|---|
| Loop | **discover** | Can an agent tell something is wrong — logs it can reach, errors that name what failed, health checks |
| | **diagnose** | Can it find the cause — diagnostic commands, traceable data flow, documented failure signatures |
| | **hypothesize** | Does it have the why, not just the what — design reasoning, gotchas, past incident docs |
| | **fix** | Can it change things safely — bounded change surface, guard rails, examples of similar fixes |
| | **verify** | Can it confirm the fix without a human — one command, non-zero on red, written success criteria |
| | **document** | Can it record what happened — a place, a format, a discoverable habit |
| Compounding | **patterns** | Do solutions accumulate somewhere reusable |
| | **truth** | Do entrypoints and docs stay true as code moves |
| | **reuse** | Does the next agent start ahead of the last one |

Verify is the usual gate. Give it the most careful anchors and the most careful reading.

## Step 3 — readers in parallel

Launch six sub-agents at once, on a mid-tier model ("Delegation" in `../_shared/working-rules.md`; without sub-agents, run the six readers yourself one after another and say so on the page). Each gets the file inventory and command output it
needs, the ladder, the rubric, `../_shared/tone.md`, the word caps, and nothing else.

| Reader | Covers |
|---|---|
| **discover** | logs, error messages, health checks, monitoring |
| **diagnose** | diagnostic scripts, traceability, documented failure signatures |
| **hypothesize and document** | design reasoning, gotchas, incident docs, where learnings go |
| **fix and verify** | change surface, guard rails, the verify command and whether it passes |
| **compounding** | patterns directories, error ledgers, whether anything accumulates, whether the next agent starts ahead of the last one |
| **truth** | entrypoint files checked against `src` — documented routes, files and commands that do not exist |

Rate on the **weakest realistic scenario, not the happy path.** If a diagnostic script works for
one failure mode but there is no way to debug another in the same area, that dimension does not
score well because one path works.

Tell every reader plainly: an all-clear is a valid finding. Do not manufacture gaps to justify
the audit. A dimension that is genuinely well covered gets a high score and one sentence.

## Step 4 — verify, then collapse

Group findings by repo and area, open each file once. Duplicates collapse. Each finding gets
`traced` (proven by a command that ran) or `suspected` (reading only), which caps it at severity
3. Count what you dropped.

One fact is one finding. "No verify gate in any of the four repos" is one finding with a count,
not four.

**A gap needs a fix someone could execute without asking a follow-up question.** "Docs are
insufficient" is not a finding. "There is no way to diagnose a harness timeout — the inspect
script shows task metadata but not the subprocess stderr, which is where the timeout appears" is
a finding.

## Step 5 — score and derive the level

Severity is 1 to 5, from the likelihood × risk grid in `REFERENCE.md`. Show both axes on each
finding.

**Per repo:** mean of the dimensions that apply, to one decimal. **Workspace headline:** each
dimension scored by its worst repo, with that repo named, then a full per-repo grid underneath so
the strong repos are not hidden. Same structure as the slop audit.

**The level is separate from the score and is derived by gating**, not the mean. Walk the ladder
in `REFERENCE.md` in order, stop at the first gate the workspace fails, report that level and
name the gate that stopped it.

Both go on the page. The score shows movement between levels; the level is what was asked for.

Overrides: a sev 5 anywhere forces that repo's overall to 1. A sev 4 caps it at 4.4.

## Step 6 — the shortest path to the next level

Not just the level. Also: the gate that stopped it, the specific items that would clear it, in
order, with effort. Each item concrete enough to start on without a follow-up question.

Then say plainly which levels are reachable soon and which are not. L3 is mechanical — a verify
command per repo, real tests where there are none, entrypoints that tell the truth. L4 needs a
patterns habit that accumulates over months. Do not let the page imply a months-long habit fits
in a sprint.

## Step 7 — read it back, then cut

Blockers (5 and 4), Major (3), Minor (2 and 1). Ask the plain question at each heading. Then
enforce the word caps from `REFERENCE.md`. Read it out loud — any word you would not say to a
teammate comes out.

## Step 8 — the cold-reader gate

One pass reads only the page — no code, no command output, no conversation — and has to answer
three questions: what level is this workspace at, why, and what do I do first. Where it stumbles,
fix the page.

## Step 9 — build the page, then look at it

Invoke the `writeup` skill and follow it: read `../_shared/tone.md`, build one self-contained HTML page with its own `<style>`, following "How it looks" in `../writeup/SKILL.md`, and set the `<title>`. The audit JSON is the working shape you
scored against — it never ships, and there is no JSON island on the page.

One of writeup's rules bends here, deliberately, and only this far: writeup bans scores,
severities and next-steps sections **nobody asked for**. This audit is asked for exactly those —
the score out of 5, the per-dimension scores, the severity per finding and the decisions table
ARE the content. They go on the page as plain sentences and plain tables, not as meters, badges,
drawers or colour-coded chips.

Quote a line of a doc or a command in a `<pre>`, escaping `<` as `&lt;` so a TypeScript generic
or a JSX tag survives. Then open it in a browser and look at the rendered result.

Output goes to `docs/ai-autonomy-audit/<slug>-<date>-<time>.html` at the workspace root
(`../_shared/project-context.md`). Create the directory if it is not there. Never into an audited repo. `<slug>` is the joined repo names,
`<date>` is `YYYY-MM-DD`, `<time>` is `HHMM` (24-hour, local) so re-running the same day never
overwrites the last page. Build the timestamp with `date +%Y-%m-%d-%H%M`, never typed by hand.
That HTML file is the only artifact this skill produces — no JSON, no markdown summary, no
scratch notes left behind anywhere in the repo.

The schema's `decisions` block — what each item is, why it matters here, effort, and a
recommendation — renders as a table on the page itself. There is no separate file to hand off:
the table is what the person decides against, and it says nothing changes in any repo until they act.

## Step 10 — report back

Where the files went, the level and the gate that set it, each repo's score, findings per
severity, which commands ran and which did not, and plainly, anything you could not follow.

## Cadence

- Finding `id` values are permanent. Add findings freely, never rename, delete when fixed rather
  than marking them done. An old finding sitting in a report is how people stop trusting it.
- `ran` names the day the audit was made — a workspace's autonomy changes as code and docs move,
  so a stale page is obvious.
- Say plainly, on the page, that this was read and cheap checks were run, and nothing was fixed.

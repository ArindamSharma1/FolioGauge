---
name: pr-review
description: Review a pull request and write it up as one HTML page a person can read in a minute — a readiness score out of 5 for whether it can merge, a ranked list of findings each with a severity out of 5, what the change does, and how to test it by hand. Checks migrations, changes that do not belong, whether the repo's own patterns were followed, whether the docs and test-registry rows moved with the code, and what will break later. Takes several PRs at once and reviews them as one change. Triggers on - 'review this PR', 'review my branch', 'is this ready to merge', 'what does this PR do', or /pr-review.
---

# PR review

Reads a change and writes it up for a person. The score comes first, because the question is
always "can this go in", and the rest of the page explains the number.

Two files in this skill's base directory drive it, plus the house voice doc:

- `../_shared/tone.md` — the house writing voice (plus the project's own writing guide, if it
  has one). Read it before writing any prose. It governs every string that lands on the page.
  `../_shared/project-context.md` says how to find the repos, the base branch and the project's
  docs without asking.
- `REFERENCE.md` — how to find the repos, the word caps, the severity and readiness rubrics, the
  migration lens, the verify gate, and the schema. Read it before writing the review data.
- `review.example.json` — a complete two-PR review with every field inside its cap. It is the
  working shape for steps 6–8, not a file that ships.

The finished page is built by the `writeup` skill (step 9), so the review looks, feels and reads
like every other writeup: same shell, same type, same voice. This skill produces the content;
writeup produces the page.

## What this is not

Not a linter and not a rubber stamp. It does not run the code, push commits, or comment on the
PR. It is not a codebase audit either — it only judges the lines the change touched, and a
problem that was already there before the branch is not this review's finding. If nothing is
wrong it says so, and that is a finished review.

## Workflow

**1. Work out what to review.** `git rev-parse --show-toplevel` for the repo, then
`git remote -v` before any `gh` call, because more than one fetch remote means every call needs
`--repo` pinned. `REFERENCE.md` has the table.

| You gave it | What happens |
|---|---|
| A full URL | Owner, repo and number come off the URL. |
| A bare number | Probe each remote with `gh pr view <n> --repo …`. One resolves, use it. Two resolve, show both titles and ask. |
| A branch name | `gh pr list --repo R --head BRANCH --state all`. A PR exists, use it. No PR, review against the merge base and say so on the page. |
| Several of the above | One change split across repos. One review, one page. |
| Nothing | `git rev-parse --abbrev-ref HEAD`. On a feature branch that is the answer. On the base branch (`main`, `dev`…), list recent PRs and ask. |

When you resolve one PR on a feature branch, **check every other service repo for the same
branch name** and offer them. `REFERENCE.md` says how to list them — do not work from a
memorised set. That is how a change usually lands here, and reviewing one half of it misses the
findings that only exist between the halves.

**2. Pull each diff. Three dots, always.** Per PR:

```bash
git -C R fetch <remote> <baseRef>
git -C R merge-base <remote>/<base> <head>
git -C R diff --numstat     <remote>/<base>...<head>
git -C R diff --name-status <remote>/<base>...<head>
git -C R log --oneline      <remote>/<base>..<head>
gh pr view N --repo X --json number,title,body,url,author,baseRefName,headRefName,state,isDraft,additions,deletions,changedFiles,files,commits
gh pr view N --repo X --json comments,reviews
gh pr checks N --repo X
```

Names and counts only. The diff **bodies** are not pulled here, because whatever lands in this
conversation gets sent again inside every reader prompt. Each reader fetches the slice it needs
in step 5.

Two dots pulls in everything that landed on the base branch since the work started and blames
the author for it. The merge-base SHA goes in `merge_base` so anyone can reproduce the diff, and
each reader is given it so they all read the same commit. Read the comments — if a person already
raised something, do not hand it back as news.

**3. Frame it, cheaply.** Read the file list with line counts (`--numstat`), the PR descriptions
and comments, and the small files that set the repo's patterns: `CLAUDE.md`, `README.md`,
`tsconfig.json`, `.eslintrc*`, `pyproject.toml`, the framework's own config. Classify every changed file
from its path alone: source, test, config, migration, docs, generated, fixture, or lockfile.
Note any changed file under the project's flow docs or test docs (by default
`docs/breadcrumb_analysis/` and `docs/tests/`) — the docs reader needs those paths to ask
whether the code they describe moved in the same change.

**Do not read diff bodies or source files here.** The readers do that in step 5, and anything you
read now gets read a second time there. Learning the conventions properly matters, but reading
sibling files is the conventions reader's job, not yours.

**4. Set the bound.** This is a spec you hand to the readers, not a pass you run yourself.

- **Give each reader a file list, never diff text.** The reader runs its own
  `git -C R diff <merge-base>...<head> -- <its files>`. Pasting the diff into every prompt copies
  it once per reader before anyone has read a line, and a real two-repo change runs past 200 KB.
- Whole file under 400 lines. Over that, the hunks plus 80 lines either side plus the import
  header. A diff-only review flags things the untouched half of the file already handles.
- **One hop out, and only where it pays.** Only the bugs and cross-repo readers follow call
  sites. They take symbols that are newly exported or whose signature changed, **at most fifteen**,
  ordered by how many call sites each has. Not every symbol in the diff: a 3,500-line change
  declares around three hundred, and grepping all of them is most of the wall clock and finds
  almost nothing. Skip test, generated and lock files.
- Never follow a second hop. A finding that would need one still ships, as `suspected`, capped
  at 3.

More than 60 changed files or 3000 changed lines, stop and ask whether to scope down. Reviewing
half a change and not saying so is worse than not reviewing it. The usual way to scope down is
one review per PR, each inside the bound, with the cross-repo reader run once over the shared
surface of all of them. If you cannot ask (you are running as an agent), scope down that way
yourself and say so on the page.

**Run this skill from the main session.** Step 5 launches seven readers as sub-agents, and a
sub-agent cannot launch agents of its own. If your environment has no sub-agents at all, run the
seven readers yourself one after another, each with only its own files, and say so on the page. When one agent is handed the whole review, it does seven readers'
work alone, reads a different sample each run, and the findings arrive over several rounds
instead of one. If you are an agent and were asked to run this review, say on the page that the
readers were not launched and which parts you read closely. Whoever asks for the review hands
over the whole change: the PRs, the base, and the PR comments. A list of places to focus on, or
of findings already accepted, narrows what gets read; earlier findings belong in the PR
comments, where step 2 already reads them.

**5. Seven readers in parallel.** Launch seven sub-agents at once. Every prompt carries the same
small pack — the repo path and merge-base SHA, the classified file list, the conventions from
step 3, the reading bound, the rubrics, `../_shared/tone.md`, the word caps — and then **only the files
that reader needs**. Seven agents each opening all 26 changed files is seven times the work for one
review.

| Reader | Gets | Looks for |
|---|---|---|
| **migration** | migration files only | Runs on a table with rows, has a down step, backfills before constraining, drops or rewrites data, locks a big table. Say plainly that CI migrates an empty database, so green checks prove nothing here. Returns empty at once when the change has no migration. |
| **scope** | the file list, the line counts, the PR descriptions, and the diff of config, auth and dependency files | Does every changed file trace to the stated intent. A setting nobody mentioned is what this reader exists to find. It does not need source bodies to answer that, so do not send them. |
| **bugs** | changed source files, tests excluded. Does the one-hop | A missing `await`, null on an optional field, off-by-one, a dropped auth or tenant check, a changed response shape with a stale caller, a swallowed error, a race, an N+1. For every changed failure path, check what the caller, log, or user receives: flag a generic message or status such as `failed` or `exit code 1` when useful context available at that point is lost, as well as errors caught and silently discarded or replaced with success-shaped results. Do not require duplicate context when a caller adds it, or context that would expose secrets. **Also server shape**: a file read at runtime that the build never copies into `dist/`, a path from the repo root or `process.cwd()`, a spawned tool or language syntax the server's runtime lacks (find the deployed versions as `../_shared/project-context.md` says), an env var only a local `.env` has, a write outside the mounted folders. Give it the project's deployment checklist if it has one, otherwise "Server shape" in `../_shared/working-rules.md`. |
| **tests** | test files, plus the signatures of changed source, plus the test-registry rows that name this behaviour when the project keeps a registry (`../_shared/testing.md`) | Is there a test for this change, does an existing test cover the new branch, can a person check it by hand. Guards and permission checks with no test are its bread and butter, because a later refactor deletes them silently. In a project with a registry, a test is real only when its registry row says `implemented` and names the file — a row left `planned`, or missing, is this reader's finding too. Writes the `testing` block. |
| **conventions** | changed source, plus two or three siblings per changed directory | Does the new code follow what the repo already does. The provider the other services go through, the directory the other tables live in, the error shape the other handlers throw. |
| **docs** | every changed file path, the PR descriptions, plus the breadcrumb index (`docs/breadcrumb_analysis/_INDEX.md`) if the project has one, and the changed files' own docs | Did the code move without its docs. The breadcrumb for a flow it touched, the contract doc for a surface it changed. `REFERENCE.md` lists the pairs. Registry drift is the tests reader's job — this reader leaves it there. Returns empty at once for a change that touches no flow and owes no doc. |
| **improve** | changed source files | Naming, readability, duplication, a simpler shape, a message that will not help, a comment this change added that restates the code or claims behaviour it does not have. Only comments in this diff count, and length alone is not a finding. Most likely to invent work to look useful, so tell it plainly that an empty list is correct. |

**Bugs and improve both answer one extra question**: what will this make harder in six months?
A flag that means two things, a type declared twice, a pattern the next person will copy. Say it
as a finding or say nothing, but ask it.

**When the set has more than one PR, add an eighth: cross-repo.** It gets only the shared surface
from both sides — enums, DTOs, exported types, endpoint paths and their request and response
shapes — not the diffs. Enums that disagree, a field one side reads and the other never creates,
a response shape one side changed. These findings are invisible to every other reader and are
usually the most valuable thing on the page, and the surface is a small fraction of the diff.

Use a mid-tier model ("Delegation" in `../_shared/working-rules.md`). These are judgment calls, not lookups.

**6. Verify every finding, a file at a time.** The gate is in `REFERENCE.md` and nothing skips
it. Group the findings by file first and open each file once, checking every finding that cites
it in the same pass. Going finding by finding reopens a busy file four or five times. This is
also where duplicates collapse, each finding gets `traced` or `suspected`, and you count what
you dropped.

**7. Rank, then rate.** Rank by the tie-break order. Before scoring, check the severity caps
in `REFERENCE.md`: an `improve` finding cannot exceed 2, a `convention` finding sits at 2
unless what it skips is load-bearing, and a `docs` finding follows the same shape — a stale
breadcrumb nobody reads is a 2, a contract doc the change contradicts without opening is a 3.
Without those, everything drifts to 3 and the ceilings all collapse together.

Then score the seven dimensions. The findings set a ceiling and judgment can only lower it. A
dimension the change does not touch gets `null`, not a low number. Overall is the **mean** of
the ones that apply, to one decimal. Then the two overrides in `REFERENCE.md`, both of them: a
sev 5 anywhere forces the overall to 1, and a sev 4 anywhere caps it at 4.4 so it can never read
"Ready" with an open blocker. Name the weakest dimension as what to fix first — the mean says
how good the work is, the weakest says where to start. Do not decide the number first and pick
findings to justify it.

**8. Read the bands back, then cut it down.** The page groups findings into Blockers (sev 5 and
4), Major (sev 3) and Minor (sev 2 and 1). Go down that grouping and ask the plain question at
each heading: would you honestly merge this without fixing the things under Blockers? If yes,
they are not blockers, so move them. Would you hold the merge for anything under Minor? Then it
is not minor. This catches a mis-set severity faster than re-reading the anchors, because the
heading states the consequence out loud.

Then every field has a word cap in `REFERENCE.md`. Go back over what you wrote and enforce them. A `why` that will not fit in 45 words is two findings or is not understood yet.
Read the page out loud. Any word you would not say to a teammate comes out.

**9. Build the page with the `writeup` skill.** Invoke `writeup` and follow it: read
`../_shared/tone.md`, build one self-contained HTML page with its own `<style>`, following "How it looks" in `../writeup/SKILL.md`. The review must look and read like every other writeup —
same look, same type, same voice.

One of writeup's rules bends here, deliberately, and only this far: writeup bans scores,
severities and next-steps sections **nobody asked for**. A PR review is asked for — the
readiness score, the severity per finding, what changed and how to test it ARE the content. They
go on the page, written as plain sentences and plain tables, not as badges, meters or
colour-coded chips.

Output goes where every writeup goes: `writeup/pr-review-<slug>.html` at the **workspace root**
(`../_shared/project-context.md`, "Where output goes"). Create the directory if it is not there. Never write to a hardcoded absolute path and never write into
one of the reviewed service repos, since a review covering two of them does not belong in
either. `<slug>` is the shared branch name when the PRs share one, otherwise the joined repo
names and numbers.

Everything else in writeup holds: one self-contained HTML file, no JSON sidecar, no scripts, no
fonts from anywhere, no filler sections, and nothing on the page that step 8 did not produce.

Page order, top to bottom, all of it visible — nothing behind a click except `<details>` for the
test steps if the page runs long: the score and its one sentence, a line per PR with its own
score, the seven dimensions as a small table, the findings grouped under Blockers / Major / Minor
(each finding: title, the factual sentence, why it matters, the quoted evidence line, the fix,
`file:line`), what changed, how to test, and a footer sentence saying this was read by hand at
the named merge-base SHAs and nothing was run.

The page shows `model` on the line with `reviewed`, near the top: the exact model ID you are
running as (from your system prompt, e.g. `claude-opus-5-5`), and the readers' model when it
differs. A reader comparing two reviews of the same PR needs to know which model wrote each.

**10. Report back:** where the file went, the model, the readiness score and the one sentence behind it, how
many findings at each severity, and — plainly — anything you could not follow.

## Cadence

The review is tied to a commit, not to a PR forever.

- Re-run when a PR gets new commits. `reviewed` names the head SHA, so a stale page is obvious.
- Finding `id` values are permanent. They are how two runs of the same review get compared, so
  renaming one makes a fixed finding look new. Add findings freely, never rename ids.
- Delete findings that got fixed rather than marking them done. An old finding sitting in a
  report is how people stop trusting the report.
- Say plainly, on the page, that this was read by hand and nothing was run.

## Writing the findings

The point is that someone who did not write the code knows what breaks and when.

For changed failure paths, check whether the error returned, logged, or shown at the boundary
identifies what failed and preserves useful available context, such as the operation, resource,
or underlying cause. A generic message or status like `failed` or `exit code 1` is a finding when
it leaves the caller or person unable to tell what failed. Do not require context already added by
the caller, and do not recommend logging secrets or sensitive inputs. Keep the finding tied to the
changed path; do not turn unrelated existing error handling into a finding.

- Say what goes wrong, not what the rule is called. "The list shows an empty cell when quantity
  is zero, so out of stock looks the same as never filled in" beats "falsy check on a numeric
  field".
- Name the real file, the real field, the real endpoint, the real number.
- Do not make the code a character. It does not forget, try, or decide. Say what the line does
  and who calls it.
- On a sev 5 or 4, say what state it leaves behind. That is what someone will be staring at when
  they ask what went wrong.
- The `fix` has to be doable without asking you a follow-up question. If you cannot write that
  sentence, you do not understand the finding well enough to report it.
- The readiness `why` is a sentence you would say across a desk. Not a headline, not clipped
  radio-speak. "The migration will not apply on any database that already has rows" is the
  register.

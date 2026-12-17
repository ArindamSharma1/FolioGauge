# Pre-PR findings — reference

What counts as a finding, how bad it is, how long each field may run, and what the page looks
like. Read this before writing the findings. `SKILL.md` beside this file holds the workflow.

## What counts as a finding

Seven kinds. Each one has cost someone a day at least once.

**1. It does not match the flow.** The breadcrumb says the flow works one way and the change makes
it work another. Either the code is wrong or the breadcrumb is stale — both are findings, and the
finding says which one you think it is and why.

**2. One layer moved and its caller did not.** A backend contract changed — a DTO field, a route,
a status value, an enum — with no matching change in the frontend, the SDK, or the tests that
speak to it. This is the one this skill exists for: an SDK or a frontend breaks silently when a
backend contract moves and nobody tells it. Check every consumer of
what you changed, by name, and say which ones you checked.

**3. A test that covers this change now fails.** Quote the failing assertion and the test file.
A test that was already failing before the change is not this change's finding — say so and move
on, but say it, because a reader looking at a red suite deserves to know it was red before.

**4. Changed code that no test covers.** Name the file and what a test would have to assert. Not
every line needs a test; a new branch in business logic, a new error path, or a changed contract does.

**5. A pattern or contract the change went around.** The repo does this thing one way in nine
places and the tenth way here, or a governed surface changed without its contract doc being
opened (`SKILL.md` step 3 says how to find the pairs). Name the nine places, not just the tenth.

**7. It will not run on the server.** The change reads a file the build never copies into `dist/`,
starts a program or uses language syntax the server's runtime versions do not have (find them as
`../_shared/project-context.md` says), needs an environment variable only your machine has, or
writes outside the mounted folders. Look at the project's deployment checklist, or "Server shape"
in `../_shared/working-rules.md`, for the questions the change touches and name the one that
applies. Begin the finding with "Server:" and mention it in the page's opening sentence, so it is seen. A suggestion, not a blocker, unless it would fail on the first request.

**6. Something left behind.** A debug log, a commented-out block, a `console.log`, a file that
belongs to a different change, a `TODO` with no owner, a hardcoded path from your machine.

### What is not a finding

- A mess that was already there. This audits the change; `slop-audit` audits the codebase.
- A style preference the repo has no rule about.
- Anything you did not verify. If you could not check whether a caller breaks, that is a
  not-verified line on the page with the command to check it, not a finding.

## Severity

Three levels, and the word, never a number on its own:

| Severity | Means | Example |
|---|---|---|
| `blocker` | Raising this will break something for someone else | A contract moved and its consumer was not updated |
| `major` | It works, but a reviewer will send it back | A new error path with no test, a pattern the repo does differently everywhere else |
| `minor` | Worth a minute before you raise it | A leftover debug log, a stale comment |

One `blocker` makes the verdict "fix these first". No blockers makes it "raise it", with the
majors listed as what a reviewer will probably say.

## Word caps

Enforce these after writing, not while. A field that will not fit is usually two findings, or one
you do not understand yet.

| Field | Cap | What it holds |
|---|---|---|
| `verdict` | 25 words | Raise it, or fix these first, and the one reason |
| `title` | 12 words | The defect, stated as the problem, not the fix |
| `what` | 30 words | One factual sentence. What is wrong, plainly |
| `why` | 45 words | What breaks if this is raised as-is. Ends with the consequence |
| `fix` | 30 words | The concrete change and where. Never a patch |
| `evidence` | — | Lines read off disk, never retyped |

## The page

Built by the `writeup` skill (own `<style>`, per "How it looks"): one column, plain HTML, no scripts, nothing
interactive, light theme. Everything is on the page — no meters, no badges, no drawers.

Top to bottom:

- `<header>` with `<p class="kicker">` naming the flow or the branch, an `h1`, and
  `<span class="chip">`s carrying the facts: the branch and its base, how many repos and files
  changed, how many tests ran, how many findings.
- **The verdict**, immediately under the header, as one plain sentence. Nothing above it.
- `<h2 class="label">What the change does` — a short paragraph in your own words, from reading it.
- `<h2 class="label">Whether it matches the flow` — the breadcrumb row quoted, then whether the
  change fits it. If no breadcrumb matched, or the project has no breadcrumbs, say that here and
  say what you checked instead.
- `<h2 class="label">Findings` — one `<details class="fold">` each, worst first. The closed
  `<summary>` is a complete sentence stating the outcome with its severity in words, so a reader
  who opens nothing has still been told everything. The body holds `what`, `why`, the evidence in
  a `<pre>`, the fix, and `file:line` in a `<span class="file">`.
- `<h2 class="label">What ran` — every command, one row each, with `<span class="tag">` for
  passed, failed or not run, and for the not-run ones the exact command so the reader can run it
  by hand.
- A `<div class="note">` for anything the audit could not prove, each with the command that would
  prove it.
- A footer sentence naming the base branch, the commit the diff was taken against, and the fact
  that nothing was changed.

Escape `<` as `&lt;` in every quoted line, or a TypeScript generic or a JSX tag disappears into
the markup instead of being shown.

## Writing it

`../_shared/tone.md` governs (and the project's own writing guide, if any). Three things that get missed most here:

**Every line stands alone.** A finding gets read by someone with nothing else open — not the
diff, not the other findings. "The same problem as F2" means nothing to them. Carry the fact.

**Real names, real numbers.** "`SkillDto.access` lost its default, and `skill_service.py:212`
still sends nothing for it" beats "a DTO change may affect the SDK".

**Say what you did not do.** A run where three suites were out of scope is an honest run if it
says so, and a dishonest one if the page implies everything was checked. The not-run list is not
an apology, it is the reader's next command.

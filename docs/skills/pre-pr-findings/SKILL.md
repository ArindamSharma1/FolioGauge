---
name: pre-pr-findings
description: Check your own work before you raise it. Reads what you changed across every repo in the workspace, checks it against the breadcrumb for the flow it belongs to (when the project has breadcrumbs), runs the cheap tests that cover it, and writes one HTML page - a ready-or-not sentence, then the findings, each pointing at the line to open. Never changes a file, never runs a git command that writes, never touches shared, staging or production systems. Triggers on - 'check this before I raise it', 'is this ready for a PR', 'review my changes', 'did I miss anything', 'pre-pr', or /pre-pr-findings.
argument-hint: "[optional: a flow, a path, or a base branch]"
---

# Pre-PR findings

The last thing you run before raising a PR. It reads the change you just made, checks it against
the flow it belongs to, runs the tests that cover it, and writes one page saying whether to raise
it or fix things first.

It is the mirror of `pr-review`. That one is what a reviewer does to a PR that exists; this one is
what you do to your own work before it becomes one. If a PR is already open, use `pr-review`.

Four files drive it, each named by its path relative to this skill's folder:

- `REFERENCE.md` — what counts as a finding, the severity scale, the word caps, and the page's
  shape. Read it before writing the findings.
- `../_shared/tone.md` — the house writing voice (plus the project's own writing guide, if any).
  Read it before writing any prose. It governs every sentence that lands on the page.
- `../_shared/project-context.md` — how to find the repos, the base branch, the test commands
  and the project's optional conventions without asking.
- `../writeup/SKILL.md` — the page. Step 8 cannot run without it.

The finished page is built by the `writeup` skill, so it looks and reads like every other writeup. This skill produces the content; writeup produces the page.

## What it never does

It reads code, reads tests, and runs the cheap suites. That is all it does.

- **It never writes, edits or deletes a file in a repo it is auditing.** The HTML page is the only
  file it creates.
- **It never fixes what it finds.** No patch, no snapshot update, no `-u`, not even a one-line
  obvious fix. Finding it and fixing it are two different jobs, and the person who ran this is
  about to do the second one.
- **Git is read-only.** `status`, `log`, `diff`, `show`, `ls-files`, `branch --list`,
  `merge-base`, `rev-parse` only. Never `commit`, `add`, `checkout`, `switch`, `reset`, `clean`,
  `stash`, `rebase`, `merge`, `push`, `branch -D`, `worktree add`, `worktree remove`. The work it
  is reading is uncommitted and unpushed by definition, so a stray write command loses somebody's
  afternoon.
- **Never a raw database client** (`mysql`, `psql`, `mongosh`…), not even a read-only `SELECT`,
  unless the project's instructions allow it ("Reading state" in `../_shared/working-rules.md`).
  Database reads go through the project's own commands or they do not happen.
- **Never against anything shared or real.** Tests run against mocks, local fixtures or a local
  test database only. Never a mode, profile or env that talks to staging, production, a shared
  simulator, real hardware, or a paid outside service. Neither belongs in a read-only check of a
  diff, and a skill that runs before every PR is the last place to reach for them.
- **Never installs a package, resets a database or stack, or restarts a service.** No
  `npm install`, no reset scripts, no `pm2 restart` / `docker compose restart`. Someone else may
  be running from this checkout.
- **Never starts a suite while another is running.** `pgrep -f "[p]ytest"` (or `[j]est`,
  `[v]itest`) must come back empty first, plus whatever the project's environment notes say.
  Write the pattern with the bracket: plain `pgrep -f pytest` matches the shell line running the
  check itself, so it always says busy and the run silently skips every test.

## What this is not

Not a codebase audit. It judges the lines this change touched; a mess that was already there is
not this run's finding. `slop-audit` is for the codebase.

Not a rubber stamp either. "Nothing wrong, raise it" is a finished run and a fine answer, but it
is only worth anything if the tests actually ran and the reading actually happened.

## Workflow

**1. Read what changed.** Across every repo in the workspace, not just the one you are sitting
in — in a multi-repo workspace a change often spans more than one. List the repos as
`../_shared/project-context.md` says (the workspace root if it is a repo, plus every nested
repo), then for each:

```sh
git -C <repo> status --short --branch
git -C <repo> diff --stat <base>...HEAD
git -C <repo> diff --stat            # uncommitted, staged and not
```

`<base>` is the branch this will be raised against — the project's base branch (instruction
files, else the remote's default branch) unless the user says otherwise; say which one you used. Skip a repo that is clean and level with its base. If every repo is clean,
say so and stop: there is nothing to check.

Given a flow name or a path as an argument, narrow to that. Given nothing, take everything that
changed.

**2. Breadcrumbs before code.** If the project has breadcrumbs, read
`docs/breadcrumb_analysis/_INDEX.md`, find the flow the changed files belong to, and **quote the
matching row in your output** — or state plainly that no row matches, which means this flow has
no breadcrumb and the alignment check below is weaker for it. It is cheaper than re-deriving the
flow by grep. If the project has no breadcrumbs, say so in one line and measure the change
against the README, the docs and the code around it instead. Then
read that folder's `FLOW.md`, and `DETAILS.md` only if the change is deep enough to need it.

The breadcrumb is what "aligned" gets measured against. It says how the flow is supposed to work;
the change either fits that or it does not, and where it does not, one of the two is now wrong.

**3. Read the change in place.** Not the diff on its own — open the files it touches and the code
around them. A diff shows what moved, not what it broke. For every function the change altered,
find its callers (`grep -rn "<name>" <repos>`) and check they still hold. Never trust a comment's
claim about what the code does; read the code.

Check the change against the repo's own patterns, and against any contract doc that governs the
surface it touched. The project's instruction files list those pairs when there are any ("before
changing X, read Y"). A change to a governed surface that never opened its contract is a finding.

**4. Find the tests that cover it.** Two places, both of them:

- The test registry, when the project keeps one (`../_shared/testing.md`) — rows whose area
  matches what changed. A row is a claim only when `status=implemented` and it names a
  `test_file`; anything else is a plan.
- The test files themselves — what imports or exercises the changed code.

A changed file with no test covering it is worth saying out loud, whether or not a test was owed.

**5. Run the cheap ones, mocks only.** Find the test commands as `../_shared/project-context.md`
says (instruction files, manifest scripts, CI config). Say which commands you are about to run and
roughly how long each takes, then run them. Do the setup the project's docs require first (the
right runtime version via `nvm`/`pyenv`, a code-generation step whose output is not in git), and
say what you did.

In a multi-repo workspace, run them from the checkout the repos live in, not from a git worktree
of the root repo: a worktree of the root has the root's files but none of the nested repos'
code, so the suites die on missing files instead of reporting anything useful. If you are in a
worktree, say so on the page and run the suites from the real checkout.

In scope — fast, local, no shared state. Typically:

| Kind | Example | Takes |
|---|---|---|
| One unit test file per changed module | `npx jest --ci <one file>`, `npx vitest run <one file>`, `pytest <one file>`, `go test ./<pkg>` | seconds |
| The repo's unit suite, when it is fast | `npm test`, `pytest tests/unit` | ~1 min |
| Type check and lint of the changed files | `npx tsc --noEmit`, `ruff check <files>` | seconds |

Out of scope. Name each one that would have covered the change, give the exact command, and say on
the page that it did not run: integration or end-to-end suites that need a running stack, any
suite over about two minutes, anything that resets a database or stack, anything needing a
database or service that is not already up, and every staging, production, shared or hardware
run without exception.

A suite that hangs past three times its expected time is stuck, not slow — kill it, say so, and
move on. Do not sit and wait.

**6. Write the findings.** Per `REFERENCE.md`: what is wrong, why it matters, the evidence read
off disk, and `file:line`. Every finding names a line this change touched, or explains why work
outside the diff is this change's problem.

**7. Say whether it is ready.** One sentence, first thing on the page: raise it, or fix these
first. That is the question the person ran this to answer.

**8. Build the page with the `writeup` skill.** Invoke `writeup` and follow it: read
`../_shared/tone.md`, build one self-contained HTML page with its own `<style>`, following "How it looks" in `../writeup/SKILL.md`, and set the `<title>`.

One of writeup's rules bends here, deliberately, and only this far: writeup bans verdicts,
scores and severities **nobody asked for**. This run was asked for exactly those — the
ready-or-not sentence and the severity per finding ARE the content. They go on the page as plain
sentences, not badges, meters or colour-coded chips.

Output goes to `writeup/pre-pr-<slug>-<date>-<time>.html` at the workspace root
(`../_shared/project-context.md`, "Where output goes"). Create the directory if it is not there, never write to a hardcoded absolute path, and never write into a repo the change
touched — one page covers the whole change and does not belong in any single repo. `<slug>` is the
branch name, `<date>` is `YYYY-MM-DD` and `<time>` is `HHMM`, built with `date +%Y-%m-%d-%H%M` so
two runs on one afternoon never overwrite each other.

**9. Report back**: the verdict in one line, how many findings and at what severity, which
commands ran and what they said, which ones did not run, and where the page went.

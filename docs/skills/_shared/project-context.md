# Finding the project

Every skill in this folder works on whatever project it is run in. The skills say "the project",
"the repos", "the base branch", "the breadcrumbs" or "the test command" without naming them,
because they differ from project to project. This page says how to find each one yourself.

**Look before you ask.** Never ask the user where a repo, a doc or a command is until you have
looked in the places below. When you still cannot tell, ask one specific question that names what
you checked ("I found no test command in package.json or the README; how do you run the tests?").
Never stop a skill because an optional convention is missing; use the fallback listed for it.

## Paths in these skills

- A path starting with `../` (for example `../_shared/tone.md`, `../writeup/SKILL.md`) is relative
  to the folder of the skill you are reading. All skills sit side by side in one skills folder.
- `<skills-dir>` in a command means that skills folder (in Claude Code usually `.claude/skills/`
  or `~/.claude/skills/`). `<skill-dir>` means the folder of the current skill.
- Any other path (`docs/…`, `writeup/…`, `src/…`) is relative to the **workspace root**.

## The workspace

The **workspace root** is the top folder you are working in. Find its shape first:

| Shape | How to tell | Workspace root |
|---|---|---|
| One repo | `git rev-parse --show-toplevel` succeeds and there are no nested repos | the git root |
| Several repos side by side | the current folder (or its git root) holds subfolders that are git repos of their own | the folder that holds them, often a "meta" or "setup" repo |
| Monorepo | one git repo with several packages (`packages/*`, `apps/*`, workspaces in `package.json`, `pnpm-workspace.yaml`, `go.work`, a Cargo workspace) | the git root; treat each package as a layer |

List nested repos and their remotes with:

```bash
ROOT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
for d in "$ROOT"/*/; do
  [ -d "$d/.git" ] && printf '%s\t%s\n' "$(basename "$d")" \
    "$(git -C "$d" remote -v | awk '/\(fetch\)/{print $1"="$2}' | paste -sd' ')"
done
```

Work from what the command prints, never from a remembered list. When a skill says "every repo",
it means the workspace root (if it is a repo) plus every nested repo this finds.

## Project facts, and where to find them

Read these in order, and stop when you have the answer. Most projects state their conventions in
the first two.

1. **Instruction files**: `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, `.github/copilot-instructions.md`
   at the workspace root and in each repo. They usually name the layers, the commands and the rules.
2. `README.md`, `CONTRIBUTING.md`, `SETUP.md`, `docs/README.md`.
3. **Manifests**: `package.json` scripts, `Makefile`, `justfile`, `pyproject.toml`, `tox.ini`,
   `noxfile.py`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `docker-compose.yml`, CI
   config (`.github/workflows/`, `.gitlab-ci.yml`, `Jenkinsfile`).
4. The code itself.

| Fact | Where to look | If you cannot find it |
|---|---|---|
| **Layers** (frontend, backend, SDK, workers…) | instruction files; manifests and frameworks in each repo or package | derive them from the manifests and say what you derived |
| **Base branch** (what PRs target) | instruction files; the PR's `baseRefName`; `git symbolic-ref refs/remotes/origin/HEAD` | `main`, then `master`; say which you used |
| **Run and test commands** | instruction files; manifest scripts; CI config (the commands CI runs are the real ones) | ask once, naming what you checked |
| **Logs** | instruction files; process-manager config (pm2, systemd, docker-compose); a `logs/` folder | the console output of the command that runs the service |
| **Database access** | instruction files; ORM config; the project's own CLI commands | see "Reading state" in `working-rules.md` |
| **Deployment constraints** (runtime versions, what the build ships) | instruction files; Dockerfile; CI; `.nvmrc`, `.python-version`, `engines` in `package.json` | compare against the local versions and say you assumed them |
| **Ticket tracker** (Linear, Jira, GitHub Issues) | instruction files; branch names (`feat/ABC-123-…`); a connected tool or MCP server | work from what the user pasted |

## Optional conventions

Several skills read or write these. A project may have none of them. Look in the default place,
then search for the file name. If it is absent, use the fallback, and say once in your output that
the convention was absent.

| Convention | Default location | Used by | Fallback when absent |
|---|---|---|---|
| **Breadcrumbs**: one folder per flow with `FLOW.md`, `DETAILS.md`, `DEBUG.md`, indexed by `_INDEX.md` (a flows table and a symptom table) | `docs/breadcrumb_analysis/` | follow-breadcrumb, breadcrumb-creator, breadcrumb-audit, flow-audit, scope-the-work, pre-pr-findings, pr-review, teach-a-flow | trace the flow from code; offer `breadcrumb-creator` afterwards. breadcrumb-audit reports "no breadcrumbs" and stops |
| **Symptom table** (debugging index) | the "Quick navigation" or symptom section of `docs/breadcrumb_analysis/_INDEX.md` | any debugging (see "Debugging gate" in `working-rules.md`) | state "no symptom table in this project" and debug from logs and state |
| **Test registry**: one row per tested behaviour, with a status and the test file | `docs/tests/registry/` (CSV) | write-tests, pr-review, pre-pr-findings, scope-the-work | judge test coverage from the test files themselves; do not report a missing registry row as a finding |
| **Testing strategy and environment notes** | `docs/tests/testing_strategy.md`, `docs/tests/environment_notes.md` | write-tests, pre-pr-findings, refactor-behavior-audit | `testing.md` in this folder, plus the commands from the manifests |
| **Run menu** (numbered menu of commands) | `docs/ivr/README.md` | ivr | ivr offers to build one |
| **Contract docs**: docs that govern one surface (a dashboard, a page, a file format) and must be read before it changes | listed in the instruction files ("before X, read Y") | scope-the-work, pr-review, pre-pr-findings | none; skip the contract checks |
| **Deployment checklist** | `docs/deployment/feature-checklist.md` | pr-review, pre-pr-findings, scope-the-work | the questions under "Server shape" in `working-rules.md` |
| **Writing guide** | the project's own (often `docs/**/tone*.md` or a "How we write" section) | every skill that writes for a person | `tone.md` in this folder. If the project has its own, it wins where the two disagree |
| **Debug tools** (named commands that read state) | instruction files; `scripts/`, `tools/`, a CLI in the backend | build-debug-tool, lab and run skills | build one with `build-debug-tool` when you need it twice |
| **Board or task list** for tracked work | the instruction files say where (a `writeup/<initiative>/` folder, an issue tracker, a TODO file) | hk-walkthrough, matt-grill-me | a checklist on the page itself |

## Where output goes

Pages and reports a skill writes go in `writeup/` at the workspace root, unless the skill names
another folder. Create the folder when it is missing, and add it to `.gitignore` if the project
does not want reports committed (ask once if unsure). Never write a report into one of the repos a
review covers, never into the skills folder, and never to a hard-coded absolute path.

Scratch files go in the session's scratchpad or temp folder (`$TMPDIR`, `/tmp`, or what your
environment provides), never in the project.

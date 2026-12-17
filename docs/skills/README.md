# Agent skills

A set of reusable workflows for AI coding agents: reviews, audits, flow tracing, test writing,
scoping a job before you start it, and turning findings into readable HTML pages. They are written
to work in any project, on one repo or several repos side by side, without the agent having to ask
where things are.

[`index.md`](index.md) lists every skill and when to use it.

## Installing

Copy or symlink this whole folder, keeping its layout, to where your agent looks for skills:

| Agent | Location |
|---|---|
| Claude Code | `~/.claude/skills/` for every project, or `<project>/.claude/skills/` for one |
| Other agents (Codex, Cursor, Copilot, Gemini…) | anywhere; point the agent's instruction file (`AGENTS.md`, `.cursorrules`, …) at `index.md` and tell it to open a skill's `SKILL.md` before doing that kind of task |

Keep `_shared/` beside the skills: they link to it with `../_shared/…`.

## How the skills find the project

Each skill says "the project", "the repos", "the base branch" or "the test command" instead of
naming them. [`_shared/project-context.md`](_shared/project-context.md) tells the agent where to
look (the project's `CLAUDE.md` / `AGENTS.md` / README first, then manifests and CI config) and what
to do when something is missing. The agent asks only after looking, and then asks one specific
question.

The more your project's own instruction file says, the less the agent has to work out. A few lines
go a long way:

```markdown
## Layout
| Layer | Dir | Runs with | Logs |
|---|---|---|---|
| Web | `web/` | `npm run dev` (port 5173) | browser console |
| API | `api/` | `npm run start:dev` (port 3000) | `logs/api.log` |

Base branch for PRs: `dev`. Tests: `npm test` in each folder.
```

## Optional conventions

Some skills read or write project docs in a fixed shape. A project does not need any of them; each
skill says what it does when one is missing.

- **Breadcrumbs** (`docs/breadcrumb_analysis/`): one folder per flow with `FLOW.md`, `DETAILS.md`
  and `DEBUG.md`, indexed by `_INDEX.md`. `breadcrumb-creator` starts the folder;
  `follow-breadcrumb`, `flow-audit` and the review skills read it.
- **Test registry** (`docs/tests/registry/`): one row per tested behaviour. See
  [`_shared/testing.md`](_shared/testing.md).
- **Run menu** (`docs/ivr/`): a numbered menu of the project's commands. `ivr` builds it.
- **Output**: pages and reports go to `writeup/` at the workspace root. Add it to `.gitignore` if
  you don't want them committed.

## Conventions inside the skills

- `../x` in a skill means a path relative to that skill's folder.
- `<skills-dir>` in a command means this folder; `<skill-dir>` means the current skill's folder.
- `$ARGUMENTS` is Claude Code's placeholder for whatever the user typed after the skill name. Other
  agents should read it as "the user's request".
- Where a skill uses sub-agents (parallel helpers), an agent without them does the same jobs itself,
  one after another, and says so. Model choice is described by tier ("the strongest model
  available", "a mid-tier model"), never by name.
- Scripts need Python 3, Node 18+, `git`, and for the PR skills the GitHub CLI (`gh`).
  `visual-audit` and `writeup`'s diagram renderer install their own Node packages into `~/.cache`
  on first use.

## Shared files

| File | What it holds |
|---|---|
| `_shared/project-context.md` | How to find the workspace, repos, branch, commands, logs and optional conventions |
| `_shared/working-rules.md` | Rules every skill assumes (debugging gate, never fail silently, background jobs, delegation, server shape) |
| `_shared/tone.md` | How anything a person reads is written. A project's own writing guide overrides it |
| `_shared/testing.md` | Testing defaults and the test-writing workflows |
| `_shared/AUDIT_RUNBOOK.md`, `_shared/audit-report-template.html` | How the quick forensic audits run and render |

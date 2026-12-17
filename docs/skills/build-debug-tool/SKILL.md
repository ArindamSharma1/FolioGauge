---
name: build-debug-tool
description: "Turn a painful information hunt into a permanent, named tool at the moment you notice the pain: you are reading more than the answer needs, retyping the same extraction, or chaining greps and ad-hoc scripts to answer a question you have asked before. Builds the tool in its right home in the project and registers it. Triggers on 'build a debug tool', 'make this readable', or /build-debug-tool."
argument-hint: "[the question you keep answering by hand]"
---

# build-debug-tool

Turn a painful information hunt into a permanent tool, at the moment
you notice the pain. Triggers on: 'build a debug tool', 'make this
readable', /build-debug-tool — and, more importantly, on the feeling:
you are reading more than the answer needs, retyping the same
extraction, or jumping through hoops (grep chains, hand-written python
over JSON, escaped log lines) to answer a question you have asked
before.

## The rule this skill enforces

When the signal is buried in noise, stop and build the extractor — a
permanent, named tool, not a one-off snippet. Raw logs and ad-hoc
scripts are the fallback for when the tool itself looks wrong, never
the routine. One session spent an hour grepping escaped log lines and
retyping the same ten-line python three times before building the two
tools that then answered every question in seconds; the debugging that
followed took three commands.

## When you are IN this situation

The tells, any one of which means stop and build:

- You typed nearly the same extraction twice (a grep chain, a python
  -c over JSON output, a jq pipe).
- You are reading a wall of output to find one fact (a giant debug
  dump, an escaped multi-line error, a 300-line evidence JSON).
- A check failed and the reason lives somewhere you cannot read with
  one command.
- You wrote a "temporary" script in /tmp or the scratchpad that you
  would want again tomorrow.

## Where the tool goes — this decides everything

First find what the project already has (see "Existing tools" below
and `../_shared/project-context.md`). Then:

1. **Database or application-state reads** → extend the project's own
   CLI or admin-command family (for example a `commands/` folder in the
   backend, a `manage.py` command, a `bin/` script that goes through the
   ORM). Never a raw database client (`../_shared/working-rules.md`,
   "Reading state"). Prefer adding a mode to an existing command over a
   new command (`status --tasks <id>` as a mode, not a new script).
   Human-readable output for humans-and-agents debugging; JSON stays for
   harnesses. If the project has no such family yet, create the first
   command next to the code that owns the data and say so.
2. **Test running / stack mechanics** → a script beside the project's
   test tooling (for example `tests/run-one.sh`: one test target, a time
   budget, a one-line PASS/FAIL/KILLED verdict with the evidence
   attached on failure). Register it wherever the project lists its
   test guides (see `../_shared/testing.md`, "Testing shortcuts").
3. **Log extraction** → only if the fact cannot be made to land
   somewhere the CLI reads (example: an error inside a rolled-back
   transaction can never be in the database — the rollback takes the
   row with it; the server log is genuinely the only place). Then a
   named script in the project's `scripts/` (or the relevant skill's
   `scripts/`), never inline.
4. **A recurring diff/comparison** → a mode on the skill that owns the
   comparison (pattern: refactor-behavior-audit's `--reuse-baseline`).

## How to build it (the bar)

- One command, one question answered, one screen of output.
- Works from ID forms a human actually has (accept every id form the
  project uses — a numeric id AND a uuid, a slug AND an id — a tool
  that silently returns nothing on the wrong ID form is how a session
  lost twenty minutes).
- Prints the denominator with the fact ("items in state: (none)"
  beats empty output).
- A time budget where hanging is possible; on failure, print the
  evidence, not just the failure.
- Commit it with the work that needed it, same day (if the user wants
  commits). An uncommitted tool is a snippet.

## Existing tools (extend before duplicating)

Before building, list what the project already has: debug and status
commands named in the instruction files, `package.json` scripts,
`Makefile` targets, `scripts/` and `tools/` folders, and the backend's
CLI commands. Extend one of those when it is close to what you need.

Keep a registry of these tools where the next agent will find it: a
"Debug tools" section in the project's instruction file (`CLAUDE.md`
/ `AGENTS.md`) or a `docs/debug-tools.md`, one line per tool — the
command, the question it answers, and its main modes. When you add a
tool, add its line in the same change. If no registry exists, create
the section and say where you put it.

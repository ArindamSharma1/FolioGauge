# Working rules

The rules every skill in this folder assumes. A project's own instruction files (`CLAUDE.md`,
`AGENTS.md`) override any rule here they contradict.

## Observe before acting

Read the actual error and run the diagnostic before you theorise. State the hypothesis ("X because
Y; changing Z should fix it because W"), change one thing at a time, and if a fix fails twice the
diagnosis is wrong, so step back. Diagnose deterministic failures from state, logs and files; run
loops only to prove a fix.

## Debugging gate

Before your first debugging action on an error or symptom, look for the project's symptom table
(see `project-context.md`, "Optional conventions"). If there is one, find the symptom in it and
quote the matching row in your output, or state "no row matches", which means a breadcrumb is
missing. If the project has no symptom table, say so in one line and go on.

## Never fail silently

Code that drops input, falls back to a default, coerces a value, swallows an exception or matches
"close enough" must say so where a person will see it: an error naming the failing value and where
it came from, or a visible note. A silent skip, a padded row, an `except: pass`, or a PASS over an
empty list is a bug. The same goes for your own reports: if a check could not run, the report says
so. If you cannot tell what an input means, stop and ask rather than guess.

## A workaround in your own sentence is a bug report

If you catch yourself writing "you can just rename it" or "works if the user remembers to…", you
have found a defect. Ask what happens when the person does not do the workaround; if the answer is
silent wrong results, fix it or say plainly why it is acceptable.

## Reading state: use the project's own tools

Read application state (database rows, run records, queues) through the project's own tools: its
API, its ORM-backed CLI commands, its admin scripts. They know the schema, the tenancy and the
redaction rules; a hand-written query does not. Use a raw database client only when the project's
instructions allow it, or when the skill's job is the database itself (`db-audit`), and then
read-only. When a read you need has no tool and you will need it again, build one
(`build-debug-tool`).

## Keep output small

Filter every command's output to what answers the question (`| tail -5`, `grep -c`, `--quiet`,
`--stat`). Read files by the section you need, not whole. Output that lands in the conversation is
paid for again in every later step.

## Long jobs run in the background

A foreground command should finish in seconds. Anything that may run over about a minute (a test
suite, a build, a server, a watch loop) runs in the background with its output going to a log
file, and you check on it rather than wait on it:

- In Claude Code, use `run_in_background` or the Monitor tool.
- Elsewhere, start it detached (`nohup cmd > log 2>&1 &`) and read the tail of the log when you
  next need the result.

A job that runs past three times its expected time is stuck, not slow: stop it, say so, and move
on. Stop only the processes you started.

## Delegation

When your environment can launch sub-agents (helper agents with their own context), the main
session decides, reviews and keeps the shared picture, and sub-agents do bounded jobs from a
written brief:

- **One level deep.** A sub-agent never launches another. If you are a sub-agent, do the work
  yourself.
- **One job per sub-agent.** Its brief names the exact files and line ranges to read, what to
  return, and that it must not edit anything unless the job is an edit.
- **Pick a model to match the job** when you can: a fast, cheap model for mechanical lookups and
  extraction, a mid-tier model for judgment calls, the strongest model for open-ended analysis.
  Skills that say "a mid-tier model" or "the strongest model" mean this.
- **Verify what comes back.** Re-open any line whose evidence you doubt.

When your environment cannot launch sub-agents, do the same jobs yourself one after another, and
say in the output that they were done in sequence.

## Server shape

Code that works from a checkout can still fail on the server. Before shipping a change, ask:

- Does it read a file at runtime that the build does not copy into its output folder?
- Does it build a path from the repo root or the current working directory?
- Does it start another program (Python, a CLI tool) or use syntax the server's runtime version
  lacks? Check the deployed versions (see `project-context.md`).
- Does it need a new package or environment variable that only a local `.env` has?
- Does it write outside the folders the server can write to?

If the project has a deployment checklist, use that instead.

## Comments

Write few comments. A comment is for a constraint the code cannot show (a non-obvious invariant, a
deliberate exception), never for what the next lines do, what used to be there, or where a change
came from (ticket ids, dates, sessions).

## Durable state

Anything that must survive the end of the conversation goes into a file. When the user states a
standing rule ("always X", "from now on Y"), write it into the doc that owns the topic (the
project's instruction file or the relevant skill) in the same turn and say where it landed.

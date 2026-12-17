---
name: breadcrumb-creator
description: "Traces a workflow end-to-end through the project's layers (for example web frontend → API backend → worker → SDK) and creates a breadcrumb analysis doc in docs/breadcrumb_analysis/. Use this skill whenever the user wants to document a flow, trace a workflow, understand how a feature works across layers, or create debugging guides for a specific flow. Also use when the user mentions 'breadcrumb', 'trace this flow', 'how does X work end to end', 'document this workflow', or /breadcrumb-creator."
argument-hint: "<flow name or description, e.g. 'login' or 'task creation from board view'>"
---

# /breadcrumb-creator — Workflow Breadcrumb Analysis

Traces a workflow through the project and produces a compact debugging reference. The output is for devs and agents who need to find where things break — not for onboarding docs or architecture overviews.

## Project layers

Before tracing, write down the project's layers in a small table: the layer, its folder, its runtime and port, how it is started, and where its logs go. Find them as `../_shared/project-context.md` describes (instruction files first, then manifests); do not ask the user for anything you can read. For example:

| Layer | Dir | Runtime | Logs |
|-------|-----|---------|------|
| Frontend (fe) | `web/` | React + Vite, port 5173 | browser console, Vite output |
| API backend (api) | `services/api/` | NestJS, `dist/main.js` | `logs/api-out.log`, `logs/api-error.log` |
| Worker (worker) | `services/worker/` | Python, queue consumer | `logs/worker.log` |

Use short layer tags (fe, api, worker, sdk, db) in the docs below. A single-repo project with one layer still gets the table; it just has one row.

## Context

<flow_context> $ARGUMENTS </flow_context>

If the context above is empty, ask: "Which flow do you want to trace? Describe it in terms of the user action or system event that kicks it off."

## Step 0: Check existing breadcrumbs

Before scoping anything, read `docs/breadcrumb_analysis/_INDEX.md` to see what already exists. This file lists every breadcrumb folder and what it traces. If the project has no breadcrumb folder yet (search for `_INDEX.md` or a `breadcrumb` docs folder first, in case it lives elsewhere), everything is new territory: go to Step 1, and Step 4 says how to start the folder.

Compare the user's request against the existing entries and make one of three decisions:

1. **Already covered** — Tell the user which breadcrumb covers it and what it contains. Ask if they want to update/extend it instead of creating a new one.

2. **Partially overlapping** — An existing breadcrumb covers part of the flow. Options:
   - **Extend** the existing breadcrumb (add sections to its FLOW/DETAILS/DEBUG files, or add a new sub-flow folder)
   - **Create a new breadcrumb** covering the non-overlapping portion, cross-referencing the existing one

3. **New territory** — Nothing in the index covers this flow. Proceed to Step 1.

When extending, read the current FLOW.md first so you don't duplicate content. When creating an adjacent breadcrumb, add cross-references in both directions.

Present your decision to the user before proceeding.

## Step 1: Scope the flow

Before touching any code, define the boundaries:

```
FLOW: <name — short, kebab-case, used as folder name>
TRIGGER: <what kicks it off — button click, API call, CLI command, cron>
LAYERS: <which layers it touches, using the tags from your layer table, plus db>
END STATE: <what the user/system sees when it completes>
```

If the flow is large (touches 5+ files per layer, or has multiple independent branches), break it into sub-flows. Each sub-flow gets its own folder. Create a parent `_INDEX.md` that links them.

Ask the user to confirm the scope before proceeding.

## Step 2: Trace the flow

Work through each layer the flow touches, in execution order. For each hop, record:

1. **Source file and function** — where the action originates
2. **What it does** — one line, no fluff
3. **What it passes** — key data (payload shape, IDs, status values)
4. **Where it goes next** — the next file/function/service in the chain

Use the codebase directly. Read the actual code. Don't guess from file names.

### Tracing tips

- **Frontend → Backend**: Search the frontend for the API URL and its fetch/axios/HTTP client calls (services, hooks, API clients). Match the route to the backend's route handler.
- **Which backend**: When there is more than one backend, grep every backend's source for the route path and its route declaration (`@Get`/`@Controller` in NestJS, `router.get` in Express, `@app.get` in FastAPI, `urls.py` in Django, and so on).
- **Backend internals**: Follow handler → service → repository/model. Check middleware, guards, interceptors, validators and dependency injection for side effects.
- **Backend → other processes**: Look for spawned processes, HTTP calls, RPC or queue messages into other layers (an SDK, a worker, an outside service).
- **Async/events**: Check event emitters, queues, scheduled jobs (cron), webhooks and lifecycle hooks for side effects.

## Step 3: Create the breadcrumb docs

Create the folder: `docs/breadcrumb_analysis/<flow-name>/`

Generate three files.

### File 1: `FLOW.md` — High-level flow

The "where does data go" overview. Readable in 30 seconds.

```markdown
# <Flow Name>

Trigger: <what starts it>
End state: <what the outcome is>

## Flow

<component/file> :: <function>
  → <what it sends / does>
<next component/file> :: <function>
  → <what it sends / does>

## Sub-flows

(if applicable — link to sub-flow folders)
```

Example notation:

```
LoginForm.tsx :: handleSubmit()
  → POST /auth/login {email, password}
api auth.controller.ts :: login()
  → validates, issues JWT, returns {token, user}
auth.service.ts :: validateUser()
  → checks credentials against user repository
```

Keep it linear. Show branches with a label:

```
apiClient.ts :: request()
  → routes by base URL

  [api]
  api → services/api/src/...

  [billing]
  billing → services/billing/src/...
```

### File 2: `DETAILS.md` — Detailed trace

File/function level, with the key logic noted.

```markdown
# <Flow Name> — Detailed Trace

## 1. <Layer/Step Name>

**File**: `path/to/file.ts`
**Function**: `functionName()`
**Called by**: <what triggers this>
**Calls**: <what this triggers next>

Key logic:
- <important conditional, validation, transformation>
- <side effects — events, queues, external calls>
- <error handling — what happens on failure>

Data in: <shape of input>
Data out: <shape of output>

---

## 2. <Next Layer/Step>
...
```

Include only details that matter for debugging. Skip boilerplate. Focus on conditionals that change behavior, data transformations, side effects, and error paths.

### File 3: `DEBUG.md` — Debugging guide

The "something broke, where do I look" doc.

```markdown
# <Flow Name> — Debug Guide

## Log locations

| Layer | Log file | What's in it |
|-------|----------|-------------|
| <layer> | <log path from your layer table> | <requests, handler errors, job output…> |
| Frontend | browser console / dev-server output | build and API call errors |

(one row per layer this flow touches)

## What to search for

| Symptom | Where to look | Search term |
|---------|--------------|-------------|
| <common failure mode> | <file or log> | <grep pattern> |

## Quick commands

```bash
# <description>
<command>
```

## Env vars that affect this flow

| Variable | Effect | Default |
|----------|--------|---------|
| <VAR_NAME> | <what it changes> | <default> |

## Common breakpoints

- `path/to/file.ts:functionName()` — <why this is a good breakpoint>
```

### Quick commands guidance

Include commands specific to THIS flow. Examples:

```bash
# Tail a backend log filtered to a route
grep "/auth/login" logs/api-out.log | tail -20

# Show the service's recent output (use the project's process manager: pm2, docker compose, systemd…)
docker compose logs api --tail 50
```

Don't include generic commands. Every command should help debug THIS flow.

## Step 4: Verify completeness

- [ ] Every layer the flow touches has an entry in FLOW.md
- [ ] DETAILS.md covers every hop in FLOW.md with file/function specifics
- [ ] DEBUG.md has log locations for every layer involved
- [ ] DEBUG.md has at least 3 "what to search for" entries based on realistic failure modes
- [ ] Quick commands actually work (test them if possible)
- [ ] No fluff — every line earns its place
- [ ] `docs/breadcrumb_analysis/_INDEX.md` is updated (new folder → add row to Flows table AND Quick Navigation)

If the project has no `docs/breadcrumb_analysis/` yet, create it with an `_INDEX.md` holding two tables: **Flows** (folder, what it traces, layers) and **Quick navigation** (symptom → the DEBUG.md section to read). Mention in your summary that you started the breadcrumb folder, and suggest adding a line to the project's instruction file (`CLAUDE.md`/`AGENTS.md`) telling agents to check breadcrumbs before exploring.

## Step 5: Output summary

```
Created breadcrumb analysis for: <flow name>
Location: docs/breadcrumb_analysis/<flow-name>/
Files:
  FLOW.md    — high-level flow (<N> steps)
  DETAILS.md — detailed trace (<N> sections)
  DEBUG.md   — debug guide (<N> log sources, <N> search patterns, <N> commands)

Updated: docs/breadcrumb_analysis/_INDEX.md
```

If you extended an existing breadcrumb, adjust the summary accordingly.

## Style rules

Dev-to-dev notes. Someone (human or agent) should quickly find where to look when something breaks.

- No intro paragraphs. Jump straight to content.
- No emoji, no decorative headers.
- Use code formatting for file paths, function names, commands, env vars.
- One line per concept.
- Prefer tables over prose for structured data.
- If unsure, mark with `[?]` rather than guessing.

## When to split into sub-flows

Split when the flow has distinct phases that can fail independently, different parts are owned separately, or a single FLOW.md would exceed ~50 lines of flow notation.

```
docs/breadcrumb_analysis/<parent-flow>/
├── _INDEX.md          # Lists sub-flows, brief description, execution order
├── <sub-flow-1>/
│   ├── FLOW.md
│   ├── DETAILS.md
│   └── DEBUG.md
└── <sub-flow-2>/
    └── ...
```

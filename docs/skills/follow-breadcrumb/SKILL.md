---
name: follow-breadcrumb
description: "Consults existing breadcrumb analysis docs before exploring the codebase. Use this skill whenever the user asks about how a flow works, where something happens in the code, how to debug or test a specific area, what files are involved in a feature, or needs to understand the path data takes through the system's layers (for example web frontend → API backend → worker → SDK). Also trigger when the user mentions 'where does X happen', 'how does Y work', 'trace this', 'what files handle Z', 'how to test this flow', 'debug this area', or when you're about to spawn multiple exploration subagents to understand a cross-cutting flow. Even if the user doesn't explicitly ask — if the task requires understanding how multiple layers connect, check breadcrumbs first. This is cheaper and more accurate than re-discovering the same information through code search."
argument-hint: "<what you're trying to understand, e.g. 'how does login work' or 'where do tasks get created'>"
---

# /follow-breadcrumb — Breadcrumb-First Exploration

This skill is about reading before searching. The `docs/breadcrumb_analysis/` directory contains end-to-end workflow traces that have already been carefully researched and documented. Loading a relevant breadcrumb takes seconds and costs a fraction of what spawning exploration subagents costs. The breadcrumb docs are maintained alongside code changes, so they're the most reliable "map" of how flows work.

## Context

<exploration_context> $ARGUMENTS </exploration_context>

If the context above is empty, look at what the user is asking about in the conversation and infer the exploration target.

## Step 1: Load the index

Read `docs/breadcrumb_analysis/_INDEX.md`. This is the single source of truth for what's been documented.

If the project has no breadcrumbs (no `docs/breadcrumb_analysis/`, and a search for `_INDEX.md` or a breadcrumb docs folder finds nothing), say so in one line, skip to outcome C below, and explore the code directly. Do not ask the user where the breadcrumbs are.

Two sections matter:

1. **Flows table** — lists every breadcrumb folder and what it traces. Scan to find which breadcrumb(s) cover the user's question.
2. **Quick navigation** — maps common symptoms directly to the right DEBUG.md. If the user describes a symptom, check here first.

### Debugging gate (mandatory)

If this is a debugging task — any error or symptom — you must, BEFORE your first debugging action, find the symptom in the Quick navigation table and **QUOTE the matching row verbatim in your output** (or state "no row matches", which means a breadcrumb is missing; or "no symptom table in this project" when there are no breadcrumbs). Work that starts debugging without that quote is wrong regardless of outcome. Deterministic failures are diagnosed from state, logs and files; run loops only prove fixes. (Rule: "Debugging gate" in `../_shared/working-rules.md`.)

## Step 2: Match the question to breadcrumbs

### A. Direct hit — a breadcrumb covers exactly this flow

Load docs in order of increasing detail:

1. **FLOW.md** — Read first. High-level map (30-second read). Often answers "where does X happen?".
2. **DETAILS.md** — Read for function-level specifics. Answers "how does X work?".
3. **DEBUG.md** — Read when debugging/testing. Log locations, grep patterns, commands, env vars, breakpoints.

Don't load all three by default. Start with FLOW.md and go deeper only if needed. Present what you found and ask if they need more detail.

### B. Partial coverage — a breadcrumb covers part of the flow

Load the relevant breadcrumb, then tell the user:

```
The breadcrumb for <X> covers <these parts> of what you're asking about.
For <the uncovered parts>, I'll need to explore the code directly.
```

Then explore only the gaps.

### C. No coverage — nothing in the index matches

Tell the user:

```
No existing breadcrumb covers this flow. I'll explore the code directly.
Consider running /breadcrumb-creator afterward to document this flow for next time.
```

Then proceed with normal exploration (search, file reads, sub-agents if your environment has them).

## Step 3: Present findings

Synthesize an answer to the user's actual question. Don't dump breadcrumb content — extract the specific info they need.

```
Based on the breadcrumb for <flow-name>:

<direct answer, citing specific files/functions from the breadcrumb>

The key files involved are:
- `path/to/file.ts` :: `function()` — <what it does in this context>

<if debugging> Quick commands from the debug guide:
<relevant commands from DEBUG.md>
```

If the breadcrumb is stale (references files/functions that no longer exist), verify those points against current code and flag it so the breadcrumb can be updated.

## Step 4: Suggest breadcrumb creation for gaps

If exploration uncovered an undocumented flow (outcome C) or a significant gap (outcome B), suggest:

```
This flow isn't documented in breadcrumb analysis yet. Want me to create one?
Run /breadcrumb-creator to trace and document it for future reference.
```

## When NOT to use this skill

- **Single-file questions** — "What does `functionName` in `file.ts` do?" → Just read the file.
- **Creating new breadcrumbs** — Use `/breadcrumb-creator` instead. This skill reads; that one writes.
- **General codebase search** — "Find all TODO comments" → Just grep. Breadcrumbs trace flows, not patterns.

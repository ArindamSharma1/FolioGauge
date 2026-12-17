---
name: flow-audit
description: "Audits one named behavior of the project from its trigger to its end state, across repositories when needed. Maps the flow, verifies each hop against current code and available runtime evidence, and explains how the flow works, what hinders it, and how it affects related flows. Produces one evidence-backed HTML report and changes no code or documentation. Triggers on 'audit this flow', 'flow audit', 'how does this flow work end to end and what gets in its way', or /flow-audit."
argument-hint: "<flow name or plain-language description>"
---

# Flow audit

Audit one user-visible or operational flow from its trigger to its end state. The flow may cross repositories and runtime boundaries, such as web frontend → API backend → worker → SDK. Keep the audit centered on the requested flow. Follow another flow only where it affects this one, and explain that interaction without turning the report into a general audit.

The audit is read-only. It creates one HTML report in `writeup/`; it does not edit application code, tests, breadcrumbs, or other documentation. Recommendations describe changes a person could make, but the audit does not implement them.

## What to read first

- `../writeup/SKILL.md` — required page structure, styling and visual checks.
- `../_shared/tone.md` (and the project's own writing guide, if it has one) — wording for every part of the report.
- `../_shared/project-context.md` — how to find the project's repos, layers, docs and commands without asking.
- `docs/breadcrumb_analysis/_INDEX.md` — current flow map and symptom navigation, when the project has breadcrumbs.
- The matching breadcrumb `FLOW.md`, then relevant parts of `DETAILS.md` and `DEBUG.md`.

Start from the workspace root for cross-repository work. Read the relevant repository instructions before inspecting that repository. Treat breadcrumbs as a map to verify, not as proof that the code still behaves as described.

## Step 0 — identify the target

Use the supplied flow name or description. If none was supplied, ask what user action or system event starts the flow and what outcome they expect. Do not begin a broad audit while the target is unknown.

Write down a working boundary before tracing:

```text
FLOW: <user-visible or operational behavior>
TRIGGER: <action or event that begins it>
END STATE: <result that counts as completion>
IN SCOPE: <parts required to reach or explain that end state>
RELATED FLOWS: <only flows that can affect this one>
```

If code and the user's description reveal multiple plausible flows, investigate breadcrumbs and nearby call sites first. Ask a concise clarification only if the target still cannot be identified without guessing. Do not silently expand the scope.

## Step 1 — find the documented map

Read the breadcrumb index and match the requested flow to an existing entry. Record whether coverage is full, partial, or absent. Read the matching flow docs before searching code.

- **Full coverage:** use the documented path as the initial trace.
- **Partial coverage:** use the covered section and identify the uncovered boundary.
- **No coverage** (or the project has no breadcrumbs at all): map the flow from code. State in the report that no matching breadcrumb was available. Do not create one as part of this audit.

Check the working tree before inspecting code. Do not attribute pre-existing changes to this audit. Read the per-repository `AGENTS.md` or `CLAUDE.md` that applies to each code area.

## Step 2 — map the flow before judging it

Trace in execution order from trigger through the actual end state. Inspect every hop needed to establish how data and control move. Cross repository boundaries explicitly. Follow the real calls, routes, events, queue jobs, subprocesses, database transitions, callbacks, and external integrations that are part of the path.

For each hop, establish:

1. The actor or process and the repository it lives in.
2. The file and function that receive or initiate the work.
3. The call, route, event, queue message, or process boundary used next.
4. The important input and output fields, state changes, and side effects.
5. The guards, authorization, validation, retries, timeouts, and failure behavior that alter the path.
6. The success condition and who or what can observe the result.

Open source files and verify the exact code. Search results, comments, type names, and breadcrumbs can point to evidence; none alone proves a behavior. Check both the sender and receiver of a boundary. If a branch changes the outcome, trace that branch too. Avoid reproducing unrelated implementation detail.

Use the available evidence in this order:

- Current source and configuration for what the code implements.
- Existing tests for the cases they actually exercise.
- Existing logs, traces, screenshots, or run records for behavior actually observed.
- A safe, already available local run when it can verify a material uncertainty without changing persistent state.

Do not start services, modify state, access production data, or run tests as a default audit step. Only run a local check when it is necessary, safe, within repository instructions, and already supported by the workspace. If a runtime check needs credentials, external systems, state changes, or a service not already available, do not perform it; state the exact evidence gap. Never describe code inspection as a runtime observation.

## Step 3 — inspect only relevant interactions

Identify the other flows that share a state transition, resource, route, event, queue, lock, API, database record, or user-facing status with the target. Trace each only far enough to prove its effect on the target flow.

For every interaction reported, explain the direction and mechanism:

- **Hinders:** a related flow can block, overwrite, delay, duplicate, or mislead the target flow.
- **Helps:** a shared mechanism gives the target flow a useful guard, capability, recovery path, or result.
- **Is affected by:** the target flow changes a state or resource that changes how another flow behaves.
- **No material interaction found:** say this only for relevant shared boundaries that were inspected; do not claim no interactions across the whole system.

A plausible connection is not a finding until its code path and consequence are verified. Explain uncertainty when only one side of an interaction is visible.

## Step 4 — assess the flow

For the requested flow, assess whether the current implementation reaches the stated end state and what can prevent it. Look for concrete issues in:

- Missing, duplicated, or ambiguous handoffs.
- Incorrect or lost payload/state across a boundary.
- Authorization, ownership, validation, and state-transition gaps.
- Ordering, concurrency, retries, idempotency, timeouts, and cleanup.
- Errors that disappear, become misleading, or are not visible to the user/operator.
- Dependencies or shared resources that let another flow interfere.
- Repeated work or coupling that makes the target flow harder to change.
- Tests and runtime evidence that do or do not cover the important branches.

Do not manufacture a finding to make the report look useful. An all-clear is valid when the evidence supports it. Keep observations separate from recommendations. For each finding, say what happens, why it matters to the target flow, the evidence, and one practical improvement. State whether the finding is verified in code, observed at runtime, or an inference; cap confidence to the evidence.

Do not assign an overall score. Use plain outcomes such as completes as intended, completes with a limitation, can fail before completion, or could not be fully traced. Each finding can use `High`, `Medium`, or `Low` impact only when the effect on the user or operation is explained in words. Do not treat severity labels as a substitute for impact.

## Step 5 — build the HTML report

Follow `../writeup/SKILL.md` for the report's visual style, standalone HTML, readable evidence and visual checks. Use its theme, typography, spacing, colors and presentation conventions directly. Keep the flow-audit-specific structure below, but do not create a separate visual theme for this skill.

Write one self-contained HTML file in the `writeup/` directory at the workspace root. Use a readable flow-specific slug such as `writeup/checkout-payment-flow-audit.html`. If that path exists, choose a distinct suffix instead of overwriting it. The HTML is the only artifact; do not leave a parallel Markdown, JSON, evidence dump, or scratch file in the repository.

The report answers: **How does this flow work from start to finish, what can get in its way, and what does it do to the flows around it?** Make it scannable before it is detailed. Arrange the page in this order:

1. **Header and outcome.** A short title, flow boundary, and one clear outcome. Show the main constraint in a compact callout. Do not open with a long narrative or generic audit metadata.
2. **Flow map.** Show one ordered path grouped into a few meaningful phases or actor lanes, with repository labels and the important success/failure branches. Each stage gets a short, user-readable outcome. Give each actor one consistent color. Avoid a long prose row per function.
3. **Stage details.** Put routes, payloads, functions, state changes and source links inside the relevant stage's expandable detail. Do not repeat the flow as a second full call-chain table. Include only detail that explains a boundary or a behavior that affects the outcome.
4. **Findings.** Show each finding as a compact, collapsed card. Its visible heading says what happens in plain language and carries a clear impact label. On expansion, explain the effect on the requested flow, the evidence and verification type, any relevant related-flow interaction, and one concrete improvement. Put code excerpts and extra links inside the expansion.
5. **Related flows.** Show only verified interactions that matter to the requested flow, using a compact relationship map or short cards with a clear direction (helps, hinders, or is affected by). Do not restate a finding.
6. **Evidence gaps.** Show only specific gaps that change how confidently the reader can understand the flow. Name the missing evidence and what would establish it. Omit this section when there are no material gaps.

Use the report theme and visual conventions from the writeup skill. Keep the first screen useful on its own. Show the mental model before findings. Use progressive disclosure: readers see the flow and each finding's claim first, then open code and trace detail when needed. Avoid duplicate summaries, duplicate traces, walls of prose, and long paragraphs. Do not add an overall score, repository-wide inventory, unrelated risks, or a separate documentation-update proposal.

Use a sequence diagram when order and cross-process messages are the main shape; use a simple path map when a linear route with branches is clearer. The map must agree with the stage details. Keep long implementation detail collapsed. Do not force every function into a separate visible box; group implementation hops when they form one understandable stage, and name the underlying functions in that stage's detail.

Every code or behavior claim must link to evidence. Separate code-verified behavior from runtime-observed behavior and inference in clear words. For absent behavior, inspect the complete relevant surface rather than relying on a partial search. Escape code and repository content before inserting it into HTML.

## Step 6 — check the page

Before delivering:

- Compare every diagram hop with the code and call-chain row.
- Confirm each reported finding has evidence and a concrete effect on this flow.
- Confirm related-flow discussion stays within the interaction boundary.
- Confirm source links open the intended file and line.
- Remove empty sections, placeholders, claims without evidence, and details outside scope.
- Read the opening as a cold reader; it should explain the flow's outcome without requiring the rest of the page.
- Open the HTML in a browser and inspect the rendered page for readability, overflow, and diagram legibility, following the writeup skill.

If visual inspection is unavailable, say so when handing off; do not claim it was completed.

## Step 7 — report back

Give the user a clickable link to the HTML report and a short summary of the flow outcome, the main findings, and any important evidence limits. State plainly that the audit did not modify code or documentation.

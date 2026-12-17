---
name: debuggability-audit
description: "Forensic audit of logging and exception handling from a debuggability angle: swallowed exceptions, errors logged without context, silent fallbacks, unreachable evidence. Writes DEBUGGABILITY_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'logging audit', 'exception handling audit', 'debuggability audit', or /debuggability-audit."
argument-hint: "[optional: directory to focus on]"
---

# /debuggability-audit

**Output files (`writeup/` at the workspace root):** `writeup/DEBUGGABILITY_AUDIT_REPORT.md` and `writeup/DEBUGGABILITY_AUDIT_REPORT.html`

## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior software engineer performing a forensic audit of a codebase to evaluate its logging and exception handling — specifically, whether a person (or agent) who is told "X failed" can find out WHY from what the system captured, without adding print statements and re-running.

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Find every place where failure evidence is destroyed, degraded, or made hard to reach. The question for each catch block, error branch, and log call is: "If this fires in production, what does the person debugging it actually see, and is it enough?"

Scope of Analysis: try/catch and try/except blocks, promise `.catch()` handlers, error callbacks, process-level handlers (uncaughtException, unhandledRejection), logger configuration and usage, error-to-HTTP mapping (exception filters, error middleware), retry/fallback paths, and log file/transport setup.

Possible Indicators of Debuggability Gaps — hunt for each class explicitly:

1. **Silent swallowing:** empty catch blocks; `catch (e) {}`; `except: pass`; catches that return a default value or `null` with no log at all.
2. **Evidence destruction:** rethrowing or wrapping an error while dropping the original stack/cause (`throw new Error('failed')` inside a catch); logging `e.message` but discarding the stack and response body; `String(e)` on an Axios/HTTP error that hides the response payload.
3. **Context-free logging:** an error logged with no identifiers (which run? which experiment? which entity id? which request?), so the log line cannot be joined to the failing operation.
4. **Wrong level / wrong stream:** real errors logged at debug/info or via `console.log`, so they miss the error log file; warnings used where the operation actually failed.
5. **Silent fallbacks and retries:** a fallback or retry that masks the original failure — the operation "succeeds" and the first error is never recorded, or retries log each attempt but not the final give-up cause.
6. **Broad catches that flatten distinct failures:** one catch turning every failure (timeout, bad input, missing config, network) into the same generic message, so distinct root causes are indistinguishable in the logs.
7. **Unreachable or unjoinable evidence:** logs with no timestamps or correlation ids; error detail stored only in a variable that is never persisted; errors written somewhere no documented log path covers.
8. **Async escape hatches:** unawaited promises, fire-and-forget calls, and event handlers whose rejections/throws are handled by nobody (or only by a process handler that logs without context).
9. **User-facing lies:** an error path that reports success (HTTP 200, "completed" status, resolved promise) while the operation failed underneath.
10. **Dead-end error messages:** messages that state a failure without the failing value ("invalid input", "not found") — the reader knows something broke but not what to look at.

Verification discipline: for each candidate finding, actually read the surrounding code and confirm the evidence loss is real — e.g. confirm no caller upstream logs it, confirm the logger in that file really drops the stack, confirm the fallback really hides the error. A catch that is genuinely fine (error is fully logged with context nearby, or the exception is truly expected and impossible-to-care-about) is NOT a finding.

Test-probe note: where practical, state for a finding how a temporary probe test would demonstrate it — "force `<call>` to throw and assert the error log contains the run id; today it will contain nothing" — so the finding can be verified before fixing and the fix proven after. One sentence, inside the Impact section; do not write actual test files.

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing what the audited application/directory does in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: Medium — The audit identified 1 High, 3 Medium, and 4 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit is 10/10. ALWAYS print the words '(higher is better)' immediately after the number — on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). If a gap class repeats many times (e.g. 14 context-free catches following one copied pattern), report it as ONE finding listing representative locations and the count. Do NOT invent or pad. Do NOT include raw code snippets in ``` code blocks; specify Location with file path and line range (e.g., Location: services/api/src/orders/order.service.ts:45-58) and the automated report builder will fetch snippets from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [File path:startLine-endLine, or comma-separated list of files]
Likelihood: [High/Medium/Low]
Risk: [High/Medium/Low]

**Reasoning:** [1-2 concise sentences explaining what evidence is lost or degraded when this path fires]
**Impact:** [1-2 concise sentences: what the person debugging will (not) see, plus the one-sentence probe-test description where practical]

3. Cross-Repository Pattern Observations: General patterns of logging/exception style and deficiencies. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet).
4. Stable or Intentional Areas: Places where errors are captured well — good logger setup, well-joined context, documented log paths. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
5. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior Reliability Engineer...' instructing an AI coding assistant how to fix findings F1 through FN. Instruct it to work test-first where the finding has a probe test: write the temporary probe test showing the evidence is missing, apply the fix, show the probe now captures the evidence, then keep the test permanent if it asserts behavior worth guarding or delete it if it was scaffolding. Keep each action item concise (1-2 sentences with target file paths).

Output File Requirement:
- You MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'DEBUGGABILITY_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

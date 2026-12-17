---
name: test-case-audit
description: "Forensic audit of the test suite: coverage depth, unsafe live-API tests, duplicated mocks, happy-path-only testing. Writes TEST_CASE_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'test audit', 'test coverage audit', or /test-case-audit."
argument-hint: "[optional: directory to focus on]"
---

# /test-case-audit

**Output files (`writeup/` at the workspace root):** `writeup/`-prefixed  `TEST_CASE_AUDIT_REPORT.md` and `TEST_CASE_AUDIT_REPORT.html`


## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior software engineer performing a forensic audit of a codebase to evaluate its test suite and test coverage.

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Analyze the repository's test cases, evaluate testing depth, check for safe execution, identify duplicates or gaps, and produce a single well-structured Markdown report identifying strengths and critical gaps.

Scope of Analysis: Test files (*.test.*, *.spec.*, test_*.py, etc.), test execution scripts, mock setups, assertion patterns, and coverage configuration.

Possible Indicators of Testing Gaps:
- Missing unit tests for core logical functions/views
- Test cases that make live API/LLM calls (unsafe setups)
- Copied/duplicate mock setups or assertion structures
- Happy-path only testing without checking error/negative paths

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing what the audited application/directory does in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: Low — The audit identified 0 High, 2 Medium, and 5 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit, or a not-applicable scope-check result, is 10/10. ALWAYS print the words '(higher is better)' immediately after the number - on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Per-Suite Ratings: Right after the Executive Overview, add a '## Per-Suite Ratings' section: a markdown table rating each major test suite/area examined out of 10 (higher is better), one row per suite, with a one-sentence justification per row. These feed intuition; the blended Overall Rating above stays the headline number.
3. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). Do NOT invent, hallucinate, or pad extra findings to reach a fixed count. If only 3 or 5 genuine findings exist, report ONLY those 3 or 5. Filter out low-signal nits. Do NOT include raw code snippets in ``` code blocks; simply specify Location with file path and line range (e.g., Location: shared/store/gameStore.ts:45-58), and the automated report builder will fetch exact code snippets directly from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [File path:startLine-endLine, or comma-separated list of files]
Likelihood: [High/Medium/Low]
Risk: [High/Medium/Low]

**Reasoning:** [1-2 concise sentences explaining the testing gap]
**Impact:** [1-2 concise sentences explaining risk/regression potential]

4. Cross-Repository Pattern Observations: General patterns of testing style/deficiencies. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet). Avoid long paragraphs or general explanations.
5. Stable or Intentional Areas: Strengths, good test setups, and clean mock configurations. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
6. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior QA Automation Engineer...' instructing an AI coding assistant how to systematically write missing automated tests and resolve coverage gaps across findings F1 through FN. Keep each action item concise (1-2 sentences with target file paths).

Output File Requirement:
- You MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'TEST_CASE_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

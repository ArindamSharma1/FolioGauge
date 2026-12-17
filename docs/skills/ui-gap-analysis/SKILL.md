---
name: ui-gap-analysis
description: "Forensic audit of user-facing UI gaps: missing loading/error/empty states, unhandled flows, accessibility defects. Writes UI_GAPS_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'UI gaps', 'UX gap analysis', or /ui-gap-analysis."
argument-hint: "[optional: directory to focus on]"
---

# /ui-gap-analysis

**Output files (`writeup/` at the workspace root):** `writeup/`-prefixed  `UI_GAPS_AUDIT_REPORT.md` and `UI_GAPS_AUDIT_REPORT.html`


## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior software engineer performing a forensic audit of a codebase's UI, component architecture, state management, and rendering logic.

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Analyze the repository's frontend UI, evaluate UX consistency, check for missing loading/error/empty states, and produce a single well-structured Markdown report identifying user-facing UI/UX strengths and critical gaps.

Scope of Analysis: Frontend components, state management (Zustand/Redux/Context), data flow, rendering logic, interaction flows, accessibility, responsiveness, and performance.

DISAMBIGUATION (CRITICAL): Report ONLY user-facing UI defects, missing states (loading, error, empty, fallback), unhandled user flow edge cases, and accessibility issues. Do NOT report developer-facing code duplication, unused imports, or internal hook abstractions — those belong strictly in the Frontend Slop Review.

Possible Indicators of UI Gaps:
- Missing loading, error, empty, or fallback states
- Untested / unhandled edge cases in state transitions
- Inconsistent UI components, layout shifts, or unhandled interactive states
- Accessibility defects or unhandled touch/click states

CRITICAL LANGUAGE & READABILITY REQUIREMENT:
All findings, titles, reasonings, and impact statements MUST be written in simple, plain English that non-technical stakeholders and junior developers can understand immediately.
- Avoid obscure compiler/toolchain jargon or complex academic phrasing.
- State clearly what is wrong, why it matters, and what the real-world impact is in 1-2 simple sentences.

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing what the audited application/directory UI does in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: High — The audit identified 6 High, 2 Medium, and 0 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit, or a not-applicable scope-check result, is 10/10. ALWAYS print the words '(higher is better)' immediately after the number - on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). Do NOT invent, hallucinate, or pad extra findings to reach a fixed count. If only 3 or 5 genuine findings exist, report ONLY those 3 or 5. Filter out low-signal nits. Do NOT include raw code snippets in ``` code blocks; simply specify Location with file path and line range (e.g., Location: src/components/Header.tsx:12-34), and the automated report builder will fetch exact code snippets directly from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [File path:startLine-endLine, or comma-separated list of files]
Likelihood: [High/Medium/Low] (Probability that it represents a real UI/UX gap)
Risk: [High/Medium/Low] (Maintainability/UX impact level)

**Reasoning:** [1-2 concise sentences explaining the UI/UX gap]
**Impact:** [1-2 concise sentences explaining risk/UX degradation potential]

3. Cross-Repository Pattern Observations: General patterns of UI style/deficiencies. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet). Avoid long paragraphs or general explanations.
4. Stable or Intentional Areas: Strengths, good UI component patterns, and clean state management. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
5. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior UI/UX Engineer...' instructing an AI coding assistant how to systematically resolve missing loading/error/empty fallback states and UI defects across findings F1 through FN. Keep each action item concise (1-2 sentences with target file paths).

Output File Requirement:
- You MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'UI_GAPS_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

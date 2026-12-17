---
name: ai-slop-detection
description: "Forensic audit of the codebase for AI-generated slop: templated/duplicate code, inconsistent naming, dead code, missing tests. Writes AI_SLOP_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'slop detection', 'AI slop audit', or /ai-slop-detection."
argument-hint: "[optional: directory to focus on]"
---

# /ai-slop-detection

**Output files (`writeup/` at the workspace root):** `writeup/`-prefixed  `AI_SLOP_AUDIT_REPORT.md` and `AI_SLOP_AUDIT_REPORT.html`


## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior software engineer performing a forensic audit of a codebase to detect potential AI-generated slop (low-signal, templated, inconsistent, duplicate, or cargo-cult code that may have originated from AI tools).

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Analyze the repository and produce a single well-structured Markdown report identifying suspected AI slop patterns.

Scope of Analysis: Source code, tests, configuration, documentation, state management, and UI logic.

Possible Indicators of AI Slop:
- Repetitive or template-like structures without clear abstraction
- Inconsistent naming, architecture, or styling
- Generic comments or dead code/unused imports masked by suppressions
- Missing tests or validation

CRITICAL LANGUAGE & READABILITY REQUIREMENT:
All findings, titles, reasonings, and impact statements MUST be written in simple, plain English that non-technical stakeholders and junior developers can understand immediately.
- Avoid obscure compiler/toolchain jargon or complex academic phrasing.
- State clearly what is wrong, why it matters, and what the real-world impact is in 1-2 simple sentences.

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing what the audited application/directory does in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: High — The audit identified 6 High, 2 Medium, and 0 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit, or a not-applicable scope-check result, is 10/10. ALWAYS print the words '(higher is better)' immediately after the number - on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). Do NOT invent, hallucinate, or pad extra findings to reach a fixed count. If only 3 or 5 genuine findings exist, report ONLY those 3 or 5. Filter out low-signal nits. Do NOT include raw code snippets in ``` code blocks; simply specify Location with file path and line range (e.g., Location: shared/store/gameStore.ts:45-58), and the automated report builder will fetch exact code snippets directly from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [File path:startLine-endLine, or comma-separated list of files]
Likelihood: [High/Medium/Low]
Risk: [High/Medium/Low]

**Reasoning:** [1-2 concise sentences explaining why this is slop]
**Impact:** [1-2 concise sentences explaining potential risk]

3. Cross-Repository Pattern Observations: General patterns. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet). Avoid long paragraphs or general explanations.
4. Stable or Intentional Areas: Strengths and clean sections. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
5. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior Software Engineer...' instructing an AI coding assistant how to systematically remove AI slop, duplicate functions, and unused imports across findings F1 through FN. Keep each action item concise (1-2 sentences with target file paths).

Output File Requirement:
- You MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'AI_SLOP_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

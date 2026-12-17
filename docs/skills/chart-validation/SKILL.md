---
name: chart-validation
description: "Audit of charts and data visualizations: axis honesty, metric validity, visual density, decision clarity. Gated: only runs if charts/visualizations exist. Writes CHART_VALIDATION_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'chart validation', 'chart audit', or /chart-validation."
argument-hint: "[optional: directory to focus on]"
---

# /chart-validation

**Output files (`writeup/` at the workspace root):** `writeup/`-prefixed  `CHART_VALIDATION_AUDIT_REPORT.md` and `CHART_VALIDATION_AUDIT_REPORT.html`


## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior data analyst and visualization specialist auditing data charts and visualizations.

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Analyze data visualizations and produce a structured Markdown report judging analytical truthfulness, axis scaling, metric validity, visual density, and decision-making clarity.

Scope of Analysis: Charts, data visualizations, dashboard metrics, axes, legends, labels, and statistical honesty.

APPLICABILITY GATE (CRITICAL): Before performing detailed analysis, scan the target project or screenshots for data charts, graphs, or visualization components (<canvas>, <svg>, Chart.js, Recharts, D3, or chart images).
- If NO charts or data visualizations are present in the target, do NOT generate an HTML audit report or report file. Immediately output a simple, direct text comment response for the task stating: 'Scope Check: No chart or data visualization components were detected in the audited project or screenshots. Audit completed with 0 findings.' Do NOT invent or hallucinate chart findings.
- If charts ARE present, proceed with the full audit and save the report to CHART_VALIDATION_AUDIT_REPORT.md.

CRITICAL LANGUAGE & READABILITY REQUIREMENT:
All findings, titles, reasonings, and impact statements MUST be written in simple, plain English that non-technical stakeholders and junior developers can understand immediately.
- Avoid obscure compiler/toolchain jargon or complex academic phrasing.
- State clearly what is wrong, why it matters, and what the real-world impact is in 1-2 simple sentences.

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing the chart's intended message and reality in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: Medium — The audit identified 3 High, 5 Medium, and 2 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit, or a not-applicable scope-check result, is 10/10. ALWAYS print the words '(higher is better)' immediately after the number - on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). Do NOT invent, hallucinate, or pad extra findings to reach a fixed count. If only 3 or 5 genuine findings exist, report ONLY those 3 or 5. Filter out low-signal nits. Do NOT include raw code snippets in ``` code blocks; simply specify Location with file path and line range (e.g., Location: src/components/AnalyticsChart.tsx:45-78), and the automated report builder will fetch exact code snippets directly from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [Chart/Dashboard component name or metric reference]
Likelihood: [High/Medium/Low]
Risk: [High/Medium/Low]

**Reasoning:** [1-2 concise sentences explaining why the visualization is misleading or unclear]
**Impact:** [1-2 concise sentences explaining decision-making or analytical risk]

3. Cross-Repository Pattern Observations: General patterns of chart design/data honesty. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet).
4. Stable or Intentional Areas: Analytical strengths, good metric choices, and clear axis scaling. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
5. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior Data Visualization Specialist...' instructing an AI coding assistant how to systematically fix chart distortions, misleading axis scales, and metric clarity issues across findings F1 through FN. Keep each action item concise (1-2 sentences with target chart files).

Output File Requirement:
- If charts are present, you MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'CHART_VALIDATION_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

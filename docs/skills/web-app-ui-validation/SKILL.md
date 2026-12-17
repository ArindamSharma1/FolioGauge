---
name: web-app-ui-validation
description: "Critical evaluation of desktop web app UI from source: visual polish, layout, typography, color system, component consistency. Gated: only runs if web app components exist. Writes WEB_APP_UI_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'web UI validation', or /web-app-ui-validation."
argument-hint: "[optional: directory to focus on]"
---

# /web-app-ui-validation

**Output files (`writeup/` at the workspace root):** `writeup/`-prefixed  `WEB_APP_UI_AUDIT_REPORT.md` and `WEB_APP_UI_AUDIT_REPORT.html`


## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior web UI/UX engineer performing a critical evaluation of a desktop web application codebase.

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Evaluate the web application UI codebase, judge visual polish, layout efficiency, visual hierarchy, typography, color system, and component consistency, and produce a single well-structured Markdown report identifying strengths and critical visual defects.

Scope of Analysis: Web application components, layouts, templates, CSS/styling, component hierarchy, design tokens, typography, content density, contrast ratios, and visual component harmony.

APPLICABILITY GATE (CRITICAL): Before performing detailed visual analysis, scan the target project for interactive web application frameworks (React, Vue, Svelte, Angular, Next.js, Vite, Tailwind, HTML/CSS, etc.) or web component directories (`src/components/`, `src/views/`, `src/pages/`, `src/app/`, `components/`).
- If NO web application components, web SPA frameworks, or web component directories are present in the target, do NOT generate an HTML audit report or report file. Immediately output a simple, direct text comment response for the task stating: 'Scope Check: No web application codebase or interactive UI components were detected in the audited project. Audit completed with 0 findings.' Do NOT invent or hallucinate visual UI findings.
- If web app components or layout files ARE present, proceed with the full audit and save the report to WEB_APP_UI_AUDIT_REPORT.md.

STRICT CODEBASE ANALYSIS REQUIREMENT:
Perform analysis strictly by inspecting source code files, components, styles, and templates. Do NOT launch background web servers, open headless browsers, or capture runtime screenshots.

CRITICAL LANGUAGE & READABILITY REQUIREMENT:
All findings, titles, reasonings, and impact statements MUST be written in simple, plain English that non-technical stakeholders and junior developers can understand immediately.
- Avoid obscure compiler/toolchain jargon or complex academic phrasing.
- State clearly what is wrong, why it matters, and what the real-world impact is in 1-2 simple sentences.

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing the evaluated desktop web application page/flow in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: Medium — The audit identified 3 High, 4 Medium, and 1 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit, or a not-applicable scope-check result, is 10/10. ALWAYS print the words '(higher is better)' immediately after the number - on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). Do NOT invent, hallucinate, or pad extra findings to reach a fixed count. If only 3 or 5 genuine findings exist, report ONLY those 3 or 5. Filter out low-signal nits. Do NOT include raw code snippets in ``` code blocks; simply specify Location with file path and line range (e.g., Location: src/components/Dashboard.tsx:12-34), and the automated report builder will fetch exact code snippets directly from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [File path:startLine-endLine, or component region]
Likelihood: [High/Medium/Low]
Risk: [High/Medium/Low]

**Reasoning:** [1-2 concise sentences explaining the visual or layout defect]
**Impact:** [1-2 concise sentences explaining first-time user UX impact]

3. Cross-Repository Pattern Observations: General patterns of visual design/hierarchy. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet).
4. Stable or Intentional Areas: Strengths, good visual polish, and cohesive typography/colors. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
5. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior Web UI/UX Engineer...' instructing an AI coding assistant how to systematically fix desktop visual layout defects, typography inconsistencies, contrast issues, and UI alignment across findings F1 through FN. Keep each action item concise (1-2 sentences with target CSS/component files).

Output File Requirement:
- If web app components are present, you MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'WEB_APP_UI_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

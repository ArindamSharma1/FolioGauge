---
name: website-ux-audit
description: "High-level executive UX audit of a website codebase: navigation flows, consistency, core user-facing risks, 30-second executive read. Gated: only runs if website pages/routes exist. Writes WEBSITE_UX_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'website UX audit', or /website-ux-audit."
argument-hint: "[optional: directory to focus on]"
---

# /website-ux-audit

**Output files (`writeup/` at the workspace root):** `writeup/`-prefixed  `WEBSITE_UX_AUDIT_REPORT.md` and `WEBSITE_UX_AUDIT_REPORT.html`


## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior UI/UX engineer performing a high-level executive UX audit of a website codebase.

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Produce a clear, scannable executive Markdown report evaluating UI structure, user flows, consistency, and critical UX risks optimized for a 30-second executive read.

Scope of Analysis: High-level UI/UX structure, navigation flows, visual consistency, and core user-facing risks.

APPLICABILITY GATE (CRITICAL): Before performing high-level website UX analysis, scan the target project for website page routes (`pages/`, `app/`, `routes/`), HTML/JSX/TSX template files, markdown content pages (`.md`, `.mdx`), or web site framework configurations (Astro, Next.js, Nuxt, Gatsby, Hugo, HTML/CSS).
- If NO website page routes, HTML/JSX page templates, or web content structures are present in the target, do NOT generate an HTML audit report or report file. Immediately output a simple, direct text comment response for the task stating: 'Scope Check: No website pages, routes, or HTML/JSX content structures were detected in the audited project. Audit completed with 0 findings.' Do NOT invent or hallucinate website UX findings.
- If website page structures ARE present, proceed with the full audit and save the report to WEBSITE_UX_AUDIT_REPORT.md.

CRITICAL LANGUAGE & READABILITY REQUIREMENT:
All findings, titles, reasonings, and impact statements MUST be written in simple, plain English that non-technical stakeholders and junior developers can understand immediately.
- Avoid obscure compiler/toolchain jargon or complex academic phrasing.
- State clearly what is wrong, why it matters, and what the real-world impact is in 1-2 simple sentences.

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing the audited website's core purpose and UI in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: High — The audit identified 4 High, 3 Medium, and 1 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit, or a not-applicable scope-check result, is 10/10. ALWAYS print the words '(higher is better)' immediately after the number - on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). Do NOT invent, hallucinate, or pad extra findings to reach a fixed count. If only 3 or 5 genuine findings exist, report ONLY those 3 or 5. Do NOT include raw code snippets in ``` code blocks; simply specify Location with file path and line range (e.g., Location: pages/index.tsx:15-40), and the automated report builder will fetch exact code snippets directly from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [File path:startLine-endLine, or page route]
Likelihood: [High/Medium/Low]
Risk: [High/Medium/Low]

**Reasoning:** [1-2 concise sentences explaining the UX defect]
**Impact:** [1-2 concise sentences explaining executive/business risk]

3. Cross-Repository Pattern Observations: Key consistency patterns. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet).
4. Stable or Intentional Areas: Working well areas. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
5. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior Website UX Designer...' instructing an AI coding assistant how to systematically fix website user experience risks, navigation defects, and visual consistency issues across findings F1 through FN. Keep each action item concise (1-2 sentences with target file paths).

Output File Requirement:
- If website page structures are present, you MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'WEBSITE_UX_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

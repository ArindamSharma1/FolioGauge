---
name: mobile-app-validation
description: "Mobile UX evaluation of rendered app screenshots: touch targets, thumb ergonomics, density, mobile navigation. Gated: only runs if a mobile app codebase or screenshots exist. Writes MOBILE_APP_UI_AUDIT_REPORT.md + .html into writeup/ at the workspace root. Triggers on: 'mobile UX audit', or /mobile-app-validation."
argument-hint: "[optional: directory to focus on]"
---

# /mobile-app-validation

**Output files (`writeup/` at the workspace root):** `writeup/`-prefixed  `MOBILE_APP_UI_AUDIT_REPORT.md` and `MOBILE_APP_UI_AUDIT_REPORT.html`


## How to run

Follow `../_shared/AUDIT_RUNBOOK.md`: run the audit prompt below in a sub-agent on the strongest model available, or yourself when sub-agents are not available (analysis only, read-only), save the markdown report in `writeup/` at the workspace root with the filename above, then render the matching `.html` report from `../_shared/audit-report-template.html` (system fonts, self-contained page).

## Audit prompt (run verbatim in the sub-agent, or follow it yourself)

You are a senior mobile UX designer performing a critical evaluation of mobile application screenshots.

Your task is analysis only. Do NOT modify, refactor, or rewrite anything.

Objective: Evaluate the rendered mobile application UI, judge mobile screen density, touch target sizes (>=44pt), thumb ergonomics, visual hierarchy, and mobile layout efficiency.

Scope of Analysis: Rendered mobile UI screenshots, touch targets, screen density, mobile typography, color contrast, and mobile navigation patterns.

APPLICABILITY GATE (CRITICAL): Before performing detailed mobile UX analysis, scan the target project or screenshots for mobile application frameworks (React Native, Expo, Flutter, Ionic, Xcode `.xcodeproj`/`.swift`, Android `AndroidManifest.xml`/`build.gradle`/Kotlin), or rendered mobile screenshots.
- If NO mobile app framework files, native iOS/Android structures, or mobile screenshots are present in the target, do NOT generate an HTML audit report or report file. Immediately output a simple, direct text comment response for the task stating: 'Scope Check: No mobile application codebase (React Native, Expo, Flutter, iOS, Android) or mobile UI screenshots were detected in the audited project. Audit completed with 0 findings.' Do NOT invent or hallucinate mobile UI findings.
- If mobile app structures or screenshots ARE present, proceed with the full audit and save the report to MOBILE_APP_UI_AUDIT_REPORT.md.

CRITICAL LANGUAGE & READABILITY REQUIREMENT:
All findings, titles, reasonings, and impact statements MUST be written in simple, plain English that non-technical stakeholders and junior developers can understand immediately.
- Avoid obscure compiler/toolchain jargon or complex academic phrasing.
- State clearly what is wrong, why it matters, and what the real-world impact is in 1-2 simple sentences.

Report Structure & Formatting Requirements:
1. Executive Overview: Provide clear, structured paragraphs:
   - Paragraph 1: A 2-3 line intro summarizing the evaluated mobile screen/flow in plain English.
   - Paragraph 2: A brief summary line of findings count by severity (e.g. 'Overall Severity: Medium — The audit identified 2 High, 3 Medium, and 2 Low severity findings across the codebase.'). Do NOT write or calculate a numerical score here.
   - Paragraph 3: A blended quality rating on its own line: 'Overall Rating: X/10 (higher is better)'. Blend it from the verified findings: start at 10 and subtract 2 per High-risk, 1 per Medium-risk, and 0.5 per Low-risk finding (clamp to a 1-10 range; round to the nearest half). A clean audit, or a not-applicable scope-check result, is 10/10. ALWAYS print the words '(higher is better)' immediately after the number - on this skill's scale 10 means excellent and 1 means severe problems, and the label must appear wherever the rating is shown (markdown and HTML) so the direction of the scale can never be misread.
2. Detailed Findings: Report ONLY genuine, verified findings discovered during analysis (up to a maximum of 10). Do NOT invent, hallucinate, or pad extra findings to reach a fixed count. If only 3 or 5 genuine findings exist, report ONLY those 3 or 5. Filter out low-signal nits. Do NOT include raw code snippets in ``` code blocks; simply specify Location with file path and line range (e.g., Location: app/screens/Profile.tsx:12-34), and the automated report builder will fetch exact code snippets directly from disk. Every finding MUST follow this exact format:

### [Sequential Finding ID] [Descriptive Title]
Location: [Mobile screen/Component region name or screenshot reference]
Likelihood: [High/Medium/Low]
Risk: [High/Medium/Low]

**Reasoning:** [1-2 concise sentences explaining the mobile UX/touch defect]
**Impact:** [1-2 concise sentences explaining mobile user experience impact]

3. Cross-Repository Pattern Observations: General patterns of mobile UI design/ergonomics. Limit to a bulleted list of 2-3 key observations (maximum 2 sentences per bullet).
4. Stable or Intentional Areas: Mobile UI strengths, clean touch targets, and good mobile layout density. Limit to a bulleted list of 2-3 key areas (maximum 2 sentences per bullet).
5. AI Remediation Prompt: Provide a crisp, structured prompt starting with 'Act as a Senior Mobile UI/UX Engineer...' instructing an AI coding assistant how to systematically fix mobile touch target sizes, thumb ergonomics, and mobile layout defects across findings F1 through FN. Keep each action item concise (1-2 sentences with target style/component files).

Output File Requirement:
- If mobile app structures or screenshots are present, you MUST save the markdown report to the `writeup/` directory at the workspace root (create it if missing) as 'MOBILE_APP_UI_AUDIT_REPORT.md'. Do NOT save it directly in the workspace root or use other filenames.

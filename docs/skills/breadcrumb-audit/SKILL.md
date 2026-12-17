---
name: breadcrumb-audit
description: Check every project breadcrumb against the current code and produce a plain-language HTML report showing overall health, outdated pages, and recommended updates. Never change project docs or code.
---

# Breadcrumb audit

Check every breadcrumb in `docs/breadcrumb_analysis/` against the current project code. The user wants a clear health verdict and the exact breadcrumb pages that need updates.

Breadcrumbs are per-flow docs (`FLOW.md`, `DETAILS.md`, `DEBUG.md` in one folder per flow, indexed by `_INDEX.md`); see `../breadcrumb-creator/SKILL.md` for the format. If the project keeps them elsewhere, its instruction files or a search for `_INDEX.md` will show where. If it has none at all, tell the user in one sentence that there is nothing to audit, suggest `breadcrumb-creator`, and stop without writing a report.

Do not edit, create, rename, move, or delete breadcrumb pages, indexes, application code, or tests. Do not run the app, tests, database commands, or actions that change project state. Create only the final HTML report as the deliverable.

## Review every breadcrumb

1. Read `docs/breadcrumb_analysis/_INDEX.md` and the project's instruction files (`CLAUDE.md`, `AGENTS.md`, `README.md`; see `../_shared/project-context.md`). Check the working tree and relevant diffs to understand any existing edits.
2. List every breadcrumb directory and every Markdown page on disk. Include nested folders and folders not listed in the index. Use the index as a guide, not as the full inventory.
3. Read every page in every breadcrumb folder. No sampling, shortcuts, or skipping long or old pages. Work through folders in small batches and keep an internal checklist. Do not return a report until every page is checked.
4. Compare every factual instruction on every page with the current code. Follow each documented flow through every described hop. Open the named code and verify files, functions, commands, roles, modes, data changes, errors, log locations, configuration names, and troubleshooting steps. A search result alone does not verify a claim.
5. Check every index entry, cross-link, symptom link, command, and file path. Confirm that each leads to the right current page or implementation.
6. Inspect current web pages, API routes, CLI commands, and background jobs for important workflows that have no adequate breadcrumb. Do not report a gap for every isolated endpoint or helper.
7. Keep existing breadcrumbs intact. If one seems outdated, repeated, or possibly no longer needed, report the evidence and a recommendation for the owner; do not remove or change it.
8. Continue until all breadcrumb pages and their factual instructions have been checked. The size of the set is not a reason to stop or use examples. If a specific repository or source file is genuinely unavailable, finish all other checks and identify the exact unchecked claim.

## Write the HTML report

Use [`REPORT_TEMPLATE.html`](REPORT_TEMPLATE.html) to create one standalone report at `writeup/breadcrumb-audit-YYYY-MM-DD-HHMM.html` under the workspace root, using the current local date and time. This HTML file is the report; do not also create a Markdown or JSON report.

The first screen must state the health and why. Keep the language plain. Explain the mismatch before naming a function or file. Do not show the skill name, audit jargon, scores, process notes, or a section about files changed. Use real counts only; do not invent a health score.

Add `data-label` to every table cell using that column's visible heading. The template uses those labels to keep tables readable on narrow screens.

- Set health to `Healthy`, `Needs updates`, or `Could not fully check`.
- Fill the number cards with distinct counts: folders reviewed / total folders; Markdown pages reviewed / total Markdown pages; folders with at least one update; suggested documentation changes; and claims that could not be checked because the matching code was unavailable. Count each folder once, each update-table row once, and each unverified claim once. Include the index in the Markdown-page total. Show `0` when a count is zero. Use the green `clear` style when the update or unverified count is zero; use the amber or red style only when the count is above zero.
- For the update-count card, replace `{{UPDATE_COUNT_CLASS}}` with `clear` when its count is zero and `needs-update` when above zero. For the unverified-count card, use `clear` at zero and `unverified-count` above zero.
- In **Pages that need updates**, make one row per issue: breadcrumb page, what the reader is told, what the code currently does, and the suggested documentation change. Link the breadcrumb and code location when possible.
- In **Important flows with no breadcrumb**, include only meaningful user-facing or operational flows. Remove this section if there are none.
- In **Breadcrumbs checked**, list every breadcrumb folder and the pages reviewed, with a simple result: `Current`, `Needs update`, or `Could not verify`.
- In **Pages to review**, list any old, repeated, or possibly unnecessary guidance. Explain why it is questionable and what the owner could do; never remove it. Remove this section when there are no candidates.
- Use **Could not verify** only when a specific code location is genuinely unavailable; name the breadcrumb claim and the missing code. Remove this section when nothing is blocked.
- If no breadcrumb needs an update, say so plainly and keep the full checked list.

Before finishing, remove all unused sections and template placeholders. Confirm each issue has inspected code evidence and a simple suggested fix, every breadcrumb folder appears in the checked list, and links point to the right files. Give the user a clickable link to the HTML report and one sentence with the verdict.

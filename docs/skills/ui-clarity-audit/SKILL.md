---
name: ui-clarity-audit
description: "Audit an HTML page, URL, screenshot, or UI visual for clear text, useful structure, navigation, controls, and visual friction. Produces one read-only HTML findings report."
---

# UI Clarity Audit

Audit a supplied UI from the reader's point of view. Check whether a person can understand the page, find what they need, and use it without unnecessary reading, scrolling, or visual friction.

The input, its generator, source data, and contracts are read-only. The only output is one self-contained audit report.

## Inspect the whole page

Identify the likely reader, their task, and the evidence for that interpretation. Mark assumptions. Read a page-specific contract when one exists. Do not impose a product style or preferred component library.

For HTML files and URLs, inspect available HTML, CSS, and the owning generator or source first. Render the page at a desktop viewport, then scroll the whole page one viewport at a time. Open and inspect a representative instance of every tab, accordion, dropdown, dialog, filter, and disclosure. For screenshot input, inspect the entire image and dense regions at full resolution; do not claim behavior that the image cannot prove.

Record every visible section before deciding on findings. A section includes an introduction, working surface, table, guide, summary, disclosure, dialog, or footer when it carries useful information. For each section, record its reader task, its text and controls, and whether it is clear or needs a finding. The report header must name every reviewed section.

## Check text section by section

Review every text-bearing part in each section: paragraphs, lists, headings, labels, instructions, accordion bodies, dropdown options, dialog text, table cells, status text, and helper text.

When a section has text that is long, repetitive, vague, too technical, low-value, or hard to scan, create one prose finding for that section. This includes long text inside an accordion, dropdown, dialog, table cell, status explanation, or any other revealed UI. Name every paragraph or block in that section that needs work. State whether each block should be shortened, split, simplified, removed, moved lower, folded behind more details, or changed into a list, table, cards, steps, flow, or timeline.

Keep reader-critical facts, links, and rules. Do not draft replacement wording. A clear section does not need a finding, but it must appear in the reviewed-sections header line.

## Check structure, navigation, and controls

Check whether the main task is visible early enough. Report secondary explanation that delays a search, table, form, comparison, or other working surface.

For long or multi-purpose pages, decide how sections relate:

- **Sequential:** readers work through the sections in order.
- **Peer destinations:** readers visit the sections for separate tasks.
- **Supporting detail:** a section explains another section.

Create separate findings when there is real friction:

- missing links or a TOC for important sections that readers must otherwise scroll to find;
- the wrong structure for a set of sections: tabs for a few parallel peer destinations, anchors/TOC for a long document, accordions for supporting detail, or separate pages for unrelated tasks;
- missing search, filters, sorting, pagination, or comparison controls for a large collection the reader must use; or
- repeated information that does not answer a different question in each location.

Name the exact sections, labels, and targets. Do not recommend tabs, links, accordions, or a new control merely as a stylistic preference.

## Check visual friction

Check headings, labels, buttons, statuses, tables, forms, repeated rows, spacing, sticky controls, and the first useful action. Look for crowded areas, clipping, overlap, unreadable wrapping, horizontal overflow, weak grouping, and information that is hard to compare.

For rendered HTML and URLs, inspect long labels and dense rows. Compare client and scroll dimensions for text-bearing elements in repeated rows, grids, tables, and navigation. Visually explain every mismatch before scoring.

## Findings and score

Report only verified, material improvements. An empty findings list is correct when the page is clear.

Each finding states:

1. **Where:** the affected section and blocks, plus source or generator path and line range when known.
2. **Reader friction:** what is difficult to understand, find, compare, or do.
3. **Evidence:** the rendered condition that causes the friction.
4. **Smallest useful change:** the focused text, navigation, structure, control, or visual change.
5. **Keep true:** facts, values, states, links, and behavior that implementation must preserve.

Every finding has exactly one tight screenshot of the affected area. For HTML or URL input, capture a high-resolution desktop crop; for screenshot input, crop the supplied image. Embed it directly as a `data:image` URI in the report. Wrap the image in the template's `.evidence-shot` control so it is keyboard-accessible; activating it must open the full-size embedded image in a new tab. Do not use external image files, captions, annotations, or target outlines. A report with a finding missing its screenshot is incomplete.

Give one visible **Overall UI Quality: X/10 (higher is better)** score using a whole number from 1 to 10 and a short reason that reflects all material findings. Do not lower the score for harmless stylistic alternatives.

## Output and verification

Write exactly one self-contained file at `writeup/<page-subject>-ui-clarity-audit.html` from `TEMPLATE.html` in this skill's folder. Use a short title-derived kebab-case subject; avoid generic stems such as `index`, `report`, or `dashboard` when a specific name exists.

Replace every template token and remove template comments. Do not use external fonts, images, scripts, or network dependencies. Set `SCORE_GRADE` to `high` for 7–10, `mid` for 4–6, or `low` for 1–3. For a screenshot input, remove the page-length chip rather than guessing.

The report is one continuous findings page. It has a score, reader/task context, and reviewed-sections line in the header, then closed finding accordions. It has no report tabs, coverage section, optional-improvements section, or implementation section. Use the sticky findings outline only when it helps; every link must target a real finding.

Render the report in Chrome before handoff. Verify the score is visible, the reviewed-sections line names all sections, findings start closed, every finding has exactly one clickable embedded screenshot, every outline link has a target, there are no report tabs or implementation section, and no template tokens remain. Click one screenshot to confirm it opens at full size. Report the output path and that the input was not changed.

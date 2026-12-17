# Shared audit runbook

Every `*-audit` / `*-review` / `*-validation` skill in this folder that points here follows the same execution recipe. The skill's own `SKILL.md` holds the audit prompt (what to analyze, finding format, output filename); this file holds the how. Paths are explained in `project-context.md` (in this folder).

## How to run

1. **Hand the analysis to a sub-agent running the strongest model available**, if your environment can launch sub-agents (see "Delegation" in `working-rules.md`). Pass the skill's full audit prompt plus the absolute workspace root path. The sub-agent is analysis-only: it must not modify, refactor, or rewrite any project code. Without sub-agents, run the audit prompt yourself under the same rules.
2. **Honor the applicability gate** if the skill has one. If the gate says "not applicable", output the scope-check comment and stop — no report files.
3. **Markdown report** goes in `writeup/` at the workspace root (create the folder if missing; add it to `.gitignore` if the project does not commit reports) with the exact filename the skill specifies (e.g. `writeup/FRONTEND_SLOP_AUDIT_REPORT.md`). Follow the skill's report structure exactly.
4. **HTML report** — render the same content as a single self-contained page next to the markdown file (same basename, `.html`), using the shared template:
   - Copy `<skills-dir>/_shared/audit-report-template.html` to the output path.
   - Write the filled-in body (everything between the `<!-- BODY:BEGIN -->` / `<!-- BODY:END -->` markers, from `<div class="wrap">` to its closing `</div>`) to a temp `report-body.html` with a file-writing tool — never assemble HTML in a shell heredoc.
   - Splice it in:
     ```
     python3 -c "
     import re,sys
     t=open(sys.argv[1]).read(); b=open(sys.argv[2]).read()
     m=re.search(r'(?s)(<'+'!-- BODY:BEGIN -->).*(<'+'!-- BODY:END -->)',t)
     open(sys.argv[1],'w').write(t[:m.start(1)]+m.group(1)+'\n'+b+'\n'+m.group(2)+t[m.end(2):])" <report.html> <report-body.html>
     ```
     (On Windows use `python` if `python3` is not on the path.)
   - Delete the temp body file and confirm no `{{TOKEN}}` remains.
   - The template uses system font stacks on purpose — do not embed webfonts.
   - Adapt the template's sections to the audit's structure: verdict header (one-line severity summary + chips for finding counts) with the blended Overall Rating in the template's `.overall` score box - the big number is the X/10 rating, the `.rule-note` under it must read "out of 10 - higher is better", and the grade class comes from the rating (0-3 `grade-low`, 4-6 `grade-mid`, 7-10 `grade-high`), finding cards (one per finding, with Location / Likelihood / Risk tags and Reasoning / Impact paragraphs), then pattern observations, stable areas, and the AI remediation prompt in a `<pre>` block. Map High risk to the template's `score-low` (red) styling, Medium to `score-mid`, Low to `score-high`.
5. **Report back** in the main conversation: overall severity line, the Overall Rating with the '(higher is better)' label, finding count, and the two output file paths.

## Ground rules (all audits)

- Read-only with respect to project source — the only files written are the two reports.
- Report only genuine, verified findings (max 10); never pad or invent.
- No raw code snippets in the markdown findings — `Location: path:start-end` only.
- Plain English throughout: what is wrong, why it matters, real-world impact (see `tone.md`).
- "Cross-Repository" in a report section title means across the repos or packages of this workspace; for a single repo, report patterns across its modules.

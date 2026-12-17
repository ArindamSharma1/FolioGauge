# Skill registry

The reusable agent workflows in this folder. Each skill has a `SKILL.md` with the full
instructions. Use this page to choose the right entry point before loading the detailed skill.

Every skill works on whatever project it is run in. How a skill finds the project's repos, layers,
commands and docs without asking is in [`_shared/project-context.md`](_shared/project-context.md).

## Start here

| Skill | Use it for | What it produces or does |
|---|---|---|
| [ivr](ivr/SKILL.md) | Setting up, running, testing or smoke-checking anything, when you do not know the command | A numbered menu (`docs/ivr/README.md`) walked one level at a time; at a leaf, the command with its defaults, options, cost and the doc to read first, then runs it. Offers to build the menu when the project has none |

## Audits and reviews

| Skill | Use it for | What it produces or does |
|---|---|---|
| [breadcrumb-audit](breadcrumb-audit/SKILL.md) | Checking whether project breadcrumbs match the current code | A plain-language HTML report with overall health, pages needing updates, code evidence, and suggested fixes |
| [flow-audit](flow-audit/SKILL.md) | Auditing one named flow from trigger to end state, including across repositories, and checking only the related flows that affect it | One read-only HTML report styled according to the writeup skill, with a compact flow map, expandable evidence-backed findings, and relevant flow interactions |
| [ai-autonomy-audit](ai-autonomy-audit/SKILL.md) | Checking whether an agent can independently find, fix, verify, and document work in the workspace | A read-only L0-L5 autonomy assessment and the shortest path to the next level |
| [db-audit](db-audit/SKILL.md) | Checking whether MySQL schemas match their ORM entities and remain safe, coherent, and usable at scale | A read-only HTML database audit scored across drift, types, integrity, indexes, consistency, growth, and waste; findings point to the entity or schema file to inspect |
| [pr-review](pr-review/SKILL.md) | Reviewing one or more pull requests before merge | A scoped HTML review with readiness score, severity-ranked findings, change summary, and manual verification steps |
| [pr-conflict-check](pr-conflict-check/SKILL.md) | Checking the authenticated user's open PRs across the repositories in the workspace | A self-contained HTML report with one table per repository, merge status, latest commit, and commits behind the base branch |
| [mini-pr-review](mini-pr-review/SKILL.md) | Quickly reviewing supplied PRs or branches for clear correctness, access, migration, test, and documentation risks | One focused HTML review for the supplied set, with overall and per-change readiness scores, evidence-backed findings, manual checks, and stated scope limits |
| [pre-pr-findings](pre-pr-findings/SKILL.md) | Checking your own uncommitted or unpushed work before you raise it | A read-only HTML page with a raise-it-or-not verdict, findings ranked blocker to minor, the breadcrumb the change was measured against, and which covering tests ran, failed, or were skipped |
| [refactor-behavior-audit](refactor-behavior-audit/SKILL.md) | Proving a refactor changed no observable behaviour | Runs a project-supplied capture command on a baseline commit and on the working tree, then diffs the two captures with volatile fields normalized out |
| [debuggability-audit](debuggability-audit/SKILL.md) | Checking whether logging and exception handling leave enough evidence to debug a failure | A read-only audit (Markdown + HTML) of swallowed exceptions, context-free logs, and silent fallbacks, rated out of 10 |
| [ui-clarity-audit](ui-clarity-audit/SKILL.md) | Checking an interface for useful structure, navigation, scanability, and clear content | A read-only HTML findings report with complete section coverage and closed evidence-backed findings |
| [visual-audit](visual-audit/SKILL.md) | Checking an HTML page when someone is not happy with how it looks or reads | Screenshots at desktop and phone width, folds closed and open, plus a list of layout defects; fixes go into the page or the writeup skill |
| [slop-audit](slop-audit/SKILL.md) | Finding duplicated, dead, misleading, or otherwise unnecessary code and documentation | A read-only HTML cleanup audit with per-repo scores, exact findings, and a ranked decisions table |
| [testing-score-audit](testing-score-audit/SKILL.md) | Judging whether the existing test suites provide trustworthy coverage | A test-quality HTML audit with scores, executed run results, and prioritized findings |
| [ai-slop-detection](ai-slop-detection/SKILL.md) | A quick forensic pass for AI-generated slop: templated or duplicate code, inconsistent naming, dead code | `writeup/AI_SLOP_AUDIT_REPORT.md` and `.html` |
| [frontend-slop-review](frontend-slop-review/SKILL.md) | Frontend code bloat: dead components, over-abstracted state, prop-drilling, duplicated UI logic | `writeup/FRONTEND_SLOP_AUDIT_REPORT.md` and `.html` |
| [ui-gap-analysis](ui-gap-analysis/SKILL.md) | Missing loading, error and empty states, unhandled flows, accessibility defects | `writeup/UI_GAPS_AUDIT_REPORT.md` and `.html` |
| [web-app-ui-validation](web-app-ui-validation/SKILL.md) | Desktop web app polish: layout, typography, colour system, component consistency | `writeup/WEB_APP_UI_AUDIT_REPORT.md` and `.html` (only runs if the project has a web UI) |
| [website-ux-audit](website-ux-audit/SKILL.md) | A short executive UX read of a website: navigation, consistency, user-facing risks | `writeup/WEBSITE_UX_AUDIT_REPORT.md` and `.html` (only runs if the project has a website) |
| [mobile-app-validation](mobile-app-validation/SKILL.md) | Mobile UX from screenshots or app code: touch targets, thumb reach, density | `writeup/MOBILE_APP_UI_AUDIT_REPORT.md` and `.html` (only runs if there is a mobile app) |
| [chart-validation](chart-validation/SKILL.md) | Charts and data visualizations: axis honesty, metric validity, decision clarity | `writeup/CHART_VALIDATION_AUDIT_REPORT.md` and `.html` (only runs if there are charts) |
| [test-case-audit](test-case-audit/SKILL.md) | A quick read of the test suite: coverage depth, unsafe live-API tests, duplicated mocks | `writeup/TEST_CASE_AUDIT_REPORT.md` and `.html` |
| [pdf-export](pdf-export/SKILL.md) | Converting an HTML report into a checked PDF | A print-safe HTML copy, PDF, and rendered first-page verification image |

The quick forensic audits (ai-slop-detection through test-case-audit) all follow
[`_shared/AUDIT_RUNBOOK.md`](_shared/AUDIT_RUNBOOK.md) and its HTML template.

## Debugging and navigation

| Skill | Use it for | What it produces or does |
|---|---|---|
| [follow-breadcrumb](follow-breadcrumb/SKILL.md) | Finding where a cross-layer flow is implemented or debugging a documented workflow | Reads the breadcrumb index and matching flow docs first (or says the project has none), then reports the relevant path, files, and verification points |
| [breadcrumb-creator](breadcrumb-creator/SKILL.md) | Documenting a workflow that crosses the project's layers | Creates or updates a `docs/breadcrumb_analysis/` flow with FLOW, DETAILS, DEBUG, and index entries; starts the folder if the project has none |
| [build-debug-tool](build-debug-tool/SKILL.md) | The moment you notice you are re-typing extractions or reading noise to answer a question you have asked before | Builds a permanent named tool in its right home (the project's CLI, a test script, or a skill mode) and registers it |

## Development and documentation

| Skill | Use it for | What it produces or does |
|---|---|---|
| [scope-the-work](scope-the-work/SKILL.md) | Starting any feature, bug fix, ticket or refactor, before the first code edit | A brief in the scratchpad that names every file to change, the callers that must still work, who can read the new data, the migration, the docs and registry rows that change with the code, and the tests to run, each backed by a `file:line`; the user approves it before any edit |
| [matt-grill-me](matt-grill-me/SKILL.md) | Getting a loose idea, plan or design to the point where the user can commit to it | Rounds of numbered questions, each with a recommended answer; facts are looked up, decisions go to the user. Writes nothing until the user confirms |
| [write-tests](write-tests/SKILL.md) | Writing tests via a documented workflow: blind from signatures, or coverage-driven | Test files, plus registry rows when the project keeps a test registry, following `_shared/testing.md` |
| [testing-shortcuts](testing-shortcuts/SKILL.md) | Working out how to test something, so the next time is instant | A topic guide and, where the task had steps, a runnable script in the project's test guides |
| [hk-walkthrough](hk-walkthrough/SKILL.md) | Closing finished work with the owner, item by item | A temporary page that shows each thing to check in its clearest form (the app screen, a screenshot, highlighted code with a VS Code link, a table, a command), answered item by item |
| [writeup](writeup/SKILL.md) | Turning content, or a change someone is considering, into a page someone reads to decide or understand one thing | One self-contained HTML page: the objective up top, each screen readable alone, and whatever view explains it best (prose, tables, graphviz diagrams, custom components) |
| [teach-a-flow](teach-a-flow/SKILL.md) | Teaching one person one workflow through an interactive lesson that deepens every round | `writeup/<flow>-lesson.html`, rebuilt each round with graded answers until the learner can teach the flow back |
| [pr-task-summary](pr-task-summary/SKILL.md) | Turning a pasted list of team tasks, PR links, and statuses — or a set of names (fetched from Linear) — into a shareable status report | A self-contained HTML report grouped by person, with status/action lines, filters, sorting, and a separate merge-order tab |

## Shared files

| File | What it holds |
|---|---|
| [`_shared/project-context.md`](_shared/project-context.md) | How any skill finds the workspace root, repos, base branch, commands, logs and the project's optional conventions, and what to do when one is missing |
| [`_shared/working-rules.md`](_shared/working-rules.md) | The rules every skill assumes: observe before acting, the debugging gate, never fail silently, background jobs, delegation, server shape |
| [`_shared/tone.md`](_shared/tone.md) | How everything a person reads is written |
| [`_shared/testing.md`](_shared/testing.md) | Testing defaults, the optional test registry, and the blind-signature, coverage-driven and testing-shortcuts workflows |
| [`_shared/AUDIT_RUNBOOK.md`](_shared/AUDIT_RUNBOOK.md) and `audit-report-template.html` | How the quick forensic audits run and render |

## Choosing quickly

- Need to understand an existing flow? Start with `follow-breadcrumb`.
- Need to audit how one flow works end to end and what helps or hinders it? Use `flow-audit`.
- Need to create or repair its documentation? Use `breadcrumb-creator`.
- Need to assess quality without changing code? Choose the matching audit or review above.
- About to raise a PR and want your own work checked first? Use `pre-pr-findings`; once the PR exists, use `pr-review`.
- Starting a feature or fix? Use `scope-the-work` first.
- Refactoring and need proof nothing changed? Use `refactor-behavior-audit`.

When adding or renaming a skill, update this registry in the same change. Keep the table
sentence-level and move procedural detail into the skill's `SKILL.md`.

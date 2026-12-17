---
name: mini-pr-review
description: Run a focused, faster review of the supplied pull request(s) or branch(es) and write one combined HTML page with merge-readiness scores, evidence-backed findings, a change summary, and manual test steps. Checks direct correctness and auth or tenant behavior, migration safety, tests, related docs or breadcrumbs, and compatibility across the supplied changes. Use for a quick review of a provided change set; use pr-review for deeper reviews.
---

# Mini PR review

Review the supplied PRs or branches with a compact checklist. The goal is to
catch clear mistakes in the changed code and produce one useful HTML report for
the supplied set, with less exploration than `pr-review`. When several changes
are supplied, check their shared API, DTO, enum, endpoint, and request/response
shapes for mismatches. This is a narrower review: say what you did not check
instead of implying full coverage.

This skill does not run tests, push commits, or comment on a PR. It reviews only
the supplied PRs or branches. Do not search other service repos for
additional matching branches or related PRs.

## Read first

- Read `../_shared/tone.md` (and the project's own writing guide, if any)
  before writing report prose.
- Read `../_shared/project-context.md` for how to find the repos, base branch
  and project docs without asking.
- Read `../pr-review/REFERENCE.md` for severity, readiness, and
  evidence rules. Apply only the relevant parts; skip its multi-PR workflow and
  seven-reader process.
- Read `../writeup/SKILL.md` and follow its "How it looks" section to build the
  report.
- For cross-layer flows in a project with breadcrumbs, read
  `docs/breadcrumb_analysis/_INDEX.md` and the matching flow breadcrumb before
  exploring code.

## Workflow

### 1. Identify the supplied change

Accept one or more PR URLs or repo-qualified numbers, or one or more branch
names. Resolve each repo from the current checkout and its remotes; pin
`--repo` on every `gh` command. If a bare PR number is ambiguous across remotes,
ask which repo it means. For branches, review each diff against its target base
branch. Use three-dot diffs (`base...head`). Record each PR or branch,
base, head, and merge-base SHA for the report.

If any supplied input does not identify a change clearly, ask which change it
means. Treat only the supplied changes as the review set; do not infer or add
related PRs.

### 2. Get a compact change overview

For each supplied change, read the changed paths and line counts, PR description
and comments when available, and the changed diff. Read relevant source and
tests, plus only the nearby caller or contract needed to check a behavior. Read
the repo's local instructions and the applicable breadcrumb before tracing a
documented cross-layer flow. When multiple changes are supplied, compare only
their shared interfaces for compatibility.

Limit close review to the changed files and one direct caller hop where needed.
Do not conduct a broad audit of untouched code. If the change is too large to
review at this scope, review the highest-risk changed paths and state exactly
what was not covered in the report.

### 3. Apply the focused checklist

Check the changed behavior for:

- Direct correctness errors, including null or missing values, wrong conditions,
  dropped awaits, swallowed failures, response-shape mismatches, and races that
  are visible in the changed path.
- Authentication and tenant checks. Confirm changed routes and write paths
  still enforce the relevant access rule.
- Migration safety when a migration changed: existing rows, rollback, backfill
  order, data loss, and likely table locks. Remember that an empty-database CI
  migration does not prove safety with existing data.
- Tests for changed behavior, especially new branches and access checks. When
  the project keeps a test registry (`../_shared/testing.md`), check the
  matching row.
- Related docs when the changed behavior belongs to a documented flow. Check
  whether its breadcrumb, README section or applicable contract doc still
  matches.

Use repo conventions and deployment constraints as supporting context when a
changed line raises a concrete correctness risk. Do not report style-only
preferences or broad improvement ideas in this quick review.

### 4. Verify and rank findings

For every finding, reopen the cited changed line and verify the claim against
the diff and its nearby caller or test. Include a short literal evidence excerpt
and a fix that can be acted on. Drop claims that cannot be tied to evidence.
Mark an inference with `[Assumption]` and cap suspected findings at severity 3,
following `REFERENCE.md`.

Use the severity and readiness rubrics in `REFERENCE.md`. Keep only actionable
findings; rank higher-severity findings first. Do not invent findings to fill a
section. A clean review is valid. For multiple changes, score the combined set
of findings for overall readiness and score each PR or branch from its own
findings. A cross-change finding affects the overall score and each implicated
change's score.

### 5. Write the HTML report

Build one self-contained HTML page with the `writeup` skill. Keep the familiar
PR review output:

1. Merge-readiness score out of 5 and one sentence explaining it.
2. Each reviewed PR or branch with its base/head, merge-base SHA, and
   per-change readiness score.
3. Findings grouped as Blockers, Major, and Minor. For each: severity, what
   happens, why it matters, evidence with file and line, and a concrete fix.
4. A short summary of what changed.
5. Manual steps to check the main path and one likely failure or access case.
6. What was not checked and a footer stating that the review was read by hand
   and nothing was run.

Use the PR review page style and evidence style from `writeup`; do not create a
JSON sidecar. Write one page to `writeup/mini-pr-review-<slug>.html` at the
workspace root, creating the directory if needed. For one change, the slug comes from its branch or PR
number. For several, join the supplied repo names and PR numbers or branch
names with hyphens; replace slashes and other path separators with hyphens.

## Report back

Give the report path, readiness score, finding counts by severity, and any
review scope limits. Do not claim tests passed: this skill does not run them.

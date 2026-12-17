---
name: pr-task-summary
description: Turns a raw list of team tasks, PR links, and status notes (pasted from Slack or a standup dump) OR a set of people's names (fetched from Linear) into a polished shareable HTML report — grouped by person, with a short plain-English summary of each task/PR, an explicit "Status:" and "Action:" line, color-coded status pills, filters, sorting, in-browser status editing with a re-downloadable HTML, dependency mapping between tasks, an automatic real git-based merge-conflict/rebase-order check across open PRs, and a separate Merge Order tab. Use it when the user pastes task/PR/status text, or gives just names and wants their Linear tickets pulled in — for summaries, digests, standup updates, or "something I can share", even without saying "skill" or "html".
---

# PR / Task Summary Report

## Overview

Converts either a messy paste of tasks + PR links + statuses, or a set of people's names fetched
from Linear, into a clean, single-file HTML report grouped by person, ready to share. The report
is editable in the browser — a task's status can be changed and the whole page re-downloaded with
the edit baked in. Every run also checks the open PRs against real git for merge-conflict/rebase-
order risk — no flag or extra ask needed. The two inputs are first-class and can run side by side
(paste + names in the same report). A separate Merge Order tab holds the computed merge sequence,
kept off the default report screen.

Files in this skill's base directory drive it, plus the house voice doc:

- `SKILL.md` — this file: parsing/classification workflow and reporting rules.
- `linear_fetch.py` — stdlib-only Python fetcher for Linear mode (read-only GraphQL, zero
  mutations); run it with `--names` and it prints the tickets JSON (see "Linear fetch mode").
- `REFERENCE.md` — the report's CSS/markup/JS as verbatim code fences (not a `.html` file — see
  "Building the page" below for why), and the merge-conflict/rebase-order detection mechanics.
- `report.example.json` — a complete fake report with two contributors and every supported field.
- `../_shared/tone.md` — the house writing voice (plus the project's own writing guide, if
  any). Read it before writing any summary/status/action text.
- `../_shared/project-context.md` — how to find the locally cloned repos and the base branch
  without asking.

## What this is not

Not a research tool for the *content* of the report. The summary/status/action text for each task
comes only from what the user pasted or typed — never from opening a PR, reading its description,
or fetching an issue URL to fill in a gap. If a detail beyond what's pasted is missing — a date,
what a task actually does — leave that field blank or ask, never invent it.

Two things *are* automatic, and both are deliberate, narrow, read-only exceptions:

1. The merge-conflict/rebase-order check (see below) runs `git` and `gh` against locally cloned
   repos on every report, without being asked. It only ever resolves PR state and simulates
   merges, never reads a PR's description or comments to write report text, and it's read-only
   against git (see the safety guarantee below). If nothing in the report resolves to a local
   repo, the check just finds nothing to check and the report builds normally — that's a normal
   outcome, not an error to raise noisily.
2. Linear fetch ("Linear fetch mode" below) reads tickets for the names the user gave. It runs
   GraphQL **queries only — never a mutation** — and reads comments solely to find GitHub PR
   links; no other comment text is interpreted, and nothing is ever written back to Linear.

## Linear fetch mode (names → tickets)

The skill has two entry points, both first-class and able to run side by side:

- **Paste mode** — the original workflow below (tasks/PRs/statuses pasted).
- **Linear mode** — the user gives names only; the skill fetches those people's Linear tickets.

Linear mode steps:

1. **Run the fetcher.**
   `python3 <skills-dir>/pr-task-summary/linear_fetch.py --names "Harsh, Priya, Arjun"`
   (`<skills-dir>` is the folder that holds this skill folder).
   It reads `LINEAR_API_KEY` from `--key`, the env var, or a `.env` in the current folder.
   If the team does not use Linear, or no key is available, say so and use paste mode.
   Its stdout is JSON: `people` (per requested name: `matched_user` + `tickets`) and `warnings`.
2. **Map each ticket to a report task.**
   - `title` → `title` (Title Case it, per step 7)
   - `state_name` → `status` verbatim (show what Linear says — do not reword)
   - `status_type` → use the fetcher's value: Backlog/Todo → `todo`, In Progress → `in_progress`,
     Code Review → `review`
   - `action` → the fetcher already set `PR raised` / `PR link missing on Linear` for Code Review;
     for the other columns write a short action clause per step 6, or leave it blank when nothing
     more is known
   - `prs` → use as-is (found in description/comments/attachments — only GitHub PR links)
   - `identifier` / `url` / `createdAt` → `linear_id`, `linear_url`, `opened_date`
   - `source` → `"linear"` (so the card gets a source tag)
   - `relations` → if a relation's `relatedIssue` identifier is also a ticket in this same report,
     put that task's `id` in `depends_on` (blocks / blocked_by). Never map to a ticket that isn't
     in the report, and never map on a hunch.
3. **Merge with any paste.** If the user also pasted tasks, dedupe by PR URL: same PR → one card,
   pasted text wins, Linear fills gaps (`prs`, dates, deps). Different PRs / no PR → keep both.
4. **Honour the fetcher's `warnings`.** "no Linear user matched for X", ambiguous match, or
   "no states resolved" → report each in one line; never guess a user or a state.
5. **Continue with the rest of the workflow below** (summary/action prose, git check, merge order,
   build). The one-sentence `summary` is still written by the agent from the ticket's
   `description` (tightened) or the title when no description exists — never fetched from anywhere
   else, never longer than one sentence.

## Workflow

1. **Parse the input.** The user will typically paste something shaped like:
   ```
   @Person Name
   Open PRs
   * Task title
   Links: [label](url), [label](url)
   Status: `some status text`

   Closed PRs
   * Task title
   Status: `Merged`

   @Next Person
   ...
   ```
   Extract, per person: their name, and for each task: title, PR links (label + url), raw status
   text, and — if present — a Slack thread link. Formatting will vary (bullets, bold, backticks,
   emoji) — parse loosely by looking for the recurring pattern of title → links → status, not
   exact syntax. If two tasks share the same PR link (common — one PR can close two tickets), keep
   them as separate task entries; the renderer auto-detects and badges shared PRs. If a task's
   text only names a repo (e.g. "Links: react-web") with no actual URL, leave `prs` empty for it
   rather than guessing a URL.

2. **Get the analysis period.** Ask the user (or infer from context, e.g. "Weekly Period: Jul 29 -
   Aug 5, 2026", "this week's standup", or a date range they mention) what window of activity this
   report covers, and set `period` at the top level exactly to that date range. Do not put the
   period in `title`. This is distinct from `generated_date` (when the report was built).

3. **Get each PR's opened date if available.** Set `opened_date` per task only from what the user
   gave you. Don't guess or fabricate this — leave it unset rather than inventing a plausible-
   looking date. Ask the user if it matters for this report, or proceed without it.

4. **Classify status into one of six buckets** (`status_type`). Keep `blocked` and `waiting`
   separate — they mean different things:
   - `review` — PR raised / needs review / awaiting review
   - `in_progress` — actively being worked, no external blocker
   - `todo` — not started (Linear Backlog/Todo map here; the raw Linear state name stays in
     `status`)
   - `blocked` — issues exist in *this* PR itself, not ready to merge
   - `waiting` — otherwise fine, but stuck on an external/upstream dependency. When the thing
     it waits on is **another task in this same report**, map it: put that task's `id` in this
     task's `depends_on`, and the card will name it. The bar is a plain match — the status text
     names that task's title, a distinctive part of it, or one of its PR links. An upstream
     service, a person, a repo, or a ticket that is not a task here leaves `depends_on` unset;
     the reader can add it in the browser. Never map on a hunch: this is the same rule as
     everywhere else in this skill, that a detail you were not given is left blank.
   - `merged` — merged, closed and shipped

   Read the raw status text carefully — "waiting for the payments API change in dev" is `waiting`, not
   `in_progress`. When genuinely ambiguous between `blocked` and `waiting`, ask: is the fix needed
   in this PR (`blocked`) or somewhere else (`waiting`)?

   Always keep the raw status text too — the bucket only drives the pill color and sort order, it
   doesn't replace the original wording. It's rendered verbatim as "Status: <raw text>".

5. **Write a short summary per task — one sentence, ~20 words.** Per
   `../_shared/tone.md`: say what the task/PR actually does, plainly, the way
   you'd say it out loud — not a restated title, not a multi-sentence writeup. If the user's paste
   already includes a description (a Slack sentence, a PR/Trello description, a comment), tighten
   that into one sentence rather than discarding it and re-deriving from the title. Only infer from
   the title when nothing else was given. Do NOT fetch the PR URL to find more to say — these are
   almost always private and unreachable, and going further than one sentence is not the job even
   when they are reachable.

   One line, not a paragraph:
   - Good: "Adds a permission check before exporting tenant data."
   - Too long: a summary that names commit SHAs, file counts, or review scores — none of that
     exists unless the user pasted it.

6. **Write a `status`/`action` pair — one short clause each, ~12 words, and it must actually fit
   on one line.** `action` says what needs to happen next and who (e.g. "Review needed from
   Harsh", "Waiting on the payments API change in dev") — it's the single most useful line on the
   card, and `REFERENCE.md`'s fragment renders it as a colored callout (blue left bar and
   background) specifically so it stands out from the rest of the card at a glance. `status`
   stays a plain muted line underneath it, holding the original raw text. Usually `action` is
   just the tightened raw status text, not a freshly composed sentence. Omit `action` for merged
   tasks. Per the tone guide: use the words you'd actually say, skip grading words ("critical",
   "urgent"), and don't squeeze into cryptic shorthand either — a short plain clause beats a
   compressed fragment someone has to decode.

   The card CSS truncates either line with an ellipsis if it overflows (full text still reaches
   the reader via a hover tooltip), but that's a safety net, not the plan — write to the word cap
   so truncation never actually fires. If you can't say it in ~12 words, cut it further; don't
   rely on the ellipsis to hide a sentence that's really two clauses stapled together.

   **If one task's `prs` span both a backend and a frontend repo, say which merges first.**
   Match each PR's repo against the project's own layer table in its instruction file
   (`CLAUDE.md`/`AGENTS.md`) when it has one; otherwise classify each repo from its manifest (a
   server framework in `package.json`/`pyproject.toml` is backend, a UI framework is frontend, a
   library or SDK is neither) and say on the page how you classified them. Don't guess from
   keywords in the repo name. When a task has PRs in both
   categories, the default is backend first, since frontend code in this stack is usually written
   against a backend contract that needs to exist first. Say it plainly in `action`, e.g. "Merge
   api PR first, then web" — still inside the ~12-word cap; drop the less
   important half of the action clause if both don't fit. This is a default, not a rule: if the
   user states a different order for a task, use theirs and don't silently override it.

7. **Apply consistent wording** to titles and status/action text before rendering — Title Case for
   task titles, plain professional phrasing for status/action ("Need Review from Harsh" → "Review
   needed from Harsh", "codgen" → "codegen"). Don't pass through raw casing/typos untouched, and
   don't over-correct into something longer than the original.

8. **Build the report JSON.** Match the shape in `report.example.json`. Use the fake data there
   only as a schema guide; replace it with the user's actual contributors, tasks, PR links,
   statuses, actions, dates, and Slack thread links.

   Give every task an `id` — a slug of its title, plus a counter when two tasks slug the same way
   (`queue-retry-visibility`, `queue-retry-visibility-2`). Dependencies point at these ids, so a
   report without them cannot record one. Write `depends_on` for any task whose status named
   another task here, per step 4. For Linear-sourced tasks also set `source: "linear"`,
   `linear_id` (the ticket identifier), and `linear_url`; paste-sourced tasks get
   `source: "paste"`.

9. **Run the merge-conflict/rebase-order check automatically.** Read the "Merge-conflict /
   rebase-order risk" section below and `REFERENCE.md`'s mechanics, and follow them exactly — no
   flag, no need to ask first. Write `needs_rebase_after`, `merge_state`, and `target_branch` into
   the JSON from step 8 wherever the check resolves something. If none of the PRs resolve to a
   locally cloned repo, that's a normal, quiet outcome — the report just builds without those
   fields, no need to call it out as a failure.

10. **Compute the merge order (feeds the Merge Order tab).** Build a directed edge "A merges
    before B" from, in priority order:
    1. `needs_rebase_after` from step 9 (git-simulated: B breaks if A lands first) — highest
       confidence;
    2. `depends_on` where both tasks carry a PR link (a blocked-by relation between two tickets
       that both have PRs);
    3. the backend-before-frontend convention from step 6, for a task whose `prs` span both
       layers.
    Topologically sort the PR-bearing tasks; tasks with no known dependency follow the ordered
    ones in report order. A cycle → note "circular dependency" and list those tasks unordered.
    Write the result as a top-level `merge_order` array:
    `[{ "task_id", "title", "person", "repo", "pr", "reason" }]`. Tasks whose PRs don't resolve
    to a local repo get `"reason": "not locally verifiable"` and sit after the ordered list.

11. **Build the page — through `writeup`, not a local template.**
   1. Read `../_shared/tone.md`.
   2. Read `../writeup/SKILL.md`; the page is one self-contained HTML file with its own
      `<style>`, following "How it looks".
   3. Read `REFERENCE.md` in this skill's directory and copy its `:root` block and CSS
      fragment **verbatim** into the page's `<style>` and its markup+JS fragment **verbatim** into the body — do not
      paraphrase or regenerate them from memory. Copying the fenced blocks exactly is what keeps
      the report's UI identical every time this skill runs; only the JSON inside `#pr-summary-data`
      changes per run. Replace that JSON with the real report JSON, escaping `</script>` as
      `<\/script>`.
   4. Set `<title>` from `title`. Replace `HOW-THIS-WAS-MADE` in the footer with one plain
      sentence, e.g. "Built from a pasted status update; edit statuses and re-download to update."
   5. This bends one of `writeup`'s rules on purpose, the same way `pr-review` bends "no scores"
      for its readiness score: `writeup` normally bans scripts/interactivity nobody asked for, but
      this report's filters, sorting, Linear/Board/Merge Order tabs, inline status editing, and
      "Download updated HTML" button ARE the requested content. No other liberties are taken — still one
      self-contained HTML file, no external JSON sidecar (the data island stays inline).
   6. Create `writeup/` in the active repo if it doesn't exist, and write the result to
      `writeup/<report-name>.html`. Pick `<name>` based on context (e.g.
      `team-pr-summary-2026-08-03.html`).

12. **Present the file path** to the user. Don't paste the HTML into chat. Mention that statuses
    can be edited in the browser and the page re-downloaded to share an updated copy.

    Say every dependency you mapped in step 4, in one line each — "marked Skill Sandbox Boot as
    waiting on Queue Retry Visibility, from its status text". A mapping the reader can see is one
    they can correct with a click; a mapping that only exists on the page is one they will trust
    without checking.

## UI clarity — a standing rule when touching `REFERENCE.md`

Every time `REFERENCE.md`'s fragment gets edited, re-check whether the page still reads clearly
at a glance, not just whether the new feature works. Concretely: don't show a control before
it's relevant (the download button only appears once there's an actual edit to save — it isn't
clutter sitting on a fresh, unedited report), don't run two signals for one fact (a control's own
visibility is the "something changed" signal — it doesn't also need a separate text label saying
so), and prefer removing ambiguity over adding explanatory text next to it. If a change makes the
page busier without making it clearer, that's a sign to simplify the change, not to add a caption
explaining it.

## What the report already handles automatically (don't rebuild these per-request)

All of the below live in `REFERENCE.md`'s fragment — don't recreate them from scratch or restyle
them per-request. If the user wants a different look, extend `REFERENCE.md`'s CSS, don't invent a
one-off design inline.

- **"Status:" / "Action:" lines** on every non-merged card, bold-labeled.
- **"Opened <date>" line** per task when `opened_date` is supplied, and a report-wide "Covering
  <period>" chip when `period` is supplied — both omitted, never fabricated, when not given.
- **Linear ticket link** — a task with `linear_url` renders a clickable `linear_id` link (e.g.
  `ABC-12`) that opens the Linear issue; `linear_id`/`linear_url` come from Linear mode.
- **Sorting** — within each person, active tasks are auto-sorted blocked → needs review → waiting
  → in progress, using the *effective* status (an in-browser edit overrides the original bucket
  for sorting purposes). Merged tasks collapse into a `<details>` group per person.
- **Contributor summary line**, e.g. "1 awaiting review · 1 blocked · 1 merged".
- **Status and Contributor filter chips**, multi-select, with a "Clear filters" button and an
  `aria-live` result count. A "Conflicts" chip appears automatically once any task has a
  `needs_rebase_after` entry.
- **Linear / Board / Merge Order view toggle** — three tabs: Linear (list, the default), Board
  (kanban), and Merge Order (the computed merge sequence — a separate tab, never shown on the
  default report screen). State kept in the URL (`?view=board`, `?view=merge-order`), not
  localStorage (unavailable in preview sandboxes).
- **Shared-PR badge** — two tasks with the same PR url both get a "shared" tag.
- **In-browser status editing** — a small "Mark as" dropdown on every active task card. Changing
  it never overwrites the original pasted "Status:" text; it adds a separate "Marked: <bucket>"
  line, and that's what then drives the pill/sort/filter. Editing sets the page's dirty state.
- **Dependency mapping on a waiting task** — a task marked `waiting` gets a "Waiting on which
  task" fold listing every other task in the report, grouped by person. Ticking one adds a
  "Waiting on: <task>" line to the card, and the mapping is saved into the downloaded HTML like
  any other edit. Once the task it waits on is marked merged, the line says so — "that one has
  merged, so this may be unblocked" — which is the case people forget on their own. It stays a
  `waiting` task throughout: no sixth status, no new pill, no new filter chip.
- **"Download updated HTML"** — hidden until there's something to save: the button only appears
  once a status has actually been edited, so it's never sitting there as dead chrome on a fresh,
  unedited report. Clicking it re-serializes the current page, including edits, as a new
  self-contained `.html` file via `Blob`, filename stamped with the download's own timestamp
  (`<name>-edited-YYYYMMDD-HHmm.html`) so repeated downloads never collide, then the button hides
  again since the page is no longer dirty. The downloaded file is itself still editable and
  re-downloadable. A `window.onbeforeunload` guard warns before closing the tab with unsaved edits.
- **Rebase-risk inline tag** — shown only when a task has `needs_rebase_after` data (see below):
  a tag naming which task merges first and the file, right on the card that would need the
  rebase. There is no separate summary banner for this — it lives on the card itself, same place
  as everything else about that task, not duplicated in a second spot.
- **Merge-state badges** — a colored, labeled badge next to the status pill whenever the automatic
  git check verifies a real state directly: green "Already Merged" (git says it's landed,
  regardless of what the pasted status says — the point is to catch a stale status, not hide it)
  or red "Conflicts With Base" (the PR doesn't merge cleanly onto its target branch right now).
  Both also override the card's `action` line with a plain instruction. Absent when the check
  couldn't resolve that PR to a local repo — never fabricated to fill the gap.
- **Accessibility** — semantic headings, `aria-pressed`/`aria-checked` on toggles, `aria-label` on
  links, visible focus rings, `aria-live` result count.

## Merge-conflict / rebase-order risk (automatic — read `REFERENCE.md` before running this)

Runs on every report, across every open PR, with no flag and no need to ask first — step 9 above
is where this fires. It's the one part of the workflow that reads real git data. It answers a
directional question — *if PR A merges first, does PR B break* — not just "do these two collide."
`REFERENCE.md` has the exact command sequence; read it before running any of this, and follow it
exactly rather than improvising a variant.

**The safety guarantee, stated plainly:** every command in this check either only reads the git
object database, or writes a new object that no branch points at. None of it ever runs `git
checkout`/`switch`/`merge`/`rebase`/`reset`/`branch -f`, and none of it moves `HEAD` or touches the
working tree, the index, or any real branch — the base branch included. PR commits are fetched into a
private, made-up ref namespace (`refs/pr-check/*`), never a real branch, and that namespace is
deleted again as the last step regardless of whether the check succeeded. This holds no matter
what the user currently has checked out or has uncommitted, since nothing here reads or writes
that state at all.

The result populates the field on whichever task would actually break — `needs_rebase_after` —
before the JSON goes into the page; a PR that can't be resolved to a local repo simply gets no
data, never a guess. Since this now runs on every report unconditionally, resolving nothing (no
repos cloned locally, no `gh` access) is an expected, common outcome, not a failure — build the
report normally and don't make a point of it in the reply beyond a brief, one-line mention if it's
relevant context (e.g. the user is clearly working from these repos day to day).

## Notes / known gaps

- No live GitHub PR state (Draft/Open/Approved/etc.) — would need API/auth access this skill
  deliberately doesn't use for the base report.
- No per-task "last updated" timestamp — add a `last_updated` field to the JSON and wire it into
  `renderTask` in `REFERENCE.md` if the user starts providing this.
- If a person has only open or only closed tasks, pass an empty list for the other — the fragment
  handles it.
- If the user's paste is missing a status, leave `status`/`action` empty and default
  `status_type` to `in_progress` rather than blocking on it — note the assumption briefly in your
  reply.
- **Preview sandbox gotcha**: when this HTML renders inside Claude.ai's own inline preview, the
  page runs in a `srcdoc` iframe with no real URL, so `history.replaceState`/`URL` calls are
  wrapped in `try/catch` in `REFERENCE.md`'s JS — keep that guard if you touch the view-toggle
  logic.
- **Linear mode is read-only**: the fetcher (`linear_fetch.py`) issues GraphQL queries only —
  never a mutation, never writes back. The key comes from `--key`, `LINEAR_API_KEY`, or a
  gitignored `.env` in the current folder; never embed it in the report HTML or print it.

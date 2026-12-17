---
name: pr-conflict-check
description: "Check the authenticated user's open pull requests in the repositories checked out in this workspace and report mergeability, latest commit, and commits behind the base branch in a grouped HTML report."
---

# PR conflict check

Produce a read-only HTML overview of the authenticated user's open PRs in the
repositories present in the current workspace (one repo, or several repos side
by side; see `../_shared/project-context.md`). Report mergeability, latest PR
commit, and how many commits the PR branch is behind the **base branch**.

The base branch is what PRs in this workspace target: the one the project's
instruction files name (often `dev` or `main`), otherwise each repo's default
branch (`git symbolic-ref refs/remotes/origin/HEAD`). Say on the page which
base you used per repository. Do not
review code, run tests, inspect CI or review state, modify repositories, or take
any PR actions.

## Workflow

1. Identify repository roots in the workspace by finding the checked-out Git
   repositories. Include the root repository and nested sub-repositories;
   exclude ordinary directories and repositories outside this checkout. Read each remote and normalize GitHub SSH/HTTPS URLs to
   `owner/name`. If a repo has no GitHub remote or multiple ambiguous GitHub
   remotes, report it as unavailable rather than guessing.
2. Resolve the authenticated GitHub login with whatever GitHub access you
   have: a GitHub connector or MCP tool, or `gh api user --jq .login`. If
   neither is available, stop and report that identity could not be
   determined; do not guess from the local Git config.
3. For each identified repository, search for open PRs authored by that login
   (GitHub search query: `is:pr is:open author:<login>`), scoped to that
   repository. Fetch every page/result needed; do not silently truncate a
   repository's PR list. Count the matching PRs per repository.
4. Read each PR's GitHub mergeability/conflict state. Map an explicit
   mergeable state to **Clean**, an explicit conflicting state to **Has merge
   conflicts**, and null, unknown, or still-computing state to **Unknown**.
   Do not infer conflict from failing checks, review decisions, draft state,
   branch protection, or other merge blockers. If the connector cannot expose
   the mergeability state, report **Unknown**.
5. Get each PR's exact head SHA, then fetch that commit's metadata. Show its
   committer date and short SHA. Do not substitute the PR update date or local
   branch tip. If the head SHA or commit metadata is unavailable, show
   **Unknown**.
6. Compare the base branch as the base and the exact PR head SHA as the head
   using the GitHub compare API (a connector's compare tool, or
   `gh api repos/<owner>/<repo>/compare/<base>...<sha> --jq .behind_by`). Show
   the returned `behind_by` value: it counts commits present on the base branch
   and absent from the PR head. If the base branch does not exist, show
   **No <base> branch**. If the ref or comparison is
   unavailable, show **Unknown**. Do not fetch into or modify local repositories.
7. Build one self-contained HTML report using `OUTPUT_TEMPLATE.html` as the
   layout and style reference. Include one table per repository, including
   repositories with zero PRs. Each table has columns `PR`, `Merge status`,
   `Latest commit`, and `Commits behind <base>`. Link each PR number to its GitHub
   page. Add the authenticated login, generation date, and a short coverage
   note if any lookup is incomplete. Use the template's light theme and status
   colors; keep the report readable on narrow screens.
8. State any repository or PR whose lookup failed so the report does not imply
   complete coverage.

## Output

Write the finished report to `writeup/pr-conflict-check-<YYYY-MM-DD>.html` at
the workspace root. The page starts with the title, authenticated login,
generation date, and compact totals for open PRs, clean PRs, conflicts, and
unknown merge states. Follow with one section and table per repository; show a
zero-PR empty state in place of an empty table body. Keep unknown commit dates
and behind counts visible as **Unknown**. Include a brief coverage note when a
repository or PR lookup is incomplete.

This skill is strictly observational. It reports each open PR's mergeability,
latest head commit, and commits missing from its base branch.

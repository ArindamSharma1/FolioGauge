---
name: refactor-behavior-audit
description: Before/after audit for a refactor. Runs the project's behaviour suite on two versions of the code (a baseline commit and the working tree), captures what each run produced — results, records, end-of-run state — and diffs the two captures with volatile fields (ids, uuids, timestamps, URLs, durations) normalized out. Flags anything that changed so a refactor can prove it changed nothing. Triggers on 'audit the refactor', 'did behaviour change', 'before/after audit', 'prove this refactor is safe', or /refactor-behavior-audit.
argument-hint: [baseline ref] [what to capture]
---

# refactor-behavior-audit

A refactor must produce the same behaviour: the same outputs, the same
records written, the same side effects, the same end state. This skill
proves that by running a capture twice — once on a baseline commit, once
on the working tree — and diffing what the two runs left behind.

It never modifies a source repo. The baseline is checked out in a git
worktree under a scratch directory and removed at the end; the user's
checkouts are not touched.

## What you supply: the capture command

The scripts are generic; the project supplies one shell command, the
**capture command**, that exercises the behaviour and writes what it
observed into the directory `$CAPTURE_OUT`. It runs with its working
directory set to the code being captured (the baseline worktree, then the
working tree), with `AUDIT_SRC` (that directory) and `AUDIT_ROOT` (the
workspace root) in its environment.

Build it from what the project already has (`../_shared/project-context.md`
says where to look), and read the state through the project's own tools
("Reading state" in `../_shared/working-rules.md`), never raw SQL. Typical
shapes:

| The behaviour lives in | Capture command writes |
|---|---|
| A test suite | the runner's machine-readable report (`pytest --json-report --json-report-file=$CAPTURE_OUT/report.json`, `jest --json --outputFile=$CAPTURE_OUT/jest.json`) |
| Records a run leaves in a database | one JSON per record, read through the project's CLI or API after the suite (`./bin/status --json > $CAPTURE_OUT/runs.json`) |
| A CLI or a pure function | its output for a fixed set of inputs, one file per input |
| A server | start it from `$AUDIT_SRC` on a free port, hit the endpoints, save each response, stop it |

JSON is compared structurally after normalization; any other file is
compared line by line after the same text normalization. Write a small
script for the capture command when it is more than one line, and keep it
in the project (beside the tests) so the next audit reuses it; register it
the way `build-debug-tool` says.

If you cannot tell what the observable behaviour is, ask the user — that
is a decision, not a lookup.

## Scripts

All in `<skill-dir>/scripts/` (`<skill-dir>` is this skill's folder). Run
them from the workspace root.

- `capture.sh OUT_DIR --src DIR --capture-cmd CMD [--settle-cmd CMD]` —
  records the HEAD and dirty-file count of `--src` (and of every nested
  repo of the workspace) into `commits.txt`, runs the capture command,
  stores its output in `OUT_DIR/out/`, its log in `capture.log` and its
  exit code in `exit_code`.

  **Quiescence wait.** Some systems finish work after the suite returns
  (a lock released after the HTTP response that ended the run, a queue
  draining, a background job), so outputs collected too soon catch it
  half-done and two captures of identical code disagree. Pass
  `--settle-cmd`, a command that exits 0 only when nothing is in flight
  (no active runs, no held locks, an empty queue). capture.sh polls it (40
  × 0.5 s) and needs four zero readings **in a row**, not one: new work
  can start and finish after a first quiet reading. If it times out,
  capture.sh prints a warning and collects anyway rather than hanging
  forever — a `--self-check` that comes out dirty after that warning
  points at this race, not the normalizer.

  **HEAD-drift guard.** capture.sh re-reads HEAD of `--src` when the
  capture is done and compares it with the start (`head_start.txt`,
  `head_end.txt`). If a commit landed mid-capture the two differ, and
  capture.sh aborts (exit 1, one-line message to stderr) instead of
  handing back a capture — a capture spanning two commits is a mixed build
  no commit ever contained and must never be reported as either side of a
  diff. `audit.sh` treats any nonzero capture.sh exit as fatal and stops
  rather than diffing around it.
- `compare.py A_DIR B_DIR [--volatile-key K]... [--drop-key K]... [--pair-key K]...`
  — normalizes both captures (ids, uuids, timestamps, URLs and durations
  replaced by placeholders, plus any `--volatile-key`; `--drop-key`
  removes whole sections that are volatile by nature, such as a capped log
  tail) and diffs them, including the capture command's exit code. Prints
  nothing and exits 0 on a clean diff; prints a unified diff per changed
  item and exits 1 otherwise. Files pair by path with ids normalized out,
  so `run-<uuid>.json` pairs across captures. When several outputs collapse
  to one key, `--pair-key` adds fields to the key (for example a run's
  final status and error message): two runs can take the same shape but end
  differently, and pairing on shape alone matches them unstably and shows
  a diff that isn't real.
- `audit.sh --repo DIR --capture-cmd CMD --baseline REF` — the whole flow:
  capture the baseline, capture the working tree, compare. Options:
  `--setup-cmd` (run in the baseline worktree first, e.g.
  `npm ci && npm run build`), `--settle-cmd`, `--busy-pattern` (refuse to
  start while `pgrep -f` finds a match, e.g. `"[p]ytest"`),
  `--compare-args` (passed to compare.py).
- `audit.sh ... --self-check` — capture the working tree twice and
  compare. Must come out clean; if it doesn't, the capture or the
  normalizer is unstable and no baseline diff can be trusted. Run this
  first on a new capture command.
- `audit.sh ... --reuse-baseline DIR` — replay only the new side against a
  kept capture.

## How the baseline runs without touching the working tree

`audit.sh --baseline`:

1. `git -C <repo> worktree add --detach <scratch>/audit-baseline REF`, then
   runs `--setup-cmd` there. Generated or ignored files the build needs
   (dependencies, codegen output) are not in a fresh worktree: install them
   in the setup command, or symlink them from the main checkout when the
   dependencies did not change between the two commits.
2. Runs the capture against the worktree, then against the working tree.
   When the capture starts a server, it starts it from `$AUDIT_SRC`, so the
   baseline capture runs the baseline build — a process swap, not a file
   swap. When the project's own stack must stay up, stop only the process
   the capture replaces, and restore it before the second capture.
3. Compares, and removes the worktree (also on failure).

## Reading the result

The final `CLEAN`/`DIRTY` line names both captures' commits
(`A=<sha>, B=<sha>`), read from each capture's `head_end.txt` — the
commit each capture provably ran, confirmed by the drift guard above.

A clean diff means the refactor changed no observable behaviour for what
the capture covers — say what that was, and what it did not cover. A
dirty diff lists, per item, the normalized fields that differ — each one
is either a bug or an intentional change. Intentional changes get
re-frozen through the project's own snapshot mechanism (if its tests use
snapshots), never by hand-editing a capture.

A capture's own progress lives in its directory's `capture.log`, not in
the top-level output. Before reading progress from any capture directory,
check its `commits.txt` matches the run you think it is — a leftover
directory from an earlier audit can have a plausible-looking name.

## Before running anything

- Read the code first, for the bug class this audit exists to catch —
  trace every state mutation, including inside helper services, and
  never trust a comment's claim about what the code does. Reading finds
  most bugs faster than a capture-and-diff cycle does; run the audit for
  what reading can't settle, not as the first move.
- Prefer `--reuse-baseline` with a capture already kept from an earlier
  run over capturing a fresh baseline again. A second full audit in one
  session is a smell, not diligence — before running it again, ask what
  would have made the first run sufficient.
- Read the project's testing strategy and environment notes if it has
  them (`../_shared/testing.md`). A capture that resets a database or
  starts a stack needs to know what else is using it.
- Never run while another suite is using the same database or stack: pass
  `--busy-pattern`, and check it stays empty for 30 s before a capture,
  because a capture that resets data would destroy the other run's state.
- A full capture can take minutes: run `audit.sh` in the background with
  its output going to a log ("Long jobs run in the background" in
  `../_shared/working-rules.md`).

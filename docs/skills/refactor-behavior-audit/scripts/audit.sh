#!/usr/bin/env bash
set -uo pipefail

# audit.sh --repo DIR --capture-cmd CMD --baseline REF        baseline commit vs working tree
# audit.sh --repo DIR --capture-cmd CMD --reuse-baseline DIR  kept baseline capture vs working tree
# audit.sh --repo DIR --capture-cmd CMD --self-check          working tree twice; must be clean
#
# Optional:
#   --setup-cmd CMD     run inside the baseline worktree before capturing (e.g. "npm ci && npm run build")
#   --settle-cmd CMD    exits 0 only when no async work is in flight (see capture.sh)
#   --busy-pattern PAT  refuse to start while `pgrep -f PAT` finds a process (e.g. "[p]ytest")
#   --root DIR          workspace root (default: current directory)
#   --compare-args STR  extra arguments for compare.py (e.g. "--volatile-key order_no")
#
# Never modifies a source repo: the baseline is a git worktree under the scratch
# directory, removed at the end. See ../SKILL.md.

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(pwd)"
SCRATCH="${AUDIT_SCRATCH:-${TMPDIR:-/tmp}/refactor-behavior-audit-$$}"
REPO=""; CAPTURE_CMD=""; SETUP_CMD=""; SETTLE_CMD=""; BUSY=""; COMPARE_ARGS=""
BASELINE=""; SELF_CHECK=0; REUSE_A=""

while [ $# -gt 0 ]; do
  case "$1" in
    --repo) REPO="$2"; shift 2 ;;
    --capture-cmd) CAPTURE_CMD="$2"; shift 2 ;;
    --setup-cmd) SETUP_CMD="$2"; shift 2 ;;
    --settle-cmd) SETTLE_CMD="$2"; shift 2 ;;
    --busy-pattern) BUSY="$2"; shift 2 ;;
    --root) ROOT="$2"; shift 2 ;;
    --compare-args) COMPARE_ARGS="$2"; shift 2 ;;
    --baseline) BASELINE="$2"; shift 2 ;;
    # Reuse a kept capture-A instead of replaying the baseline. Fair only while the
    # baseline commit and the seed data are unchanged — the dir's commits.txt
    # records what it was captured from.
    --reuse-baseline) REUSE_A="$2"; shift 2 ;;
    --self-check) SELF_CHECK=1; shift ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
[ -n "$REPO" ] && [ -n "$CAPTURE_CMD" ] || { echo "need --repo DIR and --capture-cmd CMD" >&2; exit 2; }
[ -n "$BASELINE" ] || [ "$SELF_CHECK" = 1 ] || [ -n "$REUSE_A" ] || { echo "need --baseline REF, --reuse-baseline DIR, or --self-check" >&2; exit 2; }
REPO="$(cd "$REPO" && pwd)" || exit 2
ROOT="$(cd "$ROOT" && pwd)" || exit 2

# Refuse to run while another suite owns the shared state: a capture that resets
# data would destroy the other run's state.
if [ -n "$BUSY" ] && pgrep -f "$BUSY" >/dev/null 2>&1; then
  echo "a process matching '$BUSY' is running — refusing to start a capture" >&2
  exit 3
fi

mkdir -p "$SCRATCH"
A="$SCRATCH/capture-A"; B="$SCRATCH/capture-B"

# A capture exiting nonzero means its own internals hit a real problem (bad
# usage, or the HEAD-drift guard tripped) — the capture is not trustworthy and
# the audit must not silently diff around it.
run_capture() {
  local out="$1" src="$2"
  bash "$HERE/capture.sh" "$out" --src "$src" --capture-cmd "$CAPTURE_CMD" \
    ${SETTLE_CMD:+--settle-cmd "$SETTLE_CMD"} --root "$ROOT" \
    || { echo "audit: aborting — capture failed (see message above)" >&2; exit 1; }
}

if [ "$SELF_CHECK" = 1 ]; then
  run_capture "$A" "$REPO"
  run_capture "$B" "$REPO"
elif [ -n "$REUSE_A" ]; then
  [ -f "$REUSE_A/exit_code" ] || { echo "no capture at $REUSE_A" >&2; exit 1; }
  A="$REUSE_A"
  echo "reusing baseline capture: $A ($(head -1 "$A/commits.txt" 2>/dev/null))"
  run_capture "$B" "$REPO"
else
  WT="$SCRATCH/audit-baseline"
  git -C "$REPO" worktree add --detach "$WT" "$BASELINE" || exit 1
  cleanup() { git -C "$REPO" worktree remove --force "$WT" 2>/dev/null; }
  trap cleanup EXIT
  if [ -n "$SETUP_CMD" ]; then
    (cd "$WT" && bash -c "$SETUP_CMD") > "$SCRATCH/baseline-setup.log" 2>&1 \
      || { echo "baseline setup failed — see $SCRATCH/baseline-setup.log" >&2; exit 1; }
  fi
  run_capture "$A" "$WT"
  run_capture "$B" "$REPO"
fi

A_HEAD="$(cat "$A/head_end.txt" 2>/dev/null || echo unknown)"
B_HEAD="$(cat "$B/head_end.txt" 2>/dev/null || echo unknown)"
A_LABEL="$([ "$SELF_CHECK" = 1 ] && echo 'run 1' || { [ -n "$REUSE_A" ] && echo 'reused baseline capture' || echo "baseline $BASELINE"; })"
echo "--- diff (A=$A_LABEL @ ${A_HEAD:0:12}, B=working tree @ ${B_HEAD:0:12}) ---"
PY="$(command -v python3 || command -v python)"
# shellcheck disable=SC2086
"$PY" "$HERE/compare.py" "$A" "$B" $COMPARE_ARGS
rc=$?
if [ $rc -eq 0 ]; then echo "CLEAN: no unexplained differences (A=$A_HEAD, B=$B_HEAD)"; else echo "DIRTY: differences above (captures kept in $SCRATCH; A=$A_HEAD, B=$B_HEAD)"; fi
exit $rc

#!/usr/bin/env bash
set -uo pipefail

# capture.sh OUT_DIR --src DIR --capture-cmd CMD [--settle-cmd CMD] [--root DIR]
#
# Runs the project's capture command against the code in --src and collects
# what it left behind into OUT_DIR. The capture command runs with its working
# directory set to --src and these environment variables:
#   CAPTURE_OUT   directory it must write its outputs into (JSON preferred, text ok)
#   AUDIT_SRC     the source directory being captured (same as its cwd)
#   AUDIT_ROOT    the workspace root
# Its stdout/stderr go to OUT_DIR/capture.log and its exit code to
# OUT_DIR/exit_code. It never modifies a repo; it only reads HEAD.

OUT_DIR="${1:?usage: capture.sh OUT_DIR --src DIR --capture-cmd CMD [--settle-cmd CMD] [--root DIR]}"; shift
SRC=""; CAPTURE_CMD=""; SETTLE_CMD=""; ROOT="$(pwd)"
while [ $# -gt 0 ]; do
  case "$1" in
    --src) SRC="$2"; shift 2 ;;
    --capture-cmd) CAPTURE_CMD="$2"; shift 2 ;;
    --settle-cmd) SETTLE_CMD="$2"; shift 2 ;;
    --root) ROOT="$2"; shift 2 ;;
    *) echo "capture: unknown arg: $1" >&2; exit 2 ;;
  esac
done
[ -n "$SRC" ] && [ -n "$CAPTURE_CMD" ] || { echo "capture: --src and --capture-cmd are required" >&2; exit 2; }
SRC="$(cd "$SRC" && pwd)" || { echo "capture: --src $SRC does not exist" >&2; exit 2; }

mkdir -p "$OUT_DIR/out"
OUT_DIR="$(cd "$OUT_DIR" && pwd)"

# 1. What code is this capture of? HEAD is recorded at the start and re-read at
# the end; a commit landing mid-capture means the capture ran a mix of two builds
# no commit ever contained, so it must never be reported as either side of a diff.
{
  printf '%s %s %s\n' "$SRC" "$(git -C "$SRC" rev-parse HEAD 2>/dev/null)" \
    "$(git -C "$SRC" status --porcelain 2>/dev/null | wc -l | tr -d ' ') dirty-files"
  for d in "$ROOT"/*/; do
    [ -d "$d/.git" ] || continue
    printf '%s %s %s\n' "$(basename "$d")" "$(git -C "$d" rev-parse HEAD 2>/dev/null)" \
      "$(git -C "$d" status --porcelain 2>/dev/null | wc -l | tr -d ' ') dirty-files"
  done
} > "$OUT_DIR/commits.txt"
START_HEAD="$(git -C "$SRC" rev-parse HEAD 2>/dev/null)"

# 2. Run the capture command.
(cd "$SRC" && CAPTURE_OUT="$OUT_DIR/out" AUDIT_SRC="$SRC" AUDIT_ROOT="$ROOT" bash -c "$CAPTURE_CMD") \
  > "$OUT_DIR/capture.log" 2>&1
echo $? > "$OUT_DIR/exit_code"

# 3. Quiescence wait. Work the system finishes asynchronously after the suite
# returns (a lock released after the HTTP response, a queue draining) can make
# two captures of identical code disagree. --settle-cmd must exit 0 only when
# nothing is in flight; one zero reading is not enough (new work can start and
# finish after it), so require several consecutive ones.
if [ -n "$SETTLE_CMD" ]; then
  QUIET=0; CONSEC_NEEDED=4; consec=0
  for _ in $(seq 1 40); do
    if (cd "$SRC" && AUDIT_SRC="$SRC" AUDIT_ROOT="$ROOT" bash -c "$SETTLE_CMD") >/dev/null 2>>"$OUT_DIR/settle_errors.log"; then
      consec=$((consec+1)); [ "$consec" -ge "$CONSEC_NEEDED" ] && { QUIET=1; break; }
    else
      consec=0
    fi
    sleep 0.5
  done
  if [ "$QUIET" = 0 ]; then
    echo "capture: $OUT_DIR — WARNING: --settle-cmd never succeeded ${CONSEC_NEEDED} times in a row within 20s; outputs may race late async work" >&2
  fi
fi

# 4. HEAD-drift guard.
END_HEAD="$(git -C "$SRC" rev-parse HEAD 2>/dev/null)"
echo "$START_HEAD" > "$OUT_DIR/head_start.txt"
echo "$END_HEAD" > "$OUT_DIR/head_end.txt"
if [ "$START_HEAD" != "$END_HEAD" ]; then
  echo "capture: $OUT_DIR — ABORT: HEAD of $SRC moved during capture ($START_HEAD -> $END_HEAD); capture is contaminated, discard it" >&2
  exit 1
fi

n=$(find "$OUT_DIR/out" -type f | wc -l | tr -d ' ')
if [ "$n" = 0 ]; then
  echo "capture: $OUT_DIR — WARNING: the capture command wrote nothing into \$CAPTURE_OUT; only its exit code will be compared" >&2
fi
echo "capture: $OUT_DIR — capture exit $(cat "$OUT_DIR/exit_code"), $n output file(s), $(basename "$SRC") @ ${END_HEAD:0:12}"

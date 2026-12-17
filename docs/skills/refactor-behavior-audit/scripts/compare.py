#!/usr/bin/env python3
"""Compare two refactor-behavior-audit captures.

Usage: compare.py A_DIR B_DIR [--volatile-key K]... [--drop-key K]... [--pair-key K]...

Compares the capture command's exit code and every file it wrote into out/.
Both sides are normalized first: every volatile value (ids, uuids, timestamps,
URLs, durations, and any key passed with --volatile-key) is replaced by a
placeholder, and keys passed with --drop-key are removed. Files are paired by
their path with volatile parts (uuids, long numbers, timestamps) normalized,
so file names that embed ids still pair up. When several files share one
normalized path, a JSON object's --pair-key fields (if given) are added to the
key, and the rest are compared as a sorted list, so run order between two
captures does not matter.

Exit 0 and no output: clean. Exit 1: a unified diff per difference. Exit 2: usage.
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from pathlib import Path

TEXT_RULES = [
    (re.compile(r"https?://\S+"), "<URL>"),
    (re.compile(r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b", re.I), "<UUID>"),
    (re.compile(r"\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?"), "<TIMESTAMP>"),
    (re.compile(r"\b\d+(\.\d+)?\s?(ms|s|sec|seconds)\b"), "<DURATION>"),
    (re.compile(r"\b\d{6,}\b"), "<ID>"),
]

VOLATILE_KEYS = {
    "id", "uid", "uuid", "created_at", "updated_at", "createdAt", "updatedAt",
    "started_at", "ended_at", "completed_at", "deleted_at", "start_time", "end_time",
    "timestamp", "date", "time", "duration", "duration_ms", "elapsed", "time_taken",
    "url", "file_url", "path", "token", "request_id", "requestId", "job_id", "trace_id",
    "pid", "port", "host", "hostname",
}

META_FILES = {"commits.txt", "head_start.txt", "head_end.txt", "capture.log", "settle_errors.log"}


def normalize_text(text: str) -> str:
    for pattern, repl in TEXT_RULES:
        text = pattern.sub(repl, text)
    return text


def normalize(node, volatile: set[str], drop: set[str]):
    if isinstance(node, dict):
        out = {}
        for k, v in sorted(node.items()):
            if k in drop:
                continue
            if k in volatile:
                out[k] = "<volatile>" if v not in (None, "", [], {}) else v
            else:
                out[k] = normalize(v, volatile, drop)
        return out
    if isinstance(node, list):
        return [normalize(v, volatile, drop) for v in node]
    if isinstance(node, str):
        return normalize_text(node)
    return node


def load_file(p: Path, volatile: set[str], drop: set[str]):
    raw = p.read_text(encoding="utf-8", errors="replace")
    if p.suffix.lower() == ".json":
        try:
            return normalize(json.loads(raw), volatile, drop)
        except json.JSONDecodeError:
            return {"<unparseable json>": normalize_text(raw).splitlines()}
    if p.suffix.lower() == ".jsonl":
        rows = []
        for line in raw.splitlines():
            if line.strip():
                try:
                    rows.append(normalize(json.loads(line), volatile, drop))
                except json.JSONDecodeError:
                    rows.append(normalize_text(line))
        return rows
    return normalize_text(raw).splitlines()


def load_capture(d: Path, volatile: set[str], drop: set[str], pair_keys: list[str]) -> dict[str, list]:
    if not (d / "exit_code").exists():
        sys.exit(f"compare: {d} is not a capture (no exit_code file)")
    cap: dict[str, list] = {"exit_code": [(d / "exit_code").read_text().strip()]}
    out = d / "out"
    if out.is_dir():
        for p in sorted(out.rglob("*")):
            if not p.is_file() or p.name in META_FILES:
                continue
            content = load_file(p, volatile, drop)
            key = "file:" + normalize_text(p.relative_to(out).as_posix())
            if pair_keys and isinstance(content, dict):
                key += "|" + "|".join(f"{k}={content.get(k, '?')}" for k in pair_keys)
            cap.setdefault(key, []).append(content)
    for k, v in cap.items():
        cap[k] = sorted(v, key=lambda e: json.dumps(e, sort_keys=True))
    return cap


def main() -> int:
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("a_dir"); ap.add_argument("b_dir")
    ap.add_argument("--volatile-key", action="append", default=[])
    ap.add_argument("--drop-key", action="append", default=[])
    ap.add_argument("--pair-key", action="append", default=[])
    try:
        args = ap.parse_args()
    except SystemExit:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    volatile = VOLATILE_KEYS | set(args.volatile_key)
    drop = set(args.drop_key)
    a_dir, b_dir = Path(args.a_dir), Path(args.b_dir)
    a = load_capture(a_dir, volatile, drop, args.pair_key)
    b = load_capture(b_dir, volatile, drop, args.pair_key)

    dirty = False
    for key in sorted(set(a) | set(b)):
        if key not in a or key not in b:
            print(f"== {key}: present only in {'A' if key in a else 'B'} ({a_dir if key in a else b_dir})")
            dirty = True
            continue
        ja = json.dumps(a[key], indent=1, sort_keys=True).splitlines()
        jb = json.dumps(b[key], indent=1, sort_keys=True).splitlines()
        if ja == jb:
            continue
        dirty = True
        print(f"== {key} differs:")
        for line in difflib.unified_diff(ja, jb, fromfile=f"A/{key}", tofile=f"B/{key}", lineterm="", n=2):
            print(line)
    return 1 if dirty else 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Fetch Linear tickets for named people, for the pr-task-summary skill.

Deterministic data work only — this script talks to the Linear GraphQL API
(read-only, zero mutations) and prints a JSON structure the agent merges into
the report. Prose (summaries, action lines) and the git merge check stay in the
agent, per pr-task-summary/SKILL.md.

Stdlib only: python3, no requests, no jq.

Usage:
    python3 linear_fetch.py --names "Harsh, Priya, Arjun"
    python3 linear_fetch.py --names "Harsh" --out /tmp/linear.json
    echo "Harsh, Priya" | python3 linear_fetch.py

Key resolution order:
    1. --key
    2. env LINEAR_API_KEY
    3. .env (searched in cwd and parents, then script dir and parents)
"""

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

ENDPOINT = "https://api.linear.app/graphql"
DEFAULT_STATES = ["Backlog", "Todo", "In Progress", "Code Review"]
PAGE_SIZE = 50
MAX_PAGES = 200  # safety ceiling; 200 * 50 = 10k issues per person

# github.com/<owner>/<repo>/pull/<n> — the only thing ever extracted from
# comments/descriptions/attachments. Everything else is ignored on purpose.
PR_RE = re.compile(
    r"https?://(?:www\.)?github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)/pull/(\d+)",
    re.IGNORECASE,
)


# --------------------------------------------------------------------------- #
# Key loading
# --------------------------------------------------------------------------- #
def load_key(explicit):
    if explicit:
        return explicit.strip()
    env = os.environ.get("LINEAR_API_KEY", "").strip()
    if env:
        return env
    for env_file in find_env_files():
        try:
            with open(env_file, "r", encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    k, _, v = line.partition("=")
                    if k.strip() == "LINEAR_API_KEY":
                        return v.strip().strip('"').strip("'")
        except OSError:
            continue
    return ""


def find_env_files():
    """.env files, nearest first: cwd -> parents, then script dir -> parents."""
    dirs = []
    p = os.getcwd()
    while True:
        dirs.append(p)
        parent = os.path.dirname(p)
        if parent == p:
            break
        p = parent
    script_dir = os.path.dirname(os.path.abspath(__file__))
    p = script_dir
    while True:
        if p not in dirs:
            dirs.append(p)
        parent = os.path.dirname(p)
        if parent == p:
            break
        p = parent
    return [os.path.join(d, ".env") for d in dirs]


# --------------------------------------------------------------------------- #
# GraphQL transport
# --------------------------------------------------------------------------- #
def gql(query, variables=None, timeout=60, retries=4):
    payload = {"query": query}
    if variables is not None:
        payload["variables"] = variables
    data = json.dumps(payload).encode("utf-8")

    for attempt in range(retries):
        req = urllib.request.Request(
            ENDPOINT,
            data=data,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": KEY,
                "Accept": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = resp.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code in (429,) and attempt < retries - 1:
                time.sleep(backoff(attempt, e.headers))
                continue
            sys.stderr.write(f"Linear HTTP {e.code}: {e.read().decode('utf-8', 'replace')[:500]}\n")
            sys.exit(1)
        except urllib.error.URLError as e:
            if attempt < retries - 1:
                time.sleep(backoff(attempt))
                continue
            sys.stderr.write(f"Linear network error: {e}\n")
            sys.exit(1)

        result = json.loads(body)
        if "errors" in result:
            if is_rate_limited(result["errors"]) and attempt < retries - 1:
                time.sleep(backoff(attempt))
                continue
            sys.stderr.write("Linear GraphQL errors:\n")
            for err in result["errors"]:
                sys.stderr.write(f"  {err.get('message', '?')}\n")
            sys.exit(1)
        return result.get("data")

    sys.stderr.write("Linear request failed after retries.\n")
    sys.exit(1)


def backoff(attempt, headers=None):
    if headers:
        retry_after = headers.get("Retry-After")
        if retry_after:
            try:
                return float(retry_after)
            except ValueError:
                pass
    return min(2 ** (attempt + 1), 30)


def is_rate_limited(errors):
    for e in errors:
        ext = e.get("extensions", {}) or {}
        code = (ext.get("code") or "").upper()
        msg = (e.get("message") or "").upper()
        if "RATELIMIT" in code or "RATE LIMIT" in msg:
            return True
    return False


def paginate(query, variables, field):
    """Run a cursor-paginated query, returning all nodes under data[field]."""
    out = []
    after = None
    for _ in range(MAX_PAGES):
        v = dict(variables or {})
        v["after"] = after
        data = gql(query, v)
        page = data[field]
        nodes = page.get("nodes") or []
        out.extend(nodes)
        info = page.get("pageInfo") or {}
        if not info.get("hasNextPage"):
            break
        after = info.get("endCursor")
        if not after:
            break
    return out


# --------------------------------------------------------------------------- #
# User / state resolution
# --------------------------------------------------------------------------- #
def fetch_users():
    q = """
    query($after: String) {
      users(first: 100, after: $after) {
        nodes { id name displayName email }
        pageInfo { hasNextPage endCursor }
      }
    }
    """
    return paginate(q, None, "users")


def match_user(requested, users):
    r = requested.strip()
    if not r:
        return None, None
    rl = r.lower()

    def keys(u):
        return [u.get("name", ""), u.get("displayName", ""), u.get("email", "")]

    # 1. exact, case-insensitive, on any field
    exact = [u for u in users if any(k.strip().lower() == rl for k in keys(u) if k)]
    if len(exact) == 1:
        return exact[0], None

    # 2. unique substring match (either direction) on name/displayName
    subs = []
    for u in users:
        fields = [u.get("name", ""), u.get("displayName", "")]
        if any(rl in k.strip().lower() or k.strip().lower() in rl for k in fields if k):
            subs.append(u)
    subs = _dedup_users(subs)
    if len(subs) == 1:
        return subs[0], None
    if len(subs) > 1:
        return None, f"ambiguous match for '{requested}': " + ", ".join(
            u.get("name") for u in subs
        )

    return None, f"no Linear user matched for '{requested}'"


def _dedup_users(users):
    seen, out = set(), []
    for u in users:
        if u.get("id") not in seen:
            seen.add(u["id"])
            out.append(u)
    return out


def fetch_teams():
    q = """
    query {
      teams {
        nodes {
          id name key
          states { nodes { id name type } }
        }
      }
    }
    """
    data = gql(q)
    return (data.get("teams") or {}).get("nodes") or []


def classify_state(name, typ):
    """Map a Linear workflow state to one of the 4 report columns, or None."""
    n = (name or "").strip().lower()
    t = (typ or "").strip().lower()
    if "backlog" in n or t == "backlog":
        return "backlog"
    if "todo" in n or "to do" in n or t == "unstarted":
        return "todo"
    if "review" in n:
        return "code_review"
    if "progress" in n or "doing" in n or "active" in n:
        return "in_progress"
    return None


def resolve_states(teams):
    """Return {bucket: [state names]} and a list of skipped states."""
    found = {"backlog": [], "todo": [], "in_progress": [], "code_review": []}
    skipped = []
    # Only warn about states that could plausibly be one of the 4 columns
    # (started/unstarted/backlog) but didn't match by name — not completed/
    # canceled/duplicate, which are expected to be outside the target columns.
    interesting_types = {"started", "unstarted", "backlog", "triage"}
    for team in teams:
        for st in (team.get("states") or {}).get("nodes") or []:
            bucket = classify_state(st.get("name"), st.get("type"))
            if bucket and st.get("name") not in found[bucket]:
                found[bucket].append(st["name"])
            elif not bucket and (st.get("type") or "").lower() in interesting_types:
                skipped.append(f"{team.get('key')}:{st.get('name')}")
    return found, skipped


# --------------------------------------------------------------------------- #
# Issue fetching
# --------------------------------------------------------------------------- #
ISSUES_QUERY = """
query($filter: IssueFilter, $after: String) {
  issues(first: 50, after: $after, filter: $filter) {
    nodes {
      id identifier title description url createdAt
      state { name type }
      team { key name }
      assignee { name email }
      attachments { nodes { url title } }
      comments { nodes { body } }
      relations { nodes { type relatedIssue { identifier title url } } }
    }
    pageInfo { hasNextPage endCursor }
  }
}
"""


def fetch_issues(user_id, state_names):
    variables = {
        "filter": {
            "assignee": {"id": {"eq": user_id}},
            "state": {"name": {"in": state_names}},
        }
    }
    return paginate(ISSUES_QUERY, variables, "issues")


def extract_prs(issue):
    """Pull GitHub PR links from description + comments + attachments only."""
    haystacks = []
    desc = issue.get("description")
    if desc:
        haystacks.append(desc)
    for c in (issue.get("comments") or {}).get("nodes") or []:
        body = c.get("body")
        if body:
            haystacks.append(body)
    for a in (issue.get("attachments") or {}).get("nodes") or []:
        url = a.get("url")
        if url:
            haystacks.append(url)

    prs, seen = [], set()
    for text in haystacks:
        for m in PR_RE.finditer(text):
            owner, repo, num = m.group(1), m.group(2), m.group(3)
            url = f"https://github.com/{owner}/{repo}/pull/{num}"
            if url in seen:
                continue
            seen.add(url)
            prs.append({"label": f"{owner}/{repo} #{num}", "url": url})
    return prs


def slugify(identifier):
    return re.sub(r"[^a-z0-9]+", "-", (identifier or "").lower()).strip("-")


def bucket_to_status_type(bucket):
    return {"backlog": "todo", "todo": "todo", "in_progress": "in_progress", "code_review": "review"}[bucket]


def build_tasks(issues):
    tasks = []
    for issue in issues:
        state_name = (issue.get("state") or {}).get("name") or ""
        state_type = (issue.get("state") or {}).get("type") or ""
        bucket = classify_state(state_name, state_type) or "in_progress"
        prs = extract_prs(issue)

        status = state_name or "Unknown"
        action = ""
        if bucket == "code_review":
            action = "PR raised" if prs else "PR link missing on Linear"

        relations = []
        for r in (issue.get("relations") or {}).get("nodes") or []:
            rel = r.get("relatedIssue")
            relations.append(
                {
                    "type": r.get("type"),
                    "identifier": rel.get("identifier") if rel else None,
                    "title": rel.get("title") if rel else None,
                }
            )

        tasks.append(
            {
                "id": slugify(issue.get("identifier")) or slugify(issue.get("id")),
                "identifier": issue.get("identifier"),
                "title": issue.get("title"),
                "description": issue.get("description") or "",
                "url": issue.get("url"),
                "createdAt": issue.get("createdAt"),
                "state_name": status,
                "state_type": state_type,
                "team_key": (issue.get("team") or {}).get("key"),
                "bucket": bucket,
                "status_type": bucket_to_status_type(bucket),
                "status": status,
                "action": action,
                "prs": prs,
                "relations": relations,
                "assignee": (issue.get("assignee") or {}) or None,
                "source": "linear",
            }
        )
    return tasks


# --------------------------------------------------------------------------- #
# Main
# --------------------------------------------------------------------------- #
def main():
    global KEY, ENDPOINT
    ap = argparse.ArgumentParser(description="Fetch Linear tickets for named people.")
    ap.add_argument("--names", help="comma-separated names; if omitted, read from stdin")
    ap.add_argument("--states", default=",".join(DEFAULT_STATES),
                    help="comma-separated target columns (default: Backlog,Todo,In Progress,Code Review)")
    ap.add_argument("--key", help="Linear API key (else LINEAR_API_KEY env var, else .env)")
    ap.add_argument("--out", help="write JSON to this path instead of stdout")
    ap.add_argument("--endpoint", default=ENDPOINT, help="GraphQL endpoint (testing)")
    args = ap.parse_args()

    ENDPOINT = args.endpoint

    KEY = load_key(args.key)
    if not KEY:
        sys.stderr.write("No LINEAR_API_KEY found (use --key, env var, or .env).\n")
        sys.exit(1)

    names = []
    if args.names:
        names = [n for n in args.names.split(",") if n.strip()]
    else:
        raw = sys.stdin.read()
        names = [n.strip() for n in re.split(r"[,\n]", raw) if n.strip()]
    if not names:
        sys.stderr.write("No names given.\n")
        sys.exit(1)

    # Op A: viewer + users
    users = fetch_users()

    # Op B: teams + states
    teams = fetch_teams()
    state_map, skipped = resolve_states(teams)
    all_state_names = []
    for names_list in state_map.values():
        for n in names_list:
            if n not in all_state_names:
                all_state_names.append(n)

    warnings = []
    for s in skipped:
        warnings.append(f"state not mapped to a column (skipped): {s}")
    if not all_state_names:
        warnings.append("no states matched the target columns; nothing to fetch")

    # Op C: issues per matched user
    people = []
    for name in names:
        user, warn = match_user(name, users)
        if warn:
            warnings.append(warn)
            continue
        if not all_state_names:
            warnings.append(f"skipped {name}: no target states resolved")
            continue
        issues = fetch_issues(user["id"], all_state_names)
        tasks = build_tasks(issues)
        people.append(
            {
                "requested_name": name,
                "matched_user": {
                    "id": user.get("id"),
                    "name": user.get("name"),
                    "displayName": user.get("displayName"),
                    "email": user.get("email"),
                },
                "tickets": tasks,
            }
        )

    result = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "source": "linear",
        "people": people,
        "state_resolution": state_map,
        "warnings": warnings,
    }

    out = json.dumps(result, indent=2)
    if args.out:
        with open(args.out, "w", encoding="utf-8") as fh:
            fh.write(out + "\n")
        sys.stderr.write(f"wrote {args.out}\n")
    else:
        print(out)


if __name__ == "__main__":
    main()

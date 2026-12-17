#!/usr/bin/env python3
"""Build a Read-the-Docs-style multi-page doc site from DOCS_SHELL.html.

Reads a folder of page-source fragment files, each with a small header
comment giving the page's title, nav order and parent section:

    <!--
    title: Installing the SDK
    order: 10
    section: Getting started
    -->
    <!-- CONTENT -->
    <h1 class="page-title">Installing the SDK</h1>
    <div class="content">
      ...
    </div>

`section` groups pages into the sidebar's expandable tree; pages with the
same `section` are listed together, in ascending `order`. `order` also
sets the site-wide prev/next sequence across all sections. `title` is
used for the sidebar link, the breadcrumb and the <title> tag.

Usage:
    python3 build_docs.py <site_title> <source_dir> <output_dir>

Stdlib only. One line per run, printed at the end.
"""
import glob
import html
import os
import re
import sys

HEADER_RE = re.compile(r"^\s*<!--(.*?)-->", re.S)
FIELD_RE = re.compile(r"^\s*(title|order|section)\s*:\s*(.+?)\s*$", re.M)
LISTING_RE = re.compile(r"<!--\s*LISTING:\s*(\S+)\s*-->")
SECTION_RE = re.compile(r"<!--\s*SECTION:\s*(\S+)\s*\|\s*(.+?)\s*-->")
REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))


def _read_repo_file(rel_path):
    abs_path = os.path.join(REPO_ROOT, rel_path)
    with open(abs_path, encoding="utf-8") as f:
        text = f.read()
    lines = text.split("\n")
    if lines and lines[-1] == "":
        lines = lines[:-1]
    return text, lines


def render_listing(rel_path):
    """Render a repo file as a line-numbered, anchored source listing.

    Driven by a `<!-- LISTING: path/relative/to/repo -->` directive in a
    page source, so the listing is generated from the real file at build
    time and can never drift from it.
    """
    text, lines = _read_repo_file(rel_path)
    in_doc_block = False
    rows = []
    for i, line in enumerate(lines, start=1):
        esc = html.escape(line)
        stripped = line.strip()
        cls = ""
        if stripped in ("-------BEGIN_DOCUMENTATION-------", "-------END_DOCUMENTATION-------"):
            cls = "listing-marker"
            in_doc_block = stripped == "-------BEGIN_DOCUMENTATION-------"
        elif in_doc_block:
            cls = "listing-doc"
        elif stripped.startswith("```"):
            cls = "listing-fence"
        elif stripped.startswith("#"):
            cls = "listing-heading"
        elif stripped.startswith("|"):
            cls = "listing-table"
        row_cls = f"specrow-line{' ' + cls if cls else ''}"
        rows.append(
            f'<div class="{row_cls}" id="L{i}"><span class="lineno">{i}</span>'
            f'<span class="linetext">{esc}</span></div>'
        )
    basename = os.path.basename(rel_path)
    uid = re.sub(r"[^a-zA-Z0-9]+", "-", rel_path).strip("-")
    raw_id = f"raw-{uid}"
    return (
        '<div class="listing">'
        f'<div class="listing-head"><span class="listing-path">{html.escape(rel_path)}</span>'
        '<span class="listing-actions">'
        f'<button type="button" class="listing-btn" data-copy="{raw_id}">Copy</button>'
        f'<button type="button" class="listing-btn" data-download="{raw_id}" '
        f'data-filename="{html.escape(basename)}">Download</button>'
        '</span></div>'
        f'<div class="listing-box">{"".join(rows)}</div>'
        f'<script type="text/plain" id="{raw_id}">{html.escape(text)}</script>'
        '</div>'
    )


def compute_section_range(rel_path, heading):
    """Find the 1-based line range a `## <heading>` section spans in a repo file."""
    _, lines = _read_repo_file(rel_path)
    target = heading.strip()
    target_level = len(target) - len(target.lstrip("#"))
    start = None
    for i, line in enumerate(lines, start=1):
        if line.strip() == target:
            start = i
            break
    if start is None:
        raise ValueError(f"SECTION heading {heading!r} not found in {rel_path}")
    end = len(lines)
    for i in range(start + 1, len(lines) + 1):
        stripped = lines[i - 1].strip()
        if stripped.startswith("#"):
            lvl = len(stripped) - len(stripped.lstrip("#"))
            if lvl <= target_level:
                end = i - 1
                break
    return start, end


def render_section_link(rel_path, heading):
    start, end = compute_section_range(rel_path, heading)
    return f'<a href="#L{start}">lines {start}–{end}</a>'


def parse_page(path):
    text = open(path, encoding="utf-8").read()
    m = HEADER_RE.match(text)
    if not m:
        raise ValueError(f"{path}: missing header comment with title/order/section")
    fields = dict(FIELD_RE.findall(m.group(1)))
    for key in ("title", "order", "section"):
        if key not in fields:
            raise ValueError(f"{path}: header comment missing '{key}:'")
    body = text[m.end():].strip()
    slug = os.path.splitext(os.path.basename(path))[0] + ".html"
    return {
        "path": path,
        "slug": slug,
        "title": fields["title"],
        "order": int(fields["order"]),
        "section": fields["section"],
        "body": body,
    }


def build_nav(pages, current_slug):
    sections = {}
    order_seen = []
    for p in pages:
        if p["section"] not in sections:
            sections[p["section"]] = []
            order_seen.append(p["section"])
        sections[p["section"]].append(p)
    for s in sections.values():
        s.sort(key=lambda p: p["order"])

    out = []
    for sec in order_seen:
        pages_in_sec = sections[sec]
        is_open = any(p["slug"] == current_slug for p in pages_in_sec)
        out.append(f'      <div class="section{" open" if is_open else ""}">')
        out.append(f'        <p class="section-label">{html.escape(sec)}</p>')
        out.append('        <ul class="pages">')
        for p in pages_in_sec:
            cur = ' class="current"' if p["slug"] == current_slug else ""
            out.append(f'          <li><a href="{p["slug"]}"{cur}>{html.escape(p["title"])}</a></li>')
        out.append("        </ul>")
        out.append("      </div>")
    return "\n".join(out)


def build_breadcrumb(page, site_title):
    parts = [f'<a href="index.html">{html.escape(site_title)}</a>',
              '<span class="sep">/</span>',
              f'<span>{html.escape(page["section"])}</span>',
              '<span class="sep">/</span>',
              f'<span class="current">{html.escape(page["title"])}</span>']
    return f'<p class="breadcrumb">{" ".join(parts)}</p>'


def build_pagenav(pages, i):
    prev_p = pages[i - 1] if i > 0 else None
    next_p = pages[i + 1] if i < len(pages) - 1 else None
    left = (f'<a class="prev" href="{prev_p["slug"]}"><span class="dir">Previous</span>'
            f'{html.escape(prev_p["title"])}</a>') if prev_p else '<span class="spacer"></span>'
    right = (f'<a class="next" href="{next_p["slug"]}"><span class="dir">Next</span>'
             f'{html.escape(next_p["title"])}</a>') if next_p else '<span class="spacer"></span>'
    return f'<div class="pagenav">{left}{right}</div>'


def main():
    if len(sys.argv) != 4:
        print("usage: build_docs.py <site_title> <source_dir> <output_dir>")
        sys.exit(1)
    site_title, src_dir, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]

    script_dir = os.path.dirname(os.path.abspath(__file__))
    shell_path = os.path.join(script_dir, "DOCS_SHELL.html")
    shell = open(shell_path, encoding="utf-8").read()

    sources = sorted(glob.glob(os.path.join(src_dir, "*.html")))
    if not sources:
        print(f"build_docs: no .html sources found in {src_dir}")
        sys.exit(1)

    pages = [parse_page(p) for p in sources]
    pages.sort(key=lambda p: p["order"])

    os.makedirs(out_dir, exist_ok=True)
    for i, page in enumerate(pages):
        nav = build_nav(pages, page["slug"])
        crumb = build_breadcrumb(page, site_title)
        pagenav = build_pagenav(pages, i)
        content = f'{crumb}\n{page["body"]}\n{pagenav}'
        content = LISTING_RE.sub(lambda m: render_listing(m.group(1)), content)
        content = SECTION_RE.sub(lambda m: render_section_link(m.group(1), m.group(2)), content)

        out = shell.replace("<!-- NAV -->", nav)
        out = out.replace("<!-- CONTENT -->", content)
        out = out.replace("SITE-TITLE", html.escape(site_title))
        out = out.replace("<title>Docs</title>", f"<title>{html.escape(page['title'])} — {html.escape(site_title)}</title>")
        out = out.replace("HOW-THIS-WAS-MADE", "")

        with open(os.path.join(out_dir, page["slug"]), "w", encoding="utf-8") as f:
            f.write(out)

    print(f"build_docs: wrote {len(pages)} page(s) to {out_dir}")


if __name__ == "__main__":
    main()

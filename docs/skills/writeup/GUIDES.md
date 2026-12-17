# Multi-page guides

A guide that needs several pages (a nav tree, prev/next) uses `DOCS_SHELL.html` and
`build_docs.py` instead of `SHELL.html`. Each page source is an HTML fragment with a header
comment, then the marker, then the body:

```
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
```

`section` groups pages in the sidebar, and `order` sets both their place in it and the site-wide
prev/next sequence. Inside `.content`, `h2`/`h3` build the on-this-page list, and
`div.admon note/tip/warning` makes a labelled aside. `<!-- LISTING: path/from/repo/root -->`
renders a real repo file as a line-numbered listing at build time, and
`<!-- SECTION: path | ## Heading -->` links to that heading's lines, so neither can drift.

```
python3 <skills-dir>/writeup/build_docs.py "Site Title" path/to/sources path/to/output
```

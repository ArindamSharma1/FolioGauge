# PR / Task Summary — Reference

Everything needed to build the report's interactive content — CSS, markup, JS — as verbatim code
fences. Copy the fences below character-for-character into the page: the `:root` block and the CSS fragment form its `<style>`, the markup+JS fragment goes in the body. Do not paraphrase, shorten, or regenerate this from memory: copying it
exactly is what keeps the report's UI identical every time the skill runs. Only the JSON inside
`#pr-summary-data` changes per run.

This file has no `.html` extension and produces no page on its own — it only supplies the two
fragments `SKILL.md` step 9 assembles into the page.

## CSS fragment

Put this fragment in the page's one `<style>`. Its `:root` block defines every token the rules
use, with the values from "How it looks" in `../writeup/SKILL.md`, plus two more status
pairs (`--wip`, `--todo`) because six status buckets need six colors.

```css
:root{
  --bg:#fff; --bg-elevated:#fff;
  --ink:#1c1c1c; --ink-2:#3d3d3b; --ink-3:#6b6b68; --mono-ink:#6b6b68;
  --line:#e6e6e3; --line-strong:#cfcfca;
  --blue:#2563eb; --blue-light:#eff6ff; --blue-dark:#1e40af;
  --low:#15803d; --low-soft:#f0fdf4;
  --mid:#b45309; --mid-soft:#fffbeb;
  --high:#b91c1c; --high-soft:#fef2f2;
  --wip:#6d28d9; --wip-soft:#f5f3ff;
  --todo:#57534e; --todo-soft:#f5f5f4;
  --mono:ui-monospace,SFMono-Regular,Menlo,monospace;
  --sans:system-ui,-apple-system,"Segoe UI",sans-serif;
}
body{ margin:0; background:var(--bg); color:var(--ink); font:17px/1.7 var(--sans); }
main{ max-width:46rem; margin:0 auto; padding:2rem 1rem; }

/* ---- header meta chips ---- */
.headmeta .chip b{ color:var(--ink); font-weight:700; }

/* ---- controls / filters (sticky) ---- */
.pr-controls{
  position:sticky; top:0; z-index:20; display:flex; flex-wrap:wrap; gap:1.1rem;
  align-items:flex-end; padding:.85rem 1.1rem; margin:1.4rem 0 .6rem;
  background:rgba(255,255,255,.92); backdrop-filter:blur(6px);
  border:1px solid var(--line); border-radius:0;
}
.pr-control-group{ display:flex; flex-direction:column; gap:.4rem; }
.pr-control-label{
  font-family:var(--mono); font-size:.64rem; letter-spacing:.08em; text-transform:uppercase;
  color:var(--mono-ink);
}
.pr-chip-row{ display:flex; flex-wrap:wrap; gap:.4rem; }
.pr-chip{
  font-family:var(--mono); font-size:.7rem; color:var(--ink-2); background:var(--bg);
  border:1px solid var(--line-strong); border-radius:100px; padding:.3rem .7rem;
  cursor:pointer; white-space:nowrap;
}
.pr-chip .chip-count{ color:var(--ink-3); }
.pr-chip:hover{ border-color:var(--blue); color:var(--ink); }
.pr-chip.active{ color:#fff; background:var(--blue); border-color:var(--blue-dark); font-weight:600; }
.pr-chip.active .chip-count{ color:rgba(255,255,255,.8); }
.pr-chip.active[data-value="review"]{ background:var(--blue); border-color:var(--blue-dark); }
.pr-chip.active[data-value="blocked"]{ background:var(--low); border-color:var(--low); }
.pr-chip.active[data-value="waiting"]{ background:var(--mid); border-color:var(--mid); }
.pr-chip.active[data-value="in_progress"]{ background:var(--wip); border-color:var(--wip); }
.pr-chip.active[data-value="todo"]{ background:var(--todo); border-color:var(--todo); }
.pr-chip.active[data-value="merged"]{ background:var(--high); border-color:var(--high); }
.pr-chip.active[data-value="conflict"]{ background:var(--low); border-color:var(--low); }
.pr-view-toggle{ margin-left:auto; }
#clear-filters{
  display:none; font-family:var(--mono); font-size:.7rem; color:var(--ink-2); background:var(--bg);
  border:1px dashed var(--line-strong); border-radius:100px; padding:.3rem .7rem; cursor:pointer;
  align-self:flex-end;
}
#clear-filters.visible{ display:inline-block; }
#clear-filters:hover{ color:var(--ink); border-color:var(--ink-3); }

#download-html{
  display:none; align-self:flex-end; font:600 .72rem var(--mono); letter-spacing:.02em;
  color:#fff; background:var(--mid); border:1px solid var(--mid); padding:.45rem .9rem;
  cursor:pointer;
}
#download-html.visible{ display:inline-block; }
#download-html:hover{ background:var(--blue-dark); border-color:var(--blue-dark); }

#result-count{ font-family:var(--mono); font-size:.72rem; color:var(--ink-3); margin:0 0 1.2rem 2px; }
.empty-state{
  padding:2.2rem 1rem; text-align:center; color:var(--ink-3); font-family:var(--mono);
  font-size:.78rem; border:1px dashed var(--line-strong); margin-bottom:2.4rem;
}

/* ---- linear (default) layout ---- */
.person-section{ display:flex; gap:1.2rem; margin-bottom:2.6rem; }
.pr-rail{ flex:none; width:1.2rem; position:relative; display:flex; justify-content:center; }
.pr-rail::before{ content:""; position:absolute; top:.5rem; bottom:0; width:1px; background:var(--line); }
.pr-rail .node{
  position:relative; z-index:1; width:.6rem; height:.6rem; border-radius:50%;
  background:var(--blue); margin-top:.2rem; box-shadow:0 0 0 4px var(--bg);
}
.person-body{ flex:1; min-width:0; }

/* ---- board (side-by-side) layout ---- */
body.mode-board .sections{ display:flex; gap:1.2rem; align-items:flex-start; overflow-x:auto; padding-bottom:1rem; margin-bottom:2.6rem; }
body.mode-board .person-section{ flex:0 0 300px; margin-bottom:0; }
body.mode-board .pr-rail{ display:none; }
body.mode-board .person-body{ background:var(--bg-elevated); border:1px solid var(--line); padding:.9rem; }
.board-status-summary{ display:none; flex-wrap:wrap; gap:.3rem; margin-bottom:.9rem; }
body.mode-board .board-status-summary{ display:flex; }
.board-status-summary span{
  font-family:var(--mono); font-size:.62rem; padding:.15rem .45rem; border-radius:100px;
  border:1px solid var(--line); color:var(--ink-2);
}

.person-name{ font-size:1.1rem; font-weight:700; margin:0 0 .1rem; letter-spacing:-.01em; }
.person-counts{ font-family:var(--mono); font-size:.74rem; color:var(--ink-3); margin-bottom:1rem; }

/* ---- task cards ---- */
/* A 1px border in a color that matches the page's own background reads as barely-there
   once several cards stack — a border alone isn't enough separation. Two changes fix
   it: the card fill itself steps away from the page background (--bg-elevated instead
   of --bg, the same token SHELL already uses for its own raised surfaces), and the
   border doubles to 2px / 4px so each card reads as its own bounded block even at a
   glance, not just on close inspection. */
.task-card{
  background:var(--bg-elevated); border:2px solid var(--line-strong); border-left:4px solid var(--line-strong);
  padding:1.1rem 1.2rem; margin-bottom:1.1rem;
}
.task-card:last-child{ margin-bottom:0; }
.task-card[data-status="review"]{ border-left-color:var(--blue); }
.task-card[data-status="blocked"]{ border-left-color:var(--low); }
.task-card[data-status="waiting"]{ border-left-color:var(--mid); }
.task-card[data-status="in_progress"]{ border-left-color:var(--wip); }
.task-card[data-status="todo"]{ border-left-color:var(--todo); }
.task-card[data-status="merged"]{ border-left-color:var(--high); }
.task-card.has-conflict{ border-left-color:var(--low); }
body.mode-board .task-card{ background:var(--bg); }
.task-card.is-hidden{ display:none; }
.person-section.is-hidden{ display:none; }

.merged-group{ margin-top:.25rem; }
.merged-group summary{
  cursor:pointer; font-family:var(--mono); font-size:.74rem; color:var(--ink-3);
  padding:.5rem .25rem; list-style:none;
}
.merged-group summary::-webkit-details-marker{ display:none; }
.merged-group summary::before{ content:"+ "; color:var(--blue); font-weight:700; }
.merged-group[open] summary::before{ content:"– "; }
.merged-cards .task-card{ opacity:.75; }

.task-top{ display:flex; align-items:flex-start; justify-content:space-between; gap:.75rem; margin-bottom:.4rem; }
.task-title{ font-size:.92rem; font-weight:700; color:var(--ink); margin:0; }
.task-date{ font-family:var(--mono); font-size:.68rem; color:var(--ink-3); margin:.1rem 0 .6rem; }
.task-badges{ display:flex; flex-wrap:wrap; gap:.3rem; flex:none; }

.pill{
  font-family:var(--mono); font-size:.64rem; letter-spacing:.03em; text-transform:uppercase;
  padding:.18rem .55rem; border-radius:100px; white-space:nowrap; flex:none;
}
.pill.merged{ color:var(--high); background:var(--high-soft); }
.pill.review{ color:var(--blue-dark); background:var(--blue-light); }
.pill.blocked{ color:var(--low); background:var(--low-soft); }
.pill.in_progress{ color:var(--wip); background:var(--wip-soft); }
.pill.todo{ color:var(--todo); background:var(--todo-soft); }
.pill.waiting{ color:var(--mid); background:var(--mid-soft); }

/* Verified-by-git state, deliberately visually distinct from the status pill above —
   that pill reflects the provided inputs, this badge reflects what's actually true
   right now, and the two can disagree (a stale "needs review" next to "Already Merged"
   is the whole point: it tells the reader the provided status is out of date). */
.merge-state-tag{
  font-family:var(--mono); font-size:.64rem; letter-spacing:.03em; text-transform:uppercase;
  padding:.18rem .55rem; border-radius:100px; white-space:nowrap; flex:none;
  border:1px solid transparent;
}
.merge-state-tag.merged{ color:var(--high); background:var(--high-soft); border-color:var(--high); }
.merge-state-tag.conflict{ color:var(--low); background:var(--low-soft); border-color:var(--low); }

.task-summary{ font-size:.85rem; color:var(--ink-2); margin:0 0 .6rem; }

/* Status/action/marked lines are one line, always — never a wrap someone has to scan
   down through. If the text is too long for the card, it truncates with an ellipsis;
   the full text is still there in the title tooltip, so nothing is silently lost. */
.status-note, .action-line, .marked-line, .depends-line{
  font-family:var(--mono); font-size:.7rem; margin:0 0 .35rem;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;
}
.status-note{ color:var(--ink-3); }
.status-note strong{ color:var(--ink-2); font-weight:600; }

/* Action is the one line that says what to actually do next, so it gets the strongest
   visual treatment on the card: a colored left bar and a tinted background, the same
   "flag it unmissably" pattern for a callout. */
.action-line{
  color:var(--blue-dark); background:var(--blue-light); border-left:3px solid var(--blue);
  padding:.25rem .5rem; margin-bottom:.7rem;
}
.action-line strong{ color:var(--blue-dark); font-weight:700; }

.marked-line{ color:var(--mid); }
.marked-line strong{ color:var(--mid); font-weight:600; }

.depends-line{ color:var(--mid); }
.depends-line strong{ color:var(--mid); font-weight:600; }
/* The blocker has landed, so this task may be free to move — the one state on the card
   that is news rather than a restatement, so it gets the accent colour. */
.depends-line em{ font-style:normal; color:var(--blue-dark); font-weight:600; }

/* ---- status editor ---- */
.status-editor{ display:flex; align-items:center; gap:.4rem; margin:0 0 .6rem; }
.status-editor label{ font-family:var(--mono); font-size:.64rem; color:var(--ink-3); text-transform:uppercase; letter-spacing:.06em; }
.status-editor select{
  font-family:var(--mono); font-size:.72rem; color:var(--ink); background:var(--bg);
  border:1px solid var(--line-strong); padding:.25rem .5rem;
}

/* ---- dependency picker: shown only on a waiting task ---- */
.dep-picker{ margin:0 0 .6rem; }
.dep-picker > summary{
  font-family:var(--mono); font-size:.64rem; color:var(--ink-3); text-transform:uppercase;
  letter-spacing:.06em; cursor:pointer; list-style:none; padding:.2rem 0;
}
.dep-picker > summary::-webkit-details-marker{ display:none; }
.dep-picker > summary::before{ content:"+ "; color:var(--ink-3); }
.dep-picker[open] > summary::before{ content:"- "; }
.dep-body{
  border:1px solid var(--line); background:var(--bg-elevated);
  padding:.5rem .6rem; max-height:14rem; overflow-y:auto;
}
.dep-person{
  font-family:var(--mono); font-size:.62rem; color:var(--ink-3); text-transform:uppercase;
  letter-spacing:.06em; margin:.45rem 0 .25rem;
}
.dep-person:first-child{ margin-top:0; }
.dep-body label{
  display:block; font-size:.74rem; color:var(--ink-2); padding:.15rem 0; cursor:pointer;
}
.dep-body input{ margin-right:.45rem; }
.dep-empty{ font-size:.74rem; color:var(--ink-3); }

.task-links{ display:flex; flex-wrap:wrap; gap:.5rem; margin-top:.7rem; }
.task-links a{
  font-family:var(--mono); font-size:.72rem; color:var(--blue-dark); text-decoration:none;
  border:1px solid var(--line); background:var(--blue-light); padding:.25rem .6rem;
}
.task-links a:hover{ border-color:var(--blue); }
.task-links a.slack{ color:var(--wip); background:var(--wip-soft); }
.task-links a.linear{ color:var(--ink); background:var(--bg); border-style:dashed; }
.task-link-unsafe{
  font-family:var(--mono); font-size:.72rem; color:var(--ink-3); text-decoration:line-through;
  border:1px dashed var(--line-strong); padding:.25rem .6rem;
}
.shared-tag, .conflict-tag{
  font-size:.6rem; text-transform:uppercase; letter-spacing:.04em; padding:.1rem .4rem;
  margin-left:.3rem;
}
.conflict-tag{ color:var(--low); background:var(--low-soft); }

/* Source tag — marks a task that was fetched from Linear vs pasted. */
.source-tag{
  font-family:var(--mono); font-size:.6rem; letter-spacing:.04em; text-transform:uppercase;
  padding:.1rem .45rem; border-radius:100px; color:var(--ink-2);
  border:1px solid var(--line-strong); white-space:nowrap; flex:none;
}

/* ---- merge-order (separate tab, off the default report screen) ---- */
#merge-order{ display:none; }
body.mode-merge-order #merge-order{ display:block; }
body.mode-merge-order .sections,
body.mode-merge-order #result-count,
body.mode-merge-order .empty-state,
body.mode-merge-order .pr-control-group[data-filter-group],
body.mode-merge-order #clear-filters{ display:none; }
.mo-heading{ font-size:1rem; font-weight:700; margin:1.4rem 0 .4rem; }
.mo-list{ list-style:none; margin:1rem 0 2.4rem; padding:0; counter-reset:mo; }
.mo-item{
  counter-increment:mo; display:flex; gap:.9rem; align-items:flex-start;
  padding:.85rem 1rem; margin-bottom:.7rem; background:var(--bg-elevated);
  border:1px solid var(--line); border-left:4px solid var(--blue);
}
.mo-item::before{
  content:counter(mo); font-family:var(--mono); font-weight:700; color:var(--blue-dark);
  background:var(--blue-light); border-radius:50%; width:1.6rem; height:1.6rem;
  flex:none; display:flex; align-items:center; justify-content:center; font-size:.78rem;
}
.mo-main{ flex:1; min-width:0; }
.mo-title{ font-weight:700; font-size:.9rem; color:var(--ink); margin:0 0 .15rem; }
.mo-meta{ font-family:var(--mono); font-size:.7rem; color:var(--ink-3); }
.mo-reason{ font-size:.78rem; color:var(--ink-2); margin-top:.25rem; }
.mo-item.unordered{ border-left-color:var(--line-strong); opacity:.8; }
.mo-item.unordered::before{ color:var(--ink-3); background:var(--bg); border:1px solid var(--line-strong); }
.mo-item.cycle{ border-left-color:var(--low); }
.mo-item.cycle::before{ color:var(--low); background:var(--low-soft); }
.mo-note{ font-family:var(--mono); font-size:.74rem; color:var(--ink-3); margin:.6rem 0; }

@media (max-width:560px){
  .pr-rail{ width:.9rem; }
  .pr-view-toggle{ margin-left:0; }
  .pr-controls{ position:static; }
}
```

## Markup + JS fragment

Everything below goes in the page body, inside `<main>`. The `<title>` and the
`HOW-THIS-WAS-MADE` footer token are set separately per `SKILL.md` step 9 — this fragment covers
the header, controls, sections, and the two `<script>` blocks.

```html
<header class="report-head">
  <p class="kicker">Team Update</p>
  <h1 id="report-title"></h1>
  <div class="headmeta" id="meta-chips"></div>
</header>

<div class="pr-controls">
  <div class="pr-control-group">
    <span class="pr-control-label">Status</span>
    <div class="pr-chip-row" data-filter-group="status" role="group" aria-label="Filter by status">
      <button class="pr-chip active" role="checkbox" aria-checked="true" data-filter-type="status" data-value="all">All</button>
    </div>
  </div>
  <div class="pr-control-group">
    <span class="pr-control-label">Contributor</span>
    <div class="pr-chip-row" data-filter-group="person" role="group" aria-label="Filter by contributor">
      <button class="pr-chip active" role="checkbox" aria-checked="true" data-filter-type="person" data-value="all">All</button>
    </div>
  </div>
  <div class="pr-control-group pr-view-toggle">
    <div class="pr-chip-row" role="group" aria-label="Switch layout">
      <button class="pr-chip active" id="view-linear" aria-pressed="true" data-view="linear">Linear</button>
      <button class="pr-chip" id="view-board" aria-pressed="false" data-view="board">Board</button>
      <button class="pr-chip" id="view-merge-order" aria-pressed="false" data-view="merge-order">Merge Order</button>
    </div>
  </div>
  <button id="clear-filters">Clear filters</button>
  <button id="download-html" class="btn">Download updated HTML</button>
</div>

<p id="result-count" aria-live="polite"></p>
<div class="empty-state" id="empty-state" hidden>No tasks match the current filters.</div>

<div class="sections" id="sections"></div>

<div id="merge-order"></div>

<script type="application/json" id="pr-summary-data">
{
  "title": "Team PR & Task Summary",
  "generated_date": "August 4, 2026",
  "period": "Aug 4, 2026",
  "people": [
    {
      "name": "Example Contributor",
      "open_tasks": [
        {
          "title": "Sample Review Task",
          "summary": "Replace this sample JSON block with real task data before publishing the report.",
          "status": "PR raised; awaiting review",
          "status_type": "review",
          "action": "Review needed",
          "prs": [{"label": "Example #1", "url": "https://example.com/pr/1"}]
        }
      ],
      "closed_tasks": []
    }
  ]
}
</script>

<script>
(function(){
  var STATUS_LABELS = {
    review: 'Needs Review',
    in_progress: 'In Progress',
    blocked: 'Blocked',
    waiting: 'Waiting on Dependency',
    todo: 'Todo',
    merged: 'Merged'
  };
  var STATUS_PRIORITY = {blocked: 0, review: 1, waiting: 2, todo: 3, in_progress: 4, merged: 9};
  var STATUS_COUNT_LABELS = {
    review: 'awaiting review',
    blocked: 'blocked',
    waiting: 'waiting on dependency',
    todo: 'to do',
    in_progress: 'in progress',
    merged: 'merged'
  };
  var STATUS_ORDER = ['review', 'blocked', 'waiting', 'todo', 'in_progress', 'merged'];

  var reportData = null;
  var dirty = false;
  // Rebuilt fresh at the top of every renderReport() call. Tasks are identified by their
  // position here, not by title — title isn't unique (two tasks can share a name), and
  // this map lives outside the task objects so it never gets serialized into a download.
  var taskRegistry = [];
  var taskIndexMap = new Map();
  // Dependencies point across cards and have to survive a download, so they travel by
  // task id, not by the positions above — those are rebuilt every render and never
  // serialized. Older reports have no ids; assignTaskIds() gives them stable ones.
  var taskById = new Map();

  function el(id){ return document.getElementById(id); }
  function normStatus(status){ return STATUS_LABELS[status] ? status : 'in_progress'; }
  function escapeHtml(value){
    return String(value || '').replace(/[&<>"']/g, function(ch){
      return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch];
    });
  }
  function effectiveStatus(task){ return normStatus(task.status_type_override || task.status_type); }
  function taskHasConflict(task){
    return (task.needs_rebase_after || []).length > 0 || task.merge_state === 'conflicts_with_base';
  }
  // Name the real branch whenever the check resolved one (see REFERENCE.md's mechanics —
  // <base> is always known before merge_state gets set), falling back to a generic phrase
  // only for hand-written data that never went through the check. Returns raw text — the
  // caller is responsible for escaping it exactly once, since some callers (action, which
  // gets escapeHtml'd as a whole string later) need it raw, and the badge tooltip inserts
  // it straight into HTML and needs it escaped here instead.
  function branchLabel(task){
    return task.target_branch || 'the target branch';
  }

  function allTasks(person){
    return (person.open_tasks || []).concat(person.closed_tasks || []);
  }

  function sharedPrMap(people){
    var map = {};
    people.forEach(function(person){
      allTasks(person).forEach(function(task){
        (task.prs || []).forEach(function(pr){
          if(!map[pr.url]){ map[pr.url] = []; }
          map[pr.url].push(task.title);
        });
      });
    });
    return map;
  }

  function renderPill(st){
    return '<span class="pill ' + st + '">' + STATUS_LABELS[st] + '</span>';
  }

  function sourceTag(task){
    if(task.source === 'linear'){ return '<span class="source-tag" title="Fetched from Linear">Linear</span>'; }
    return '';
  }

  // escapeHtml stops a value from breaking out of an attribute; it does nothing about
  // *which* scheme the value uses. A pasted "PR link" or Slack link that's actually
  // javascript:... or data:text/html;... would still render as a clickable, escaped,
  // syntactically valid href — and it would run in the report reader's browser when
  // clicked. Only http(s) links are ever rendered as real links; anything else becomes
  // plain, inert text so nobody can accidentally embed a working exploit in a report
  // that gets shared around a team.
  function safeHref(url){
    return /^https?:\/\//i.test(url || '') ? url : null;
  }

  function renderTask(task, shared){
    var st = effectiveStatus(task);
    var title = task.title || 'Untitled Task';
    var links = (task.prs || []).map(function(pr){
      var href = safeHref(pr.url);
      var label = escapeHtml(pr.label || pr.url || 'PR');
      if(!href){ return '<span class="task-link-unsafe" title="Not an http(s) link, shown as text only">' + label + '</span>'; }
      var others = (shared[pr.url] || []).filter(function(other){ return other !== title; });
      var sharedAttr = others.length ? ' title="Also covers: ' + escapeHtml(others.join(', ')) + '"' : '';
      var sharedBadge = others.length ? ' <span class="shared-tag" aria-hidden="true">shared</span>' : '';
      var aria = escapeHtml((pr.label || 'PR') + ' pull request for ' + title);
      return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener" aria-label="' + aria + '"' + sharedAttr + '>' +
        label + sharedBadge + '</a>';
    });
    var linearHref = safeHref(task.linear_url);
    if(linearHref){
      links.unshift('<a class="linear" href="' + escapeHtml(linearHref) + '" target="_blank" rel="noopener" aria-label="Linear ticket ' + escapeHtml(task.linear_id || '') + ' for ' + escapeHtml(title) + '">' + escapeHtml(task.linear_id || 'Linear ticket') + '</a>');
    }
    var slackHref = safeHref(task.slack_thread);
    if(slackHref){
      links.push('<a class="slack" href="' + escapeHtml(slackHref) + '" target="_blank" rel="noopener" aria-label="Slack discussion thread for ' + escapeHtml(title) + '">Slack thread</a>');
    }
    (task.needs_rebase_after || []).forEach(function(c){
      var tag = c.confirmed ? 'Needs rebase after' : 'May need rebase after (unverified)';
      var filesTitle = (c.files || []).join(', ');
      links.push('<span class="conflict-tag" title="' + escapeHtml(filesTitle) + '">' + tag + ' ' + escapeHtml(c.task) + ' merges</span>');
    });

    var statusLine = task.status
      ? '<p class="status-note" title="' + escapeHtml(task.status) + '"><strong>Status:</strong> ' + escapeHtml(task.status) + '</p>' : '';
    var markedLine = task.status_type_override
      ? '<p class="marked-line"><strong>Marked:</strong> ' + STATUS_LABELS[normStatus(task.status_type_override)] + '</p>' : '';
    var deps = dependencies(task);
    var landed = deps.filter(function(dep){ return effectiveStatus(dep) === 'merged'; });
    var depsText = deps.map(function(dep){ return dep.title || 'Untitled task'; }).join(', ');
    // Naming the blocker that already merged is the whole point of the feature: that is the
    // moment a forgotten dependency stops mattering and nobody notices on their own.
    var freedNote = landed.length
      ? ' <em>&mdash; ' + escapeHtml(landed.map(function(dep){ return dep.title || 'Untitled task'; }).join(', ')) +
        (landed.length > 1 ? ' have merged' : ' has merged') + ', so this may be unblocked</em>' : '';
    // Only while the task is actually waiting. Marking it in progress leaves the mapping in
    // the data — switching back restores it — but a "Waiting on" line under an "in progress"
    // pill contradicts the card it sits on.
    var dependsLine = deps.length && st === 'waiting'
      ? '<p class="depends-line" title="' + escapeHtml(depsText) + '"><strong>Waiting on:</strong> ' +
        escapeHtml(depsText) + freedNote + '</p>' : '';
    var action = task.action || (st !== 'merged' ? task.status : '');
    if(task.merge_state === 'already_merged'){
      action = 'Already merged onto ' + branchLabel(task) + ' — update its status';
    } else if(task.merge_state === 'conflicts_with_base'){
      action = 'Conflicts with ' + branchLabel(task) + ' right now — rebase before review';
    }
    var actionLine = action && st !== 'merged'
      ? '<p class="action-line" title="' + escapeHtml(action) + '"><strong>Action:</strong> ' + escapeHtml(action) + '</p>' : '';
    var linksHtml = links.length ? '<div class="task-links">' + links.join('') + '</div>' : '';
    var dateHtml = task.opened_date ? '<p class="task-date">Opened ' + escapeHtml(task.opened_date) + '</p>' : '';

    var idx = taskIndexMap.get(task);
    var editorHtml = '';
    if(st !== 'merged' || task.status_type_override){
      editorHtml = '<div class="status-editor"><label for="st-' + idx + '">Mark as</label>' +
        '<select id="st-' + idx + '" data-idx="' + idx + '">' +
        STATUS_ORDER.map(function(key){
          return '<option value="' + key + '"' + (key === st ? ' selected' : '') + '>' + STATUS_LABELS[key] + '</option>';
        }).join('') + '</select></div>';
    }

    // The picker hangs off "waiting", which already means stuck on something upstream —
    // naming which task is the part that was missing, not a sixth status.
    var pickerHtml = st === 'waiting' ? renderDepPicker(task, idx) : '';

    var hasConflict = taskHasConflict(task);
    var mergeBadge = task.merge_state === 'already_merged'
      ? '<span class="merge-state-tag merged" title="gh reports this PR as merged into ' + escapeHtml(branchLabel(task)) + '">Already Merged</span>'
      : task.merge_state === 'conflicts_with_base'
      ? '<span class="merge-state-tag conflict" title="Does not merge cleanly onto ' + escapeHtml(branchLabel(task)) + ' right now">Conflicts With Base</span>'
      : '';

    return '<div class="task-card' + (hasConflict ? ' has-conflict' : '') + '" data-status="' + st + '" data-conflict="' + (hasConflict ? '1' : '0') + '" data-idx="' + idx + '">' +
      '<div class="task-top"><h3 class="task-title">' + escapeHtml(title) + '</h3>' +
      '<div class="task-badges">' + renderPill(st) + mergeBadge + sourceTag(task) + '</div></div>' +
      dateHtml +
      '<p class="task-summary">' + escapeHtml(task.summary || '') + '</p>' +
      statusLine + markedLine + dependsLine + actionLine + editorHtml + pickerHtml + linksHtml +
    '</div>';
  }

  function renderPerson(person, shared){
    var name = person.name || 'Unknown';
    // Pair each task with its effective status locally instead of writing it onto the
    // task object — reportData gets serialized verbatim on download, and a field that
    // only exists to drive sorting has no business ending up in that file.
    var withStatus = allTasks(person).map(function(task){
      return {task: task, st: effectiveStatus(task)};
    });
    var active = withStatus.filter(function(entry){ return entry.st !== 'merged'; })
      .sort(function(a, b){ return STATUS_PRIORITY[a.st] - STATUS_PRIORITY[b.st]; })
      .map(function(entry){ return entry.task; });
    var merged = withStatus.filter(function(entry){ return entry.st === 'merged'; })
      .map(function(entry){ return entry.task; });
    var counts = {};
    withStatus.forEach(function(entry){ counts[entry.st] = (counts[entry.st] || 0) + 1; });

    var countText = STATUS_ORDER.filter(function(key){ return counts[key]; })
      .map(function(key){ return counts[key] + ' ' + STATUS_COUNT_LABELS[key]; })
      .join(' &middot; ') || 'no tasks';
    var boardBadges = ['blocked', 'review', 'waiting', 'todo', 'in_progress', 'merged']
      .filter(function(key){ return counts[key]; })
      .map(function(key){ return '<span>' + counts[key] + ' ' + STATUS_LABELS[key] + '</span>'; })
      .join('');
    var mergedHtml = '';
    if(merged.length){
      mergedHtml = '<details class="merged-group"><summary>' + merged.length + ' merged task' + (merged.length === 1 ? '' : 's') +
        '</summary><div class="merged-cards">' + merged.map(function(task){ return renderTask(task, shared); }).join('') + '</div></details>';
    }

    return '<section class="person-section" data-person="' + escapeHtml(name) + '">' +
      '<div class="pr-rail"><div class="node"></div></div>' +
      '<div class="person-body"><h2 class="person-name">' + escapeHtml(name) + '</h2>' +
      '<p class="person-counts">' + countText + '</p>' +
      '<div class="board-status-summary">' + boardBadges + '</div>' +
      active.map(function(task){ return renderTask(task, shared); }).join('') + mergedHtml +
      '</div></section>';
  }

  function addChip(row, type, value, label, count){
    row.insertAdjacentHTML('beforeend', '<button class="pr-chip" role="checkbox" aria-checked="false" data-filter-type="' +
      type + '" data-value="' + escapeHtml(value) + '">' + escapeHtml(label) + ' <span class="chip-count">' + count + '</span></button>');
  }

  function syncChipActive(row, activeSet){
    row.querySelectorAll('.pr-chip').forEach(function(c){
      var v = c.getAttribute('data-value');
      var isActive = activeSet.has('all') ? v === 'all' : activeSet.has(v);
      c.classList.toggle('active', isActive);
      c.setAttribute('aria-checked', isActive ? 'true' : 'false');
    });
  }

  // Every task needs an id before the first render, because the dependency picker stores
  // them. The skill writes them; a hand-written or pre-dependency report gets deterministic
  // ones here, which stay put across a download because reportData is serialized verbatim.
  function assignTaskIds(){
    (reportData.people || []).forEach(function(person, p){
      allTasks(person).forEach(function(task, i){
        if(!task.id){ task.id = 'p' + p + '-t' + i; }
      });
    });
  }

  // The tasks this one waits on, in report order, skipping any id that no longer resolves —
  // a task can be deleted from the JSON by hand and the reference should go quiet, not render
  // "undefined". A task never depends on itself.
  function dependencies(task){
    return (task.depends_on || [])
      .map(function(id){ return taskById.get(id); })
      .filter(function(dep){ return dep && dep !== task; });
  }

  // Every other task in the report, grouped by the person who owns it, as checkboxes.
  // Open by default when something is already ticked, so a mapping is never hidden behind
  // a closed fold on a card the reader is looking at.
  function renderDepPicker(task, idx){
    var chosen = task.depends_on || [];
    var groups = (reportData.people || []).map(function(person){
      var rows = allTasks(person).filter(function(other){ return other !== task; })
        .map(function(other){
          var checked = chosen.indexOf(other.id) !== -1 ? ' checked' : '';
          return '<label><input type="checkbox" data-dep-for="' + idx + '" value="' +
            escapeHtml(other.id) + '"' + checked + '>' + escapeHtml(other.title || 'Untitled task') + '</label>';
        });
      if(!rows.length) return '';
      return '<p class="dep-person">' + escapeHtml(person.name || 'Unknown') + '</p>' + rows.join('');
    }).join('');
    var body = groups || '<p class="dep-empty">No other tasks in this report.</p>';
    return '<details class="dep-picker"' + (chosen.length ? ' open' : '') + '>' +
      '<summary>Waiting on which task</summary>' +
      '<div class="dep-body">' + body + '</div></details>';
  }

  function renderMergeOrder(){
    var mo = reportData.merge_order || [];
    var container = el('merge-order');
    if(!mo.length){
      container.innerHTML = '<h2 class="mo-heading">Merge Order</h2><p class="mo-note">No merge order computed (no PR links resolved).</p>';
      return;
    }
    var items = mo.map(function(step){
      var cycle = step.reason === 'circular dependency';
      var ordered = step.ordered !== false && !cycle;
      var cls = cycle ? 'mo-item cycle' : (ordered ? 'mo-item' : 'mo-item unordered');
      var title = escapeHtml(step.title || step.task_id || 'Untitled');
      var meta = [step.person, step.repo, step.pr].filter(Boolean).map(escapeHtml).join(' · ');
      var reason = step.reason ? '<p class="mo-reason">' + escapeHtml(step.reason) + '</p>' : '';
      return '<li class="' + cls + '"><div class="mo-main">' +
        '<p class="mo-title">' + title + '</p>' +
        (meta ? '<p class="mo-meta">' + meta + '</p>' : '') +
        reason + '</div></li>';
    }).join('');
    container.innerHTML = '<h2 class="mo-heading">Merge Order</h2><ol class="mo-list">' + items + '</ol>';
  }

  function renderReport(){
    var people = reportData.people || [];

    taskRegistry = [];
    taskIndexMap = new Map();
    taskById = new Map();
    people.forEach(function(person){
      allTasks(person).forEach(function(task){
        taskIndexMap.set(task, taskRegistry.length);
        taskRegistry.push(task);
        taskById.set(task.id, task);
      });
    });

    var generated = escapeHtml(reportData.generated_date || new Date().toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'}));
    var meta = 'Generated ' + generated + (reportData.period ? ' &middot; Covering ' + escapeHtml(reportData.period) : '');
    // Count by effective status, not by which array a task lives in — status_type_override
    // moves a task between "open" and "merged" for display purposes without ever moving it
    // out of open_tasks/closed_tasks, so counting array membership would leave this header
    // stat frozen at whatever it said before the user's first edit.
    var totalOpen = 0, totalClosed = 0;
    people.forEach(function(person){
      allTasks(person).forEach(function(task){
        if(effectiveStatus(task) === 'merged'){ totalClosed++; } else { totalOpen++; }
      });
    });
    var shared = sharedPrMap(people);

    document.title = reportData.title || 'Team PR & Task Summary';
    el('report-title').textContent = reportData.title || 'Team PR & Task Summary';
    el('meta-chips').innerHTML = '<span class="chip">' + meta + '</span>' +
      '<span class="chip"><b>' + people.length + '</b> contributors</span>' +
      '<span class="chip"><b>' + totalOpen + '</b> open</span>' +
      '<span class="chip"><b>' + totalClosed + '</b> merged/closed</span>';
    el('sections').innerHTML = people.map(function(person){ return renderPerson(person, shared); }).join('');
    renderMergeOrder();

    var statusCounts = {};
    var personCounts = {};
    people.forEach(function(person){
      personCounts[person.name] = allTasks(person).length;
      allTasks(person).forEach(function(task){
        var st = effectiveStatus(task);
        statusCounts[st] = (statusCounts[st] || 0) + 1;
      });
    });
    var statusRow = document.querySelector('[data-filter-group="status"]');
    statusRow.querySelectorAll('.pr-chip:not([data-value="all"])').forEach(function(c){ c.remove(); });
    STATUS_ORDER.forEach(function(key){
      if(statusCounts[key]){ addChip(statusRow, 'status', key, STATUS_LABELS[key], statusCounts[key]); }
    });
    var hasConflicts = people.some(function(p){ return allTasks(p).some(taskHasConflict); });
    if(hasConflicts){
      var conflictCount = 0;
      people.forEach(function(p){ allTasks(p).forEach(function(t){ if(taskHasConflict(t)) conflictCount++; }); });
      addChip(statusRow, 'status', 'conflict', 'Needs Rebase', conflictCount);
    }
    var personRow = document.querySelector('[data-filter-group="person"]');
    personRow.querySelectorAll('.pr-chip:not([data-value="all"])').forEach(function(c){ c.remove(); });
    people.forEach(function(person){
      addChip(personRow, 'person', person.name, person.name, personCounts[person.name]);
    });

    // Rebuilding the chip rows above wipes any active/aria-checked state a user had
    // set by clicking a filter — re-apply the current filter selection so an edit
    // mid-filter doesn't silently reset the view back to "All".
    if(typeof activeStatus !== 'undefined'){
      syncChipActive(statusRow, activeStatus);
      syncChipActive(personRow, activePerson);
    }

    wireStatusEditors();
  }

  function setDirty(){
    dirty = true;
    el('download-html').classList.add('visible');
  }

  function wireStatusEditors(){
    document.querySelectorAll('.status-editor select').forEach(function(sel){
      sel.addEventListener('change', function(){
        var task = taskRegistry[Number(sel.getAttribute('data-idx'))];
        if(!task) return;
        task.status_type_override = sel.value;
        setDirty();
        renderReport();
        applyFilters();
      });
    });
    document.querySelectorAll('.dep-body input[data-dep-for]').forEach(function(box){
      box.addEventListener('change', function(){
        var task = taskRegistry[Number(box.getAttribute('data-dep-for'))];
        if(!task) return;
        var chosen = (task.depends_on || []).filter(function(id){ return id !== box.value; });
        if(box.checked){ chosen.push(box.value); }
        // Written onto the task object, so the download serializer carries it with no
        // change — that is what makes the mapping survive a re-download.
        task.depends_on = chosen;
        setDirty();
        renderReport();
        applyFilters();
      });
    });
  }

  renderData();
  function renderData(){
    reportData = JSON.parse(el('pr-summary-data').textContent);
    assignTaskIds();
    renderReport();
  }

  var activeStatus = new Set(['all']);
  var activePerson = new Set(['all']);

  function toggleChip(chips, value, activeSet){
    if(value === 'all'){
      activeSet.clear();
      activeSet.add('all');
    } else {
      activeSet.delete('all');
      if(activeSet.has(value)){ activeSet.delete(value); }
      else { activeSet.add(value); }
      if(activeSet.size === 0){ activeSet.add('all'); }
    }
    chips.forEach(function(c){
      var v = c.getAttribute('data-value');
      var isActive = activeSet.has('all') ? v === 'all' : activeSet.has(v);
      c.classList.toggle('active', isActive);
      c.setAttribute('aria-checked', isActive ? 'true' : 'false');
    });
  }

  document.addEventListener('click', function(e){
    var chip = e.target.closest('.pr-chip[data-filter-type]');
    if(!chip) return;
    var row = chip.closest('[data-filter-group]');
    var type = row.getAttribute('data-filter-group');
    var chips = row.querySelectorAll('.pr-chip');
    var activeSet = type === 'status' ? activeStatus : activePerson;
    toggleChip(chips, chip.getAttribute('data-value'), activeSet);
    applyFilters();
  });

  el('clear-filters').addEventListener('click', function(){
    activeStatus.clear(); activeStatus.add('all');
    activePerson.clear(); activePerson.add('all');
    document.querySelectorAll('.pr-chip[data-filter-type]').forEach(function(c){
      var isAll = c.getAttribute('data-value') === 'all';
      c.classList.toggle('active', isAll);
      c.setAttribute('aria-checked', isAll ? 'true' : 'false');
    });
    applyFilters();
  });

  function applyFilters(){
    var anyVisible = false;
    var visibleCount = 0;
    document.querySelectorAll('.person-section').forEach(function(section){
      var sectionHasVisible = false;
      var sectionPerson = section.getAttribute('data-person');
      var personMatch = activePerson.has('all') || activePerson.has(sectionPerson);
      section.querySelectorAll('.task-card').forEach(function(card){
        // "conflict" lives in the same chip row as the status buckets but isn't one of
        // them — it's a cross-cutting filter, not an alternative to pick instead of a
        // status. Evaluate the two independently and AND them, so "Blocked" + "Needs
        // Rebase" together means "blocked AND flagged", not "flagged, ignore Blocked".
        var selectedStatuses = new Set(activeStatus);
        selectedStatuses.delete('conflict');
        selectedStatuses.delete('all');
        var statusOk = activeStatus.has('all') || selectedStatuses.size === 0 ||
          selectedStatuses.has(card.getAttribute('data-status'));
        var conflictOk = !activeStatus.has('conflict') || card.getAttribute('data-conflict') === '1';
        var visible = personMatch && statusOk && conflictOk;
        card.classList.toggle('is-hidden', !visible);
        if(visible){ sectionHasVisible = true; anyVisible = true; visibleCount++; }
      });
      section.classList.toggle('is-hidden', !sectionHasVisible);
    });
    el('empty-state').hidden = anyVisible;
    el('result-count').textContent = visibleCount + ' task' + (visibleCount === 1 ? '' : 's') + ' shown';

    var filtersActive = !activeStatus.has('all') || !activePerson.has('all');
    el('clear-filters').classList.toggle('visible', filtersActive);
  }
  applyFilters();

  var viewLinear = el('view-linear');
  var viewBoard = el('view-board');
  var viewMergeOrder = el('view-merge-order');
  var VIEWS = {linear: viewLinear, board: viewBoard, 'merge-order': viewMergeOrder};
  function setView(mode, updateUrl){
    var normalized = VIEWS[mode] ? mode : 'linear';
    document.body.classList.toggle('mode-board', normalized === 'board');
    document.body.classList.toggle('mode-merge-order', normalized === 'merge-order');
    Object.keys(VIEWS).forEach(function(key){
      var active = key === normalized;
      VIEWS[key].classList.toggle('active', active);
      VIEWS[key].setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if(updateUrl){
      try{
        var url = new URL(window.location.href);
        if(normalized === 'board' || normalized === 'merge-order'){ url.searchParams.set('view', normalized); }
        else{ url.searchParams.delete('view'); }
        window.history.replaceState({}, '', url);
      }catch(e){
        // Sandboxed preview contexts (e.g. srcdoc iframes) block history updates;
        // view toggling still works, it just won't persist across reload there.
      }
    }
  }
  viewLinear.addEventListener('click', function(){ setView('linear', true); });
  viewBoard.addEventListener('click', function(){ setView('board', true); });
  viewMergeOrder.addEventListener('click', function(){ setView('merge-order', true); });
  var initialView = null;
  try{ initialView = new URL(window.location.href).searchParams.get('view'); }catch(e){}
  setView(initialView || 'linear', false);

  function pad(n){ return n < 10 ? '0' + n : '' + n; }
  function timestamp(){
    var d = new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
  }

  el('download-html').addEventListener('click', function(){
    var script = el('pr-summary-data');
    script.textContent = JSON.stringify(reportData, null, 2).replace(/<\/script>/g, '<\\/script>');
    var foot = document.querySelector('.foot');
    if(foot && dirty){
      var stamp = new Date().toLocaleString();
      if(foot.textContent.indexOf('edited ') === -1){
        foot.textContent = foot.textContent + ' · edited ' + stamp;
      } else {
        foot.textContent = foot.textContent.replace(/edited .*/, 'edited ' + stamp);
      }
    }
    var html = '<!doctype html>\n' + document.documentElement.outerHTML;
    var blob = new Blob([html], {type: 'text/html'});
    var url = URL.createObjectURL(blob);
    var base = (reportData.title || 'team-pr-summary').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    var a = document.createElement('a');
    a.href = url;
    a.download = base + '-edited-' + timestamp() + '.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    dirty = false;
    el('download-html').classList.remove('visible');
  });

  window.addEventListener('beforeunload', function(e){
    if(!dirty) return;
    e.preventDefault();
    e.returnValue = '';
  });
})();
</script>
```

## Data shape additions used only by this fragment

- `id` (string) — a stable id for the task, unique within the report. The skill writes one for
  every task; a report built before ids existed gets deterministic ones (`p0-t1`) assigned in the
  browser at load. Dependencies travel by id because the renderer's position registry is rebuilt
  every render and never serialized, and two tasks can share a title.
- `source` (string, optional) — `"linear"` or `"paste"`. `"linear"` renders a small "Linear" tag
  on the card so fetched tickets are distinguishable from pasted ones; `"paste"`/absent renders
  no tag.
- `linear_id` (string, optional) — the ticket identifier (e.g. `ABC-12`) when the task came from
  Linear; kept for traceability.
- `linear_url` (string, optional) — the Linear issue URL. Rendered as a clickable `linear_id`
  link (e.g. `ABC-12`) on the card when present; `linear_id` without a URL renders no link.
- `merge_order` (array, top-level, optional) — the computed merge sequence for the Merge Order
  tab: `[{ "task_id", "title", "person", "repo", "pr", "reason", "ordered" }]`. `reason` is a
  short sentence (e.g. "rebase after Queue Retry Visibility"), `"circular dependency"`, or
  `"not locally verifiable"`; `ordered: false` (or absent) puts the entry after the ordered list.
- `status_type_override` (string, one of the six buckets) — set only by the in-browser status
  editor, never by the skill when first building the report. Drives the pill/sort/filter once
  present; the original `status`/`action` text is left untouched.
- `depends_on` (array of task ids, optional) — the tasks in this same report that this one is
  waiting on. Unlike `status_type_override` directly above, **both** the skill and the browser
  write this one: the skill sets it when the pasted status plainly names another task here, and
  the picker on a `waiting` card sets or corrects it. Renders as the card's "Waiting on:" line,
  which names the blocker and says so when the blocker has already merged. It does not change the
  pill, the sort order or the filters — a task with a dependency is a `waiting` task.
- `needs_rebase_after` (array, optional) — `[{ "task": "<the PR that merges first>", "files": [...], "confirmed": true|false }]`,
  set **only on the task that would break**. Populated automatically by the check below whenever
  it can resolve the pair to local repos; absent when it can't. `confirmed: true` means a real, directional `git
  merge-tree` simulation showed a conflict once `task` has landed; `confirmed: false` means only a
  same-filename heuristic fired (git too old for the real check, or the merge order wasn't known,
  so it's reported as a same-file overlap rather than a directional result).
- `merge_state` (string, optional) — `"already_merged"` or `"conflicts_with_base"`. Also only
  populated when the check runs (steps 2 and 5 below), and only from a real, verified answer —
  never inferred or guessed. `"already_merged"` means `gh pr view` reported `state: MERGED`, which
  can directly contradict a stale pasted status (the task's `status`/`status_type` still say
  "needs review" because that's what the user pasted, but the PR has actually landed since). This
  is deliberately a *separate* signal from the pasted `status_type: "merged"` bucket, since one is
  what the user said and the other is what's verified true right now — the report should show
  both, not silently prefer one. `"conflicts_with_base"` means the PR itself, as it stands, does
  not merge cleanly onto its target branch — found in step 5 while simulating an *earlier* PR's
  landing, but true independent of any pairing.
- `target_branch` (string, optional) — the real branch name resolved in step 3 (`baseRefName` from
  `gh pr view`, not the `<remote>/` prefix). Set on a task alongside `merge_state`, whenever
  `merge_state` is set — never guessed if step 3 couldn't resolve one. Lets the report say
  "Already merged onto `dev`" instead of the generic "the target branch"; when absent, the
  fragment falls back to that generic phrase rather than fabricating a branch name.

## Merge-conflict / rebase-order detection — mechanics (runs automatically)

Runs as a standard step of every report build (`SKILL.md` step 9) — no flag, no natural-language
trigger needed, always attempted. It quietly finds nothing to do when no PR in the report resolves
to a locally cloned repo, which is a normal outcome, not something to flag as a failure.

**What it answers:** if PR A merges into the target branch first, will PR B — still open and
unrebased — fail to merge cleanly afterward? Not "do A and B conflict with each other" (that's a
weaker, symmetric question); specifically whether *landing A* breaks *B*.

**Hard safety rule, no exceptions:** nothing below may run `git checkout`, `git switch`, `git
merge`, `git rebase`, `git reset`, `git branch -f`, or any other command that moves `HEAD`, or
writes to the working tree, the index, or any ref under `refs/heads/`. Every command here either
only reads the object database, or writes a new object that no branch points at — the working
directory, the index, and every real branch (the base branch included) are untouched throughout, regardless
of what the user currently has checked out or uncommitted. If a step you're about to run isn't
one of the ones listed below, don't run it — ask instead of improvising a variant.

**0. Know the merge order.** This check is directional, so it needs to know which PR is meant to
land first. Use the order the user states, or default to the order tasks appear in the report.
State the assumed order back to the user in your reply if it wasn't explicit.

**Quoting, every time, no exceptions:** every ref/branch/number below gets double-quoted in the
actual command, even when the surrounding prose drops the quotes for readability. Git ref names
technically allow some characters that are meaningful to a shell (`;`, `$`, backticks, spaces are
the main exception ref names can't contain, but `()`, `&`, `|` and others are technically legal in
a ref name); an unquoted value is a latent injection path the moment any of that ever shows up in
a branch name. This matters most in step 3.2, where the branch name can come directly from the
user typing it in chat — treat that exactly as carefully as anything else typed by a human, per
this skill's normal rule of never constructing a command from unvalidated free text.

**1. Resolve repos and fetch PR commits into a private namespace — never a branch.** Same
repo-resolution approach as `../pr-review/REFERENCE.md`: find the locally cloned repos in the
workspace (`../_shared/project-context.md`), resolve each open task's PR URL to `owner/repo/number`. Then,
**validate the PR number is a plain non-negative integer** (it comes from `gh`'s own JSON output,
never from free text like a task title — don't construct any of these commands from
user-typed/pasted strings) and fetch it into a made-up namespace, not `refs/heads/` or
`refs/remotes/`:
```bash
git -C "$R" fetch origin "pull/$N/head:refs/pr-check/$N"
```
`refs/pr-check/<N>` never appears in `git branch`, is never checked out, and can't be mistaken for
real work.

**2. Check whether each PR is already merged, before simulating anything.** The pasted status the
user gave you can be stale — a PR they listed as "needs review" may have merged since. Ask GitHub
directly, don't infer it from git ancestry (a squash-merge's head commit is often not an ancestor
of the base branch, so an ancestry check can wrongly say "not merged"). Pull `baseRefName` in the
same call — step 3 needs it too, no reason to ask GitHub for it twice:
```bash
gh pr view "$N" --repo "$O/$R" --json state,mergedAt,baseRefName
```
Record `baseRefName` as that task's `target_branch` regardless of `state` — it's needed either way
(steps 3 and 5, or immediately below if merged). If `state` is `MERGED`, also set `merge_state` to
`"already_merged"` and skip the task entirely in steps 4–6 — there's nothing left to simulate, it
already landed. Report this to the user regardless of what the pasted status said, since it
directly contradicts stale input.

**3. Resolve `<base>` per repo — never assumed.** Steps 5–6 below need a real target branch to
simulate against, and guessing it wrong makes every result meaningless (a clean simulation against
the wrong base proves nothing). In order:
   1. Use `target_branch` from step 2 — it's already the PR's actual base branch from GitHub
      metadata (`baseRefName`), no second `gh` call needed.
   2. If step 2 couldn't resolve it for some reason, **ask the user** which branch to simulate
      against. Do not fall back to `dev`, `main`, or whatever's currently checked out — a silent
      wrong guess here is worse than stopping to ask, since it would report false conflicts or
      false clean results against the wrong target. Whatever the user says becomes `target_branch`
      — and per the quoting rule above, it still gets quoted like any other value, typed by a
      human or not.
   3. Before using it, confirm the resulting remote-tracking ref actually exists locally:
      `git -C "$R" rev-parse --verify "$REMOTE/$TARGET_BRANCH"`. If it doesn't, `git fetch
      "$REMOTE" "$TARGET_BRANCH"` first — don't run `merge-tree` against a ref that isn't there.
   4. `<base>` in every command below means `"$REMOTE/$TARGET_BRANCH"` resolved this way, always
      quoted as one string — per repo, not once for the whole report, since a multi-repo change
      can have different base branches in each repo.

**4. Check the git version once:** `git --version`. Steps 5–6 need `merge-tree --write-tree`,
added in git 2.38.

**5. For each ordered pair (A merges before B) whose PRs share a repo and are still open, on git ≥ 2.38:**

Simulate A landing on the target branch — read-only, no checkout, no index/working-tree writes:
```bash
git -C "$R" merge-tree --write-tree "$BASE" "refs/pr-check/$N_A"
```
(`$BASE` is `<base>` from step 3 — already the full `remote/branch` string, don't prefix it with
the remote again.) If this itself reports `CONFLICT`, that means A, as it stands right now, does
not merge cleanly onto `<base>` — set A's `merge_state` to `"conflicts_with_base"` (its
`target_branch` is already set, from step 2) and name the file(s) from the `CONFLICT (content):`
line(s). Report this as its own finding — it's true independent of B — and skip the rest of step 5
for this pair, since the premise (A landing cleanly) is broken.

Otherwise, package the hypothetical result as a throwaway commit object — this creates **no ref**,
moves no branch, and is invisible to `git log`/`git branch`; it only exists by its hash, which the
command prints back:
```bash
git -C "$R" commit-tree "$TREE" -p "$BASE" -p "refs/pr-check/$N_A" -m "synthetic: post-merge-of-A"
```

Now check whether B still merges cleanly onto that hypothetical state:
```bash
git -C "$R" merge-tree --write-tree "$SYNTHETIC_COMMIT" "refs/pr-check/$N_B"
```
A `CONFLICT (content):` line names the exact file. Record it on **B's** `needs_rebase_after` as
`{ "task": "<A's title>", "files": [...], "confirmed": true }` — B is the one that breaks, so the
field lives on B, not A.

**6. On git < 2.38 (no `merge-tree --write-tree`):** fall back to intersecting each ordered pair's
`git diff --name-only "$MERGE_BASE...$HEAD"` file lists (quoted, same rule as everywhere else). A
shared filename is only a *possible* overlap (two PRs can touch the same file in non-overlapping
regions and merge fine), so record it on B as `confirmed: false`. This fallback has no equivalent
for step 5's "A already conflicts with base" check — that needs a real merge simulation, so on old
git, just skip that specific check and say so, rather than guessing.

**7. Clean up, every time, success or failure.** Delete every private ref created in step 1 before
finishing, regardless of what happened in steps 5–6:
```bash
git -C "$R" update-ref -d "refs/pr-check/$N"
```
The synthetic commit objects from step 5 are left as harmless, unreachable objects — nothing
points at them, they're invisible to normal git usage, and git's own garbage collection reclaims
them on its usual schedule. No further cleanup is needed or possible for those.

**8. Write results, then report.** Write each `needs_rebase_after`, `merge_state`, and
`target_branch` into the task JSON before handing it to the writeup step. A task whose PR doesn't
resolve to a local repo gets none of those fields — never guessed. Since this runs on every
report, nothing resolving locally is common and expected (e.g. no repos cloned on this machine) —
build the report normally rather than treating it as something to apologize for.

This is deliberately scoped to same-repo, adjacent-in-order pairs by default (what "does the next
one need a rebase" actually means) — a merged PR is already on the target branch, and two PRs in
different repos are different filesystems and cannot conflict with each other. If the user wants
every pair checked, not just adjacent ones, do that instead — same steps, more pairs.

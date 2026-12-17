---
name: writeup
description: Put on one self-contained HTML page what its reader needs to understand one thing or make one decision. Opens with the story in plain prose, shows the shape at a glance, puts the decisions second and the detail last, explains every finding in words before pointing at code, and shows the evidence on the page. Covers reviews of code or a build, proposals, dry runs and explainers. Triggers on - 'write this up', 'turn this into a page', 'make an HTML of this', 'I want to show someone this', 'review page', 'design X', 'propose a change to X', 'draw how X works', 'architecture writeup', or /writeup.
---

# Writeup

The reader is intelligent and busy. They have not seen your tool calls, your reasoning or the files you opened, and they may open the page days later between other things. Write the page you would want handed to you in that state.

This skill is yours. There is no template file: each page writes its own short `<style>` from "How it looks" below. If pages keep needing something this skill does not say, add it here.

## The shape that works

1. **The story first, in prose.** Under a plain title, one or two short paragraphs say what happened or what you found, and what it means for the reader. Write it the way you would tell a colleague at their desk: where things stand, the two or three facts that matter, what is needed from them. A reader who stops here has the point.
2. **The shape at a glance.** One visual that shows the whole thing: a strip of stages with each one's outcome, a before-and-after, a small diagram, or a table of the few items. Each part carries its own words, so it reads without the prose.
3. **What the reader must decide.** Each decision as a numbered question with lettered options, what each option leads to, and the one you recommend and why. Put these before the detail, because they are why the reader came.
4. **The detail.** Stage by stage, finding by finding, or file by file. Each item is labelled with what it means for the reader (stops and asks, assumed, blocked, fine) in plain words. Long detail goes in folds whose summary already says the outcome.
5. **What you could not check or did not build**, plainly.

Leave out everything else. No block that repeats the request back, no "how to read this page", no "this page explains", no score, no "next steps" list unless asked. A sentence about the page is a sentence not about the subject.

## Explain before you point

A file name, a variable, a line number or a rule id is a place to look, not an explanation. Before any of them, say in words what the part does, what a person would see, and why it matters.

Bad: "`settings.py:27-29` sets `SetPoint` twice; see board 4.1."
Good: "The script sets the tip's force twice in a row, so a researcher who asks for 0.5 volts gets 75 percent instead, and nothing warns them."

- Use no word you made up during the work. Say what it is.
- Name a rule by what it says, never by its date, its board number or its file.
- An id or a code name follows the words that explain it, in brackets or after a dash, and never stands in for them.
- Do not refer to things by position ("step 5", "row 3"). Say what the step is.

Test it: cover every code name and id on a screen. If the sentences no longer say anything, rewrite them.

## Show the evidence

When a claim is about code or a spec, put the few lines that prove it on the page, the spec beside the code when they disagree, with a VS Code link (`vscode://file/<absolute path>:<line>`). Say which claims you checked and which you inferred. A claim that something is absent needs a direct check (`ls`, `git ls-tree`), never a search whose output was cut short.

## Kinds of page

- **A review of code or a build** answers "can I trust this?". The story says ready, ready with changes or not ready, and why. Then: where it came from (branch, which spec files and whether they match what was reviewed, how it was built), what was checked and found right, each problem with what it does, why it matters, how it got that way and what fixes it, what was tested and what was not, and the files to read in order.
- **A proposal** answers "should we do this?". Read the real code first and say where "today" came from. Show today beside the proposal, the pros and cons, and the open choices as decisions.
- **A dry run** answers "is this how it will behave?". The story says where it would stop and how it would end. The strip shows each stage's outcome. The detail is what each stage would do with the real inputs.
- **A process or a run** (a sequence of steps, a checklist) answers "what happens, step by step, and what does each give me?". Lead with a row of counts (steps, how many go through, how many need the reader, how many are blocked), then one checklist table: a row per step with a status icon, the step, its outcome in a few words, a status badge and the file it leaves. Group rows by stage. Each row is an accordion that opens to what happens, what to check, and the evidence (a small table or a few lines of code). Nothing long sits outside an accordion. Hand-written CSS in the look of shadcn (zinc greys, rounded cards, pill badges, chevron rows) works well here; never load Tailwind or anything else from the web.
- **An explainer** answers "how does this work?". The whole picture first, then the parts in the order things happen.

## How to write

Plain, full sentences, one idea each, active voice, the same word for the same thing. Prose where ideas connect, bullets for separate items. Numbers carry their unit and their denominator ("4 of the 7 checks"). Follow `../_shared/tone.md` (and the project's own writing guide, if it has one). Keep the page current: when it changes, rewrite it; git keeps the history.

**Write it to be read, not decoded** (a walkthrough and an explorer full of ids once "looked too complicated to read" to the person they were for):

- At most one identifier (a branch, a hash, a task id, a file path) in a sentence, and only when the reader needs it to act. The rest goes in a "Where to find it" table or a fold at the end of the section. "The fix is on the search branch in all three repos" reads; "on `feat/search-ranking-v2` (`155eaee`) in `search-service`" does not.
- Name things by what they are, not by their code name: "the adapter that runs the model", not `ai_service`; "the deadline job", not `AiModelTimeoutQueueService`. Give the code name once, in brackets, if the reader will search for it.
- One fact per sentence. No history in passing ("the old…", "a later branch…"): a page says how things are now; what changed goes in its own short section.
- A page that someone returns to (status, walkthrough) opens with "Where we are" in five lines or fewer, then "What needs you", then detail in folds. When the status changes, rewrite the top; never leave a header that is no longer true.

## Before you build: say what the page must align on

Think first, then build. Before writing any HTML, list in chat the three to six things the reader and you need to agree on, in the reader's terms, and build the page around exactly those. One reader rejected four pages about the same feature in a row (a status page, a box diagram, an explorer, a "how it is coded" walk) because each answered a question nobody asked; the page that landed started from the list.

When the reader wants to understand or review how something is built (a feature, an integration, a service), the page that works has these parts, in this order:

1. **The processes and how each pair talks.** Every running thing (a script, a backend, a queue, an outside service, a device), what it is and which repository it lives in; then a table of each connection: transport (HTTP route, socket event, queue name) and what authenticates it.
2. **A message sequence at function level.** One diagram, a column per process, numbered arrows in order, each labelled with the real call (`proxy.run → POST {proxy}/run`), repeats boxed with their count, failure paths in red. Boxes-and-arrows diagrams of "modules" are too vague; name the functions.
3. **The call chain.** A table per numbered message: what travels (route, headers, body fields), the sending `file:function` and the receiving `file:function`, each a `vscode://file/<abs path>:<line>` link. Check every line number against the file before publishing.
4. **What the component itself uses.** For an agent or a model: its parts, tools, prompts (quoted), models, data stores and settings, and one concrete payload it sends (the actual script or request).
5. **One real run replayed.** Every event from a real trace or log, in time order: time, which process, which function, what happened with the actual values, and the message number from the sequence. This is what makes the rest concrete.
6. **What it shows.** A few plain sentences on what is solid and what is broken, pointing at message numbers.

Write the page as plain HTML by hand. Do not build a generator or build script for it; a short throwaway script in the scratchpad is fine for drawing diagram coordinates or turning a trace into table rows, but the page is the deliverable. Render it and look before handing it over: overlapping labels, crossing arrows and text cut off at the edge are the usual faults.

## Building it

Write one file, `writeup/<slug>.html` at the workspace root (see `../_shared/project-context.md`), that opens from `file://` with nothing fetched: no fonts, scripts or styles from the web. Its own `<style>` block in the `<head>` sets the look below in a few dozen lines; nothing is copied from another page.

**One topic, one page.** Work that continues (an initiative, a long investigation) has one page, `writeup/<topic>/index.html`, and new findings go into it, rewriting the top. A second page is for something a different reader needs on its own (a run timeline, a review); link it from the main page. When a page is replaced, move the old one to `writeup/<topic>/archive/` rather than leaving it beside the current one.

Diagrams of parts and how they connect: graphviz, rendered with `node <skills-dir>/writeup/render.mjs a.dot` (`<skills-dir>` is the folder that holds this skill folder; keep the `.dot` files in the scratchpad), and the SVG pasted inline. One small diagram per flow, boxes titled by what they are, a verb on each edge, red for the problem, green for new, grey for unchanged. A flow that is easier as a row of boxes and arrows can be plain HTML.

A guide spread over several pages uses `DOCS_SHELL.html`; see `GUIDES.md`.

**Draw it when it has a shape** (a layer table of paragraph-long cells once read as "visually dense"). Before writing a table or a list, ask whether the content has a shape a picture shows faster, and draw it first:

| The content is… | Draw |
|---|---|
| parts and how they connect | boxes and arrows, one box per part, a verb on each arrow |
| messages between processes, in order | a sequence diagram: a column per process, numbered arrows |
| layers, or what is shared versus repeated | a stack: shared layers as bands across all columns, per-thing layers as one box per column, the next one dashed |
| states and what moves between them | a state diagram: rounded boxes, an arrow per transition labelled with what causes it |
| a step's timeline | a numbered strip or a timeline table with colour per actor |
| the same few aspects compared across things | a small grid of short cells (a few words each), not paragraphs |

Then put the detail (the links, the long explanations) in a table inside a fold below the picture, for lookup. A table whose cells are paragraphs is a sign the picture is missing. Draw with inline SVG or plain HTML boxes; keep box text to a label and a few words.

## How it looks

The reader usually reads these pages on a laptop, often for ten minutes at a stretch. The look serves reading: calm, one column, nothing that competes with the words. Pages have been sent back as "too complicated to read"; the causes were small grey body text, a wide layout with an empty right side, and blue code chips in every sentence.

- **One centred column**, about 46rem (740 px) wide, with generous margins. Tables, code and diagrams may widen to about 64rem; text never does.
- **Type.** The system font (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`) at 17 px with line height 1.7. Body text near-black (`#1c1c1c`), never grey. Three sizes besides the body: the title (about 2rem, bold), section headings (about 1.35rem, semibold, plain sentence case, never small capitals) and small print for captions and table headers (about .85rem). Monospace only inside code blocks and for the rare identifier.
- **Space does the separating.** More space above a heading than below it; about 2.5rem between sections; no rule lines between paragraphs.
- **Colour means something or is not used.** Links blue. Green for done or fine, red for broken or blocked, amber for waiting or caution, each as a soft background with dark text. Everything else is black, white and two greys (borders `#e6e6e3`, quiet text `#6b6b68`).
- **Inline code** in the text colour on a faint grey background, slightly smaller than the text. If a sentence needs more than one, it needs rewriting (see "Write it to be read, not decoded").
- **Code blocks** on a light grey background with rounded corners, 14 px, a caption above naming the file as a `vscode://file/<abs path>:<line>` link, and the line that matters highlighted.
- **Tables** full column width, rows separated by a thin line, headers in small print, no zebra stripes, no vertical lines. Five columns at most.
- **Status boxes** for the two or three things the reader must not miss: a soft coloured background, rounded corners, a bold first phrase saying what it is ("It works end to end.", "Not ready to deploy.").
- **Folds** (`<details>`) for detail the reader may skip. The summary line states the outcome, so the reader can decide without opening it.
- **Decisions** the reader answers: number each, spell out the options with the recommended one first and marked, and end with the exact words to reply with. If the page should collect answers, a small script may store ticked options in `localStorage` and fill a copyable reply box; keep it under 30 lines.
- **A section menu** only past four sections: one line, sticky at the top, scrolling sideways when long.
- **One colour per actor, everywhere on the page.** When a page shows several processes or parties, give each a soft colour and use it for its column in the diagram, its pill in tables and its mention in the text, so the reader can follow one actor by colour. A hop between actors is a chain of pills ("web app → API → payment provider").
- **No column header the reader has to decode.** "#" or an abbreviation says what it is ("Step in the diagram"), and a value that points elsewhere looks like what it points at (the same numbered circle as the diagram) and links there. Group repeated rows under a header row ("Scan 2 of 4 · gains …").
- Light theme only.

## Before you say it is done

Open the page in a browser and read the first screen as the reader would, cold. Does it tell the story without anything below it? Then cover the code names, and check that each decision can be answered in one line. Run `node <skills-dir>/visual-audit/visual_audit.mjs writeup/<slug>.html <scratchpad>/va` (see the `visual-audit` skill for its one-time setup) and look at its screenshots for overflow and walls of text; treat its score as a hint, not the verdict. Then say in one line where the page is.

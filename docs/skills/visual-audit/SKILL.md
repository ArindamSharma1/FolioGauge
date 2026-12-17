---
name: visual-audit
description: Look at an HTML page the way its reader will (screenshots at laptop and phone width, folds closed and open) and say what gets in the way of understanding it. Optional; run it when someone is not happy with how a page looks or reads. Triggers on - 'visual audit', 'how does this page look', 'check the page in a browser', 'this page looks bad', or /visual-audit.
---

# Visual audit

A page can have good sentences and still read badly: lines too wide to follow, a fold that
doesn't look like it opens, a phone view that scrolls sideways. You only see that by looking at
the page. This skill takes the screenshots and runs a few mechanical checks, and then you judge
the page against the goals in `../writeup/SKILL.md` ("The shape that works" and "How it looks").

## How

1. Run the script (`<skills-dir>` is the folder that holds this skill folder):

   ```
   node <skills-dir>/visual-audit/visual_audit.mjs <page.html|url> <scratchpad>/va
   ```

   It uses Playwright from `$PLAYWRIGHT_DIR`, else the current project's `node_modules`, else a
   private cache it fills on the first run (`~/.cache/visual-audit`, needs network once). It
   drives the installed Google Chrome, or Playwright's Chromium if you ran
   `npx playwright install chromium`.

   For each width it prints the folds, words and height, any layout defects (sideways scroll,
   elements past the edge, text under 13px), and a score out of 10 with a "minus N: reason"
   line per problem. It writes `desktop-` and `phone-` screenshots: `first-screen`, `closed`
   and `open`. The score is a hint about what to look at. It isn't a gate, and a clean score
   says nothing about whether the page makes sense.

2. Look at the screenshots (open the image files with your file-reading or image-viewing tool): both first screens, the closed views and the
   open desktop view.

3. Read the page as a stranger on a laptop with a few minutes, and check it against what you
   were told was wrong and against how people read:

   | Principle | What the reader's brain does | The page fails when |
   |---|---|---|
   | Working memory | holds about four chunks at once | more than five or so top-level things compete; a list of 25 equal items |
   | Visual hierarchy | sees size, colour, weight and position before reading a word | everything has the same weight, so nothing says "start here" |
   | Scanning (F-pattern) | reads the first lines, then skims down the left edge | the left edge repeats the same label on every entry, or headings carry no claim |
   | Mental model first | needs a picture of the system before details mean anything | findings arrive before any sketch of the flow they sit in |
   | Concrete before abstract | understands an example, then the rule | entries open with a function or field name instead of what a person saw happen |
   | Recognition over recall | cannot hold a term defined three screens up | internal names (pipeline stages, check names, run ids) appear unexplained |
   | Progressive disclosure | wants the claim, then the proof on demand | the proof is visible by default, or the claim itself is hidden in a fold |
   | One fact, one place | distrusts and rereads duplicated content | the same finding appears in a summary list and again below |
   | Line length and density | reads comfortably at 50–75 characters, loses place in walls | paragraphs over five lines, tables of dashes, stacked chips on a phone |
   | Numbers | compares magnitudes by eye, not by reading digits | several numbers sit in prose, or a share is shown without a bar or chart |
   | Type scale | ranks text by size and weight before reading it | more than about five sizes, or headings barely bigger than body |
   | Typeface roles | uses the face to tell kinds of text apart | sentences set in mono; mono is for code, paths, numbers and short labels |
   | Weight and contrast | treats bold and dark as "important" | bold spread across whole sentences, grey body text below about 4.5:1 contrast, or light grey used for content rather than asides |
   | Line height and spacing | groups by proximity (Gestalt) | the gap between items equals the gap inside them, so groups do not read as groups; body line height outside 1.45–1.65 |
   | Colour as signal | notices colour before shape | colour used for decoration, more than three signal colours, or the same colour meaning two things |
   | Finding one item | cannot scan more than ~10 items for a specific one | a long list has no grouping, filter or sort |
   | Affordance | needs to see what is clickable and what wants a reply | folds without an open marker, things that look clickable and aren't, a question that can't be answered in one line |

4. Fix it. A defect that comes from the instructions is fixed in `../writeup/SKILL.md` "How it looks" as well as the
   page; a defect in the content goes into the page. Look again.

5. In the chat, say in a few sentences what you found and what you changed. The audit writes no
   page of its own.

## What the script checks, and why

Each check comes from a page someone rejected. When a reader rejects a page for a reason the
script missed, add a check here and in `visual_audit.mjs`.

| Check | The page that taught it |
|---|---|
| Closed page over about three screens | 25 stacked boxes, six screens long |
| Lines over about 90 characters | findings running 1,700px wide on a laptop |
| Tab labels wrapping, or tabs and filters over one list | ragged two-row tabs; dropdowns on top of tabs driving the same list |
| Bare numbers as codes | red "1 2 4" badges that needed a legend to decode |
| Code identifiers in headings or fold titles | fold titles split into columns around a function name |
| One label repeated down the left edge | "Today / Why it matters / Change" 25 times |
| More than 12 identical boxes in one list | an audit rendered as 25 equal cards |
| Paragraphs with more than six numbers | a cost paragraph with twelve figures |
| More than six text sizes, sentences in mono, body under 15px | grey 14px body text and mono sentences |
| Positional references | "details under finding 5" |
| History on the page | "Updated …" three times, and kept "Before:" text |
| Grading words, two or more X-not-Y lines | "the honest picture", "proven, not asserted" |
| A paragraph explaining how to read a diagram | "Each box is a stage. A blue top edge means…" |

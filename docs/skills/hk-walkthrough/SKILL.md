---
name: hk-walkthrough
description: When the work is done, guide the owner (the person the work is for) through it step by step on a temporary HTML page, showing each thing to check in the clearest form (the app screen, a proof page, a highlighted code snippet with a VS Code link, a table, a command), and close each item together as they confirm it. Triggers on 'walk me through it', 'let's do a walkthrough', 'show me the proofs', 'let's close this together', or /hk-walkthrough.
---

# Walkthrough

The work is done; now the owner and you close it together. The walkthrough is how they check it, item by item,
without reading the board, the log, the chat or the code first. It is guidance, not a template: build the page in
whatever shape best conveys this particular work.

Read first: `../_shared/tone.md` (every sentence) and, if the project tracks work somewhere (an initiative folder
with a board or front page, an issue tracker, a TODO file; the instruction files say where, see
`../_shared/project-context.md`), that tracker, since this page sits beside it. For the house look, follow "How it
looks" in `../writeup/SKILL.md`.

In this skill, "the board" means wherever the project tracks this work's items and their state. With no tracker,
the page's own checklist is the board: keep the item list and each item's state (open, done, reopened) at the top
of the page and update it as answers come in.

## The owner has none of your context

You remember the session; the owner may not. They may open this a day later, between other things, having read none
of the chat. Write and show everything as if for a capable person meeting the work for the first time.

- **Explain before you show.** Each item starts with what the thing is and why it exists, in full sentences. Define
  every name the first time it appears. No half-sentences, no "as discussed", no ids or labels you coined without
  saying what they mean. If a sentence only makes sense with the chat in mind, rewrite it.
- **Hold their hand.** Step by step: where to click, what opens, what they should see when it is right, and what it
  looks like when it is wrong. One action per step. Never "check the modal": say which button, which window, which
  line.
- **Draw it when it has a shape.** An item about structure, flow, layers or states gets a diagram first and the detail in a fold below it; a table of paragraph-long cells means the picture is missing. The table of shapes and what to draw for each is in `../writeup/SKILL.md`, "Draw it when it has a shape".
- **Choose the form, then show it.** Before writing an item, ask how a person best takes this in, and use that:
  the real screen in the app; a table when cases are compared; the few lines of code that prove the claim,
  highlighted, with a `vscode://file/<abs path>:<line>` link to open it; a screenshot; a command with what its output
  should say; a small diagram for a flow. Prose connects the pieces; it does not replace a screen or a table.
- **Say what is not verified.** Anything you did not check is labelled so on the item, with why.

## What to walk through

- **The whole piece of work, end to end, every time.** The page covers everything the task did, from what
  was asked to what is left, whether the owner saw part of it before or not. It is never a delta ("what changed since last
  time") and never carries a version or round label: rebuilding it means rewriting the one page so it is complete again.
  Each item says how we know it is done correctly and shows that proof on the page: the screen in the app (take the
  screenshot with the project's screenshot tool if it has one, otherwise a headless browser or Playwright, logged in
  as a user who can see the record), the
  test that goes red without the change and green with it, the command and the lines of its output that decide it. When
  a proof could not be taken, the item says so and why.
- **PR review findings are not repeated here**: the review has its own page and its own round. The
  walkthrough shows the work and its proof; a fix a review caused appears only as part of the work it changed.
- **Fast mode, only when the owner asks** ("no screenshots", "a faster walkthrough"): still end to end and still with a
  proof per item, but the proof is the command and its deciding output lines or a code excerpt, and no screenshots are
  taken. The page says once, at the top, that it is the fast version and which items would have had a screenshot.
- Everything that waits on the owner: board items waiting on their review or decision, findings they must decide
  on, and anything you changed outside the task (a local env file, disabled data, money spent). With no board: what
  this session changed that they should see.
- In the order they asked for things; decisions after; housekeeping last. Merge what is checked on the same screen.
  Leave out what needs no look.
- Each item ends with the words that close it ("Reply \"login ok\", or say what is wrong"; for a decision, the
  choices spelled out) and the board item it moves.

## The page

One self-contained HTML file in the initiative folder, `writeup/<initiative>/walkthrough.html` (no initiative:
`writeup/walkthrough-<slug>.html`), both under the workspace root. Temporary: rebuilt when items change, never the
source of truth; the board is.

The owner's notes have to come back to you as a message: no buttons or marks on the page, which would stay in their
browser and never reach you. If the owner uses an annotation tool that sends comments on a page back to the agent
(for example Plannotator), use it; otherwise they open the page and reply in chat, item by item. Build it for that:

- A static page: no script, every step visible in one scroll, the checklist down the side as links to each step.
- Each step ends with one line to answer on: "Your answer: \"login ok\", or what is wrong." The intro says how to
  answer: with an annotation tool, comment on each answer line and send; otherwise reply in chat with the step's
  name and your answer.
- Proof that lives elsewhere (the app, another proof page) is a link with one line on what to look at, plus enough on
  the page itself (a small table, the key lines of code) that the step can be judged without leaving it.

Look at it before the owner does: screenshot it at a laptop and a narrow width (the `visual-audit` skill does both,
or run Chrome headless: `<chrome> --headless=new --disable-gpu --hide-scrollbars --window-size=1440,1100
--screenshot=<scratch>/wt.png file://<abs path>`, where `<chrome>` is the Chrome or Chromium binary on this machine)
and read the image. Check nothing runs off
the side (a code block needs `min-width:0` on its grid column), the header shows, and each item fits. Once a
`history.replaceState` call on load left the header unpainted, and unwrapped code pushed the page past the window.

Before you hand it over, read every item cold as someone who saw none of the chat: could they say what it is, follow
each step without guessing, and know what to reply? Fix what fails.

## Walking it together

1. Open the app pages it links to in the owner's browser (`open <url>` on macOS, `start <url>` on Windows,
   `xdg-open <url>` on Linux), then open the walkthrough. With an annotation tool that blocks until the owner sends,
   start it in the background (for Plannotator: `plannotator annotate writeup/<initiative>/walkthrough.html --json`).
   Say in one line that it is open, how many steps, and how to send answers.
2. When the feedback arrives: for each step, move its board item (done on "ok"; back to open with their words as a
   note otherwise), regenerate the board view if the project has one, and answer each comment in chat in step
   order. Small fixes are made and shown again; anything larger becomes an open item.
3. If steps are left unanswered, rebuild the page with only those and open it again.
4. When every step is answered, say in two or three lines what closed, what reopened, and what happens next.

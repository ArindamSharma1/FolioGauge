---
name: ivr
description: "A numbered menu for running things in the current project: set up the stack, run tests, smoke-check services, debug, find docs. Walk to a leaf, get the command with its defaults and options, run it the standard way. New to the repo? Start here. If the project has no menu yet, offers to build one from its README, scripts and CI. Triggers on: 'ivr', 'menu', 'what can I run', 'how do I run', 'how do I set this up', 'smoke test', 'is everything working', 'show me the options', or /ivr."
argument-hint: "[optional: a menu path such as 3.2, or words such as 'smoke']"
---

# /ivr: the menu

The menu is `docs/ivr/README.md` at the workspace root; each branch is `docs/ivr/<n>-<slug>.md`. Read the README first; it names the branch files. (Workspace root and paths: `../_shared/project-context.md`.)

<menu_path> $ARGUMENTS </menu_path>

**No menu yet**
- If `docs/ivr/README.md` does not exist (search for an `ivr` folder first, in case it lives elsewhere), say so in one line and offer to build one. Do not ask the user where the menu is.
- To build it, read the project's instruction files, README, manifest scripts (`package.json`, `Makefile`, `justfile`, `pyproject.toml`), CI config and any `scripts/` folder. Group what you find into level-1 branches, numbered from 1, for example: `1 Set up`, `2 Run`, `3 Test`, `4 Smoke-check`, `5 Debug`, `6 Docs`. Write `docs/ivr/README.md` (the level-1 list, each line linking its branch file) and one `docs/ivr/<n>-<slug>.md` per branch.
- Each leaf in a branch file has: its number (`3.2`), a title, **Command** with defaults filled in, an **Options** table (option, default, what it changes), **Cost** (how long it takes; free, or paid such as LLM tokens or a provider), **Read first** (the doc to open before running, or "none"), and **Result** (where the output lands and what pass looks like).
- Only write leaves for commands you found in the project. Mark a leaf "unverified" until it has been run once. Show the user the level-1 list and say where the files went.

**Navigate**
- No argument: print the level-1 list from the README as a numbered list and wait for a number or words.
- With an argument: jump to the node (a path like `3.2`, or the closest title match; if two match, show both).
- At each level show only that node's children, one line each, with the numbers the menu gives them (`3.1`, `3.2`, never renumbered from 1), plus `0` to go up. Take the full number (`3.4`) or its last part (`4`) as the pick. Never dump the tree.

**At a leaf**
- Show the command with its defaults filled in and the options table, then ask once: "Run with the defaults, or change something? You can also add your own flags." Unstated options take the defaults.
- Before running: open the leaf's Read first link and follow it, and state the Cost line. A leaf whose cost is paid (LLM tokens, a provider) or long needs the person's go-ahead in this conversation naming the exact command.
- Anything over about a minute runs in the background with a log, and you check on it rather than wait on it ("Long jobs run in the background" in `../_shared/working-rules.md`). Never wait on it in the foreground.
- After running: say where the result is (the leaf's Result line), and give the pass/fail in one sentence with the real numbers.

**Keep the menu true.** A workflow with no leaf, or a command that no longer works: fix the leaf in `docs/ivr/` in the same turn. A stale leaf is a bug. A leaf marked "unverified" that just ran cleanly loses the mark.

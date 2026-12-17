---
name: testing-shortcuts
description: Capture and reuse testing knowledge. When testing something, looking for a command, or figuring out how to do something test-related, write guides and scripts so the next time is instant. Triggers on 'test this', 'how do I test', 'get me the ID', 'what's the command for', or /testing-shortcuts.
argument-hint: [what you're trying to test or figure out]
---

The full process lives in "Testing shortcuts" in `../_shared/testing.md`
(skills are thin pointers; the doc is the source). If the project has
its own testing-shortcuts doc, that wins.
Read it and follow it. Context for this invocation: $ARGUMENTS

Short version while you open it: check the project's test guides and
scripts first (often `docs/tests/guides/` and `scripts/testing/`, or a
"Testing" section of the README; `../_shared/project-context.md` says
where else to look), do the task, then capture what you learned as a
topic guide and, where the task had steps, a runnable script. If the
project has no guides folder yet, create `docs/tests/guides/` and say so.

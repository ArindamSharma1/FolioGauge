---
name: write-tests
description: Write tests through one of the documented workflows — blind from signatures (never seeing the implementation) or coverage-driven (seeing the code and what existing tests miss). Both go through the project's test registry when it has one. Triggers on 'write tests for', 'add tests', 'test this module', 'improve coverage', or /write-tests.
argument-hint: [what to test] [--from signatures|coverage]
---

The workflows live in `../_shared/testing.md` (skills are thin pointers;
the doc is the source). If the project has its own testing workflows or
strategy (see `../_shared/project-context.md`), those win.
Context for this invocation: $ARGUMENTS

1. Pick the workflow. `--from signatures` → "Workflow: blind tests from
   signatures" in `../_shared/testing.md`. `--from coverage` →
   "Workflow: coverage-driven tests".
   If the flag is missing, ask the user which one they want, offering
   signatures as the default for a new or contract-shaped surface and
   coverage for an existing suite. If they can't be asked, default to
   signatures for untested surfaces and coverage where tests exist.
2. Read that workflow and follow it. Bind it to this project first,
   without asking: find the test registry and its README if the project
   keeps one (by default `docs/tests/registry/`), the testing strategy
   and environment notes if any (by default `docs/tests/`), and the test
   runner command (instruction files, manifest scripts, CI config). Read
   the environment notes before running anything. A project without a
   registry or strategy doc still gets tests: follow "Strategy defaults"
   in `../_shared/testing.md`, put the tests beside the nearest sibling's
   tests, and do not create a registry unless the user asks.
3. For the signatures workflow, keep the blindness real: the signature
   document is extracted by a separate pass (a sub-agent on a cheap,
   fast model when your environment has one) whose output contains no
   implementation, and the test-writing pass reads only that document
   and the registry. Without sub-agents, write the signature document
   first, then write the tests from it without reopening the source.

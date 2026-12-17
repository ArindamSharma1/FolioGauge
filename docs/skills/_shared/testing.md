# Testing

The testing rules and workflows the testing skills use (`write-tests`, `testing-shortcuts`,
`pre-pr-findings`, `refactor-behavior-audit`). If the project has its own testing strategy, test
registry or environment notes (see `project-context.md`), follow those first and use this page for
whatever they do not cover.

## Strategy defaults

- **Test behaviour, not implementation.** A test names something a user or caller can observe and
  fails when that changes. A test that only mirrors the code's structure breaks on every refactor
  and catches nothing.
- **Put a test where its siblings are.** Find the test of the nearest similar feature. It gives the
  location, the naming, the fixtures and the command.
- **Guards and permission checks get a test first.** A later refactor deletes them silently and
  every suite stays green.
- **A test that has never failed proves nothing.** Before trusting a new test, see it fail without
  the change (or against a broken input) and pass with it.
- **Know what each suite costs.** Record for each suite its command, how long it takes, and what
  it needs running (a database, a server, a browser). Cheap suites run on every change; expensive
  ones run on purpose.
- **Never start a suite while another run is using the same database or stack.** Check first
  (`pgrep -f "[p]ytest"`, `pgrep -f "[j]est"`; the brackets stop the check from matching itself).

## The test registry (optional convention)

Some projects keep a registry: one row per tested behaviour, so "is this tested?" has one place to
look. When the project has one, its README wins. When it has none, do not create one unless the
user asks. When asked, the usual shape is a CSV per area in `docs/tests/registry/`:

| Column | Meaning |
|---|---|
| `id` | stable id, never reused (`ORD-014`) |
| `area` | the feature or module |
| `behaviour` | one sentence a person could check by hand |
| `status` | `planned` or `implemented` |
| `test_file` | path to the test, required when `implemented` |
| `notes` | anything a reader needs |

The rule that makes it worth keeping: **a test is not real until its row says
`status=implemented` and names the file.** Anything else is a plan, not a claim. The row and the
code move in the same change.

## Workflow: blind tests from signatures

For a new surface, or one with a contract (an API, a library function). The test writer never sees
the implementation, so the tests check what the code promises, not what it happens to do.

1. **Extract a signature document.** A separate pass (a sub-agent with a cheap model if available,
   otherwise you, with the rule written down) reads the code and writes only: public functions,
   routes or classes, their parameters and types, return shapes, documented errors, and the doc
   comments. No bodies, no private helpers.
2. **Write the behaviours.** From the signature document alone, list the behaviours to test: the
   main path, each documented error, edge values (empty, zero, maximum, missing optional fields),
   and access rules. Add registry rows if the project has a registry.
3. **Write the tests** from the signature document and the behaviour list only. Do not open the
   implementation while writing.
4. **Run them.** A failure is either a bug in the code or a wrong reading of the contract. Decide
   which by reading the implementation now, and report each case. Never edit a test to match the
   code without saying why.

## Workflow: coverage-driven tests

For an existing suite with gaps.

1. Run the suite with coverage (`jest --coverage`, `vitest --coverage`, `pytest --cov`,
   `go test -cover`) and keep the report.
2. List the uncovered branches that matter: guards, error paths, state changes, anything with a
   bug history. Ignore generated code and trivial getters.
3. For each, write the behaviour in one sentence first, then the test, next to the existing tests
   of that module.
4. Re-run coverage and report what moved, with the denominator ("branches in `orders/`: 61 of 80
   covered, up from 44").

## Testing shortcuts

The second time you work out how to test something, write it down so the third time is instant.

- **Before**: check the project's test guides and scripts (often `docs/tests/guides/`,
  `scripts/testing/`, or a "Testing" section of the README).
- **After**: capture what you learned as a short topic guide (what it tests, the command, what it
  needs running, how long it takes, how to read the result) and, where the task had steps, a
  runnable script beside the others. Link the guide from wherever the project lists its guides.
- A guide or script that turned out wrong gets fixed in the same turn.

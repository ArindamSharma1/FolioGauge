# Taste

Seven rules. `../_shared/tone.md` governs the words; this governs whether the page is honest and worth
reading. These failure modes are specific to a testing report — do not reach for the db-audit
ones.

## 1. Say the fact, not the jargon

"Flaky", "green", "smoke test", "test debt", "coverage gap" — none of them is a thing a person
outside the code can picture. Say what happened. Not "this test is flaky" but "this test passed
in one run and failed in the next". Not "the suite is unstable" but "three tests are failing".
Not "low coverage" but "the admin guard has no test". The jargon feels precise and says nothing.

## 2. One fact is one finding

Forty findings that are the same sentence with different paths is noise dressed as rigour, and it
fails the cold-reader gate — someone reads one thing stretched across forty entries and learns it
once. Eighty-five untested injectables is **one** finding carrying a count of 85. A compile cost
paid by every suite is **one** finding. The characteristic slop of a testing report is a single
true observation repeated per file. Collapse it.

## 3. Never quote coverage as if it meant something

A coverage percentage tells you which lines a test executed, never whether it checked the result.
A file can be 100% covered by tests that assert nothing. If a coverage number appears on the page
at all, it appears next to what it does not tell you. Most of the time the honest line is that
coverage was not measured, and why.

## 4. Every count is auditable against its own evidence

"101 injectables and 16 spec files" both name the command that produced them. Every number in
this audit comes from a grep or a test run someone could repeat and get the same figure. A number
with no command behind it is a number nobody can check, and nobody trusts a number they cannot
check. Where a count is an estimate rather than an exact figure — a hand-rolled harness the runner
does not tally — say so.

## 5. No finding without a consequence

"This has no test" is a description. "Nothing catches it if the admin check is dropped in a
refactor" is a finding. The `why` carries the so-what: name what breaks, and who is looking at
the broken thing when it does. If you cannot write that sentence, you do not have a finding yet —
you have an observation, and observations do not go on the page.

## 6. Cold-reader gate

Run it at step 8, and it is a real pass, not a feeling. One reader gets **only the page** — no
code, no test output, no memory of this conversation — and has to answer two questions:

- What is wrong with these test suites?
- What do I do first?

Where that reader stumbles, the page is wrong, not the reader. A checker who has already seen the
test output cannot tell you the page leans on having seen it. That is the whole reason the gate
exists.

## 7. Pixel gate

The page is not done until someone opened it in a browser and **looked at it.** Not read the
HTML — looked at the rendered result. A score table with a blank row, a run line that reads `NaN`
failed, a card that overflows, a code block that shows raw `&lt;`, a fold whose summary gives nothing away:
none of it shows up in the JSON, and all of it shows up the moment a person looks. Open it. Look.

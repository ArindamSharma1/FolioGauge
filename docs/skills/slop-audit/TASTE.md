# Taste

Nine rules. `../_shared/tone.md` governs the words; this governs whether the page is honest and worth
reading. These failure modes are specific to a slop report — do not reach for the pr-review,
db-audit, or testing-audit ones.

## 1. No finding names or implies an author

Not "AI-generated", not "copy-pasted by someone in a hurry", not "looks auto-generated", not
"boilerplate a junior pasted". You cannot tell whether a human or a model wrote a block, and every
signal that suggests one equally suggests the other. A finding about origin cannot be confirmed or
refuted, and it drops a guess about a person's process into a document their team reads. The
origin also changes nothing — duplicated logic across four files is worth fixing whoever wrote it.
The evidence is the finding. If a sentence would not survive the author being deleted from it, cut
the sentence.

## 2. A nit is not a finding

If nobody would act on it, it does not go on the page. This audit's characteristic failure is
inventing work to look thorough, because there is always something to complain about in any
codebase — a variable that could be named better, a function three lines too long. Slop is a
matter of degree, and the page's job is the stuff worth a person's time, not the stuff a linter
would shrug at. An empty list is a correct answer. If a repo has three findings, report three.

## 3. One pattern is one finding

Fourteen instances of one duplication is one finding with `count: 14` and its two or three worst
instances, not fourteen entries. A page of near-identical findings fails the cold-reader gate —
someone reads one thing stretched across fourteen rows and learns it once. The characteristic slop
of a slop report is a single true observation repeated per file. Collapse it. And do not swing the
other way into a hard cap of ten findings — a cap forces you to drop something real, which is the
same dishonesty as padding pointed backwards. No cap. One finding per pattern.

## 4. Every count is auditable against its own evidence

A duplication percentage names the tool and the command (`jscpd --min-lines 8`, 14 clones). A
suppression count names the grep. Every number on this page came from something someone could run
and get the same figure. A number with no command behind it is a number nobody can check, and
nobody trusts a number they cannot check. Where a count is an estimate rather than an exact figure,
say so.

## 5. Say what breaks, not what the rule is called

"The same date logic sits in 14 places, so a timezone fix has to be made 14 times and one gets
missed" beats "violates DRY". "This `try/catch` swallows the error, so a failed save looks like a
success and the user loses their work" beats "anti-pattern". Name the rule and you have described
the code; name the consequence and you have a finding. If you cannot write the consequence sentence,
you have an observation, not a finding, and observations do not go on the page.

## 6. Plain English, no toolchain jargon

A junior developer and a non-technical stakeholder should both understand what is wrong, why it
matters, and what happens if nobody fixes it. Two sentences each. "Dead code", "cyclomatic
complexity", "coupling", "DRY", "cargo cult" as a label on the page — none of them is a thing a
person outside the code can picture. Say what the code does. The kind names (`cargo_cult`,
`dead_weight`) are internal labels for the dimensions; the finding text is a person talking to a
teammate.

## 7. Say which repos got tools and which got eyeballs

A `jscpd` number and a reading are different kinds of claim, and the page never blurs them. A
finding backed by a tool is `traced`; a finding from reading alone is `suspected` and caps at
severity 3. Every tool that could not run lands in the not-verified section with the exact command,
so the person can upgrade the reading to evidence themselves. Record per repo which path was taken —
tool or eyeball — because it is what the confidence levels on the page actually mean.

## 8. Cold-reader gate

Run it at step 8, and it is a real pass, not a feeling. One reader gets **only the page** — no
code, no tool output, no memory of this conversation — and has to answer two questions:

- What is worth cleaning up here?
- What do I do first?

Where that reader stumbles, the page is wrong, not the reader. A checker who has already seen the
tool output cannot tell you the page leans on having seen it. That is the whole reason the gate
exists.

## 9. Pixel gate

The page is not done until someone opened it in a browser and **looked at it.** Not read the
HTML — looked at the rendered result. A score cell that shows `NaN`, a card that overflows, a
code block that shows raw `&lt;`, a fold whose summary gives nothing away, a worst-repo name that
did not fill in: none of it shows up in the JSON, and all of it shows up the moment a person
looks. Open it. Look.

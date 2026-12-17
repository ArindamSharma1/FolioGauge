# Taste

Nine rules. `../_shared/tone.md` governs the words; this governs whether the page is honest and worth
reading. These failure modes are specific to an autonomy audit — do not reach for the
pr-review, db-audit, testing-audit or slop-audit ones.

## 1. Report the level found, never the level wanted

No gate is softened to make the current state clear it. If the first run says L1, the page says
L1. The request that starts this audit is often a sprint goal ("get us to L3 by Friday") — that
is a fine goal for a person, and a terrible instruction for the instrument. An audit built to
return a particular level is a certificate, and the first person who pokes at it finds it does
not survive contact. What serves the sprint goal is the path to the next gate, not a flattered
number.

## 2. A gap without an executable fix is a complaint

Every gap names the doc to write, the script to add, or the command to document. "There is no
way to diagnose a harness timeout" is not a finding on its own — "the inspect script shows task
metadata but not the subprocess stderr, which is where the timeout appears" is. If you cannot
write the sentence that tells someone what to do next without asking you a follow-up question,
you have an observation, not a finding.

## 3. Present-but-unproven is said out loud, per item

Something that exists on disk but was not run this pass does not clear a gate, and the page says
which command would prove it. A `verify.sh` nobody has run is not evidence the loop closes — it
is a claim, and claims that have not been run are marked exactly that, next to the finding they
would otherwise support.

## 4. Rate the weakest realistic scenario

A page that scores the happy path is measuring nothing an agent will meet at 3am. If a
diagnostic script covers one failure mode cleanly but a different failure mode in the same area
has no path at all, the dimension does not score well because one path works. Ask what happens
on the failure this area has not seen yet, not just the one it was built for.

## 5. No manufactured gaps

An all-clear dimension gets a high score and one sentence. This audit does not need to justify
itself with findings — a workspace that genuinely closes the loop on a stage is a real and
useful result, and inventing friction to look thorough is the same dishonesty as flattering the
level.

## 6. Say the level in words a manager can check

Not "L2". "L2 — an agent can find and explain the problem, but nothing here can confirm a fix
worked without a person looking." The number is shorthand for a sentence, and the sentence goes
on the page. Anyone who has never seen the ladder should be able to read the sentence and know
what changed if the level moves.

## 7. No agent-lifecycle jargon

"Loop closure", "agent-sufficient", "readiness posture" mean nothing outside this document. Say
what an agent can and cannot do: reach the logs, name the cause, make the change, prove it
worked, write it down. If a sentence would only make sense to someone who has read this skill's
own reference file, rewrite it.

## 8. Cold-reader gate

One pass reads only the page — no code, no command output, no memory of the audit conversation —
and has to answer three questions: what level is this workspace at, why, and what do I do first.
Where it stumbles, the page is wrong, not the reader.

## 9. Pixel gate

Nobody ships the page without opening it in a browser and looking at the rendered result. The
ladder is the centrepiece here more than in any sibling skill — a ladder that does not mark the
current level, or that overflows on a narrow window, fails the one thing this page exists to do.
Open it. Look.

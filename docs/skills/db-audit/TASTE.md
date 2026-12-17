# Taste

Five rules. `../_shared/tone.md` governs the words; this governs whether the page is honest and
worth reading. Adapted from the taste notes on the other project — the rules carry over,
the examples are this skill's own.

## 1. Cold-reader gate

Run it at step 9, and it is a real pass, not a feeling. One reader gets **only the page** —
no schema, no entity files, no memory of this conversation — and has to answer two questions:

- What is wrong with these databases?
- What do I fix first?

Where that reader stumbles, the page is wrong, not the reader. A checker who has already
seen the schema cannot tell you the page leans on having seen it. That is the whole reason
the gate exists.

## 2. Provenance on every number

Never "12,000 nulls". Instead: "12,000 of 40,000 rows are null in
`inventory_db.experiment.owner_id`, counted on your local database." Every number on the page
traces back to a row in the column map, and every count says which database it came off and
that it was local. A number with no provenance is a number nobody can check, and nobody
trusts a number they cannot check.

## 3. No unresolvable pointers

No "see the drift section". No bare finding id standing in for a sentence. Every finding is
something you could paste into Slack on its own and it still makes sense. If a finding needs
another finding to be understood, they are one finding.

## 4. End with so-what

A finding that describes a column without saying what breaks is a description, not a finding.
"`price` is a `double`" is a description. "`price` is a `double`, so two rows that should sum
to 10.00 sum to 9.999999999998 and the invoice total is off by a cent" is a finding. The
`why` carries the so-what. If you cannot write it, you do not have a finding yet.

## 5. Pixel gate

The page is not done until someone opened it in a browser and **looked at it**. Not read the
HTML — looked at the rendered result. A score table with a blank row, a card that overflows, a
score that reads `NaN`, a fold whose summary gives nothing away: none of that shows up in the JSON, and
all of it shows up the moment a person looks. Open it. Look.

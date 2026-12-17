# How to write

Everything a person reads follows this page: reports, pages, briefs, commit and PR text, and chat
replies. If the project has its own writing guide, read that too; where the two disagree, the
project's guide wins.

## The rules

- **Write the way you talk.** If you would not say it to the person sitting next to you, do not
  write it.
- **Say what happened with the real thing**: the file name, the number, the error message. Use
  plain words (use, broke, fixed). Leave out grading words (robust, comprehensive, crucial,
  seamless, leverage, canonical, surfaces as a verb).
- **Complete sentences, and fewer of them.** No squeezed fragments ("prod 22/23 ×2"), no drama, no
  epigrams, no "it's not X, it's Y" flourishes.
- **If two bullets share a rhetorical shape, rewrite both as plain statements.**
- **Assume the reader remembers nothing.** Every reference carries its meaning with it, in
  brackets if needed. "The retry job (`RetryQueueService`)", not "the RQS".
- **A count says how much, never what, and gives its denominator**: "22 of the 28 behaviours in
  the registry", not "22 behaviours".
- **Show where things are.** When you name files, folders or a move between them, draw an
  explorer-style tree with paths relative to the workspace root and mark what changed:

  ```text
  services/api/
  ├── src/orders/order.service.ts   ← changed
  └── test/orders.spec.ts           ← new
  ```

  A bare file name, or "the config file", is not enough.
- **Do not make the code a character.** It does not forget, try or decide. Say what the line does
  and who calls it.
- **Say what goes wrong, not what the rule is called.** "The list shows an empty cell when the
  quantity is zero, so out of stock looks the same as never filled in" beats "falsy check on a
  numeric field".
- **Name things by what they are.** Use no word you made up during the work. A code name or an id
  follows the words that explain it and never stands in for them.
- **Say what you did not check.** A report that skipped something is honest when it says so.
- **Chat counts too.** If the page reads like a person and the message announcing it reads like a
  press release, the drift has started.

## Test it

Read it out loud. Any word you would not say to a teammate comes out. Then cover every code name
and id: if the sentences no longer say anything, rewrite them.

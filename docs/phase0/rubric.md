# Review rubric v0.1.0 (draft)

The rubric covers one rendered page at desktop (1440×900) and mobile (390×844) widths, reviewed for an early-career web developer applying for jobs. The model judges the experience in context. Browser measurements supply observable facts.

The report schema (`packages/schema`) enforces these rules:

- **Rubric IDs** use the form `group.item`. They stay stable across rubric versions so findings match across rescans. Add new items; do not rename existing ones.
- **Priority:** the report leads with at most **three high-priority findings**. A high-priority finding is a problem that is likely to make a reviewer leave or misjudge the owner. A medium-priority finding weakens the impression. A low-priority finding is polish.
- **Evidence:** every finding, strength and first-impression reading cites at least one evidence ID from the capture: a screenshot region, a text quote or a measurement. A valid reference shows the evidence exists, not that the judgment is right; human review judges that.
- **Measurements back numbers:** any number or measurable claim (overflow, position, missing labels) must cite a measurement.
- **Missing coverage:** when the capture could not support a group, list it under `coverage.notAssessed` with a plain-language reason. Do not guess.

## First-impression check

At submission, the owner may enter a target role. Judging the page independently, the model reports:

- `perceivedRole`: the role the homepage appears to communicate.
- `firstNoticedProject`: the project a visitor notices first, or `null` if none is visible.
- `matchesTarget`: `yes`, `partly` or `no`. Set this only when the owner gave a target role.
- The evidence for each part, usually the first-screen region plus the heading or intro text.

## Groups and items

### positioning: First impression and positioning
| ID | Question |
| --- | --- |
| `positioning.target_role` | Can a visitor tell which role the owner is targeting within the first screen? |
| `positioning.value` | Is it clear what the owner does or specializes in, beyond a job title? |
| `positioning.contact` | Can a visitor find how to contact the owner without hunting? |

### work: Work and credibility
| ID | Question |
| --- | --- |
| `work.discoverability` | Is the best work easy to reach (in the first screen, or one obvious click away)? |
| `work.project_context` | Does each project say what it is and which technology it uses? |
| `work.contribution` | Where visible, does the page show the owner's role and outcomes, not just titles? |
| `work.links` | Do project entries link to a live demo, source or case study? (Judge visible links only. Linked pages are out of scope for single-page scans.) |

### hierarchy: Visual hierarchy and navigation
| ID | Question |
| --- | --- |
| `hierarchy.first_focus` | What draws attention first, and is it what the owner would want? |
| `hierarchy.reading_flow` | Do type, spacing and layout guide the eye in a sensible order? |
| `hierarchy.navigation` | Does the navigation lead to the work, and are labels clear? |

### mobile_a11y: Mobile usability and accessibility
| ID | Question | Evidence |
| --- | --- | --- |
| `mobile_a11y.overflow` | Does the page fit the phone screen without sideways scrolling? | Measurement |
| `mobile_a11y.readability` | Is text readable and are tap targets usable at the tested size? | Screenshot and measurement |
| `mobile_a11y.accessible_names` | Do buttons, links and images have accessible names? | Measurement |
| `mobile_a11y.contrast` | Is text contrast sufficient? | Measurement only; do not judge contrast from screenshots alone |

## Out of scope for v0.1

These are out of scope: content on linked pages, code quality, hiring likelihood, comparisons with other portfolios, numeric scores, and designer or freelancer criteria.

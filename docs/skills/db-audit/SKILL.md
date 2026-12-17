---
name: db-audit
description: Audit the MySQL databases behind the current project and write it up as one HTML page a person reads in a few minutes — a score out of 5 per database, seven dimension scores (drift, types, integrity, indexes, consistency, growth, waste), and a ranked list of findings, each pointing at the entity file to open to fix it. Reads only, never writes to the database, the entities, or the migrations. Checks that entities and tables agree, that types and keys are right, that indexes exist where you filter, and what breaks at scale. Triggers on - 'audit the database', 'check my schema', 'are my columns right', 'db audit', 'review the database', or /db-audit.
---

# DB audit

Reads the MySQL databases behind the current project and writes up what is wrong with each one, how
bad each thing is, and which entity file to open to fix it. The score comes first, per
database, because the question is "is this schema in good shape", and the rest of the page
explains the number.

It reads. It never writes — not to the database, not to the entity files, not to the
migrations. Every finding is derived from a read-only query and an entity file, nothing else.

Four files in this skill's base directory drive it, plus the house voice doc:

- `../_shared/tone.md` — the house writing voice (plus the project's own writing guide, if
  any). Read it before writing any prose. It governs every string that lands on the page.
- `TASTE.md` — the cold-reader gate, provenance, the pixel gate. Read it before you build the
  page and before you sign off on it.
- `REFERENCE.md` — the closed read-only query set, the column-map spec, the seven readers, the
  rubrics, the word caps, the verify gate, the scoring, and the schema. Read it before writing
  the audit data.
- `audit.example.json` — a complete two-database audit with every field inside its cap. It is
  the working shape for the scoring and verify steps, not a file that ships. Its names are
  sample data.
- `../writeup/SKILL.md` — the page. Step 10 cannot run without it.
- `../_shared/project-context.md` — how to find the backends and their database config
  without asking.

The skill is written for MySQL with an ORM that declares entities in code (TypeORM is the
worked example: `@Entity`, `@Column`, a `typeorm_migrations` table). With another ORM, read
its equivalents (Prisma `schema.prisma` and `_prisma_migrations`, Django models and
`django_migrations`, SQLAlchemy models and `alembic_version`, Sequelize models and
`SequelizeMeta`) and say on the page which ones you used. The project's database must be MySQL
or MariaDB; on any other engine, say so and stop.

The finished page is built by the `writeup` skill, so this audit looks, feels and reads like
every other writeup: same shell, same type, same voice. This skill produces the
content; writeup produces the page.

## What this is not

Not a schema linter and not a rubber stamp. It does not run migrations, generate migrations,
apply SQL, or change a single row. It does not read row bodies — aggregates only, so no real
data lands in a file someone might share. It reports; the fix is always a human editing an
entity and generating a migration. If a database is in good shape it says so, and that is a
finished audit.

## Step 0 — credentials, and it is a hard stop

Before anything runs, ask the person for:

- host, port, user, password
- **every** database name the audit should cover (one per backend that owns a database)

Do not read the password out of `.env`. Do not guess database names because they show up in a
plan file or in the project's setup config; you may name the ones you found and ask the person
to confirm. If the project has more backends than names given, ask again. Nothing else runs until this block is filled.

**Ask for a read-only account.** Read-only is not a promise to keep in prose — ask the person to
connect the audit as a database user that has `SELECT` and `SHOW` and nothing else. Then the
closed query list below is a wall MySQL enforces, not a rule the reader has to remember, and
nothing this skill does can write even by mistake. If the project's own setup connects as `root`
(many local setups do), say plainly that root is the wrong account for an audit and a
`SELECT`-only user is the right one.

**Handle the password like the secret it is.** Never put it on a `mysql` command line —
`mysql -h host -u user -pSECRET` leaves the password in `ps`, in shell history, and in this
tool's own command echo. Write a throwaway option file in the scratchpad, `chmod 600` (a
`umask 077` before you write it does the same), point `mysql` at it with `--defaults-extra-file`,
and delete it the moment the run ends; `MYSQL_PWD` in the environment is the fallback.
`REFERENCE.md` has the exact commands. The password never lands in a file you keep, never in the
report, never in a sub-agent prompt, and never gets printed back.

Connect with that account. The full permitted query set is a closed list in `REFERENCE.md`:
`information_schema` (`columns`, `statistics`, `key_column_usage`, `tables`),
`SHOW CREATE TABLE`, `SHOW INDEX`, the two `sys` index views, aggregate `SELECT`s
(`COUNT(*)`, `COUNT(col)`, `COUNT(DISTINCT col)`, `MAX(LENGTH(col))`), and
`SELECT *` from the ORM's migrations table (`typeorm_migrations` for TypeORM). If a query is not on that list, it does not run. No DDL,
no DML, no selecting row bodies.

## Workflow

**1. Find the backends.** Read each service's database config (TypeORM DataSource, Prisma
schema, Django settings…) rather than assuming a count — a new service next year should just
work. `REFERENCE.md` says how to find the service repos and
which files name the entity globs.

**2. Classify each database.** Compare the rows in the migrations table against the migration
files on disk, and the tables in the database against the entities.

- Every migration present, no unmapped tables → **clean**.
- Unmapped tables present (for example a set carried over from a legacy dump) → **imported**.

This decides how unmapped tables are treated. In a clean database an unmapped table is a real
finding. In an imported one it is expected — it goes under a heading that says no entity maps
these, not filed as a finding. Getting this backwards makes the page scream about nothing. The
provenance goes on the page, per database.

**3. Build the column map.** One row per column, built once, and every reader works from it.
Nothing downstream re-queries MySQL. Each row carries the entity side (declared type, length,
nullable, the explicit `name:`, file and line), the base-class flag, the `information_schema`
side (real type, nullability, default, key, extra, indexes), and the data facts (row count,
null count, distinct count, max length). `REFERENCE.md` has the two rules that stop a page full
of false findings: **never infer a column name**, and **resolve the base class**.

**4. Set the bound.** Over 120 tables, stop and ask whether to scope down. Around 65 is
expected and fits one run.

**5. Seven readers in parallel.** Launch seven sub-agents at once, on a mid-tier model
("Delegation" in `../_shared/working-rules.md`; without sub-agents, run the readers yourself
one after another and say so on the page). Each gets the same small pack — the column-map slice
it needs, the provenance, the rubrics, `../_shared/tone.md`, the word caps — and nothing else.

| Reader | Gets | Looks for |
|---|---|---|
| **drift** | full column map, both sides | Entity says one thing, table says another. Type, length, nullability, a column in one and not the other. |
| **types** | column map plus data facts | Money in `double`, dates in `varchar`, an enum living as free text, `utf8` instead of `utf8mb4`, `TIMESTAMP` and its 2038 ceiling. |
| **integrity** | column map, FK and unique data | Missing foreign key, FK-by-convention with no constraint, missing unique, nullable where nothing handles null, a tenant table with no tenant column. |
| **indexes** | column map, `SHOW INDEX`, the `sys` views | No index where you filter or join, an index nothing has used, two indexes doing the same job, a charset mismatch on join columns that silently skips an index. |
| **consistency** | column map across all tables in one database | This table does not look like the other 46. Naming, type choices, the shape everything else uses. **Audits the base columns once here.** |
| **growth** | column map plus row counts | Fine at 200 rows, painful at 2 million. `int` PK on a growing table, unbounded text, a column that is really a list. |
| **waste** | column map plus usage evidence | Columns and tables nothing reads. |

**Seventh, only when there is more than one database: cross-database.** It gets only the shared
surface from both sides — tenant ids, user ids, shared enums, anything one service writes and
another reads. Not the full map. These findings are invisible to every other reader and are
usually the most valuable thing on the page.

Base-class columns are audited **once**, by the consistency reader, and produce **one finding
each, not one per table.** `requestId` being camelCase in a snake_case schema is one finding,
not sixty-four.

**6. Verify every finding, one table at a time.** Group findings by table first and open each
table once, checking every finding that cites it in the same pass. This is where duplicates
collapse, each finding gets `traced` or `suspected`, and you count what you dropped. `suspected`
caps at severity 3, always. The gate is in `REFERENCE.md`.

**7. Rank, then rate.** Seven dimensions, each out of 5, `null` for one the schema does not
touch: drift, types, integrity, indexes, consistency, growth, waste. Overall is the mean of
the ones that apply, to one decimal, **per database** — no combined average across databases.
Then the overrides: a sev 5 in a database forces that database's overall to 1, a sev 4 caps it
at 4.4. Severity caps: `naming` never above 2, `waste` never above 3 unless the column also
holds personal data. Name each database's weakest dimension as what to fix first.

**8. Read the bands back.** Blockers (5 and 4), Major (3), Minor (2 and 1). Ask the plain
question at each: would you hold a release for anything under Minor? Then it is not minor. Then
enforce the word caps from `REFERENCE.md`.

**9. Run the cold-reader gate.** From `TASTE.md`. One pass reads only the page and has to say
what is wrong and what to do first. Where it stumbles, fix the page.

**10. Build the page with the `writeup` skill.** Invoke `writeup` and follow it: read
`../_shared/tone.md`, build one self-contained HTML page with its own `<style>`, following "How it looks" in `../writeup/SKILL.md`, and set the `<title>`.
The audit JSON is the working shape you scored against — it never ships, and there is no JSON
island on the page.

One of writeup's rules bends here, deliberately, and only this far: writeup bans scores,
severities and next-steps sections **nobody asked for**. This audit is asked for exactly those —
the score out of 5, the per-dimension scores, the severity per finding and the decisions table
ARE the content. They go on the page as plain sentences and plain tables, not as meters, badges,
drawers or colour-coded chips.

Escape `<` as `&lt;` in every value you put on the page. A column name or a column default read
off the database can carry markup, and unescaped it disappears into the page instead of being
shown.

Then **open it in a browser and look at it.** Not review the HTML — look at the rendered
result. The page is not done until someone has (`TASTE.md`, the pixel gate).

Output goes to **`docs/db-audit/<name>-<date>-<time>.html`** at the workspace root
(`../_shared/project-context.md`). Create the directory if it is not there. `<name>` is the
joined database names, `<date>` is `YYYY-MM-DD`, `<time>` is `HHMM`, so a run reads
`auth_db-inventory_db-2026-08-09-1432.html`. In a multi-repo workspace, never write into a
service repo — one page covers every database and does not belong in any one of them. That HTML file is the
only artifact this skill produces — no JSON, no markdown summary, no scratch notes left
behind anywhere in the repo.

**11. Report back.** Where the file went, each database's score and the one sentence behind it,
how many findings at each severity, and plainly, anything you could not follow.

## How fixes are written

This is the rule that matters most, and it is easy to get wrong.

Nobody fixes this database by running SQL. The flow is: edit the entity, generate the migration
from it, run the migration. So a `fix` that hands someone an `ALTER TABLE` points them at the
wrong file — and worse, SQL applied by hand produces a database the entities no longer describe,
which is the exact drift this skill exists to catch. The report would be manufacturing its own
findings for next time.

Every finding carries `fix_in`:

| `fix_in` | Means | The `fix` names |
|---|---|---|
| `entity` | Edit the decorator, generate the migration | the entity file, the property, the decorator change |
| `migration` | No entity to edit — an unused index, an orphan table | what the hand-written migration has to do |
| `upstream` | The fix is in a shared package the entities inherit from (a base-entity library) | the package, and that nobody in this repo can close it |

An `upstream` finding can still be sev 4. It just cannot be closed here, and saying that plainly
beats filing it as if it were a quick edit.

The page carries one line, once, near the testing section: generate the migration, then read it
before running it, because `migration:generate` will happily emit a column drop from a property
you deleted.

## Honesty rules that go on the page

Each of these appears **once**, near the top, not repeated per finding:

- Every row count came from a local database with light data. It is a local number, not a
  production one. Growth findings are about shape, not measured pain.
- When the entities inherit columns from a shared base-entity package, the version declared in
  each `package.json` may differ from the one installed. The base columns read here may not be
  the ones a teammate has. Confirm the installed version and say it on the page.
- This was read, not run. No migration was generated and nothing was applied.

## Cadence

- Finding `id` values are permanent. Add findings freely, never rename, delete when fixed rather
  than marking them done. An old finding sitting in a report is how people stop trusting it.
- Say plainly, on the page, that this was read and nothing was run.

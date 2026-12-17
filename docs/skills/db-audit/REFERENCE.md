# DB audit — Reference

## Which backends

The project may be one repo with one backend, or several repos side by side, each with its own
database (`../_shared/project-context.md`). Find the backends, do not assume them — a fresh
checkout can have a different set than one that has been running a while. For TypeORM:

```bash
ROOT=$(git rev-parse --show-toplevel)
grep -rlE --include='*.ts' 'new DataSource\(|TypeOrmModule\.forRoot' "$ROOT" \
  --exclude-dir=node_modules --exclude-dir=dist
```

(For another ORM, search for its config: `schema.prisma`, Django `DATABASES`, SQLAlchemy
`create_engine`, Sequelize `new Sequelize(`.) Read each config for how entities are discovered
and confirm the shape:

- Is the schema managed by migrations (`synchronize: false`, `migrationsRun: false` in TypeORM)
  or by auto-sync? With auto-sync on in the live path, drift findings mean something different;
  say so on the page.
- Which database engine the live path uses. This skill reads MySQL/MariaDB only.
- Entity globs or model modules: read the file, do not hardcode them.
- Migration commands are the real ones the fix depends on: find them in the backend's
  `package.json` scripts (for TypeORM usually `migration:generate` and `migration:run`), where
  migrations live, and which table tracks them (`typeorm_migrations` by default).

## Connecting

Two things settle the safety of the whole audit before a single query runs.

- **Use a `SELECT`-only account.** Ask for a database user that has `SELECT` and `SHOW` and
  nothing else. The query set below is then a wall the database enforces, not a rule the reader
  has to keep. Many local setups connect as `root` — root is the wrong account for an audit,
  because nothing but discipline would stop a stray write. A one-off read-only user costs a
  minute to make:

  ```sql
  CREATE USER 'auditor'@'%' IDENTIFIED BY '...';
  GRANT SELECT, SHOW VIEW ON <database_1>.* TO 'auditor'@'%';   -- one line per database
  GRANT SELECT, SHOW VIEW ON <database_2>.* TO 'auditor'@'%';
  GRANT SELECT ON sys.* TO 'auditor'@'%';   -- for the two sys index views
  ```

- **Never put the password on the command line.** `mysql -pSECRET` leaks the password into
  `ps`, into shell history, and into this tool's own command echo. Write a throwaway option
  file in the scratchpad, lock it down, point mysql at it, and delete it when the run ends:

  ```bash
  umask 077                      # so the file is created 0600
  cf="$SCRATCH/.audit.cnf"
  printf '[client]\nhost=%s\nport=%s\nuser=%s\npassword=%s\n' \
    "$DB_HOST" "$DB_PORT" "$DB_USER" "$DB_PASS" > "$cf"
  mysql --defaults-extra-file="$cf" --batch --raw -N \
    -e "SELECT COUNT(*) FROM \`user\`" <database>
  rm -f "$cf"
  ```

  `MYSQL_PWD` in the environment is the fallback if a defaults file is awkward. Either way the
  password never lands in a file you keep, never in the report, never in a sub-agent prompt, and
  never gets printed back. Interpolate identifiers (table and column names) inside backticks —
  they come from the database's own catalog, so this is about not breaking on an odd name, not
  about injection.

## The read-only query set — a closed list

If a query is not on this list, it does not run. No DDL, no DML, and the only full-row reads are
the migration-history table and the two `sys` index views, which hold schema metadata, never
user data — everything against a real table is an aggregate.

| Query | For |
|---|---|
| `SELECT ... FROM information_schema.columns WHERE table_schema = ?` | real type, length, nullability, default, extra, key |
| `SELECT ... FROM information_schema.statistics WHERE table_schema = ?` | index membership and column order |
| `SELECT ... FROM information_schema.key_column_usage WHERE table_schema = ?` | foreign keys and the columns they cover |
| `SELECT ... FROM information_schema.tables WHERE table_schema = ?` | table list, engine, collation, approx rows |
| `SHOW CREATE TABLE \`t\`` | the exact DDL, charset, FK clauses |
| `SHOW INDEX FROM \`t\`` | cardinality, uniqueness, nullability per index |
| `SELECT * FROM sys.schema_unused_indexes` | indexes nothing has read |
| `SELECT * FROM sys.schema_redundant_indexes` | two indexes doing one job |
| `SELECT COUNT(*) FROM \`t\`` | row count |
| `SELECT COUNT(\`c\`), COUNT(DISTINCT \`c\`), MAX(LENGTH(\`c\`)) FROM \`t\`` | null count, distinct count, max length |
| `SELECT * FROM <migrations table>` (`typeorm_migrations` for TypeORM) | which migrations ran, for provenance |

Aggregates only. `COUNT(col)` counts non-null, so `COUNT(*) - COUNT(col)` is the null count —
no row body is ever selected, so nothing a person would not want in a shared file lands in one.

## Building the column map

One row per column, built once. Every reader works off it and nothing re-queries MySQL.

| From | Fields |
|---|---|
| Entity file | declared type, length, nullable, the explicit `name:`, `file`, `line` |
| Base class | the nine inherited columns, flagged `inherited: true` |
| `information_schema` | real type, real nullability, default, key, extra, indexes |
| The data | row count, null count, distinct count, max length |

Two rules, and missing either fills the page with false findings:

- **Never infer a column name.** Check whether the ORM config sets a naming strategy (TypeORM
  `namingStrategy`, Prisma `@map`, Django `db_column`). Without one, read the `name:` off each
  `@Column`; where it is absent the column name **is** the property name, verbatim — a
  camelCase `requestId` is literally `requestId` in MySQL.
- **Resolve the base class.** Entities often extend a base entity (in the repo or in a shared
  package under `node_modules`) that defines columns appearing in **no** entity file: typically
  `id`, `uid`, `version`, `created_at`, `updated_at`, `created_by`, `updated_by`, `is_active`.
  Built from entity files alone they go unaudited across every table. Open the base class the
  entities actually extend, and when it comes from a package, read the installed version — it
  may differ from the one declared in `package.json`.

## Keep it short

The page is read in a few minutes or it does not get read. Every field has a word cap:

| Field | Cap | Field | Cap |
|---|---|---|---|
| database `verdict` | 18 | finding `title` | 10 |
| dimension `why` | 12 | finding `what` | 20 |
| honesty line | 30 | finding `why` | 45 |
| `provenance_note` | 20 | finding `fix` | 30 |
| unmapped `note` | 12 | finding `evidence` | 25 |

**Plain words.** `../_shared/tone.md` governs. If a word would make you pause reading the sentence aloud to
a teammate, it is the wrong word.

## Severity, 1 to 5

Graded against what the schema will actually do. **5 is worst.**

**5 — Corrupts or loses data, or returns silently wrong results.** A type that truncates real
values, a missing unique that lets duplicates through where code assumes one row, a charset that
mangles stored text. Someone gets a wrong number and never knows.

**4 — Wrong for a real case the schema is meant to hold.** Money in `double`, a foreign key
enforced only by convention so orphans accumulate, a `TIMESTAMP` column that dies in 2038, a
non-null the app does not always fill. Works today, fails on real data.

**3 — Real problem, small blast radius.** A missing index on a column you filter, an enum stored
as free text, a nullable column nothing sets, a table that will hurt at scale but not yet.

**2 — Friction, not a defect.** Naming that does not match the other tables, a column wider than
it needs to be, a `varchar(255)` holding a two-letter code.

**1 — Nit.** A stray index, a column commented out in the entity but still present, a harmless
default mismatch.

### The three bands

Derived from `sev`, never stored, so the two cannot drift apart. The page groups findings inside
each entity file, but the band is what tells a reader what a severity means for shipping:

| Band | Severity | Means |
|---|---|---|
| Blockers | 5 and 4 | Fix before the next release. Real data is at risk. |
| Major | 3 | Real problems. Fix them, here or in a follow-up you have agreed. |
| Minor | 2 and 1 | Friction and nits. Living with them is fine. |

This is also the sharpest check on a severity. If something sits in Blockers and you would ship
the next release without fixing it, it is not a 4. Read the bands back before publishing.

Two rules that keep the numbers honest:

- **`suspected` caps at 3.** If you would have to run the app or watch production to be sure, it
  cannot go above 3. Certainty is part of the score.
- **`naming` never above 2**, and **`waste` never above 3** unless the column also holds personal
  data — an unread column full of emails is worth more than an unread flag.

## Kinds and dimensions

Unlike a code review, the kind and the dimension are **not** one-to-one, so `dimension` is stored
on the finding. `cross_db` is the reason: a cross-database mismatch feeds whichever dimension it hurts.

| Kind | Usual dimension | It means |
|---|---|---|
| `drift` | drift | Entity and table disagree — type, length, nullability, a column on one side only |
| `type` | types | The column type is wrong for what it holds |
| `integrity` | integrity | A missing key, a missing constraint, a null nothing handles |
| `index` | indexes | No index where you filter, an unused index, two doing one job |
| `naming` | consistency | A name or shape that does not match the rest of the schema |
| `growth` | growth | Fine now, painful at millions of rows |
| `waste` | waste | Nothing reads this column or table |
| `cross_db` | integrity or consistency | One service writes it, another reads it, and the two disagree |

## Scoring — per database, never combined

Averaging two unrelated schemas gives a number that means nothing, so each database keeps its own
score and its own seven dimension scores.

- Seven dimensions, each out of 5. A dimension the schema does not touch gets `score: null` and
  drops out of the maths. A dimension with no findings scores 5.
- **Overall is the mean of the dimensions that apply, to one decimal.** Write `3.0`, not `3`. It
  is the average of the seven dimension scores printed under it, so anyone can check it by eye.
- Two overrides on top, both of them:
  - **Any sev 5 in that database forces its overall to 1.** A schema that loses data is not
    averaged away by six clean dimensions.
  - **Any sev 4 in that database caps its overall at 4.4**, so it can never read "Good" with an
    open blocker.
- **Name the weakest dimension** per database — the page prints "Fix first: integrity" under that
  card's dimension scores. The mean says how the schema reads; the weakest says where to start.

The findings set a ceiling and judgment can only lower it. Score below the ceiling when something
real is not captured by any single finding, and say what in the `why`. Never score above it.

## Ranking

Deterministic, so two runs produce the same page:

1. Higher `sev`.
2. `traced` before `suspected`.
3. Kind order: `drift`, `type`, `integrity`, `index`, `naming`, `growth`, `waste`, `cross_db`.
4. Database name A to Z, then table A to Z, then column A to Z.

Write the result into `rank` from 1. **The page renders in array order and never re-sorts**, so
`findings` must arrive sorted.

## Verify before reporting

Nothing a reader hands you goes in unchecked.

- Group findings by table and open each table **once**, checking every finding that cites it in
  the same pass.
- Re-check the cited `information_schema` row and the entity `file:line`. Does the table really
  say what the finding claims? If not, drop it.
- **Check the column name was read, not inferred.** The single most common false finding here is
  "entity says `ownerId`, table has no such column" when the column is `owner_id` because the
  `@Column({name:'owner_id'})` was skipped. Re-read the decorator.
- **Base columns: one finding each, not one per table.** If two readers both raised `requestId`
  is camelCase, that is one finding, `inherited: true`, filed once.
- Unmapped tables on a **clean** database are findings. On an **imported** one they are expected
  and go in the unmapped section, not the findings list.
- Merge duplicates on `database + table + column` plus root cause. Keep the clearest wording,
  take the higher severity.
- Count what you drop into `checked`. It renders, so a short report reads as deliberately short.

A clean database is a real result. If nothing survives for one, its card still scores and the
findings list says so.

## The `[Assumption]` convention

Most of an audit is fact — a type, a count, a missing index are all read straight off the
database. The useful parts, what breaks and who it hurts, are a reading of that. A reader cannot
tell them apart unless you say so.

Prefix any inferred sentence with `[Assumption]`. The page turns the marker into a small tag. A
count you queried is a fact. "This will lock the table at two million rows" is an assumption.

## Schema

```json
{
  "audited": "How this was made and how much to trust it.",
  "declared_base_version": "^3.1.36 (core) / ^3.1.30 (custom)",
  "installed_base_version": "3.1.43",
  "honesty": [
    "Every row count is from a local database with light data, not production.",
    "node-common is declared at ^3.1.36 / ^3.1.30 but 3.1.43 is installed. Base columns may differ from a teammate's.",
    "This was read, not run. No migration was generated and nothing was applied."
  ],

  "databases": [
    {
      "id": "auth_db",
      "name": "auth_db",
      "service": "auth-api",
      "provenance": "clean",
      "provenance_note": "All migrations present, no unmapped tables.",
      "tables": 17,
      "score": 3.4,
      "verdict": "One spoken sentence, 18 words.",
      "fix_first": "integrity",
      "dimensions": [
        { "id": "drift",       "label": "Drift",       "score": 3,    "why": "12 words naming what set it." },
        { "id": "types",       "label": "Types",       "score": 4,    "why": "..." },
        { "id": "integrity",   "label": "Integrity",   "score": 2,    "why": "..." },
        { "id": "indexes",     "label": "Indexes",     "score": 4,    "why": "..." },
        { "id": "consistency", "label": "Consistency", "score": 3,    "why": "..." },
        { "id": "growth",      "label": "Growth",      "score": null, "why": "No table large enough to matter." },
        { "id": "waste",       "label": "Waste",       "score": 5,    "why": "..." }
      ],
      "unmapped": []
    }
  ],

  "findings": [
    {
      "id": "core-user-email-varchar-255", "rank": 1, "sev": 4,
      "kind": "type", "dimension": "types", "confidence": "traced",
      "database": "auth_db", "table": "user", "column": "email",
      "entity_file": "src/auth/entity/user.entity.ts", "entity_line": 41,
      "fix_in": "entity", "inherited": false,
      "title": "10 words. A statement, not a label.",
      "evidence": "254 of 3,200 rows hit 255 chars in auth_db.user.email, local db",
      "what": "One spoken sentence, factual only, never carries [Assumption].",
      "why": "Up to 45 words. Inferred sentences carry [Assumption].",
      "fix": "What to do, 30 words, names the entity and decorator. Never an ALTER."
    }
  ],

  "checked": { "raised": 41, "kept": 12, "dropped": 29 }
}
```

## Field rules

| Field | Marked? | Notes |
|---|---|---|
| `id` | — | **Permanent.** `<db>-<table>-<column>-<problem>`. Never rename after publishing. |
| `rank` | — | Integer from 1. The page renders in this order. |
| `sev` | — | 1 to 5, 5 worst. `suspected` caps it at 3, `naming` at 2, `waste` at 3. |
| `kind` | — | One of the eight. |
| `dimension` | — | Which of the seven dimensions it feeds. Stored, because `cross_db` is not 1-to-1. |
| `database` | — | Which database. Drives which card the finding scores against. |
| `table` `column` | — | **The real names, copied not inferred.** The column name is read off the `@Column`. |
| `entity_file` `entity_line` | — | Where the fix goes. Null only for `fix_in: migration` with no entity. |
| `fix_in` | — | `entity`, `migration`, or `upstream`. Decides what the `fix` names. |
| `inherited` | — | `true` for a base-class column. Filed once, shown in the base-columns section. |
| `confidence` | — | `traced` means read off the database and entity. `suspected` means you would have to run it. |
| `evidence` | — | **The numbers behind it, with provenance.** Which database, that it is local. 25 words. |
| `what` | never | One factual sentence. **Never carries `[Assumption]`.** |
| `why` | yes | Consequences and intent. Inferred sentences marked. Ends with the so-what. |
| `fix` | yes | Names the entity file and decorator change. **Never an `ALTER TABLE`.** |
| `checked` | — | Honesty counters. Renders in the footer. |

## Page anatomy

Built by the `writeup` skill (own `<style>`, per "How it looks"): one column, plain HTML, no scripts, nothing
interactive. Everything is on the page — no drawers, no meters, no badges.

A `<div class="card">` per database at the top, each with its own score, its seven dimension
scores as a small table, its provenance line, and its one-sentence verdict. **No combined
average.**

Then the honesty lines, once. Then the findings, **grouped by entity file** — someone opens
`experiment.entity.ts` once and clears four things. Then a quiet **base-columns section**, set
apart because it applies everywhere and is fixed upstream. Then, only on an imported database, an
**unmapped-tables section**, listed plainly and not styled as findings.

Each finding is a short run of prose in this order, so a reader can stop anywhere and still
have got something: the title as a heading with the severity said in words, the short version
(`what`) as one factual sentence, why it matters (`why`), the evidence line in a `<pre>`,
the fix, then `entity_file:line` and the facts. Where the page runs long a finding's evidence goes in a
`<details class="fold">` whose closed summary already states the outcome as a full sentence.

## Worked example

`audit.example.json` is a complete two-database audit: one clean database and one imported,
findings across every kind and severity, one `inherited` base-column finding, one `cross_db`
finding, one `upstream` fix, a dimension scored `null`, and an unmapped-tables list. Every field
is inside its cap, so it doubles as proof the caps are livable. It is the working shape for the
scoring and verify steps —
drop it into the template and every branch of the renderer runs.

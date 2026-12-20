# FolioGauge

FolioGauge helps people improve their portfolio before they apply for jobs. You submit a public portfolio URL, and an AI reviews the rendered page at desktop and mobile widths. It returns a short, prioritized list of changes, each tied to evidence you can see: a screenshot region or a quote from the page. You make a change, rescan, and the report shows what the new capture confirms as fixed.

> **Status (December 2026):** FolioGauge is being rebuilt from scratch, and Phase 0 is in progress. The report schema, sample reports and rubric draft exist. Capture, review and the app are not built yet.

## How a scan works (target design)

1. **Submit.** You enter a public portfolio URL and, optionally, the role you're targeting.
2. **Capture.** A sandboxed browser (Playwright) renders the page at desktop and mobile widths, takes screenshots, and extracts the visible text and links. Each piece of evidence gets an ID. The browser can reach public web addresses only.
3. **Review.** A hosted multimodal model reviews the screenshots and text against a rubric:
   - first impression and positioning
   - work and credibility
   - visual hierarchy and navigation
   - mobile usability and accessibility

   It also says which role the homepage appears to target and which project a visitor notices first.
4. **Validate.** Every finding must cite real evidence IDs. Quotes are checked against the captured text, and numbers against browser measurements. Anything the scan couldn't see is marked as incomplete coverage instead of being guessed.
5. **Report and rescan.** The report leads with up to three high-priority fixes. On a rescan, a finding is marked resolved only when the new capture shows the fix.

## Roadmap

| Phase | Goal |
| --- | --- |
| 0. Rubric and evaluation set | Draft the rubric, a sample report and the report schema. Label a set of test portfolios and fixtures. |
| 1. AI scan prototype | Run a local command that captures a page and gets a structured review from a hosted model. Compare models on quality, cost and latency. |
| 1.5 Pilot | Show reports to 3–5 early-career web developers. At least one person makes a change and verifies it on rescan. |
| 2. End-to-end beta | Build the web app, API, sign-in, Postgres, job queue, private reports and rescan comparison. |
| 3. Calibrate and grow | Measure verified fixes and repeat use, then choose what to build next. |

Each phase has exit criteria in [REBUILD_PLAN.md](REBUILD_PLAN.md).

## Proposed stack

Each choice is confirmed when its phase begins. Phase 1 needs only the capture worker, the review adapter, the shared schemas and a local report page.

- **Frontend:** Vite, React, TypeScript, TanStack Router and Query, Tailwind CSS, shadcn/ui
- **API:** Fastify on Node 22 LTS
- **Shared contract:** Zod schemas in `packages/schema`
- **Database:** self-hosted PostgreSQL with Drizzle migrations; pg-boss job queue
- **Auth:** Better Auth with database sessions (invite-only beta)
- **Capture:** Playwright
- **AI review:** a hosted multimodal model API behind a provider-neutral adapter. The proposed default is Claude Sonnet 5.5, pending the Phase 1 comparison.
- **Tooling:** pnpm workspaces, Vitest, Playwright end-to-end tests, ESLint, Prettier, Docker Compose

All services run on infrastructure the project controls. The only external service is the model API, which receives captured evidence only and runs under per-scan and monthly spending limits.

Planned layout:

```
apps/web          React frontend
apps/api          Fastify API
workers/capture   Playwright capture worker
services/review   hosted model adapter
packages/schema   shared Zod report schema
db/migrations     versioned SQL migrations
fixtures/         controlled test portfolios
```

## Legacy app

The original React/Vite + FastAPI prototype was removed on 2026-12-20. Its last state is preserved at the `legacy-final` git tag, and [REBUILD_PLAN.md](REBUILD_PLAN.md) has a full audit of it.

## Development (what runs today)

Requires Node 22 or later. pnpm is used through corepack.

```bash
corepack pnpm install
corepack pnpm test              # schema and validation tests
corepack pnpm typecheck
corepack pnpm validate:samples  # check fixtures/samples against the schema
corepack pnpm capture:fixtures  # re-capture the synthetic sites (needs Chromium; see below)
```

The first time on a machine, run `corepack pnpm exec playwright install chromium` in `workers/capture`.

- `packages/schema`: Zod schemas for captures and reports, plus evidence validation
- `fixtures/sites`: seven synthetic portfolios with planted issues; `fixtures/captures`: their real captures
- `workers/capture`: pinned Playwright, with a local-only fixture capture script
- `fixtures/samples`: typical, incomplete and strong sample reports, written against real captures
- `fixtures/eval`: evaluation set manifest and labeling rules (not yet labeled)
- `docs/phase0/rubric.md`: review rubric v0.1.0 (draft)

## Contributing

Start with [AGENTS.md](AGENTS.md) for working rules, task routing and verification. [REBUILD_PLAN.md](REBUILD_PLAN.md) covers architecture and milestones, and [docs/skills/index.md](docs/skills/index.md) lists reusable workflows.

## License

See [LICENSE](LICENSE).

## Contact

**Arindam Sharma**: [GitHub](https://github.com/ArindamSharma1) · [LinkedIn](https://www.linkedin.com/in/arindam-sharma-ab4712251/)

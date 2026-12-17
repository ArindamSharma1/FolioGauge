# FolioGauge

FolioGauge helps people improve their portfolio before they apply for jobs. You submit a public portfolio URL, and an AI reviews the rendered page at desktop and mobile widths. It returns a short, prioritized list of changes, each tied to evidence you can see: a screenshot region or a quote from the page. You make a change, rescan, and the report shows what the new capture confirms as fixed.

> **Status (December 2026):** FolioGauge is being rebuilt from scratch. The new app has no runnable code yet. Work starts with the Phase 1 prototype described below. The React/Vite app, FastAPI backend and Supabase integration in this repository are the **legacy** implementation, kept as reference.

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

## Legacy app (reference only)

The current checkout contains the original prototype:

- `src/`: React 19 + Vite frontend with a mock login
- `backend/`: FastAPI service with a static-HTML heuristic scanner and Supabase storage

Its scores come from HTML heuristics, not an AI review. Some features it advertised were never implemented. [REBUILD_PLAN.md](REBUILD_PLAN.md) has a full audit. If you need to run it:

```bash
npm install
npm run dev                     # frontend (on Windows use npm.cmd)
pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --reload   # backend, needs Supabase config
```

## Contributing

Start with [AGENTS.md](AGENTS.md) for working rules, task routing and verification. [REBUILD_PLAN.md](REBUILD_PLAN.md) covers architecture and milestones, and [docs/skills/index.md](docs/skills/index.md) lists reusable workflows.

## License

See [LICENSE](LICENSE).

## Contact

**Arindam Sharma**: [GitHub](https://github.com/ArindamSharma1) · [LinkedIn](https://www.linkedin.com/in/arindam-sharma-ab4712251/)

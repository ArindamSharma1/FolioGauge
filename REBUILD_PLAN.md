# FolioGauge rebuild plan

## Product direction

FolioGauge helps someone preparing a portfolio for job applications decide what to improve before they share it. They submit a public URL, an AI reviews the rendered portfolio, and the report shows what the reviewer observed, why it matters, and what to change. The owner can rescan after editing the site and review what improved. A score can summarize the review once the rubric is calibrated against human evaluations.

Build a new frontend, API, worker and database schema from a clean scaffold. The initial backend and database run on infrastructure we control, starting on a local machine. The old checkout documents the original idea and its lessons. The stack and initial audience below are proposals. Model inference uses a hosted multimodal model API first, paid per use, while the rest of the stack stays on infrastructure we control. Local models remain an option to compare later on cost or privacy grounds.

Start with early-career web developers applying for roles. Use one job-application review rubric for the beta. The existing product also addresses designers and freelancers, but case-study critique and client-facing credibility require distinct rubrics and examples. The first audience is a proposal to test with users during discovery.

## What the current checkout does

This audit covers `master` at `e048500`. The legacy code was removed from the working tree on 2026-12-20 and is preserved at the `legacy-final` tag, so the file links below resolve only at that tag. Later commits up to `3abcf45` added documentation and skills only; the application audit was not repeated. The repository combines a React 19 and Vite single-page app with a separate Python FastAPI backend. Supabase is the intended backend for account and report data. Vercel configuration covers frontend routing. The README describes Next.js, Prisma, browser capture, an LLM and GitHub enrichment. Those describe ambitions or a different architecture than the one in the checkout.

| Area | What is present in the checkout |
| --- | --- |
| User journey | The landing page leads to a URL scanner and a profile area with scan history, charts, usage, and account controls. The scan page handles submission, persona selection, report rendering, and ancillary tools. See [routes](src/App.jsx) and [scan page](src/Components/pages/ScanPage.jsx). |
| Identity | The frontend supplies a fixed mock admin session in all environments. Login, signup, password update, sign-out and deletion are simulated or no-ops. The API still requires a signed Supabase JWT, so the mock token cannot complete authenticated API requests against this backend. See [frontend auth](src/supabaseClient.js), [API auth](backend/app/auth.py) and [profile](src/Components/pages/ProfilePage.jsx). |
| Capture | The API fetches just the submitted page over HTTP and parses its original HTML. It counts headings, links, paragraphs, images and button-like elements and looks for metadata, font links and basic framework hints. Client-rendered content, layout, contrast, and browser performance are outside that capture. See [scanner](backend/app/scanner.py). |
| Analysis | Recruiter, design lead and client change heuristic weights or copy. Questions and answers are predefined, the bio tool uses fixed prefixes or truncation, and benchmark percentiles are derived from heuristics without a comparison dataset. The checkout contains no model integration, repo analysis, originality detector or hiring probability model. See [analyzer](backend/app/analyzer.py). |
| History and entitlements | The API is designed to write scan rows and daily usage in Supabase and returns the latest ten scans. The live response and stored report have different fields. The API omits category scores from its immediate response and omits persona and benchmarks from its saved result. History views fall back to recruiter, and the score chart mixes scans across URLs and personas. Quota checks and writes run separately, so concurrent requests can pass the same check. See [API](backend/app/main.py), [limits](backend/app/limits.py) and [history charts](src/Components/ui/charts/). |
| Exports and billing | Text export is implemented in the browser. The Figma JSON and branding palette use fixed values. The mockup is an iframe and its PNG button closes the modal. PDF export and billing checkout are absent. Backend daily limits are 3, 5 and 50, and the pricing and FAQ screens make conflicting quota and feature claims. See [scan tools](src/Components/pages/ScanPage.jsx), [pricing](src/Components/ui/landing/pricing.jsx) and [FAQ](src/Components/ui/FAQ/FAQ.jsx). |
| Reproducibility | The repository has no tracked database migrations, seed data, test suite or CI workflow. Database tables and the deletion RPC are inferred from calls. The README environment instructions and schema setup target a different stack. The standalone scan helper also omits the bearer token and duplicates the request path used by the scan page. See [README](README.md) and [scan helper](src/services/api.js). |

The key product defect is unsupported inference. A heading count can receive full structure points without an H1, fonts and buttons stand in for visual design, and a framework hint drives the performance category. In a local analyzer run on fixed input, removing the viewport tag kept the total at 85 and every category at 100 while the mobile percentile changed from 95 to 15. A raw HTML score can penalize sites whose actual portfolio appears only after JavaScript runs.

Operationally, a scan performs capture, scoring, persistence and quota updates inside one request. The repository shows no network isolation for the URL fetch or explicit response-size bound. That boundary needs protection before a new scanner accepts public submissions. The checks performed for this plan were a source audit, parsing all backend Python files, and running the pure analyzer and rewriter on synthetic input. Frontend and backend dependencies were absent locally. Hosted behavior, deployed versions, actual database schema and end-to-end behavior were outside verification.

## First release

The private beta covers sign-in, one public portfolio per initial user journey, one submitted page per scan, a private report, and a rescan compared against the preceding compatible report for the same portfolio. Capture desktop and mobile views of the submitted page. Project links on that page are evidence of discoverability. Claims about linked project content require a multi-page scan. Show a sample report before signup so users can judge the value.

The report leads with up to three high-priority changes where the evidence supports them. Each finding records its category, priority, evidence references, a practical change, and how the owner can confirm the change. An evidence reference identifies the page, viewport and screenshot region or text excerpt where the user can see the issue. Show strengths, review coverage and areas the model could not assess.

Start the rubric with these review questions. Use browser measurements for facts the browser can verify and ask the model to judge the experience in context.

| Group | What the AI reviews |
| --- | --- |
| First impression and positioning | Whether a visitor can tell what role the owner is targeting, what they do, and how to contact them. |
| Work and credibility | Whether the page makes the best work easy to find and communicates the owner's contribution and outcomes where that evidence is visible. |
| Visual hierarchy and navigation | What draws attention first, how text and layout guide a visitor, and whether the path to work is clear. |
| Mobile usability and accessibility | Whether reading and navigation work at the tested size, with separately labeled browser evidence for measurable issues such as overflow or missing accessible names. |

For example, an AI finding could point to the mobile hero where an introductory animation fills the viewport and the first project sits below it. The recommendation would explain why someone reviewing the portfolio quickly may miss the work and suggest moving a selected project into view. The screenshot and page text give the portfolio owner a way to check that advice.

Record the model, prompt version, rubric version and capture scope with each report. Use stable rubric IDs, normalized page and section identifiers, and evidence references to match findings across compatible rescans. A missing finding is insufficient evidence of a fix. Report a finding as resolved only when the new capture supports that conclusion. Show added, persistent or unverified findings where appropriate. Publish the scoring method and coverage rules if a calibrated FolioScore ships. The first release uses findings and coverage and excludes hiring probabilities and synthetic percentiles.

Keep PDF, sharing, GitHub depth, persona variants, scheduled scans, Figma tools and payments outside the first release. The beta enforces a free scan quota sized to the inference budget. The intended model is that higher limits sit behind a paid subscription. Build checkout after users demonstrate repeat use, and price it against the measured cost per completed scan. Benchmarks would require a defined, representative comparison cohort and a method the product can explain.

## Proposed architecture

Use one repository with independently runnable components. Start locally with container orchestration such as Docker Compose and a persistent PostgreSQL volume. For the beta, the same services can run on a machine we control. Supabase, Render and managed database, authentication and queue services are outside the initial architecture.

| Component | Proposed design |
| --- | --- |
| Frontend | A new React and TypeScript app with public landing and example report pages, plus a private workspace organized around portfolios, scans and evidence. Give submission, status, report and comparison their own routes. Use a shared API contract for loading, failure, partial and completed states. Keep marketing assets off the private report route. |
| Backend API | A separate TypeScript Node service. It owns application sessions, authorization, portfolio and report access, scan submission and status. Serve the API and web app under one origin for the beta. Use a maintained authentication library with database-backed sessions and invite-only beta access. |
| PostgreSQL | A self-hosted instance with versioned SQL migrations, a local seed for development, persistent storage, and an initial database-backed job queue. The application owns its schema and jobs. |
| Capture worker | A separate worker coordinates bounded Playwright browser capture. Capture viewport screenshots or relevant page sections and extract rendered headings, visible text and links with stable evidence IDs. Keep screenshots and inputs small enough to judge where model context and latency are limited. [Playwright screenshot guide](https://playwright.dev/docs/screenshots) |
| AI inference | A review service behind an internal review interface calls a hosted multimodal model API first. The API key lives only in that service. It sends only captured evidence, requests schema-constrained structured output, and enforces timeouts, retries with backoff, per-scan token or image caps, and a monthly spending cap. Choose the provider and model from measured review quality, latency and cost per scan, and check the provider's data-retention terms. The same interface allows a local runtime (for example, Ollama) to be compared later. [Ollama vision](https://docs.ollama.com/capabilities/vision) |

### Proposed stack

Agreed as the proposed stack on 2026-12-17. Confirm each choice when its phase begins. Phase 1 needs only the capture worker, the review adapter, the shared schemas and a bare local report page. The API, ORM, queue and authentication choices land in Phase 2, after the pilot.

- **Frontend:** Vite, React and TypeScript, with TanStack Router and TanStack Query (status polling). Styling uses Tailwind CSS and shadcn/ui components owned in the repository.
- **API:** Fastify on Node 22 LTS, with schema-validated requests and responses. Hono is the lighter alternative.
- **Shared contract:** Zod schemas in `packages/schema`. They validate model output, API responses and the frontend's data.
- **Database:** self-hosted PostgreSQL, accessed through Drizzle ORM with version-controlled migrations from drizzle-kit. Kysely is the alternative if an ORM proves unnecessary.
- **Queue:** pg-boss on the same PostgreSQL instance, providing retries, job expiry and concurrency limits. A dedicated queue is added only when measurements justify it.
- **Authentication:** Better Auth, with database-backed sessions and invite-only beta access.
- **Capture:** Playwright in the capture worker.
- **Inference:** a hosted model API behind the review adapter (see Decisions).
- **Evidence storage:** a local disk volume first, then self-hosted S3-compatible storage (for example, MinIO) if needed.
- **Tooling:** pnpm workspaces, Vitest, Playwright end-to-end tests, ESLint and Prettier. Docker Compose runs local services.

Why PostgreSQL rather than MySQL, SQLite or MongoDB:
- It also hosts the job queue: `FOR UPDATE SKIP LOCKED` and pg-boss let workers claim jobs safely, with no separate queue service.
- `jsonb` stores and indexes the report JSON alongside the relational tables.
- Transactional schema changes mean a failed migration rolls back cleanly.
- Partial unique indexes and strong transactions back the idempotency and quota-reservation rules.
- Drizzle, pg-boss and Better Auth support it first-class, and `pgvector` is available later without adding another database.
- SQLite limits concurrent writes once there are several workers. Accounts, scans and quotas are relational data, which rules out MongoDB.

### Scan lifecycle

1. **Submit.** Authenticate the user, normalize the portfolio URL and retain the submitted URL for display. Create the scan job and reserve capacity in one database transaction. Scope an idempotency key to the account so an accidental retry returns the existing scan. Return a scan ID immediately.
2. **Capture.** Claim jobs with a lease and enforce per-domain concurrency, per-scan deadlines and limits on requests, redirects and bytes. Restrict browser network access to public web destinations throughout capture, including redirects and resources. Isolate the browser from internal services and credentials. Apply application and network controls together. [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
3. **Review.** Give the multimodal model the desktop and mobile screenshots, rendered content and supporting measurements, then ask it to evaluate the portfolio against the rubric and prioritize its findings. The model produces the qualitative review. The browser and measurement tools supply evidence. Page content is untrusted input, and the model receives evidence without browser controls, secrets, database credentials or other tools. Navigation and collection are owned by the capture worker.
4. **Validate.** Check the response schema, confirm the cited evidence exists, verify quoted text against the capture, and verify numerical claims against measurements. A valid reference alone does not establish a qualitative claim. Evaluate visual and editorial judgments against human reviews during the spike and beta. Surface an explicit incomplete review when capture or inference fails. Allow a bounded retry and reuse the same capture while evidence remains available.
5. **Persist and present.** Store an immutable report and its provenance linked to the scan. Commit report creation, completion status and quota settlement together so retries cannot create duplicate reports or consume capacity twice. The UI polls initially and shows queued, capturing, reviewing, completed, partial or failed status with a useful reason for incomplete runs.

The initial data model needs accounts, portfolios, scan jobs and reports. Add usage reservations when quotas are enforced and artifact metadata if evidence images are retained. Store only the evidence needed for the report, with explicit expiry for any retained screenshots. Verify ownership for every report read or delete, implement account deletion, and keep full URLs, page text and secrets out of operational logs. Apply schema changes through version-controlled migrations and test the product with synthetic site fixtures.

Start with one machine, a Postgres-backed queue and a single worker. Give browser capture and model inference separate concurrency and memory budgets so one cannot exhaust the other. Track queue time, capture and inference latency, peak memory, incomplete reviews, recommendation accuracy and cost per completed scan. Scale worker replicas when sustained demand justifies it, and reconsider local inference if hosted cost per scan becomes a constraint. Add a dedicated queue when PostgreSQL contention or throughput becomes a measured constraint. Before beta, rehearse backup and restore, confirm deploy and rollback, and keep the database and model endpoint private.

## Decisions and prototype details

Decided (2026-12-17): the first audience remains early-career web developers. Inference uses a hosted multimodal model API first, with usage limits. Higher limits are intended to sit behind a paid subscription once the rollout criteria are met. Local inference hardware is deferred. Claude Sonnet 5.5 is the proposed default model, pending the Phase 1 comparison. The monthly budget is still to be set.

**Evaluation and determinism**
- Define a versioned report JSON schema in Phase 0. Make it the single contract shared by the worker, API and UI, for example as a shared TypeScript package with runtime validation.
- Track three review-quality measures separately, because valid evidence does not guarantee sound advice and a model can score well by reporting very little:
  - Grounding: the share of findings whose cited evidence supports the claim. Proposed starting threshold: 90% on held-out examples.
  - Prioritization: the share of top findings that a human reviewer agrees belong among the top fixes.
  - Recall: the share of human-labeled high-impact issues that the model surfaced.
  - Strong portfolios with no expected high-impact fixes are excluded from recall. On those, count unnecessary findings instead, meaning findings the reviewer would not ask the owner to act on. Proposed target: at most one per strong portfolio.
- Proposed starting thresholds (decided 2026-12-20): grounding 90%, prioritization 70%, recall 60%. Review them once against the tuning split, then freeze them before the held-out run. Record any change and its reason.
- Reviewer: in Phase 0 the project owner is the only labeler, so inter-reviewer agreement is not measured. Treat this as a known gap. When a second reviewer joins, both label independently and settle disagreements by discussion, and the plan records the agreement rate.
- Evaluation set (decided 2026-12-20): about 15 portfolios, drawn from synthetic fixtures built for the project and the owner's own past portfolios. No third-party portfolios are used, so no outside consent is needed yet.
  - Split it before any prompt or model tuning: about 10 for tuning and 5 held out.
  - Split by portfolio. Both versions of a before-and-after pair go in the same split.
  - Do not inspect held-out results while tuning.
  - Keep a coverage list recording which cases include static pages, JavaScript-rendered pages, strong portfolios with few issues, incomplete evidence, before-and-after pairs, prompt-injection pages and the first-impression check.
- Make capture settings consistent: fixed viewports (proposed: 1440×900 desktop and 390×844 mobile), a pinned browser version, and disabled animations with reduced motion. For readiness, do not rely on network idle as the primary signal. Use a bounded check that main content is visible and fonts have loaded, with a deadline. Record a timed-out readiness check as a coverage limit.
- Add prompt-injection fixtures, meaning pages with hidden or visible instructions aimed at the model. Confirm that the output stays bound to the rubric.
- Build a golden-file replay runner: a CLI that sends stored captures through a model or prompt version and diffs the resulting reports. Prompt and model changes are then measured on the same evidence, without re-capturing.

**Capture details**
- An evidence region is a pixel bounding box on a named screenshot, plus a DOM selector and text anchor where available. The UI can highlight the region, and rescans can match it after layout shifts.
- Detect cookie or consent banners, login walls and bot challenges. Report them as coverage limits, not as portfolio findings.
- The browser assigns evidence IDs to text blocks and screenshot crops during capture. The model may cite only those IDs, and validation rejects any other reference.
- Store captures by URL, viewport and content hash. Retries, replays and model comparisons reuse the stored capture. A rescan the user requests always captures the live page again.

**First-impression check**
- At submission, the user may optionally enter a target role (for example, "frontend developer").
- The model independently describes the role the homepage appears to communicate and the project a visitor notices first. It cites the relevant screenshot region.
- When a target role was given, the report shows it next to the model's reading, so a mismatch is easy to spot (for example, "You're applying for frontend roles, but your homepage reads as a generalist profile"). Without a target role, the report shows only the model's reading.
- Include this check in the Phase 0 rubric and in the human-labeled evaluation set.
- The submitter must confirm the portfolio is theirs or that they are authorized to scan it. Honor robots.txt disallow rules for the scanner user agent, and report a blocked scan as incomplete.

**Process**
- Phase 1 begins by choosing a hosted provider and setting the cost-per-scan and latency budget the model must meet. Keep provider keys out of the repository.
- Shortlist hosted vision models and keep the review adapter provider-neutral. Proposed Phase 1 candidates (Anthropic prices checked 2026-12-17; confirm the others on official pricing pages):
  - Claude Sonnet 5.5 ($2 / $10 per million input / output tokens): the proposed default for quality per cost, at about $0.06 per scan.
  - Claude Haiku 5.5 ($0.10 / $0.50): the low-cost option, at about $0.003 per scan.
  - One Google Gemini model and one OpenAI model at a comparable tier, for comparison.
  - These estimates assume about 15k input and 3k output tokens per scan. Image token counts differ by provider, so measure actual usage.
- Choose the model that meets the evidence-accuracy targets at the lowest cost per usable report. For each run, record the provider, model version, image sizes, token usage and cost. Cache the fixed rubric prompt where the provider supports it.
- Growth path: free-tier scans may use a cheaper model and paid scans a stronger one (for example Claude Opus 5.5 at $4 / $20, about $0.12 per scan, or the best candidate at that time). Switching is a configuration change behind the same review interface. Re-run the held-out evaluation before any model switch.
- Keep Phase 1 small: a capture command, a model adapter and a local report page. Keep the service boundaries in code, but do not deploy each component separately yet.
- Before any pilot run, agree on the spend and data rules:
  - Which evidence is sent to the hosted provider.
  - When screenshots expire.
  - How retries count against the global budget.
- Measure cost per usable report, including failed attempts and retries.
- Phase 1.5 (in the delivery table) is the gate before Phase 2.
- In the beta, add per-finding "useful" and "wrong" feedback to support calibration.

**Repository and operations**
- Proposed monorepo layout: `apps/web`, `apps/api`, `workers/capture`, `services/review` (hosted model adapter), `packages/schema`, `db/migrations` and `fixtures/`. The legacy app stays where it is until cutover.
- Logs identify work by scan ID only, never by URL, page text or screenshot. Keep basic metrics (stage latency, failures, memory) in a Postgres table before adopting any external tooling.
- Screenshot retention proposal: keep screenshots while the report is accessible so the evidence stays visible, apply a default expiry (for example, 30 days), and delete them with the report or account. Confirm this before Phase 2.

## Delivery sequence and exit criteria

| Phase | Deliverable | Exit criterion |
| --- | --- | --- |
| 0. Report and evaluation set | Draft the rubric (including the first-impression check) and the versioned report schema in `packages/schema`. Write three sample reports against the schema: a typical portfolio, an incomplete review with missing evidence, and a strong portfolio with few fixes. Label about 15 portfolios from synthetic fixtures and the owner's past portfolios, split into tuning and held-out sets by portfolio, with a coverage list. Write down the scoring rules and starting thresholds. | All three sample reports validate against the schema, and every evidence reference resolves. The incomplete review shows missing coverage explicitly. The owner, as reviewer, can identify which claims are supported and whether the top fixes are worth making. The split, coverage list and scoring rules are recorded before any model runs. |
| 1. AI scan prototype (hosted model) | From a local command, capture desktop and mobile evidence and send it to a hosted multimodal model API for a structured review. Compare model candidates and text-only versus screenshot-plus-text inputs on the same examples. Record evidence accuracy, missed findings, repeated-run consistency, latency and cost per scan. | A hosted model produces page-specific recommendations that human reviewers can verify on the held-out examples, within the cost-per-scan and latency budget. If it falls short, adjust the input size, prompt or model and measure again before committing. Verify browser restrictions before enabling broad URL submission. |
| 1.5 Pilot with real users | A minimal local report page with no accounts. Review the portfolios of three to five target users. Ask each participant to pick one recommendation, apply it to their portfolio and rescan. Show old and new evidence side by side, and mark the finding resolved, still present or unverified. Note whether usage looks recurring or tied to application cycles. | Pilot users can name a fix they would make, and at least one participant completes the edit-and-rescan loop with a change the report can verify. Only then start Phase 2. |
| 2. End-to-end beta | Build the frontend, API, login, Postgres migrations, queue, review pipeline, private reports and rescan comparison. Run the full stack locally and deploy it to a machine we control when ready. | Two accounts can complete isolated scans. Duplicate submissions, worker restarts and partial results leave history consistent. A known fix is verified on rescan. Account deletion and backup restoration pass. |
| 3. Calibrate and grow | Measure report completion, first useful action, repeat scans and verified fixes. Review unsupported or unstable findings and measure capacity on the beta host. | Use those results to choose the next investment among multi-page coverage, review quality, scan capacity and repeat usage. |

Treat the old checkout as product reference material. Build the successor from a clean scaffold and validate it in separate staging. Before cutover, inventory any real accounts and reports with authorized access and decide their retention or migration with the owner. If old reports are kept, display them as legacy history with their original scores. Switch traffic after the beta acceptance checks pass and retain a deploy rollback path.

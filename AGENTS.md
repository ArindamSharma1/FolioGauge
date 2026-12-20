# FolioGauge agent instructions

## Start each task here

1. Read the relevant sections of [REBUILD_PLAN.md](REBUILD_PLAN.md). It records the current checkout, the target architecture, and the rollout sequence. Confirm which code and services actually exist before describing or changing them.
2. Run `git status --short` before editing. Preserve existing work and trace the relevant user journey through its real entry point and data contracts. For rebuild work, identify the current delivery phase and its acceptance criteria.
3. Pick the smallest relevant workflow from the table below. Use the [skill index](docs/skills/index.md) for additional guidance. Verify the affected behavior through its normal entry point and report the checks that ran and any verification gaps.

## Rebuild direction

- Build the successor from a clean scaffold. The legacy React/Vite frontend, FastAPI backend, mock login, heuristic scanner and Supabase integration were removed from the working tree on 2026-12-20. They are preserved at the `legacy-final` git tag as reference material only.
- The core journey is submit a public portfolio URL, receive a prioritized AI review with visible evidence, make changes, and rescan. The initial prototype reviews one rendered page at desktop and mobile widths. Build and evaluate that path before expanding coverage or building ancillary tools.
- The multimodal model owns the qualitative review. Capture screenshots and relevant rendered text and attach stable evidence references. Use browser measurements for observable facts. Validate the report schema, evidence references, quotes, and measured claims. Mark incomplete coverage explicitly and avoid claims about pages that were never captured. A finding only counts as resolved when the new capture supports that conclusion.
- Run the new backend, PostgreSQL and initial job queue locally on infrastructure the project controls. The target separates the web UI, API, capture worker and review service. The rebuild plan's proposed stack is Vite, React and TypeScript for the frontend; Fastify on Node 22 for the API; Zod schemas in `packages/schema`; and self-hosted PostgreSQL with Drizzle migrations, a pg-boss queue and Better Auth sessions. It also uses Playwright for capture and pnpm workspaces. Confirm each choice when its phase begins. Phase 1 uses only the capture worker, the review adapter, the schemas and a local report page. Model inference uses a hosted multimodal model API first (decided 2026-12-17). Call it only from the review service behind the internal review interface, keep the API key in that service's configuration, and send only captured evidence. Record the provider and model version with each report, and enforce per-scan and monthly spending limits. Local models remain a later comparison option. Introducing managed backend, database, authentication or queue services still requires a separately agreed architecture decision.
- Keep the prototype focused on portfolio review. Enforce scan quotas from the beta onward. Higher limits are intended to sit behind a paid subscription later, but use the rollout criteria in the plan before building payments, benchmarking, persona variants, or exports.

## Task routing

| Task | Start with |
| --- | --- |
| Explain an existing flow or debug a defect | Read the code from browser to API, then through the capture, model or persistence boundary that applies. Use [follow-breadcrumb](docs/skills/follow-breadcrumb/SKILL.md) when a flow is documented, or the [investigation playbook](<docs/agent resources/cursor-plugins/pstack/skills/poteto-mode/playbooks/investigation.md>). |
| Plan a cross-layer change | Start with the applicable delivery phase and acceptance criteria in the rebuild plan. For a detailed design review, use [gstack plan-eng-review](<docs/agent resources/gstack/plan-eng-review/SKILL.md>). |
| Implement a feature or refactor | Follow the engineering defaults below. For cross-layer changes, use the [feature](<docs/agent resources/cursor-plugins/pstack/skills/poteto-mode/playbooks/feature.md>) or [refactoring playbook](<docs/agent resources/cursor-plugins/pstack/skills/poteto-mode/playbooks/refactoring.md>) as needed. |
| Review a diff or PR | Use [mini-pr-review](docs/skills/mini-pr-review/SKILL.md) or [gstack review](<docs/agent resources/gstack/review/SKILL.md>). Ground findings in changed code and observable behavior. |
| Verify UI behavior | Use [web-app-ui-validation](docs/skills/web-app-ui-validation/SKILL.md) or [gstack QA](<docs/agent resources/gstack/qa/SKILL.md>). Exercise the affected flow in a local browser and inspect its network responses. |
| Compare behavior before and after refactoring | Use [refactor-behavior-audit](docs/skills/refactor-behavior-audit/SKILL.md) or compare outputs from the same fixture and configuration. |

The imported workflows are references and may assume another runtime, toolchain or repository layout. Apply the parts that fit FolioGauge and the requested task. Inspect any referenced script or hook before running it. Keep delegation, installs, external services, and publishing actions within the user's authorization. The [imported engineering guidelines](<docs/agent resources/andrej-karpathy-skills/CLAUDE.md>) inform the defaults below.

## Engineering defaults

- Read nearby callers and tests before editing. Preserve existing behavior within the applicable application unless the task changes it. Keep diffs focused and use the established contract for the component you are working on.
- Keep API ownership, browser capture, AI review, and persistence responsibilities explicit. Treat submitted URLs and captured page content as untrusted. Restrict browser access to public web resources, keep model input limited to captured evidence, and keep secrets, private reports and capture content out of logs and examples.
- For asynchronous scans, account for retries, concurrent submissions, interrupted processing and partial results. Make write and retry behavior idempotent where applicable. Use versioned database migrations and verify ownership on private report operations.
- Use controlled static and JavaScript-rendered portfolio fixtures for capture and reporting checks. As the prototype matures, evaluate the model against human-reviewed examples, including before-and-after pairs, insufficient evidence, and sites with few meaningful issues. Record the capture scope, model, prompt and rubric versions for comparisons.
- Use plain language in the UI. Report status, coverage and supporting evidence where users need them. Reflect actual product capabilities in onboarding, examples, pricing and help copy.

## Where to work and how to verify

| Scope | Entry points and verification |
| --- | --- |
| Legacy app (removed) | The legacy React/Vite frontend and FastAPI backend were removed on 2026-12-20. Their last state is the `legacy-final` git tag; read it with `git show legacy-final:<path>` or check it out in a separate worktree. Do not restore legacy code into the rebuild. |
| Rebuild | The workspace uses pnpm through corepack: `corepack pnpm install`, then `corepack pnpm test`, `corepack pnpm typecheck` and `corepack pnpm validate:samples` from the root. Implemented today: `packages/schema` (report and capture schemas and validation), `fixtures/sites` (seven synthetic portfolios with planted issues), `workers/capture` (Playwright 1.66.1, pinned, with a local fixture capture script: `corepack pnpm capture:fixtures`, output in `fixtures/captures`), `fixtures/samples` (sample reports against real captures), `fixtures/eval` (evaluation set, not yet labeled or split) and `docs/phase0/rubric.md`. The fixture capture script loads only local files. It is not the Phase 1 capture worker and must not be pointed at public URLs. Run `corepack pnpm exec playwright install chromium` in `workers/capture` once per machine. Use the other service entry points and scripts as they land. The first milestone is a local URL-to-report prototype using a hosted model (Phase 1). Next is a real-user pilot with an edit-and-rescan loop (Phase 1.5), which gates the full beta. For changes to capture or review, run controlled fixtures and check evidence and incomplete results. Once the API and frontend exist, verify scan submission, progress, private report access and rescan through the browser. For persistence changes, verify retries and ownership with an isolated database. |
| Instructions and documentation | Check local links, file names and commands against the repository. Clearly identify proposed architecture and future commands so agents can tell what is runnable today. |

In the handoff, report what changed and the checks you actually ran. When credentials, dependencies or an unbuilt component prevent a check, name the specific gap.

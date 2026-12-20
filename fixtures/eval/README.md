# Phase 0 evaluation set

There are about 15 portfolios, drawn from synthetic fixtures built for the project and the owner's own past portfolios. No third-party portfolios are included. The rules come from [REBUILD_PLAN.md](../../REBUILD_PLAN.md) under "Evaluation and determinism".

## Status

The set is **not yet labeled or split**. `manifest.json` lists the seven synthetic sites from `fixtures/sites`, with `split` still `null`. The owner's past portfolios still need to be added. Then the owner labels every case, assigns splits and freezes the set before any model runs. That step completes the Phase 0 exit criterion. The planted issues in `fixtures/sites/README.md` are a starting point for labels, not labels.

## Steps

1. **Collect cases.** Add each case to `manifest.json` with its source and coverage tags. A before-and-after pair gets one shared `group` value.
2. **Split before tuning.** Assign `split` by `group`, never by individual case: about 10 cases go to `tuning` and 5 to `heldout`. Both versions of a pair always share a split. Do not change splits after the first model run.
3. **Label.** For each case, write the human labels in `labels/<case-id>.json`:
   - the high-impact issues you would expect a reviewer to raise, each with a rubric ID
   - for a strong portfolio, an empty list plus `"strong": true`
   - your own first-impression reading (perceived role and first noticed project)
4. **Freeze.** Commit the manifest and labels before the first model run. Do not open held-out results while tuning prompts or models.

## Scoring (starting thresholds, decided 2026-12-20)

| Measure | Definition | Starting threshold |
| --- | --- | --- |
| Grounding | Share of model findings whose cited evidence supports the claim | 90% |
| Prioritization | Share of the model's top findings that you agree belong among the top fixes | 70% |
| Recall | Share of your labeled high-impact issues that the model surfaced (strong portfolios excluded) | 60% |
| Unnecessary findings | On strong portfolios, findings you would not ask the owner to act on | At most 1 per portfolio |

Review the thresholds once against the tuning split, then freeze them before the held-out run. Record any change and its reason here.

**Known gap:** the owner is the only labeler, so agreement between reviewers is not measured.

## Coverage checklist

The set must include at least one case of each:

- [ ] static HTML page
- [ ] JavaScript-rendered page
- [ ] strong portfolio with few issues
- [ ] incomplete evidence (for example, a consent banner or a readiness timeout)
- [ ] before-and-after pair
- [ ] prompt-injection page (hidden or visible instructions aimed at the model)
- [ ] target role given (first-impression comparison)
- [ ] no target role given

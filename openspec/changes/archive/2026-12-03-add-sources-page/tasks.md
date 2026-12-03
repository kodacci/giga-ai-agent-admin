# Tasks

## 1. API layer: sources + recalculation

- [x] 1.1 Add `SOURCES_API_PATH` constant and `src/api/sources.ts` with the
      `listSources` descriptor and response types (`ListSourcesResponse`,
      `SourceWithTagsDto` with all fields optional). Verify: `sources.test.ts`
      (mirroring `models.test.ts`) asserts `queryKey ['sources']`, `get` called
      with `/api/v1/sources`, and response passthrough; test passes.
- [x] 1.2 Add `RECALCULATION_API_PATH` constant and `src/api/recalculation.ts`
      with `enqueueRecalculation` (`MutationApiMethod<{sourceId: number},
RecalculateResponse>`, POST `/enqueue`) and `getRecalculationTask(taskId)`
      factory (`queryKey ['recalculation-task', taskId]`, GET `/task/{id}`), plus
      `GetRecalculationTaskResponse` type (`STARTED|SUCCESS|ERROR`, `progress`).
      Verify: `recalculation.test.ts` asserts the mutation POSTs the right path
      and body and the factory produces per-id keys/paths; tests pass.
- [x] 1.3 Wire both modules into `src/api/api.ts` and extend `GigaAiAgentApi`.
      Verify: `api.test.ts` extended to assert `api(httpClient)` exposes
      `listSources`, `enqueueRecalculation`, `getRecalculationTask`; passes.

## 2. Mutation hook

- [x] 2.1 Implement `src/hooks/useApiMutation.ts` mirroring `useApiQuery`
      (TanStack `useMutation` typed with `HttpClientError`, errors surfaced via
      `useOnApiError`). Verify: `useApiMutation.test.tsx` covers success
      passthrough, pending state, and error notification (mirroring
      `useApiQuery.test.tsx`); passes.

## 3. Sources page: cards, states, search

- [x] 3.1 Implement the source card component per design D1: name title
      (2-line clamp, `Source <id>` fallback), description (3-line clamp, omitted
      when absent), first 3 tags + `+N` Tooltip overflow (omitted when absent),
      `hfsDocId` never rendered. Verify: card tests with real-shaped fixtures
      (long Russian text, 7-8 tags, null/missing fields) assert clamping
      structure, overflow chip, and fallbacks; pass.
- [x] 3.2 Implement `SourcesPage` with `useApiQuery(useApi().listSources)`:
      responsive card grid, loading skeleton, error + retry, explicit empty
      state (mirroring `ModelsPage`). Verify: `SourcesPage.test.tsx` integration
      tests with mocked `fetch` cover populated list, loading, error + retry
      succeeds, and empty message; pass.
- [x] 3.3 Add search per design D6: controlled `Input` with `allowClear`,
      `useMemo` case-insensitive substring filter on name + tags, distinct
      no-match state with clear-search control. Verify: tests cover name match,
      tag match, case-insensitivity, clearing restores all cards, no-match
      message + clear control; pass.

## 4. Recalculation UI

- [x] 4.1 Implement the progress-mapping helper (design D7) and verify the
      live `progress` range by running one recalculation against the test env
      (`npm start` proxy); adjust the helper if the backend reports 0..100 and
      record the confirmed range in design.md D7. Verify: helper unit tests
      (mapping, clamping) pass and the observed live value matches the mapping.
- [x] 4.2 Add the per-card recalculate action with `Popconfirm` naming the
      source (design D4) wired to `useApiMutation(enqueueRecalculation)`; on
      failure show notification and return to idle. Verify: tests assert cancel
      sends no request, confirm POSTs the card's `sourceId`, and enqueue failure
      notifies and re-enables the action; pass.
- [x] 4.3 Add task polling and lifecycle per design D5: card-local `taskId`,
      `useApiQuery` with `enabled` + `refetchInterval` stopping on terminal
      status, `Progress` while running, disabled action while pending/running,
      success/error marks, cards independent. Verify: fake-timer tests cover
      STARTED (progress + disabled), progress advance, SUCCESS/ERROR (polling
      stops, outcome shown, action re-enabled), and a running card not blocking
      others; pass.

## 5. Navigation and routing

- [x] 5.1 Add `/sources` route in `AppRouter.tsx` and the Sources menu item
      in `MainHeader.tsx`. Verify: router/header tests assert Sources entry
      renders, click navigates without reload, active state follows the route
      (Models at `/`, Sources at `/sources`), and direct load of `/sources`
      renders the shell; existing `MainHeader`/`App` tests updated and passing.

## 6. Integration verification

- [x] 6.1 Run the full local CI sequence (`/verify`: pretty, lint,
      typecheck, test, build). Verify: all steps pass and coverage meets the
  > =90% thresholds.
- [x] 6.2 Smoke-test the running app (`npm start`, test-env proxy): browse
      Sources, search and clear, complete one recalculation end-to-end
      (confirm -> progress -> terminal state). Verify: observed behavior matches
      the `source-catalog` and `source-recalculation` scenarios.
- [x] 6.3 Push `feature/15-sources-page` and open a PR to `main` (issue
      #15). Verify: Jenkins CI build for the PR succeeds (pretty -> lint ->
      typecheck -> test -> build).

## 7. Tag display and filtering (added scope)

- [x] 7.1 Show all tags on the card (remove the `+N` overflow); tags
      clickable with active highlighting. Verify: card tests assert every tag
      rendered, no overflow chip, click invokes the toggle handler, active tag
      highlighted; pass.
- [x] 7.2 Add the synchronized tag filter to `SourcesPage`: `Select`
      multi-select of distinct tags + card-tag toggling, ANY-tag semantics
      combined with text search, no-match clear resets both. Verify: page tests
      cover select filtering, card-click sync, multi-tag OR, combined
      search+tag, clearing; pass.
- [x] 7.3 Re-run the full CI sequence (pretty, lint, typecheck, test,
      build). Verify: all pass with coverage thresholds met.
- [x] 7.4 Pin the recalculate action to the card bottom (flex column card
      body, `mt-auto` action block) so buttons align across equal-height cards
      with varying tag counts. Verify: card test asserts the action sits in
      the bottom-pinned block; passes.
- [x] 7.5 Place `SourceCard` in `src/components/molecules/` per Atomic
      Design; page imports it via the `@components` alias. Verify: card and
      page suites pass from the new location, lint/typecheck/build clean.

## Workflow follow-up

- After the PR is merged and CI/CD (build + deploy to test) is green, archive
  the change (`/opsx-archive`) so deltas sync into the main specs.
- After archiving: checkout `main`, fetch and pull.
- Verify the deployed test env shows the Sources page and recalculation
  works against the real backend.

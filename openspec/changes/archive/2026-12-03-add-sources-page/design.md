# Design

## Context

See proposal.md - Why. Current state shaping the approach:

- `ModelsPage` is the template: `useApiQuery(useApi().listModels)` with a
  static descriptor from `src/api/models.ts`, Skeleton loading / Alert+Retry
  error / explicit empty states, colocated RTL tests with mocked `fetch`.
- `QueryApiMethod` descriptors are static; `MutationApiMethod<T, R>` exists
  in `src/api/types.ts` but has no hook or caller — this change introduces
  the first mutation path.
- `FetchHttpClient` already adds `rqUid`/`rqTm` headers and maps RFC7807
  bodies to `HttpClientError`; `useApiQuery` routes errors through
  `useOnApiError` notifications.
- Live API shape (verified against the test env): 3 sources, long Russian
  names and descriptions (up to ~500 chars), 7-8 tags per source,
  `hfsDocId` null in 2 of 3. No pagination or filter params on the endpoint.
- Nav is a single "Models" item at `/`; the `app-navigation` spec wording is
  stale (Home / AI Models) and the delta reconciles it.

## Goals / Non-Goals

**Goals:**

- Mirror the Models page architecture so the two pages stay consistent.
- Establish a minimal, reusable mutation pattern (`useApiMutation`).
- Card UI resilient to the real data: long text, many tags, nullable fields.
- Per-card recalculation lifecycle without global state.

**Non-Goals:**

- Source upload / edit / delete UI (no such endpoints exist for sources).
- Server-side search or pagination (API offers neither).
- Surviving in-flight task tracking across navigation (no global task store).
- Localizing UI labels; source data is displayed verbatim.

## Decisions

### D1: Card grid, not List

`SourceCard` lives in `src/components/molecules/` (Atomic Design: it
composes atoms into a self-contained unit with its own state); the page in
`src/components/pages/` composes it. antd `Card` in a responsive CSS grid
(Tailwind, `auto-fill minmax(~320px, 1fr)`). The Models page uses `List`, but sources carry rich content
(description + tags) and the request explicitly asks for cards. Title clamped
to 2 lines, description to 3 (Typography ellipsis). All tags are shown,
wrapping (no overflow chip — raised from 3 at the user's request during
implementation); each tag is clickable and toggles the page tag filter,
active tags highlighted with the `processing` color. `hfsDocId` is not
displayed (internal storage id, nullable in practice). Missing name falls
back to a `Source <id>` label. The card is a flex column with a stretched
body; the action block (progress, outcome, recalculate button) is pinned to
the bottom via `mt-auto` so buttons align across equal-height cards whose
tag counts differ.

### D2: Two API modules, factory for the task query

- `src/api/sources.ts`: `listSources` descriptor, `SOURCES_API_PATH =
'/api/v1/sources'` (outside `BASE_API_PATH = /api/v1/ai-agent`).
- `src/api/recalculation.ts`: `enqueueRecalculation` as a
  `MutationApiMethod<{ sourceId: number }, RecalculateResponse>` and
  `getRecalculationTask(taskId)` as a **factory** returning a descriptor with
  `queryKey: ['recalculation-task', taskId]` — static descriptors cannot
  express per-task keys. Path prefix `/api/v1/embeddings/recalculation`.
- Both spread into `api.ts`; `GigaAiAgentApi` extended. Alternative (one
  `sources` module) rejected: recalculation belongs to the embeddings domain
  with its own path prefix.

### D3: `useApiMutation` hook

Mirrors `useApiQuery`: wraps TanStack `useMutation` typed with
`HttpClientError`, surfaces failures through `useOnApiError`. Alternative
(raw `useMutation` in the page) rejected: inconsistent with the hook layer
and duplicates error-notification wiring.

### D4: Popconfirm for confirmation

antd `Popconfirm` anchored to the card's button, title naming the source.
Alternative (`Modal.confirm` via `App.useApp()`) is heavier and needs app
context plumbing; Popconfirm is local, idiomatic for a single action, and
straightforward to drive in RTL tests.

### D5: Per-card task state + conditional polling

Card-local `taskId` state. Polling via
`useApiQuery({ ...getRecalculationTask(taskId), enabled: taskId !== null,
refetchInterval: (q) => q.state.data?.status === 'STARTED' ? 2000 : false })`.
Button disabled while the enqueue mutation is pending or the task is
`STARTED`; terminal `SUCCESS`/`ERROR` stops polling and shows an outcome
mark until the next action. Cards are independent; concurrent tasks allowed.
Alternative (global task store/context) rejected as over-engineering for v1:
unmount drops polling but the server-side task is unaffected.

### D6: Client-side search

Controlled `Input` with `allowClear` above the grid; `useMemo` filter over
the fetched list, case-insensitive substring on name + tags. No debounce
needed (tiny list, pure client-side). Distinct "no sources" vs "no matches"
empty states; the latter offers a clear-filters control resetting both
search and tags. Description matching excluded deliberately — book
descriptions match almost any query.

Tag filter (added at the user's request during implementation):
`selectedTags: string[]` state in `SourcesPage`, edited through two
synchronized controls — an antd `Select mode="multiple"` (options = distinct
tags of the loaded sources, `allowClear`) and clickable card tags
(`SourceCard` receives `selectedTags` + `onTagToggle`). Semantics: a source
passes when it carries ANY selected tag (OR) AND matches the text query;
empty selection imposes no restriction. The no-match clear control resets
both. Alternative (AND between tags) rejected: with 7-8 tags per source, OR
is the useful discovery mode.

### D7: Progress display

antd `Progress` on the card while running. Live verification (2026-12-03,
task 21 via the dev proxy, confirmed by the backend owner) shows `progress`
is on a 0..100 scale, so the helper rounds and clamps to 0..100 with no
scaling. Backend quirk: the task-status GET returns 415 without a
`Content-Type: application/json` header; `FetchHttpClient` already sends it
on every request, so the app is unaffected.

## Risks / Trade-offs

- [Long Russian titles/tags overflow cards] -> line clamps, `+N` tag
  overflow, fixed grid tracks; test with real-shaped fixtures.
- [Nullable fields break rendering] -> fallback title, conditional
  description/tag sections; tests cover missing fields.
- [Polling never stops on a stuck task] -> interval stops on terminal
  status; 2s cadence and a handful of cards keep load trivial.
- [Task state lost on navigation] -> accepted v1 trade-off; server task
  continues, card returns to idle on remount.
- [Progress range assumption wrong] -> verified during implementation;
  mapping isolated in one helper, specs unaffected.
- [First mutation hook sets precedent] -> kept a minimal mirror of
  `useApiQuery` with its own tests.
- [Nav spec/code drift] -> delta reconciles wording; `MainHeader` tests
  updated in the same change.

## Migration Plan

Additive only — no data migration, no backend changes. Ships through the
existing pipeline (Jenkins CI -> Nexus -> Helm/ArgoCD, test namespace for
feature branches). Rollback = revert the PR; the nav entry and route simply
disappear.

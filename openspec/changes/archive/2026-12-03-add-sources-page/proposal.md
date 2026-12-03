# Proposal

## Why

Admins currently have no visibility into the agent's knowledge base: the
backend exposes document sources (`GET /api/v1/sources`) and an embeddings
recalculation API, but the admin panel only shows AI models. Issue #15 asks
for a Sources page so admins can see what the agent knows and re-embed a
source when its content or the embedding model changes.

## What Changes

- New Sources page at `/sources`, reachable from the header navigation.
- Sources rendered as a responsive grid of cards (name, clamped description,
  tag chips); data fetched from `GET /api/v1/sources` through the existing
  API layer (`useApiQuery`), with loading, error + retry, and empty states
  mirroring the Models page.
- Client-side search filtering cards by name and tags (case-insensitive
  substring), with a distinct "no matches" state and clear affordance.
- All source tags visible on cards; tag filter via a synchronized
  multi-select and clickable card tags (ANY-tag semantics, combines with
  text search). Added during implementation at the user's request.
- Per-card "Recalculate embeddings" action: confirmation prompt before
  enqueueing (`POST /api/v1/embeddings/recalculation/enqueue`), then task
  polling (`GET /api/v1/embeddings/recalculation/task/{id}`) with progress
  display and terminal success/error states.
- First mutation path in the app: a `useApiMutation` hook mirroring
  `useApiQuery`, using the already-defined `MutationApiMethod` type.
- Header navigation gains a Sources entry. The existing `app-navigation`
  spec text ("Home" / "AI Models") is stale relative to the shipped nav
  (single "Models" entry at `/`, models-as-home since #8); the delta
  reconciles the wording with reality while adding Sources.

## Capabilities

### New Capabilities

- `source-catalog`: read-only browsing of knowledge-base sources as cards,
  including search, loading/error/empty states, and graceful handling of
  missing source fields.
- `source-recalculation`: admin-triggered embeddings recalculation for a
  single source, requiring explicit confirmation, with progress tracking
  while running and terminal success/error indication.

### Modified Capabilities

- `app-navigation`: the persistent header navigation requirement changes to
  include a Sources entry (and corrects the stale Home/AI Models wording to
  match the shipped Models-as-home navigation).

## Impact

- `src/api/`: new `sources.ts` and `recalculation.ts` modules wired into
  `api.ts`; new path constants (`/api/v1/sources` and
  `/api/v1/embeddings/recalculation` sit outside the existing
  `BASE_API_PATH = /api/v1/ai-agent`).
- `src/hooks/`: new `useApiMutation` (first use of `MutationApiMethod`).
- `src/components/pages/`: new `SourcesPage`;
  `src/components/molecules/`: new `SourceCard` (Atomic Design);
  `src/components/atoms/MainHeader.tsx` and `src/app/AppRouter.tsx` gain the
  Sources entry/route.
- Tests colocated per project convention; coverage thresholds unchanged
  (>=90%).
- No new dependencies (antd Card, Popconfirm, Progress, Input already
  available); no backend changes — all endpoints already exist.

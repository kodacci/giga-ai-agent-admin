# Design

## Context

See proposal.md - Why. Current state shaping the approach:

- The mutation path exists: `useApiMutation` + `MutationApiMethod`
  descriptors (`recalculation.ts` is the template). `FetchHttpClient`
  already sends `rqUid`/`rqTm` on every request (satisfies the required
  `RqUID` header on ask/embeddings) and maps RFC7807 bodies to
  `HttpClientError`; `useOnApiError` surfaces failures as notifications.
- Live contracts (swagger fetched 2026-12-03): ask takes
  `{ model, prompt, context?, useEmbeddings? }` with `model` a 9-value
  enum, returns `{ messages: string[], usage }`; embeddings takes
  `{ text }` only (20-1200 chars), returns `{ embedding: number[],
usedTokens }`. Both are synchronous JSON — no streaming anywhere.
- Live catalog: 14 display names carrying a `" (salutedevices)"` suffix;
  10 chat (3 preview variants are outside the ask enum) and 4 embedding
  models. Catalog names do not match the ask enum verbatim.
- `ModelsPage` already classifies embedding models by name containing
  "embedding" (case-insensitive).
- antd Select jsdom quirks are known: MessageChannel shim already in
  `test/polyfills.js`; drive options via type-filter + clicking the titled
  option, not keyboard navigation.

## Goals / Non-Goals

**Goals:**

- Two self-contained tab panels mirroring the existing query/mutation
  architecture.
- A pure, unit-testable catalog-to-options mapping isolating the
  model-name mismatch.
- Result displays useful for huge vectors without rendering them inline.

**Non-Goals:**

- Conversation history, `X-Session-ID`, or feeding the `context` array
  (single-shot v1, confirmed with the user).
- Streaming or client-side request timeouts.
- Embedding model selection (the endpoint has no model parameter).
- Vector math, similarity search, or visualization beyond a preview.

## Decisions

### D1: Page is a Tabs shell; panels are self-contained molecules

`PlaygroundPage` (`pages/`) renders antd `Tabs` with two items; `AskPanel`
and `EmbeddingPanel` live in `molecules/` (composite stateful components,
per the project's Atomic Design convention). Each panel owns its queries,
mutations, and result state; the page holds no form state. Default Tabs
behavior keeps once-rendered panes mounted, so inputs and results survive
tab switches without extra work (do not set `destroyOnHidden`).
Alternative (page owns state, panels presentational) rejected: couples two
independent actions and bloats the page.

### D2: One API module `aiAgent.ts`, two mutation descriptors

`ASK_API_PATH = ${BASE_API_PATH}/ask` and
`EMBEDDINGS_API_PATH = ${BASE_API_PATH}/embeddings` in `constants.ts`.
`askModel: MutationApiMethod<AskAiModelRequest, AskAiModelResponse>` and
`createEmbedding: MutationApiMethod<CreateEmbeddingRequest,
CreateEmbeddingResponse>`, spread into `api.ts`. Types mirror swagger;
`model` is typed as a union `AskModelName` of the 9 enum values with an
exported `ASK_MODEL_NAMES` list. `context?: string[]` stays in the request
type for contract fidelity but is never sent in v1. Alternative (two
modules) rejected: same domain, same path prefix, two tiny descriptors.

### D3: Catalog-to-options mapping as a pure helper in `models.ts`

`toAskModelOptions(catalog: string[]): AskModelName[]`: strip a trailing
parenthesized vendor suffix (`/\s*\([^)]*\)\s*$/`), drop embedding models
(same "embedding" substring rule as `ModelsPage`), keep only names in
`ASK_MODEL_NAMES`. With today's live catalog this yields 7 options.
Unit-tested with the live-shaped 14-name fixture. Alternatives rejected:
hardcoding the enum (offers models the backend may not expose — Ultra and
2-Plus are absent from the live catalog) and sending display names as-is
(the swagger enum says they are invalid). A live POST probe during
implementation confirms the backend accepts stripped names; if it accepts
more, only the helper changes — specs are unaffected.

Live probe results (2026-12-03, via the dev proxy): stripped `GigaChat` ->
200 with `messages: ["Hello"]` and all four usage fields; `GigaChat-preview`
-> also 200, so the backend does not strictly enforce the swagger enum. The
helper nevertheless keeps the published-contract restriction (previews
excluded), as the spec pins options to the published contract. The
embeddings probe returned 500 `GIGA_CHAT_INTEGRATION_FAILURE` caused by an
upstream GigaChat 402 Payment Required — a test-env quota issue in the
backend's domain; the UI failure path is what can be exercised until it is
resolved.

### D4: Controlled state, no antd Form

`AskPanel`: model (preselect the first option once the catalog loads),
prompt, knowledge-base Switch (default off); submit disabled unless a
model is selected, `prompt.trim()` is non-empty, and no request is pending.
`EmbeddingPanel`: `Input.TextArea` with `maxLength={1200}` and
`showCount`; submit disabled unless length >= 20 and not pending.
Mirrors the controlled-input style of `SourcesPage`; antd Form adds
ceremony for two or three fields. Loading/error/empty catalog states
render inside the ask panel (Skeleton / Alert+Retry / explicit message),
mirroring `ModelsPage`.

### D5: Answer and embedding result display

Answer: `Card` with the returned messages rendered as **Markdown** (user
request during smoke — model answers arrive as Markdown) via
`react-markdown`, each in a `.markdown-answer` container styled in
`src/style.css` (Tailwind preflight strips default element styles, so the
container restores heading/list/code spacing). react-markdown renders
React elements and does not execute raw HTML by default — model output is
treated as untrusted. It is ESM-only and loads natively in jest like
react-router (no jest config change). Usage footer: prompt, completion,
total tokens; precached shown when > 0. Embedding result: `Card` with
dimension count and `usedTokens`, a code-styled preview of the first 8
values with an ellipsis, and an explicit "Copy JSON" button calling
`navigator.clipboard.writeText(JSON.stringify(embedding))` with a success
notification via `useNotification`. The full vector (1024+ doubles) is
never rendered inline. A newer success replaces the previous result
(read from `mutation.data`). Alternative (Typography `copyable` on the
preview) rejected: an explicit button is more discoverable when the
copied text differs from what is displayed. Alternative markdown
renderers (`marked` + sanitizer) rejected: react-markdown needs no
`dangerouslySetInnerHTML` and is safe by default.

### D6: Pending and error handling reuse the hook layer

`useApiMutation` already routes failures through `useOnApiError`
notifications — no extra error UI beyond the notification. Pending:
submit `Button loading` plus a visible indicator; the disabled submit
prevents duplicate concurrent submissions. No polling. Long asks
(10-60s) simply stay pending; `FetchHttpClient` has no timeout — accepted
for v1.

### D7: Testing approach

RTL integration tests with mocked `fetch` per project convention: panel
tests cover happy path, validation gating, pending, failure notification,
and result replacement; mapping helper unit tests use the live-shaped
catalog; Select is driven via type-filter + clicking the titled option;
`navigator.clipboard` is mocked in jsdom. Coverage >= 90% enforced by
`npm test`.

## Risks / Trade-offs

- [Backend rejects stripped names, or the enum drifts] -> mapping isolated
  in one pure helper; live probe during implementation confirms acceptance
  before the UI wiring is considered done.
- [`messages[]` semantics unclear (plural)] -> render all entries in order;
  the probe observes the real shape; the spec already requires all
  messages shown.
- [Ask latency with no streaming or timeout] -> loading state + disabled
  submit; accepted v1 trade-off.
- [`useEmbeddings=true` fails when the knowledge base has no embeddings]
  -> the generic failure-notification path covers it; no special-casing.
- [Clipboard unavailable (insecure context, jsdom)] -> the deployed stand
  is https; tests mock the API; a copy failure surfaces as a notification.
- [Results lost on tab switch] -> default Tabs keeps panes mounted; no
  `destroyOnHidden`.

## Migration Plan

Additive only — no backend changes, no new dependencies. Ships through the
existing pipeline (Jenkins CI -> Nexus -> Helm/ArgoCD, test namespace for
feature branches). Rollback = revert the PR; the nav entry and route
simply disappear.

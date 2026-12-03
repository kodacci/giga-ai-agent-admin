# Tasks

## 1. API layer: aiAgent module + model mapping

- [x] 1.1 Add `ASK_API_PATH` and `EMBEDDINGS_API_PATH` constants and
      `src/api/aiAgent.ts` with `askModel` and `createEmbedding`
      `MutationApiMethod` descriptors and swagger-mirroring types
      (`AskAiModelRequest`/`Response`, `AiModelUsage`,
      `CreateEmbeddingRequest`/`Response`, `AskModelName` union +
      `ASK_MODEL_NAMES`) per design D2. Verify: `aiAgent.test.ts`
      (mirroring `recalculation.test.ts`) asserts mutation keys, POST paths
      and bodies, and response passthrough; passes.
- [x] 1.2 Wire `aiAgentApi` into `src/api/api.ts` and extend
      `GigaAiAgentApi`. Verify: `api.test.ts` extended to assert
      `api(httpClient)` exposes `askModel` and `createEmbedding`; passes.
- [x] 1.3 Add `toAskModelOptions(catalog)` to `src/api/models.ts` per
      design D3: strip trailing parenthesized vendor suffix, drop
      embedding models, keep only `ASK_MODEL_NAMES`. Verify: unit tests
      with the live-shaped 14-name fixture assert suffix stripping,
      embedding exclusion, preview-variant exclusion, and the 7 expected
      options; pass.
- [x] 1.4 Live contract probe: with `npm start` running, POST one minimal
      ask through the dev proxy (`http://localhost:8080/api/v1/ai-agent/ask`)
      using a stripped name (e.g. `GigaChat`) and observe status,
      `messages` shape, and `usage`; record the confirmed behavior in
      design.md D3 (if the permission classifier blocks the POST, ask the
      user to run it via `!`). Verify: observed response matches the
      contract the mapping assumes, or the helper is adjusted and its tests
      updated.

## 2. Ask panel

- [x] 2.1 Implement `AskPanel` in `src/components/molecules/` per design
      D1/D4: `useApiQuery(useApi().listModels)` with loading / error+retry /
      no-usable-models states, model Select fed by `toAskModelOptions`
      (first option preselected), prompt textarea, knowledge-base Switch
      defaulting off, submit gated on model + non-empty prompt. Verify:
      `AskPanel.test.tsx` integration tests with mocked `fetch` cover all
      catalog states, mapped option labels, and submit gating; pass.
- [x] 2.2 Wire `useApiMutation(useApi().askModel)` and the answer display
      per design D5/D6: payload `{ model, prompt, useEmbeddings }` (never
      `context`), pending indicator + disabled submit, answer Card with all
      messages in order + token usage footer, replacement on newer success,
      failure notification + re-enabled submit. Verify: tests assert the
      request payload with the switch off/on, single-shot second ask,
      pending state, answer + usage rendering, replacement, and the error
      path; pass.

## 3. Embedding panel

- [x] 3.1 Implement `EmbeddingPanel` in `src/components/molecules/` per
      design D4: `Input.TextArea` with `maxLength={1200}` + `showCount`,
      submit gated on 20-1200 chars, `useApiMutation(useApi().createEmbedding)`
      sending exactly `{ text }`, pending indicator + disabled submit.
      Verify: `EmbeddingPanel.test.tsx` tests cover the visible character
      count, gating below 20 / within range / clamped at 1200, request
      payload, and pending state; pass.
- [x] 3.2 Add the embedding result display per design D5: dimension count,
      `usedTokens`, first-8-values preview (full vector never inline),
      "Copy JSON" button writing `JSON.stringify(embedding)` to
      `navigator.clipboard` with success notification, replacement on newer
      success, failure notification + re-enabled submit. Verify: tests with
      mocked `navigator.clipboard` assert stats/preview rendering, full
      vector copied as JSON, replacement, and the error path; pass.

## 4. Page, navigation, routing

- [x] 4.1 Implement `PlaygroundPage` in `src/components/pages/` as the Tabs
      shell per design D1: two labeled modes, ask shown first, panes stay
      mounted so inputs/results survive tab switches. Verify:
      `PlaygroundPage.test.tsx` asserts both mode controls, ask default,
      switching to the embedding form, and state preserved across a switch;
      passes.
- [x] 4.2 Add the `/playground` route in `AppRouter.tsx` and the Playground
      menu item in `MainHeader.tsx`. Verify: router/header tests assert the
      entry renders, click navigates without reload, active state follows
      the route (including Playground), and direct load of `/playground`
      renders the shell; existing `MainHeader`/`App` tests updated and
      passing.

## 5. Integration verification

- [x] 5.1 Run the full local CI sequence (`/verify`: pretty, lint,
      typecheck, test, build). Verify: all steps pass and coverage meets
      the >=90% thresholds.
- [ ] 5.2 Smoke-test the running app (`npm start`, test-env proxy): ask a
      question with the knowledge-base switch off and on, create an
      embedding and copy its JSON. Verify: observed behavior matches the
      `ai-playground` scenarios.
- [ ] 5.3 Commit the work on `feature/18-playground-page` and push; the
      user opens the PR to `main` (issue #18). Verify: Jenkins CI for the
      branch and PR succeeds (pretty -> lint -> typecheck -> test -> build).

## 6. Markdown answer rendering (added scope)

- [x] 6.1 Render answer messages as Markdown (user request during smoke):
      add `react-markdown`, render each message through it in a styled
      `.markdown-answer` container (`src/style.css`); raw HTML never
      rendered as markup. Verify: AskPanel tests assert Markdown formatting
      renders (heading/emphasis/code/list) and raw HTML is not rendered;
      pass.
- [x] 6.2 Re-run the full CI sequence (pretty, lint, typecheck, test,
      build). Verify: all pass with coverage thresholds met.

## 7. Atomic Design placement (user correction)

- [x] 7.1 Move `AppShell` from `atoms/` to `src/components/templates/`
      (it composes the page skeleton: header + Outlet content + footer —
      a template, not an atom); update `AppRouter` and internal imports.
      Verify: typecheck, lint, and the full test suite pass from the new
      location.

## Workflow follow-up

- After the PR is merged and CI/CD (build + deploy to test) is green,
  archive the change (`/opsx-archive`) so deltas sync into the main specs;
  land the archive via a separate `docs/18-...` branch + PR, never a direct
  push to main.
- After archiving: checkout `main`, fetch and pull.
- User verifies the deployed Playground page on the test stand in a
  browser (agent-side deploy evidence: CD job SUCCESS + bundle markers).

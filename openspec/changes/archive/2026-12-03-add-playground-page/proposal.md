# Proposal

## Why

Admins can see which models and knowledge-base sources exist, but cannot try
them from the panel: the backend already exposes `POST /api/v1/ai-agent/ask`
and `POST /api/v1/ai-agent/embeddings`, yet testing a prompt or an embedding
today requires curl. Issue #18 asks for a playground page where an admin can
ask a model a question and create an embedding for input text.

## What Changes

- New Playground page at `/playground`, reachable from the header navigation,
  with two tabs: **Ask the model** and **Create embedding**.
- Ask tab (single-shot, no conversation history in v1): model Select, prompt
  textarea, "Use knowledge base" switch mapped to `useEmbeddings`, submit
  button; an answer card shows the returned messages rendered as Markdown
  (added at the user's request during implementation) and token usage.
- Model Select options come from the live model catalog with the vendor
  suffix stripped, restricted to models the ask endpoint accepts (its
  swagger enum); embedding models are excluded.
- Embedding tab: text input validated against the backend limits (20-1200
  characters); a result card shows vector dimensions, `usedTokens`, a
  truncated preview of the vector, and a copy-full-JSON action. No model
  selector — the endpoint accepts text only.
- Both actions go through the existing `useApiMutation` hook (error
  notifications included); pending states disable submission.
- New `src/api/aiAgent.ts` module (`askModel`, `createEmbedding` mutation
  descriptors) wired into `api.ts`.
- Header navigation gains a Playground entry.

## Capabilities

### New Capabilities

- `ai-playground`: manual experimentation with the backend AI models from a
  tabbed playground page — single-shot question answering with model choice,
  optional knowledge-base grounding, and answer/usage display; on-demand text
  embedding with input validation and vector result display.

### Modified Capabilities

- `app-navigation`: the persistent header navigation, active-section
  indication, and deep-linkable sections requirements extend to include the
  Playground section.

## Impact

- `src/api/`: new `aiAgent.ts` + path constants (both endpoints sit under the
  existing `BASE_API_PATH = /api/v1/ai-agent`); `api.ts` / `GigaAiAgentApi`
  extended.
- `src/components/pages/`: new `PlaygroundPage`;
  `src/components/molecules/`: ask/embedding panels and result cards
  (Atomic Design).
- `src/components/atoms/MainHeader.tsx` and `src/app/AppRouter.tsx` gain the
  Playground entry/route.
- Tests colocated per convention; coverage thresholds unchanged (>=90%).
- One new dependency: `react-markdown` for rendering model answers (added
  at the user's request during implementation); antd Tabs, Select, Switch,
  Input.TextArea, Card already available. No backend changes — both
  endpoints exist.
- Known contract risk: live catalog display names
  (`"GigaChat-2-Pro (salutedevices)"`) differ from the ask endpoint's model
  enum; the mapping is pinned in design and verified against the test env
  during implementation.

---
name: verify
description: Run the full CI verification sequence (pretty, lint, typecheck, test, build) locally before marking work done or opening a PR. Use when asked to verify, validate, or check that changes pass CI.
---

Run the same checks as the Jenkinsfile, in this exact order, from the repo root:

1. `npm run pretty`
2. `npm run lint`
3. `npm run typecheck`
4. `npm test`
5. `npm run build`

Rules:

- Run them sequentially and stop at the first failure — later stages are meaningless until it is fixed.
- If `pretty` fails, run `npm run pretty:fix` and re-run `npm run pretty` before continuing.
- Never substitute bare `npx jest` for `npm test`: react-router v8 is ESM-only and needs the `NODE_OPTIONS=--experimental-vm-modules` flag the npm script sets.
- `npm test` enforces coverage thresholds (90/90/90/80). A coverage failure is a real failure — add tests, do not lower thresholds.
- Fix any failure at the root cause, then re-run the full sequence from step 1.
- Report a one-line pass/fail result per stage at the end. Do not claim success unless all five stages passed in a single clean run.

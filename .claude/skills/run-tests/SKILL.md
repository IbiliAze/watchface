---
name: run-tests
description: Choose and run the right checks for a change to Watchface, and read their results. Use before saying that a change is finished, or when a check fails.
---

# Run the tests

| You changed | Run |
|---|---|
| Anything, before finishing | `pnpm check` |
| `packages/face` or `packages/wff` | also `pnpm validate-wff` |
| One area of the client | `pnpm --filter @watchface/client exec vitest run src/components/Inspector` |
| One package | `pnpm --filter @watchface/wff test` |
| A pipeline script | `node --test scripts/*.test.mjs` |

## Reading failures

- **Coverage below 95%** in a package: something you added has no test. Test what it does. Do not lower the number or exclude the file.
- **`boundaries.test.ts`:** a package imports something it may not. Move the code, or pass the value in.
- **`corners.test.ts`:** a `border-radius` that uses no token, or something round without `corner-shape: round`.
- **`tokens.test.ts`:** text on some surface no longer has enough contrast.
- **`links.test.ts`:** a form in `.github/ISSUE_TEMPLATE`, a font or a font's licence is missing.

What the tests do not cover: drawing, the 3D scene, and a real watch. Say so when a change touches those, and use `run-locally`.

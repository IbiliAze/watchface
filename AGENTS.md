# AGENTS.md

For anyone writing code here, person or assistant.

## What this is

Watchface: a browser editor for watch faces, which exports Watch Face Format projects for Wear OS. It has no server. [ARCHITECTURE.md](ARCHITECTURE.md) explains how it fits together.

## Layout

```
apps/client/       the editor: Vite, React 18, React Three Fiber
packages/face/     the document, schema, templates, live data
packages/wff/      the exporter
packages/tokens/   the interface's design values
scripts/           checks used by the pipelines
docs/              decisions, runbooks, plan
```

## Commands

```sh
pnpm dev            # http://localhost:5173
pnpm check          # types, format, tests with coverage, build
pnpm validate-wff   # the exporter's XML against Google's schema
pnpm --filter @watchface/client exec vitest run src/store   # part of the tests
```

## Rules

1. **Only offer what exports.** Add nothing to the document that the format cannot show. A face is exported in version 1, or in version 2 when a layer needs it: mark such a layer in `packages/face/src/data.ts` ([0007](docs/adrs/0007-a-face-is-exported-in-the-lowest-version-it-needs.md)). Check Google's documentation and schema, not memory.
2. **The preview and the watch must agree.** A change to how something is drawn changes both `faceRenderer.ts` and `serialize.ts`. Numbers they share go in `packages/face/src/geometry.ts`.
3. **Never lose someone's work.** A change to the document's shape needs a migration and a test with an old document. Never rename a storage key without copying what is there.
4. **A face's `packageId` never changes** once it is made ([0002](docs/adrs/0002-every-face-has-a-permanent-app-id.md)).
5. **Packages stay pure:** no DOM, no React, and only the imports the boundary test allows.
6. **Escape everything from the document** that is written into XML, Gradle or HTML. A design file can come from anyone.
7. **Nothing leaves the browser** without the person choosing it: no analytics, and no requests to other sites.
8. **Colour means selected or focused.** Use the tokens, and no colour written by hand. The mark in `icon.svg` is the only exception ([0003](docs/adrs/0003-solid-grey-panels-so-only-the-watch-has-colour.md)). Round things need `corner-shape: round` ([0004](docs/adrs/0004-continuous-corners-where-the-browser-draws-them.md)).
9. **Do not say that something works on a watch** unless it was seen on one.

## Style

- TypeScript, strict. Prettier decides the format: `pnpm format`.
- A component, its `.module.css` and its test sit together, in the folder of its area.
- Comments say why, or what cannot be seen from the code. They do not repeat it.
- Words on screen are plain, in sentence case, and say what happens. A button's name is the same through the whole flow. An error says what to do next.
- Everything works from the keyboard and on a phone, in both themes.

## Tests

- The packages keep at least 95% coverage, enforced.
- In the client, test what people do, through roles and names, not through class names.
- jsdom has no canvas. Check drawing and the 3D scene in a real browser.

## Done means

- `pnpm check` passes, and `pnpm validate-wff` if the XML can change.
- Anything visible was looked at in both themes, at desktop and phone size.
- The changelog, and the documents that describe what changed, are up to date.

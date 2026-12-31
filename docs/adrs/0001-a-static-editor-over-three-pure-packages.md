# 0001: A static editor over three pure packages

- Status: accepted
- Date: 2026-12-31

## Why this came up

The first version was one `src/` folder. The exporter, which decides whether a face works on a watch, imported from the canvas renderer, so it could not be tested or reused without a browser. The project was also about to become open source, where newcomers need to see quickly what may depend on what.

## Decision

A pnpm workspace with one app and three packages:

- `apps/client`: the editor, a static single page app with Vite and React 18.
- `packages/face`: what a watch face is. The document, its schema and migrations, templates, data sources and shared geometry.
- `packages/wff`: writes a face as a Watch Face Format project. It may import `packages/face` and nothing else.
- `packages/tokens`: the interface's colours, sizes and type.

The packages have no DOM and no React. They are used as TypeScript source, with no build step of their own.

## What follows

- `packages/wff/src/boundaries.test.ts` fails when a package imports something it may not, and the packages compile without the DOM's types.
- The packages keep 95% coverage. The client's panels and store have tests, and its 3D scene is checked in a real browser instead.
- There is no server, so there is nothing to keep running, no accounts, and faces cannot leak from us. It also means faces do not follow someone from one browser to another, except as design files.

## Considered

- **Next.js.** It earns its place with a server or pages to be found by search. This is one screen and has neither.
- **React 19.** The 3D library in use, React Three Fiber 8, needs React 18. Moving both is a change of its own.
- **Publishing the packages to npm.** Nobody has asked for them. Being separate already gives the tests and the boundaries.

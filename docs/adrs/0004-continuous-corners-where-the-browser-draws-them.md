# 0004: Continuous corners where the browser draws them

- Status: accepted
- Date: 2026-12-31

## Why this came up

Watches and phones draw rounded corners that ease into their edges. A plain `border-radius` is a circle's arc that starts abruptly, and it looks harder beside a picture of a real watch.

## Decision

`apps/client/src/theme/corners.css` sets `corner-shape: superellipse(1.4)` on everything, and `--corner-scale` to 1.25 inside `@supports`. Every radius in the tokens is multiplied by that scale, because this shape hugs its corner more tightly than an arc of the same radius.

Circles and capsules ask for `corner-shape: round`.

## What follows

- A browser that does not know `corner-shape` draws plain arcs at their usual size. Nothing else changes there.
- Something new that is round needs `corner-shape: round` beside its radius. `corners.test.ts` fails without it.
- `--corner-scale` is declared in that one file only.

## Considered

- **The `squircle` keyword.** It is `superellipse(2)`, which runs flat for longer and then turns more sharply.
- **SVG masks or a library.** They clip shadows and focus outlines, and need JavaScript for every box.

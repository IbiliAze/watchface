---
name: add-layer-kind
description: Add a new kind of layer, a new live data source, or a new option on a layer to Watchface, in every place it touches - the document, schema, renderer, exporter, inspector and tests. Use for any request to let a face show something new.
---

# Add a kind of layer

## First: can it be exported?

Find it in version 1 of the format, in [Google's documentation](https://developer.android.com/training/wearables/wff) and in the schema that `pnpm validate-wff` fetches. If it is only in version 2, it can be added and marked as such: give a source `version: 2` in `SOURCES`, or add it to `layerVersion`, both in `packages/face/src/data.ts`. If it needs version 3 or newer, or a permission, stop and say so: [0007](../../../docs/adrs/0007-a-face-is-exported-in-the-lowest-version-it-needs.md).

## A new live data source

If the value can be text, a ring or a bar, it is not a new kind. Add it to `DataSource` in `types.ts`, to `SOURCES`, `dataText`, `WIDEST` and `dataProgress` in `data.ts`, to the list in `schema.ts`, and to `DATA_TEXT` and `progressExpression` in `serialize.ts`. Give it a sample value in `Sample` and a control in `SampleData.tsx`.

## A new kind

In this order. TypeScript points out most of what is left once step 1 is done.

1. `packages/face/src/types.ts`: the interface, and the `Layer` union.
2. `packages/face/src/schema.ts`: its shape, with limits on every number.
3. `packages/face/src/defaults.ts`: `LAYER_LABELS` and `createLayer`. The default should look right on the default face.
4. `apps/client/src/render/faceRenderer.ts`: `drawLayer`.
5. `apps/client/src/render/bounds.ts`: `layerSize`, and `ROUND_KINDS` if it is round. `edit.ts`: what resizing changes.
6. `packages/wff/src/serialize.ts`: `renderedColors`, then the element in `buildWatchFace`. If the watch cannot draw it, add a `RasterJob` and draw it in `apps/client/src/export/exportZip.ts`.
7. `apps/client/src/components`: `Layers/layerIcons.ts`, `ADDABLE` in `Layers/AddLayer.tsx`, and its fields in `Inspector/KindFields.tsx`.

Numbers that both the renderer and the exporter need go in `packages/face/src/geometry.ts`.

A new field on an existing kind needs a migration or a default in the schema, or old faces will not open. Test it with an old document.

## Check

- The tests that go through `LAYER_LABELS` pick up the new kind by themselves. Add tests for its options: accent colours, Always-On, and values at their limits.
- `pnpm check && pnpm validate-wff`.
- In a browser: add it, drag, resize and turn it, change each field, look at Always-On, reload the page, export.
- Compare the exported XML with the preview, number by number, for one example.
- Add a line to the changelog.

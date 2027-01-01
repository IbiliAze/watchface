# Architecture

## The shape in one picture

```
                    packages/face
        the document, its schema, templates, data sources
              │                             │
              ▼                             ▼
        apps/client                   packages/wff
  one Canvas renderer draws      writes watchface.xml, the
  the 3D watch, thumbnails,      project's files, and a list
  the lit estimate and the       of pictures still to draw
  exported pictures                         │
              │                             │
              └──── export/exportZip.ts ◄───┘
                     draws the pictures, adds
                     fonts and Gradle, zips
```

There is no server. Everything runs in the browser, and the site is a folder of files ([0001](docs/adrs/0001-a-static-editor-over-three-pure-packages.md)).

## The document

`WatchFaceDoc` in [packages/face/src/types.ts](packages/face/src/types.ts) is the only description of a face. A face is a 450 by 450 square with a list of layers, bottom first.

**Only offer what exports.** The document can describe only what Watch Face Format can show. A feature that cannot be exported has no field here, and so no control in the editor. Weather and heart rate need version 2 of the format; a face without them is exported in version 1, which more watches have ([0007](docs/adrs/0007-a-face-is-exported-in-the-lowest-version-it-needs.md)).

A colour is a hex value or the word `accent`, which follows the colour the wearer picks.

[schema.ts](packages/face/src/schema.ts) checks every document that comes from storage or a file. `parseDoc` first brings an older version up to date. When the shape changes in a way that old documents would fail, raise `version` and add a step to `migrate`.

## Packages

| | Holds | May import |
|---|---|---|
| `packages/face` | The document, schema, templates, live data sources, clock and shared geometry | zod |
| `packages/wff` | The exporter: `serialize.ts` writes the XML, `project.ts` the Android files | `packages/face` |
| `packages/tokens` | The interface's colours, sizes and type | nothing |

They have no DOM and no React, and a test holds them to it.

## The client

| Folder in `apps/client/src` | Holds |
|---|---|
| `components/` | The interface, by area: `Shell`, `Layers`, `Inspector`, `Dialogs`, and `common` for shared controls |
| `render/` | Drawing on a canvas: `faceRenderer.ts` draws a face, `bounds.ts` finds what is under the pointer, `edit.ts` does resizing and snapping, `lit.ts` the Always-On estimate |
| `scene/` | The 3D watch, its studio, the exploded view, and editing on the face |
| `store/` | `designStore` (the face, with undo), `uiStore` (what is selected and shown), `persistence` (IndexedDB and design files) |
| `export/` | Draws the pictures and zips the project |
| `theme/` | Tokens as CSS variables, and the corners |
| `shortcuts/`, `hooks/`, `utils/` | As named |

### One renderer

`faceRenderer.ts` draws the face on the 3D watch, in thumbnails, in the Always-On estimate and in the exported pictures. What it draws and what the watch draws from the XML must match, so numbers they share, such as a ring's thickness, live in `packages/face/src/geometry.ts`.

### What the watch draws, and what is a picture

Text, times, dates, complications, rings, bars and plain shapes are written as XML, and the watch draws them. Hands, indices, images, the moon and the weather become PNG files. `serialize.ts` cannot draw, so it returns a `RasterJob` for each picture, and `exportZip.ts` draws them.

A layer that mixes accent and other colours, or a hand whose tail does, becomes two pictures: one without the accent parts, and one with only those, in white, which the watch tints.

### Sample data

The watch has the real steps, battery and weather. The editor uses `uiStore.sample`, which is passed to the renderer and never saved in the face.

## Where things are kept

Faces are in IndexedDB under `watchface.*`, and small preferences in `localStorage`. Both belong to the address the page is opened at. That is why the development server keeps port 5173. Entries from before the rename (`facet.*`) are copied once and left in place.

## Links

The Feedback menu opens GitHub's forms. `utils/links.ts` builds the addresses, and a test checks that each form exists and has the fields the link fills in.

## Checks and releases

`pnpm check` runs types, format, tests with coverage, and the build. `pnpm validate-wff` checks the exporter's XML against Google's schema for the version it is in. GitHub runs both on pull requests. A `v*` tag on GitLab runs both, then publishes ([0005](docs/adrs/0005-github-for-people-gitlab-for-releases.md)).

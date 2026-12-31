---
name: run-locally
description: Start the Watchface editor and look at a change in a browser. Use when asked to run, open, start or screenshot the app, or to confirm that a visible change works.
---

# Run it locally

1. See whether it is already running: `curl -sI http://localhost:5173 | head -1`. If it answers, use it. Do not start a second one, and do not stop one you did not start.
2. Otherwise `pnpm install` if needed, then `pnpm dev` in the background.
3. Open http://localhost:5173. A first visit shows the template picker: choose one.

## Looking at a change

- Use a real browser. The watch is WebGL and the face is a canvas, so jsdom shows neither. In headless Chrome on a Mac, add `--use-angle=metal --enable-gpu`.
- Look in both themes and at 1440, 1024 and 390 pixels wide. The theme is `localStorage['watchface.theme']`, `dark` or `light`.
- Wait about two seconds after choosing a template: the camera settles.
- Watch the console. An error there is a failure, even when the page looks right.
- Use a fresh browser profile for checks, so the person's own saved faces are not touched.

More: [local development](../../../docs/runbooks/local-development.md).

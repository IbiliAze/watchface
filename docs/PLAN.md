# Plan for 0.2.0

What this release sets out to do, and what it leaves for later. [PLAN-STATUS.md](PLAN-STATUS.md) says how far it is.

## Goals

- A workspace that leaves the watch in full view and is quick to use, on a computer or a phone.
- Faces that show live data, and export what the editor shows.
- No lost work: not on the watch, when a face is renamed or two share a name, and not in the editor.
- An open source project that people can understand, report to and add to, at [watchface.cloud](https://watchface.cloud).

## Phases

1. **Restructure and rename.** A pnpm workspace with one app and three pure packages ([0001](adrs/0001-a-static-editor-over-three-pure-packages.md)). Facet becomes Watchface, and saved faces come along.
2. **Fix what loses work.** A permanent app ID for each face ([0002](adrs/0002-every-face-has-a-permanent-app-id.md)), a version number that rises with each export, and undo for a deleted face.
3. **A new workspace.** Docked, solid panels ([0003](adrs/0003-solid-grey-panels-so-only-the-watch-has-colour.md)), in light and dark, with bottom tabs on a phone. Continuous corners ([0004](adrs/0004-continuous-corners-where-the-browser-draws-them.md)).
4. **Live faces.** Live data layers ([0006](adrs/0006-live-data-ships-only-when-the-format-documents-it.md)), sample data, resizing and snapping on the watch, an Always-On estimate, and two templates.
5. **Open source and feedback.** Licences, issue forms, a Feedback menu, a security policy, and checks for pull requests that run only on GitHub's machines ([0005](adrs/0005-github-for-people-gitlab-for-releases.md)).
6. **Checks and release.** A pipeline that publishes from a version tag, a check against Google's schema, decisions, runbooks and skills.

## Not in this release

Text along a curve, tapping a layer to open an app, tilt effects, your own fonts, a second time zone, selecting several layers, weather, accounts, or a server.

## Next

**A ready-made APK.** Today an export has to be built with Java and the Android SDK, which is the largest hurdle for most people. The next release tries to build and sign the APK in the browser. It depends on the permanent app IDs above and on a face proven on a real watch. People will still need `adb` to put the file on the watch.

# Status of the 0.2.0 plan

As of 2026-12-31. The plan is in [PLAN.md](PLAN.md).

| Phase | Status |
|---|---|
| 1. Restructure and rename | Done |
| 2. Fix what loses work | Done |
| 3. A new workspace | Done |
| 4. Live faces | Done in the editor and the export. Not yet seen on a watch |
| 5. Open source and feedback | Files done. The GitHub repository is still private |
| 6. Checks and release | Files done. Nothing has been released with them yet |

## Before the release

- [x] Rename the GitHub and GitLab repositories to `watchface`.
- [x] Set `BUILD_RUNNER_TAG` in GitLab ([release](runbooks/release.md#once-before-the-first-release)).
- [ ] Make the GitHub repository public, and turn on private vulnerability reporting.
- [ ] Connect watchface.cloud ([domain](runbooks/domain.md)).
- [ ] Date the changelog and push the tag `v0.2.0` ([release](runbooks/release.md)).

## Not proven yet

- **On a real watch.** Exports pass Google's schema and build into APKs, but none has been recorded on a watch. [What to check](runbooks/testing-on-a-watch.md).
- **In Firefox.** The editor was looked at in Chrome and in Safari's engine, not in Firefox.

## Changed from the plan

- Heart rate is left out until a real watch is seen to show it ([0006](adrs/0006-live-data-ships-only-when-the-format-documents-it.md)).
- AM or PM is exported with `AMPM_STRING`, which Google documents. The plan named `AMPM_STRING_SHORT`, which it does not.
- Pulse and Stride hide their rings in Always-On. With them, Stride lit 29% of the screen, and the limit is 15%.
- Continuous corners were added while the workspace was being built.

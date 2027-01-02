# Status of the 0.2.0 plan

As of 2027-01-02. The plan is in [PLAN.md](PLAN.md).

| Phase | Status |
|---|---|
| 1. Restructure and rename | Done |
| 2. Fix what loses work | Done |
| 3. A new workspace | Done |
| 4. Live faces | Done in the editor and the export. Not yet seen on a watch |
| 5. Open source and feedback | Done. The GitHub repository is public |
| 6. Checks and release | Done. 0.2.0 is the first release made with them |

## Around the release

- [x] Rename the GitHub and GitLab repositories to `watchface`.
- [x] Set `BUILD_RUNNER_TAG` in GitLab ([release](runbooks/release.md#once-before-the-first-release)).
- [x] Make the GitHub repository public, and turn on private vulnerability reporting.
- [x] Connect watchface.cloud ([domain](runbooks/domain.md)).
- [x] Date the changelog and push the tag `v0.2.0` ([release](runbooks/release.md)).

## Not proven yet

- **On a real watch.** Exports pass Google's schema and build into APKs, but none has been recorded on a watch. [What to check](runbooks/testing-on-a-watch.md).
- **In Firefox.** The editor was looked at in Chrome and in Safari's engine, not in Firefox.

## Changed from the plan

- Heart rate was left out of 0.2.0 ([0006](adrs/0006-live-data-ships-only-when-the-format-documents-it.md)). It came with 0.3.0, as a complication, for watches with Wear OS 5 ([0007](adrs/0007-a-face-is-exported-in-the-lowest-version-it-needs.md)).
- AM or PM is exported with `AMPM_STRING`, which Google documents. The plan named `AMPM_STRING_SHORT`, which it does not.
- Pulse and Stride hide their rings in Always-On. With them, Stride lit 29% of the screen, and the limit is 15%.
- Continuous corners were added while the workspace was being built.

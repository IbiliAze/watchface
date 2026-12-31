---
name: release
description: Prepare and publish a Watchface version - version numbers, dated changelog, checks and the v* tag that deploys watchface.cloud. Use when asked to release, tag, ship or deploy.
---

# Release

Follow [the runbook](../../../docs/runbooks/release.md). It has the commands.

- **Pushing a `v*` tag publishes the site.** Ask before you commit, push or tag, naming the version and what will happen, unless the person has already said yes to exactly that.
- Read every change since the last tag and compare it with the changelog. Add what someone using the app would notice, and put what they must do under "Before you update".
- `node scripts/check-release.mjs vX.Y.Z` must say that it is ready.
- Update `docs/PLAN-STATUS.md`.
- After the pipeline, open https://watchface.cloud and look at the version under About. A green pipeline is not proof that the site works.
- Never move or reuse a tag that was pushed. Use the next version.

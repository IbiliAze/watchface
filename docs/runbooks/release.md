# Release

A tag such as `v0.2.0` on GitLab checks, builds and publishes the site to [watchface.cloud](https://watchface.cloud). Nothing else publishes ([0005](../adrs/0005-github-for-people-gitlab-for-releases.md)).

## Once, before the first release

In the GitLab project:

1. **Settings > CI/CD > Variables:** add `BUILD_RUNNER_TAG`, the tag of the runner that builds. It must be a shell runner on Linux with Docker. If the runner takes only protected tags, protect `v*` under **Settings > Repository > Protected tags**. Without the variable the jobs wait for a runner and never start.
2. **Settings > General > Visibility:** set Pages to **Everyone**.
3. Connect the [domain](domain.md).

In the GitHub repository, once it is public:

1. **Settings > Security:** turn on private vulnerability reporting. `SECURITY.md` and the issue page link to it.
2. **Settings > Actions > General:** require approval for workflows from first-time contributors, and register no runner of our own.

## Each release

1. Choose the version. Before 1.0, raise the middle number for new features and the last one for fixes.
2. Write it into all five `package.json` files:
   ```sh
   pnpm -r exec npm pkg set version=0.3.0 && npm pkg set version=0.3.0
   ```
3. In `CHANGELOG.rst`, change `(unreleased)` to today's date, as `(2026-12-31)`.
4. Check:
   ```sh
   pnpm check && pnpm validate-wff && node scripts/check-release.mjs v0.3.0
   ```
5. Commit, push `main`, and wait for GitHub's checks.
6. Tag and push the tag:
   ```sh
   git tag v0.3.0 && git push origin v0.3.0
   ```
7. When the pipeline is green, open the site in a private window. The version is in the menu, under About. Export a face, and check that the download opens.

## Going back

In GitLab, open the pipeline of the last good tag and run its `pages` job again. Its build is kept for a week. After that, run the whole pipeline of that tag again.

Then fix forward with a new version. Do not move a tag that has been pushed.

## When it fails

| | |
|---|---|
| Jobs stay pending | `BUILD_RUNNER_TAG` is not set or not visible to this tag, or the runner is off |
| "is not a release tag", "says", "has no date" | `check-release.mjs` names what to change. Fix it, and use a new version if the tag was pushed |
| Pages gives a sign-in page | Pages is not set to Everyone |
| The editor loads without fonts | The site is not at the root of a domain. The app asks for `/fonts/…` |

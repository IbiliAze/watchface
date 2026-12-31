# 0005: GitHub for people, GitLab for releases

- Status: accepted
- Date: 2026-12-31

## Why this came up

The code is in two places. GitHub is where people look for open source projects and already have accounts. GitLab builds and hosts the site, on a build machine of our own.

## Decision

- **GitHub** has the issues, the questions and the pull requests. The editor's Feedback menu opens its forms.
- **GitLab** releases. Its pipeline runs only for a tag such as `v0.2.0`: it checks the tag against the packages and the changelog, tests, builds, and publishes to GitLab Pages.
- **Pull requests are checked only on GitHub's own machines**, with a token that can read and nothing else. Code from a stranger never runs on our build machine.

## What follows

- The two pipelines run the same commands from `package.json`. The commands are the contract, not the pipeline files.
- `.gitlab-ci.yml` is public, so it names no machine. The runner's tag is a CI/CD variable in GitLab.
- The Feedback menu fills in the app's version and the browser's name, which the person sees and can change. It never adds the design. The menu says that a GitHub account is needed.
- A push to `main` publishes nothing.

## Considered

- **Everything on GitHub.** GitHub Pages would do, but hosting on GitLab already works.
- **Issues on GitLab.** Few people who make watch faces have an account there.
- **A feedback form of our own.** It needs a server, a mailbox and spam filtering, and hides from people what others have already asked.

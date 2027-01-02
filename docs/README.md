# Documentation

| Read this | For |
|---|---|
| [README](../README.md) | What Watchface is |
| [CONTRIBUTING](../CONTRIBUTING.md) | How to make a change |
| [ARCHITECTURE](../ARCHITECTURE.md) | How the parts fit together |
| [AGENTS](../AGENTS.md) | The rules for anyone, or any assistant, writing code here |
| [CHANGELOG](../CHANGELOG.rst) | What changed for people who use it |
| [SECURITY](../SECURITY.md) | Reporting a security problem |
| [PLAN](PLAN.md) and [PLAN-STATUS](PLAN-STATUS.md) | What 0.2.0 set out to do, and where it stands |

## Guides

| | |
|---|---|
| [Put your face on a Galaxy Watch](install-on-a-watch.md) | From an export to the wrist, for someone who designs faces. The editor and every export link to it |

## Decisions

Why things are the way they are. [How to write one](../.claude/skills/write-adr/SKILL.md).

| | |
|---|---|
| [0001](adrs/0001-a-static-editor-over-three-pure-packages.md) | A static editor over three pure packages |
| [0002](adrs/0002-every-face-has-a-permanent-app-id.md) | Every face has a permanent app ID |
| [0003](adrs/0003-solid-grey-panels-so-only-the-watch-has-colour.md) | Solid grey panels, so only the watch has colour |
| [0004](adrs/0004-continuous-corners-where-the-browser-draws-them.md) | Continuous corners where the browser draws them |
| [0005](adrs/0005-github-for-people-gitlab-for-releases.md) | GitHub for people, GitLab for releases |
| [0006](adrs/0006-live-data-ships-only-when-the-format-documents-it.md) | Live data ships only when the format documents it (replaced by 0007) |
| [0007](adrs/0007-a-face-is-exported-in-the-lowest-version-it-needs.md) | A face is exported in the lowest version it needs |

## Runbooks

| | |
|---|---|
| [Local development](runbooks/local-development.md) | Set up, run, test |
| [Release](runbooks/release.md) | Tag a version and publish it |
| [Domain](runbooks/domain.md) | watchface.cloud, its DNS and certificate |
| [Testing on a watch](runbooks/testing-on-a-watch.md) | Install an export and what to check |

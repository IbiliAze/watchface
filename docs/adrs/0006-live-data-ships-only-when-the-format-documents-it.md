# 0006: Live data ships only when the format documents it

- Status: replaced by [0007](0007-a-face-is-exported-in-the-lowest-version-it-needs.md)
- Date: 2026-12-31

## Why this came up

A face can show values the watch keeps up to date. Google's schema lists many sources, but being in the schema does not mean a watch shows the value: it may need a permission that a face without code cannot ask for, or a newer version of the format. Someone finds out only after building and installing the face, which is the worst moment.

## Decision

The editor offers a source only when Google documents it for version 1 of the format and says nothing about a permission. Anything in doubt waits until a real watch has been seen to show it.

| Source | |
|---|---|
| Steps, step goal, battery, unread notifications, moon phase, AM or PM | Offered |
| Heart rate | Waits for a real watch. We could not find out which permission it needs |
| Weather | Needs version 2 of the format, and so newer watches |

## What follows

- **The offered sources are documented, not yet seen on a watch.** [The watch test](../runbooks/testing-on-a-watch.md) lists what to look at. A source that fails it is taken out, or this record explains the exception.
- Values are held within their range in the export, and a step goal of zero cannot break a ring.
- `packages/face/src/data.ts` is the one list of sources.

## Considered

- **Offer everything in the schema with a warning.** A warning does not help someone whose finished face shows a dash.
- **Use version 2 now.** It would leave out watches on Wear OS 4.

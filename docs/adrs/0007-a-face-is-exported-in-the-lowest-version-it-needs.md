# 0007: A face is exported in the lowest version it needs

- Status: accepted
- Date: 2027-01-01
- Replaces [0006](0006-live-data-ships-only-when-the-format-documents-it.md)

## Why this came up

[Someone asked](https://github.com/IbiliAze/watchface/issues/1) for weather, heart rate and a compass. Google documents [weather](https://developer.android.com/training/wearables/wff/weather) from version 2 of the format, and [lists](https://developer.android.com/training/wearables/wff/features) a heart rate source for complications among what version 2 added. Version 2 needs Wear OS 5. Until now every export was in version 1, which works from Wear OS 4, and [0006](0006-live-data-ships-only-when-the-format-documents-it.md) did not want to lose those watches.

## Decision

An export is in version 1 unless a layer that shows needs version 2. Then that face, and only that one, is in version 2 and asks for Wear OS 5. The editor says so in the layer's settings, and the export names the layers that cause it.

The rest of 0006 still holds: a source is offered only when Google documents it and says nothing about a permission that a face without code cannot ask for.

| | |
|---|---|
| Steps, step goal, battery, unread notifications, moon phase, AM or PM | Version 1 |
| Temperature, and the weather as a picture or a name | Version 2. [Google's sample](https://github.com/android/wear-os-samples/tree/main/WatchFaceFormat/Weather) asks for no permission |
| Heart rate | Version 2, only as a complication, so that the watch deals with the sensor and any permission |
| Heart rate drawn by the face itself | Not offered. We still do not know which permission it needs |
| The day's highest and lowest temperature | Not offered. Google's page and its schema call them by different names |
| Compass | Cannot be done. Google's list of sources has the accelerometer, which knows how the watch is tilted and not where north is |

## What follows

- **Nothing here was seen on a watch yet.** [The watch test](../runbooks/testing-on-a-watch.md) lists what to look at.
- `formatVersion` in `packages/face/src/data.ts` is the one place that decides. Something new that needs version 2 is marked there.
- `pnpm validate-wff` checks each file against the schema of its own version.
- A face shows `--` while the watch has no weather, as it does without a location.
- Some makers show a way into their health app instead of the heart rate. [Google allows it](https://developer.android.com/reference/androidx/wear/watchface/complications/SystemDataSources), and the editor says so.

## Considered

- **Version 2 for every face.** Simpler, but it takes faces that need nothing new away from Wear OS 4.
- **Let the person choose the version.** One more thing to understand, and the face already has the answer.
- **Wait for a watch to test on.** What is documented, checked against the schema and labelled is worth offering. What 0006 waited for with heart rate was the permission, and a complication leaves that to the watch.

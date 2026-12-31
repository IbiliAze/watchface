# 0002: Every face has a permanent app ID

- Status: accepted
- Date: 2026-12-31

## Why this came up

An exported face is an Android app, and Android knows an app by its application ID. The ID used to be made from the face's name. Two faces both called "Sport" replaced each other on the watch, and renaming a face installed it a second time.

## Decision

The document holds a `packageId`, `cloud.watchface.f` and ten hexadecimal digits, made at random when the face is made.

- Renaming a face keeps it. A new face, a template or a copy gets a new one.
- An imported design file keeps its ID, so the same face can be worked on from two computers, unless a face saved here already has that ID. Then the import gets a new one.
- A face from before this gets an ID worked out from its document ID, so opening the same old file twice gives the same answer.

`versionCode` is the minutes since 1970 at the time of export. It rises with every export and stays under Google Play's limit of 2,100,000,000 for thousands of years.

## What follows

- The document is version 2, and `parseDoc` brings version 1 up to it.
- A face installed before this installs once more, as a new app. The changelog says so.
- The prefix can never change without the same thing happening to everyone again.

## Considered

- **Let people type their own ID.** Someone publishing on Google Play may need this. It can be added on top, as a field that replaces the made-up one.
- **Keep the name and add a number.** A rename would still install a second copy.

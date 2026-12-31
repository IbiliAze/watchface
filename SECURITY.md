# Security

## Reporting a problem

Please report a security problem privately, not in a public issue:

1. Open [a private report on GitHub](https://github.com/IbiliAze/watchface/security/advisories/new). You need a GitHub account.
2. Say what someone could do with it, and the steps to see it. A design file or a link that shows it helps most.

You will get an answer in the report itself. Please give us time to release a fix before you write about it in public.

## What is covered

The latest release, at [watchface.cloud](https://watchface.cloud), and the projects it exports.

Watchface has no server, no accounts and no analytics. Faces are kept in the browser's own storage and never uploaded. That leaves these places where a problem would matter most:

- **Opening a design file.** A `.wfd.json` file can come from anyone. It is checked against a schema before it is used, in [packages/face/src/schema.ts](packages/face/src/schema.ts).
- **The exported project.** Names and text from a design are written into XML and Gradle files that later run on someone's computer, in [packages/wff/src](packages/wff/src).
- **What the site is built from.** The dependencies, and the Gradle wrapper that each export includes.

## What is not covered

- The watch, Wear OS and Android's own tools. Report those to Google or to the watch's maker.
- Exported faces are signed with Android's debug key so that they can be installed right away. That is on purpose; use your own key before publishing one.

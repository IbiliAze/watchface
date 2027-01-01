---
name: validate-wff
description: Check Watch Face Format XML from Watchface against Google's schema for version 1 or 2. Use after any change to packages/wff or to the document, or when an exported face does not build, install or show on a watch.
---

# Validate the XML

```sh
pnpm validate-wff                      # every template, kind of layer and live value
pnpm validate-wff path/watchface.xml   # an export: watchface/src/main/res/raw/watchface.xml
```

Each file is checked against the version named in the comment at its top, or version 1 without one. The first run fetches both schemas from Google's repository at a fixed commit and keeps them in `node_modules/.cache`.

## What it proves

It finds wrong names, attributes, nesting and value types. It does not count how often an element may appear, because Google's schema is XSD 1.1 and libxml2 reads 1.0. It does not check that an expression makes sense, or that a watch shows the result.

For the complete check, use Google's validator from https://github.com/google/watchface. It needs Java and building it: ask before doing that on someone's machine.

## If it fails

The message names the element or attribute. Look it up in the fetched schema under `node_modules/.cache/wff-*/third_party/wff/specification/documents`, in the folder of its version, and fix `packages/wff/src/serialize.ts`. Do not loosen the check to make it pass.

To move to a newer schema, change `COMMIT` in `scripts/validate-wff.mjs`, run it, and say in the commit what changed for us.

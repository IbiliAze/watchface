# Claude Code notes

Read [AGENTS.md](AGENTS.md) first: its rules apply. This file adds what is particular to Claude Code.

## Skills

| Skill | For |
|---|---|
| `run-locally` | Start the editor and look at a change |
| `run-tests` | Which checks to run, and what they mean |
| `add-layer-kind` | Every place a new kind of layer or live data source touches |
| `validate-wff` | Check exported XML against Google's schema |
| `release` | Prepare a version and tag it |
| `write-adr` | Record a decision |

## Working here

- Do not commit, push, tag or publish unless asked. A `v*` tag publishes the site.
- Leave port 5173 to the development server. Saved faces belong to that address, so a check of saved faces at another port shows none.
- Check a visible change in a browser, not only with tests: the watch is drawn with WebGL, which the tests cannot see.
- A fact about the format needs a source: [Google's documentation](https://developer.android.com/training/wearables/wff) or the schema that `pnpm validate-wff` fetches.

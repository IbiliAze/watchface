# Local development

## Set up

With [mise](https://mise.jdx.dev), which installs the versions in `mise.toml`:

```sh
mise install
pnpm install
```

Without it, use Node 26 (`.nvmrc`) and the pnpm that `package.json` names.

## Run

```sh
pnpm dev
```

Open http://localhost:5173. The port is fixed, because a browser keeps saved faces per address. If it says the port is in use, the server is already running somewhere.

`pnpm build && pnpm preview` serves the built site, on another port and so without your saved faces.

## Check

| Command | Does |
|---|---|
| `pnpm check` | Types, format, tests with coverage, and the build: what a pull request must pass |
| `pnpm test` | Only the tests |
| `pnpm format` | Fixes the format |
| `pnpm validate-wff` | The exporter's XML against Google's schema. The first run fetches the schema with Git |
| `pnpm validate-wff path/to/watchface.xml` | The same, for a file of yours |

## Try an export

Download one from the editor, then:

```sh
unzip pulse-wff.zip && cd pulse
sh ./gradlew :watchface:assembleDebug
```

This needs `JAVA_HOME` set to Java 17 or 21, not newer, and `ANDROID_HOME` to the Android SDK. [The guide](../install-on-a-watch.md#3-build-it) has the lines for each system. Under Java 25 the build stops, and gives only the version number as the reason. Then see [testing on a watch](testing-on-a-watch.md).

## When something is wrong

- **The watch is missing or black.** The browser has no WebGL. Look at `chrome://gpu`.
- **Text in the preview is in the wrong font.** A file in `apps/client/public/fonts` did not load. Look at the network panel.
- **Saved faces are gone.** Check the address: `localhost` and `127.0.0.1` have separate storage.

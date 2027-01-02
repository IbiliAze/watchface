<img src="apps/client/public/icon.svg" width="72" alt="">

# Watchface

Design a watch face on a live 3D watch in your browser, then export it for Galaxy Watch and other watches with Wear OS 4 or newer. Weather and heart rate need Wear OS 5.

**Open it at [watchface.cloud](https://watchface.cloud).** There is nothing to install and no account. Your faces stay in your browser and are never uploaded.

![The editor: layers on the left, a 3D watch in the middle, settings on the right](docs/images/editor.png)

## What it does

- **Edit on the watch.** Drag, resize, turn and snap layers on the face itself, and see it at any time of day.
- **Live data.** Steps, battery, notifications, the weather and the moon's phase, as text, rings, bars or pictures.
- **Always-On.** A second look for the dimmed screen, with an estimate of how much of it is lit.
- **The wearer's colour.** Anything set to Accent follows the colour picked on the watch.
- **Only what works.** The editor offers only what [Watch Face Format](https://developer.android.com/training/wearables/wff) can show, so what you design can be exported. It says so when something needs a newer watch.

## From the editor to a watch

**Export** downloads an Android project. You build it on a computer and send it to the watch over Wi-Fi. **[Put your face on a Galaxy Watch](docs/install-on-a-watch.md)** goes through it step by step: what to install, the commands for Windows, macOS and Linux, and what to do when something goes wrong.

In short, with Java 17 or 21 (not newer), the Android SDK and a connected watch:

```sh
unzip pulse-wff.zip && cd pulse
sh ./gradlew :watchface:assembleDebug
adb install -r watchface/build/outputs/apk/debug/watchface-debug.apk
```

## How far it is proven

Every template and kind of layer is checked against Google's schema, and exported projects have been built into APKs. No export has been recorded on a real watch yet. If you try one, [tell us what you saw](https://github.com/IbiliAze/watchface/issues/new/choose), good or bad.

## Run it yourself

```sh
mise install     # Node and pnpm, at the versions in mise.toml
pnpm install
pnpm dev         # http://localhost:5173
```

Then see [CONTRIBUTING.md](CONTRIBUTING.md) to change something and [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together. [docs/](docs/README.md) lists the rest.

## Licence

The code is under the [MIT licence](LICENSE). [NOTICE](NOTICE) lists the fonts and other work it includes.

Watchface is not affiliated with Google or Samsung. Wear OS is a trademark of Google LLC, and Galaxy Watch is a trademark of Samsung Electronics Co., Ltd.

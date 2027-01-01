# Contributing

Bug reports, ideas and code are all welcome.

## Tell us something

Use **Feedback** in the editor, or [open an issue](https://github.com/IbiliAze/watchface/issues/new/choose). A report from someone who installed a face on a real watch is worth the most: say which watch, and what it showed.

A security problem goes [here, in private](SECURITY.md).

## Before a large change

Open an issue first. A face can only hold what Watch Face Format can show, in version 1 or 2, so some good ideas cannot be exported yet. It is better to find that out before you write the code.

## Set up

You need Git and either [mise](https://mise.jdx.dev) or your own Node 26 and pnpm 11.

```sh
mise install
pnpm install
pnpm dev
```

More in [local development](docs/runbooks/local-development.md).

## Make a change

1. Fork the repository and make a branch.
2. Read [AGENTS.md](AGENTS.md). It is short, and it holds the rules for people too.
3. Add or change a test with the code.
4. Run `pnpm check`. If the exported XML can change, run `pnpm validate-wff` as well.
5. Add a line to `CHANGELOG.rst` under the unreleased version, if someone using the app would notice.
6. Open a pull request against `main`. Say what changes and why, and add a picture of anything visible, in both themes.

The checks run on GitHub. The first time you contribute, someone has to start them for you.

## Licence of what you add

By opening a pull request you agree that your work is under the project's [MIT licence](LICENSE).

Add only fonts, pictures or code that may be shared under a licence that allows it, and add them to [NOTICE](NOTICE). Please do not add watch makers' logos or copies of their faces.

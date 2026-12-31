#!/bin/sh
# What the release pipeline runs inside its Node container: `sh scripts/ci.sh pnpm build`.
# It installs the pnpm that package.json names (the image has none), then the dependencies, then runs the command given.
set -eu
export npm_config_prefix="${HOME:?}/npm" PATH="$HOME/npm/bin:$PATH"
npm install --global --silent --no-fund --no-audit "$(node -p "require('./package.json').packageManager.split('+')[0]")"
pnpm install --frozen-lockfile --store-dir "${PNPM_STORE:-$HOME/pnpm-store}"
exec "$@"

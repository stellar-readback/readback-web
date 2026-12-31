#!/bin/sh
# Installs the site on a host that downloads only this repo.
# It gets readback-core from the main branch, as CI does, and installs it as a copy.
# A link does not work there: some hosts cannot use files outside this folder.
set -eu

if [ -e ../readback-core ]; then
  echo "../readback-core exists. This script is only for a host. See README.md for your computer." >&2
  exit 1
fi

git clone --quiet --depth 1 https://github.com/stellar-readback/readback-core.git ../readback-core
echo "readback-core commit: $(git -C ../readback-core rev-parse HEAD)"

(cd ../readback-core && npm ci --include=dev && npm run build)
npm ci --include=dev --install-links

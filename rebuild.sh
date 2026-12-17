#!/bin/sh
# Journey of Light: check the texts in game_v2/content and rebuild dist/
cd "$(dirname "$0")/build" || exit 1
command -v node >/dev/null 2>&1 || { echo "Node.js is needed: install the LTS version from https://nodejs.org then run this again."; exit 1; }
[ -d node_modules ] || { echo "Installing the build tools, once..."; npm install --no-audit --no-fund || exit 1; }
node build.js

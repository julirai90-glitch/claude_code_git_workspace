#!/bin/sh
# Builds the game and runs every automated check. Usage: sh test/run.sh
# Needs playwright-core and a Chromium (see test/lib.js).
set -e
cd "$(dirname "$0")/.."
python3 build/bundle.py
for t in missions modes edges keyboard mobile soak sweep; do
  echo "== $t"
  node test/$t.js
done

#!/bin/sh
# Builds both games and runs every automated check. Usage: sh test/run.sh
# Needs playwright-core and a Chromium (see test/lib.js).
cd "$(dirname "$0")/.." || exit 1
python3 build/bundle.py || exit 1
failed=""
for t in missions modes edges keyboard mobile soak sweep chur; do
  echo "== $t"
  node test/$t.js || failed="$failed $t"
done
[ -z "$failed" ] && echo "ALL SUITES PASSED" || { echo "FAILED:$failed"; exit 1; }

#!/bin/sh
# Builds both games and runs every automated check. Usage: sh test/run.sh
# Needs playwright-core and a Chromium (see test/lib.js).
cd "$(dirname "$0")/.." || exit 1
python3 build/bundle.py || exit 1
failed=""
run() { name=$1; shift; echo "== $name"; "$@" || failed="$failed $name"; }
for t in missions modes edges keyboard mobile soak sweep chur shop tutorial; do run "$t" node test/$t.js; done
for t in missions shop tutorial; do run "chur-$t" env TOWN=chur node test/$t.js; done
for t in soak sweep shop tutorial; do run "hombrechtikon-$t" env TOWN=hombrechtikon node test/$t.js; done
for t in missions soak shop tutorial; do run "stmoritz-$t" env TOWN=stmoritz node test/$t.js; done
run train node test/train.js
[ -z "$failed" ] && echo "ALL SUITES PASSED" || { echo "FAILED:$failed"; exit 1; }

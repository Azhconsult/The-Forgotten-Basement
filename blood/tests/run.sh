#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p review
blood --version
blood check
blood lint
blood test
python3 tools/build.py --compile
node tests/play.cjs
node tests/walk.cjs
node tests/route.cjs
python3 tests/screen.py
python3 tests/bench.py

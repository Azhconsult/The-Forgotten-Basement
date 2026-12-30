#!/usr/bin/env bash
set -eu
# Run from godot4. H2_PATH points to a separately imported CP34.
export REEL="$PWD/tests/reel.gd"
mkdir -p out/review
for mode in "$@"; do
  folder=$PWD
  if [[ $mode == legacy ]]; then folder=${H2_PATH:?}; fi
  export POSES="$PWD/out/review/$mode.frames"
  godot --path "$folder" --headless --script "$PWD/tests/offline/poses.gd" -- "--$mode"
done

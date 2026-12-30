#!/usr/bin/env bash
set -eo pipefail
export MATRIX_DIR="$PWD/review/matrix"
mkdir -p "$MATRIX_DIR"
for item in walk powers forms; do
  xvfb-run -a "$GODOT" --path godot4 --write-movie "$PWD/$item.avi" --fixed-fps 24 -- --reel "--$item"
  ffmpeg -loglevel error -i "$item.avi" -an -crf 17 -pix_fmt yuv420p -movflags faststart "review/$item.mp4"
done
xvfb-run -a "$GODOT" --path godot4 --resolution 960x540 --fixed-fps 24 -- --reel --matrix

#!/usr/bin/env bash
set -eo pipefail
if [[ ${1:-} == descent ]]; then
  mkdir -p review
  "$GODOT" --headless --path godot4 --fixed-fps 60 --script res://tests/kingdom.gd 2>&1 | tee review/h7-tests.log
  grep -q '^H7_TESTS 0 ' review/h7-tests.log
  if grep -Eq 'SCRIPT ERROR:|^ERROR:' review/h7-tests.log; then exit 1; fi
  export KINGDOM_REVIEW="$PWD/review"
  xvfb-run -a "$GODOT" --path godot4 --audio-driver Dummy --disable-vsync --script res://tests/kingdom_frames.gd 2> >(tee review/kingdom-errors.log >&2) | tee review/kingdom.log
  if grep -q "SCRIPT ERROR:" review/kingdom-errors.log; then exit 1; fi
  xvfb-run -a "$GODOT" --path godot4 --audio-driver Dummy --write-movie "$PWD/descent.avi" --fixed-fps 20 -- --descent
  ffmpeg -loglevel error -i descent.avi -an -crf 16 -pix_fmt yuv420p -movflags faststart review/descent.mp4
  exit 0
fi
export MATRIX_DIR="$PWD/review/matrix"
mkdir -p "$MATRIX_DIR"
for item in walk powers forms; do
  xvfb-run -a "$GODOT" --path godot4 --write-movie "$PWD/$item.avi" --fixed-fps 24 -- --reel "--$item"
  ffmpeg -loglevel error -i "$item.avi" -an -crf 17 -pix_fmt yuv420p -movflags faststart "review/$item.mp4"
done
xvfb-run -a "$GODOT" --path godot4 --resolution 960x540 --fixed-fps 24 -- --reel --matrix
xvfb-run -a "$GODOT" --path godot4 --audio-driver Dummy --write-movie "$PWD/elements.avi" --fixed-fps 30 -- --elements
ffmpeg -loglevel error -i elements.avi -an -crf 16 -pix_fmt yuv420p -movflags faststart review/elements.mp4
xvfb-run -a "$GODOT" --path godot4 --audio-driver Dummy --write-movie "$PWD/relics.avi" --fixed-fps 30 -- --relics
ffmpeg -loglevel error -i relics.avi -an -crf 16 -pix_fmt yuv420p -movflags faststart review/relics.mp4

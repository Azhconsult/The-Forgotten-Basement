#!/usr/bin/env bash
set -eo pipefail
out=out/review
g++ -std=c++17 -O3 tests/offline/review.cpp -o "$out/review" -l:libcairo.so.2
for mode in "$@"; do
  tag=H3.1
  if [[ "$mode" == legacy ]]; then tag=H2; fi
  "$out/review" "$tag" < "$out/$mode.frames" | ffmpeg -y -loglevel error -f rawvideo -pixel_format bgra -video_size 1536x864 -framerate 24 -i - -vf scale=1280:720:flags=lanczos -an -crf 16 -preset veryfast -threads 4 -pix_fmt yuv420p -movflags faststart "$out/$mode.mp4"
done

#!/usr/bin/env bash
set -eo pipefail
out=out/review
mkdir -p "$out"
if [[ "$1" != replay ]]; then
  godot --headless --fixed-fps 60 --script "$PWD/tests/offline/alchemy.gd"
fi
g++ -O3 -std=c++17 tests/offline/alchemy.cpp -o "$out/alchemy" -l:libcairo.so.2
"$out/alchemy" < "$out/alchemy.bin" | ffmpeg -y -loglevel error -f rawvideo -pixel_format bgra -video_size 1536x864 -framerate 25 -i - -vf scale=1280:720:flags=lanczos -an -crf 16 -preset veryfast -threads 4 -pix_fmt yuv420p -movflags faststart "$out/alchemy.mp4"

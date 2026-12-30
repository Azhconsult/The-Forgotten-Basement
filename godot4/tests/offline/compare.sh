#!/usr/bin/env bash
set -eo pipefail
cd out/review
ffmpeg -loglevel error -y -i legacy.mp4 -i walk.mp4 -filter_complex "[0:v][1:v]hstack=inputs=2,scale=1920:540:flags=lanczos,pad=1920:700:0:80:color=0x1b101c" -c:v libx264 -threads 4 -pix_fmt yuv420p -crf 16 -preset veryfast -movflags faststart H2-H3.mp4

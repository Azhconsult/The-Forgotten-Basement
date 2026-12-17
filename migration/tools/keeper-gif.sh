#!/bin/sh
# 60 Hz simulation, sample one in four frames. Review media only.
set -eu
ffmpeg -v error -y -framerate 15 -i "${1:?PNG frame directory}/%d.png" -filter_complex "[0:v]scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 migration/reports/keeper/encounter.gif

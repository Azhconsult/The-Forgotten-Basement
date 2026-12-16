#!/bin/sh
set -eu
cd "$(dirname "$0")"
convert source.png -crop 626x686+0+0 +repage closed.png
convert source.png -crop 626x686+626+0 +repage open.png
convert source.png -crop 686x420+10+788 +repage cells.png
convert source.png -crop 524x320+710+880 +repage debris.png
montage closed.png open.png cells.png debris.png -background none -gravity center -tile 2x2 -geometry 320x352+0+0 -depth 8 PNG32:atlas.png

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p masters/trade art
# row-major atlas: pick, wrench, pair, blueprint
magick masters/Trade.png -crop 2x2@ +repage -strip masters/trade/%d.png
magick masters/Trade.png -filter Lanczos -resize 512x512 -strip PNG32:art/trade.png

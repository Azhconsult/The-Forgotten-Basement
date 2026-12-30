#!/usr/bin/env bash
# From godot4 after build.py --prepare. Stage CP39 meshes only for this review.
set -euo pipefail
tmp=assets/compare_cp39
mkdir "$tmp"
trap 'rm -rf "$tmp"' EXIT
for hero in $(sed -n 's/^const HEROES := //p' src/rig.gd | tr -d '[]",'); do
  git show "afe5dcf751a8fa5fbfb90de09b562429b74a182b:godot4/models/$hero.glb" > "$tmp/$hero.glb"
done
godot --headless --import
bash tests/offline/capture.sh changes
bash tests/offline/render.sh changes

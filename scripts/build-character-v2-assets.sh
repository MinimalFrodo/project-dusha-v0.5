#!/usr/bin/env bash
set -euo pipefail

# Export-only migration from the rejected 941×1672 working canvases into the
# Character Rendering Contract v2. Runtime code never applies these offsets.

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_root="$project_root/public/art/characters/modular"
target_root="$project_root/public/art/characters/v2/fullbody"
authored_root="$project_root/art-sources/character-v2"
activity_source_root="$project_root/art-sources/activity-v2"
activity_target_root="$project_root/public/art/activities"
temp_root="$(mktemp -d)"
trap 'rm -rf "$temp_root"' EXIT

if command -v magick >/dev/null 2>&1; then
  image_tool=(magick)
elif command -v convert >/dev/null 2>&1; then
  image_tool=(convert)
else
  echo "ImageMagick is required to rebuild canonical character assets." >&2
  exit 1
fi

mkdir -p \
  "$target_root/core" \
  "$target_root/hair" \
  "$target_root/fantasy_back" \
  "$target_root/fantasy_mid" \
  "$target_root/fantasy_front" \
  "$activity_target_root/thoughts" \
  "$activity_target_root/wash" \
  "$activity_target_root/clean"

normalize_layer() {
  local source="$1"
  local target="$2"
  "${image_tool[@]}" "$source" \
    -filter point \
    -resize '215x382!' \
    -gravity northwest \
    -background none \
    -extent '256x420-21-28' \
    "PNG32:$target"
}

extract_activity_cell() {
  local atlas="$1"
  local geometry="$2"
  local target="$3"

  "${image_tool[@]}" "$atlas" \
    -crop "$geometry" +repage \
    -trim +repage \
    -filter point \
    -resize '118x86>' \
    -gravity center \
    -background none \
    -extent 128x96 \
    "PNG32:$target"
}

for body in fit soft; do
  normalize_layer \
    "$source_root/body/$body.png" \
    "$target_root/core/$body.png"
done

# The first two production bodies were redrawn on the common master skeleton.
"${image_tool[@]}" -size 256x420 xc:none \
  \( "$authored_root/core-curvy.png" -filter point -resize '261x428!' \) \
  -geometry -3+25 -composite \
  "PNG32:$target_root/core/curvy.png"

"${image_tool[@]}" -size 256x420 xc:none \
  \( "$authored_root/core-slim.png" -filter point -resize '261x428!' \) \
  -geometry -3+25 -composite \
  "PNG32:$target_root/core/slim.png"

for hair in copper_waves silver_ponytail black_bob rose_braid chestnut_bun; do
  normalize_layer \
    "$source_root/hair/$hair.png" \
    "$target_root/hair/$hair.png"
done

for layer in wings-angel wings-demon wings-fairy tail-fluffy tail-demon tail-water; do
  normalize_layer \
    "$source_root/fantasy/$layer.png" \
    "$target_root/fantasy_back/$layer.png"
done

for layer in ears-ram ears-elf horns-ram horns-demon; do
  normalize_layer \
    "$source_root/fantasy/$layer.png" \
    "$target_root/fantasy_mid/$layer.png"
done

# The rejected demon-horn source was authored around a different head origin.
# Re-export it once against the v2 horn anchors; runtime receives no offset.
"${image_tool[@]}" -size 256x420 xc:none \
  "$target_root/fantasy_mid/horns-demon.png" \
  -geometry -18-24 -composite \
  "PNG32:$temp_root/horns-demon.png"
mv "$temp_root/horns-demon.png" "$target_root/fantasy_mid/horns-demon.png"

normalize_layer \
  "$source_root/fantasy/halo.png" \
  "$target_root/fantasy_front/halo.png"

"${image_tool[@]}" "$activity_source_root/thoughts-portrait-tension.webp" \
  -trim +repage -filter point -resize '227x315!' \
  -gravity northwest -background none -extent '280x350-26-35' \
  "PNG32:$activity_target_root/thoughts/portrait-tension.png"

"${image_tool[@]}" "$activity_source_root/bath-back-character.webp" \
  -trim +repage -filter point -resize '221x400!' \
  -gravity northwest -background none -extent '320x420-49-10' \
  "PNG32:$activity_target_root/wash/bath-back.png"

"${image_tool[@]}" "$activity_source_root/cleaning-half-kneel-character.webp" \
  -trim +repage -filter point -resize '226x280!' \
  -gravity northwest -background none -extent '360x300-67-10' \
  "PNG32:$activity_target_root/clean/half-kneel.png"

"${image_tool[@]}" "$activity_source_root/bathroom-background.webp" \
  -quality 90 \
  "$activity_target_root/wash/bathroom.webp"

"${image_tool[@]}" "$activity_source_root/bath-foam-overlay.webp" \
  -filter point -resize '448x224!' \
  "PNG32:$activity_target_root/wash/foam-foreground.png"

# Thought symbols and room dirt remain independent bitmap objects. The atlas
# is source material only; runtime never crops or scales neighbouring cells.
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '443x443+0+0' "$activity_target_root/thoughts/cloud-eye.png"
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '444x443+443+0' "$activity_target_root/thoughts/cloud-knot.png"
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '443x443+887+0' "$activity_target_root/thoughts/cloud-heart.png"
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '444x443+1330+0' "$activity_target_root/thoughts/cloud-rain.png"
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '443x444+0+443' "$activity_target_root/thoughts/cloud-lightning.png"
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '444x444+443+443' "$activity_target_root/thoughts/cloud-figure.png"
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '443x444+887+443' "$activity_target_root/thoughts/cloud-moon.png"
extract_activity_cell "$activity_source_root/thought-cloud-atlas.webp" \
  '444x444+1330+443' "$activity_target_root/thoughts/cloud-spiral.png"

extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+0+0' "$activity_target_root/clean/stain-splash.png"
extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+384+0' "$activity_target_root/clean/stain-boot.png"
extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+768+0' "$activity_target_root/clean/stain-dust.png"
extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+1152+0' "$activity_target_root/clean/stain-dry.png"
extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+0+512' "$activity_target_root/clean/stain-oil.png"
extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+384+512' "$activity_target_root/clean/stain-magic.png"
extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+768+512' "$activity_target_root/clean/stain-foam.png"
extract_activity_cell "$activity_source_root/dirt-sprite-atlas.webp" \
  '384x512+1152+512' "$activity_target_root/clean/stain-wipe.png"

echo "Character and activity v2 assets exported."

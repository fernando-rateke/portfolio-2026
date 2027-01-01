#!/bin/bash
# Texturas do Poly Haven (CC0) usadas por gerar.py. Uso: bash baixar-texturas.sh PASTA
mkdir -p "$1" && cd "$1" || exit 1
for c in dark_planks weathered_plank_siding brown_planks_03 weathered_planks wood_planks_grey japanese_wooden_wall \
  rusty_corrugated_iron rusty_metal_sheet corrugated_iron_02 worn_mossy_plasterwall rough_plaster_broken \
  aerial_grass_rock mossy_stone_wall japanese_stone_wall stone_pathway; do
  for m in diff nor_gl arm; do echo "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/$c/${c}_${m}_1k.jpg ${c}_${m}.jpg"; done
done | xargs -P 8 -L1 sh -c 'curl -sf -m 60 "$0" -o "$1" || echo "falta $1"'

#!/bin/bash
# Texturas e pecas prontas do Poly Haven (CC0) usadas por sala.py. Uso: bash baixar.sh PASTA
mkdir -p "$1/texturas" "$1/modelos" && cd "$1" || exit 1
{ for c in dark_wood herringbone_parquet clay_plaster velour_velvet; do
    for m in diff nor_gl arm; do echo "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/$c/${c}_${m}_1k.jpg texturas/${c}_${m}.jpg"; done
  done
  for c in vintage_grandfather_clock_01 CashRegister_01 binder_notebook; do
    curl -sf -m 60 "https://api.polyhaven.com/files/$c" | python3 -I -c '
import json, sys
g = json.load(sys.stdin)["gltf"]["1k"]["gltf"]; n = sys.argv[1]
print(g["url"], f"modelos/{n}/{n}.gltf")
for k, v in g["include"].items():
    if ".." not in k and not k.startswith("/"): print(v["url"], f"modelos/{n}/{k}")' "$c"
  done
} | xargs -P 8 -L1 sh -c 'mkdir -p "$(dirname "$1")"; curl -sf -m 60 "$0" -o "$1" || echo "falta $1"'

"""Mapa de luz e reflexo, de valores crus para webp. Uso: imagens.py LUZ-bruto.npy REFLEXO.npy PASTA_DO_SITE"""
import sys
import numpy as np
from PIL import Image
a = np.load(sys.argv[1]); cheio = a.sum(2) > 0
# limpa o grao: media pesada pelos vizinhos parecidos, sem misturar pecas diferentes nem o fundo vazio
for passo in (1, 2, 1):
    l = np.log(a.mean(2) + 0.004); s = a * 1.0; w = cheio.astype(np.float32)
    for dy in (-passo, 0, passo):
        for dx in (-passo, 0, passo):
            if not (dx or dy): continue
            b = np.roll(a, (dy, dx), (0, 1)); k = np.roll(cheio, (dy, dx), (0, 1)) * np.exp(-((np.roll(l, (dy, dx), (0, 1)) - l) / 0.28) ** 2) * (0.7 if dx and dy else 1); s += b * k[..., None]; w += k
    a = np.where(cheio[..., None], s / np.maximum(w, 1e-6)[..., None], a).astype(np.float32)
enc = lambda v, k: Image.fromarray((np.sqrt(np.clip(v / k, 0, 1))[::-1] * 255 + 0.5).astype(np.uint8))
enc(a, 4).save(sys.argv[3] + "/cafeteria-luz.webp", quality=88, method=6); enc(np.load(sys.argv[2]), 16).save(sys.argv[3] + "/cafeteria-reflexo.webp", quality=88, method=6)

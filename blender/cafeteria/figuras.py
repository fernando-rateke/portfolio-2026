"""As imagens da cafeteria que nao sao fotos: dois quadros de nanquim e as tabuinhas do cardapio. Uso: figuras.py PASTA"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
S = sys.argv[1]; rg = np.random.default_rng(5)


def ruido(h, w, e):
    s = np.zeros((h, w)); a = 1.0
    for _ in range(5): g = rg.random((max(2, int(h / e) + 2), max(2, int(w / e) + 2))); s += a * np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255; a *= 0.5; e = max(2, e / 2)
    return s / 1.94


W, H = 512, 682; out = Image.new("RGB", (W * 2, H))
for q in range(2):   # montanhas em aguada que somem na nevoa; no segundo, um sol vermelho
    c = np.ones((H, W, 3)) * np.array((0.80, 0.74, 0.62)) * (0.94 + 0.1 * ruido(H, W, 60))[..., None]; yy = np.arange(H)[:, None]; x = np.arange(W)
    if q: d = np.hypot(x[None] - 350, yy - 190); c = np.where((d < 46 + 2 * ruido(H, W, 30))[..., None], c * np.array((0.86, 0.2, 0.13)), c)
    for k, (base, amp, t) in enumerate(((270, 130, 0.25), (380, 110, 0.45), (480, 80, 0.72), (580, 50, 0.93))):
        cr = base - amp * (1 - np.abs(2 * (((x / W) * (0.8 + 0.5 * k) + 0.31 * k + 0.4 * q) % 1) - 1)) ** 1.6 - 26 * (ruido(1, W, 70)[0] - 0.5) * 2 - 7 * ruido(1, W, 14)[0]; dd = yy - cr[None]
        m = np.clip(dd / 2.5, 0, 1) * np.exp(-np.clip(dd, 0, None) / (70 + 25 * k)) * t * (0.75 + 0.5 * ruido(H, W, 24)); m = np.clip(m, 0, 1)[..., None]; c = c * (1 - m) + np.array((0.07, 0.075, 0.08)) * m
    out.paste(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)), (q * W, 0))
d = ImageDraw.Draw(out)
for q in (0, 1): d.rectangle((q * W + 40, H - 92, q * W + 66, H - 56), fill=(150, 34, 22))
out.save(f"{S}/quadros_diff.jpg", quality=92)
nomes = ["珈琲", "紅茶", "抹茶", "煎茶", "牛乳", "団子", "羊羹", "汁粉", "水菓子"]; w, h = 110, 230; im = Image.new("RGB", (w * len(nomes), h)); f0 = sys.argv[2]
for i, n in enumerate(nomes):   # cafe, cha preto, matcha, sencha, leite, dango, yokan, shiruko, frutas
    g = (0.9 + 0.16 * ruido(h, w, 40)); t = Image.fromarray((np.clip(np.array((0.55, 0.38, 0.21)) * g[..., None], 0, 1) * 255).astype(np.uint8)); dr = ImageDraw.Draw(t); tam = 62 if len(n) < 3 else 54; fo = ImageFont.truetype(f0, tam); tot = len(n) * tam * 1.12
    for k, ch in enumerate(n): dr.text((w / 2, h / 2 - tot / 2 + tam * 1.12 * (k + 0.5)), ch, font=fo, fill=(20, 12, 9), anchor="mm")
    im.paste(t, (i * w, 0))
im.save(f"{S}/placas_diff.jpg", quality=93)

"""Occlusion culling calculado antes: o que cada trecho do passeio enxerga.
A camera do site anda em trilhos (o beco, a entrada da cafeteria, os voos do mapa), entao da para saber de antemao, para cada
trecho, quais triangulos aparecem: lanca raios da camera ate cada um e ve se algum muro esta na frente. O site so consulta.
Triangulo que ninguem ve de lugar nenhum (o avesso das paredes, o miolo das vigas) nem vai para o arquivo.
Se um trilho da camera mudar (caminho.js, cafeteria.js, porta.js), mude aqui e rode de novo.

Uso: visivel.py cidade.glb cafeteria.glb(sem comprimir) cidade-luzes.json SAIDA    (precisa de numpy e embreex)
Saida: SAIDA.bin (16 bytes por triangulo: um bit por trecho) e SAIDA.json (os trechos e onde comeca cada malha)."""
import json, math, struct, sys
from multiprocessing import Pool
import numpy as np
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
cidade, cafe, luzes, saida = sys.argv[1:5]; rng = np.random.default_rng(5)


def le(arq):
    b = open(arq, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); bi = memoryview(b)[28 + n:]; out = []
    def ac(i):
        a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a["componentType"]]; k = {"SCALAR": 1, "VEC3": 3}[a["type"]]
        return np.frombuffer(bi, t, a["count"] * k, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k)
    def anda(i, m):
        o = j["nodes"][i]; l = np.eye(4)
        if "matrix" in o: l = np.array(o["matrix"]).reshape(4, 4).T
        else:
            x, y, z, w = o.get("rotation", (0, 0, 0, 1)); l[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(o.get("scale", (1, 1, 1))); l[:3, 3] = o.get("translation", (0, 0, 0))
        m = m @ l
        if "mesh" in o:
            me = j["meshes"][o["mesh"]]
            for k, p in enumerate(me["primitives"]): V = ac(p["attributes"]["POSITION"]) @ m[:3, :3].T + m[:3, 3]; out.append((me["name"], k, j["materials"][p["material"]]["name"], V[ac(p["indices"]).ravel().astype(np.int64)].reshape(-1, 3, 3), o["name"]))
        for f in o.get("children", []): anda(f, m)
    for r in j["scenes"][j.get("scene", 0)]["nodes"]: anda(r, np.eye(4))
    return out


# ------------------------------------------------ os trilhos da camera (os mesmos numeros de caminho.js, cafeteria.js e porta.js)
def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def becoX(z): y = -z; return suave(-30, -14, y) * (1 - suave(40, 57, y)) * (2.7 * np.sin((y + 12) * 0.145) + 0.9 * np.sin((y + 3) * 0.31))
def chao(z): return np.clip((-58.6 - z) / 4.2, 0, 1) * 2.24
def bez(a, b, c, d, n=160): u = np.linspace(0, 1, n)[:, None]; v = 1 - u; return v ** 3 * a + 3 * v * v * u * b + 3 * v * u * u * c + u ** 3 * d
MI = np.array(json.load(open(luzes))["cafeteria"]["m"]).reshape(4, 4).T; W = json.load(open(luzes))["cafeteria"]["W"]
sala = lambda P: np.asarray(P, float) @ MI[:3, :3].T + MI[:3, 3]
V = lambda *a: np.array(a, float)
trechos, amostras = [], []
Z0, PASSO, NT = -8.0, 2.0, 35
for i in range(NT):  # a pe, pelo beco e pelo patio
    z = Z0 - PASSO * (i + rng.uniform(-0.3, 1.3, 64)); amostras.append(np.stack([becoX(z) + rng.choice([-1.3, 0, 1.3], 64) * rng.uniform(0.6, 1, 64), chao(z) + rng.uniform(1.3, 2.4, 64), z], 1)); trechos.append("t%d" % i)
DX0, DX1 = 2.987, W - 0.2; xp = DX0 + (DX1 - DX0) * 0.27  # entrando na cafeteria e la dentro
rota = np.array([V(-1.9, 1.62, -12), *sala([[xp - 0.35, -1.55, 1.68], [xp, -0.35, 1.66], [xp - 0.06, 0.4, 1.67], [2.9, 0.86, 1.72], [3.05, 2.2, 1.66], [1.95, 1.62, 1.78]])])
k = rng.random(160) * (len(rota) - 1); i = k.astype(int); amostras.append(rota[i] + (rota[i + 1] - rota[i]) * (k - i)[:, None] + rng.uniform(-0.25, 0.25, (160, 3))); trechos.append("dentro")
ceu, voos = [], []
p_cafe, p_cert, p_porta, rot = V(-1.9, 1.62, -12), V(-0.1, 3.86, -65.4), V(0, 3.86, -69), V(becoX(-46.0), 1.62, -46)
for off in (V(27, 36, 34), V(6, 64, 34)):
    for z in np.linspace(0, -62, 14):
        c = V(-6, 3, z) + off; ceu += [c + rng.uniform(-1, 1, 3) * (3, 1.5, 2) for _ in range(8)]
        for p in (p_cafe, rot, p_porta): voos.append(bez(c, ((c + p) / 2) * (1, 0, 1) + (0, c[1] * 1.05, 0), p + (0, 24, 1.5), p))
        for p in (p_cafe, p_cert, p_porta): voos.append(bez(p, p + (0, 20, 0), c + (4, -4, 6), c))
    for g in np.linspace(-0.22, 0.22, 9): x, y, z = off; ceu += [V(-6 + x * math.cos(g) + z * math.sin(g), 3 + y + dy, -10 - x * math.sin(g) + z * math.cos(g)) for dy in (-1.5, 0, 1.5)]
def catmull(P, n=40):  # centripeta, como a CatmullRomCurve3 do three.js
    P = [V(*p) for p in P]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        t1 = np.linalg.norm(b - a) ** 0.5; t2 = t1 + np.linalg.norm(c - b) ** 0.5; t3 = t2 + np.linalg.norm(d - c) ** 0.5; t = np.linspace(t1, t2, n)[:, None]
        A1 = (t1 - t) / t1 * a + t / t1 * b; A2 = (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c; A3 = (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * d; B1 = (t2 - t) / t2 * A1 + t / t2 * A2; B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; out.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    return np.concatenate(out)
DESCIDA = [(21, 39, 24), (12.5, 25, 17), (6.2, 14.73, 9.17), (5.23, 10.62, 4.65), (4.23, 5.62, -1.96), (2.78, 3.58, -4.77), (0.1, 1.91, -8.42), (-1.9, 1.62, -12)]  # da capa a cafeteria (caminho.js)
voos += [catmull(DESCIDA)] * 3
voos = np.concatenate(voos); alto = voos[:, 1] - chao(voos[:, 2]); ceu = np.array(ceu + list(voos[voos[:, 1] >= 20][::9])); amostras.append(ceu); trechos.append("ceu")
ar = voos[(alto > 2.2) & (voos[:, 1] < 20)]; AR = 5.0; chaves = np.floor(ar / AR).astype(int)
for c in np.unique(chaves, axis=0):
    a = ar[(chaves == c).all(1)]; a = a[rng.integers(len(a), size=40)] + rng.uniform(-0.3, 0.3, (40, 3)); amostras.append(a); trechos.append("a%d,%d,%d" % tuple(c))
assert len(trechos) <= 127, len(trechos)

pecas = le(cidade); dentro = sala([[0, 0, 0]])
A = np.concatenate([p[3] for p in pecas]).astype(np.float32); vidro = np.concatenate([np.full(len(p[3]), p[2] == "vitrine") for p in pecas])
G = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1.0]]); q = MI @ G  # a cafeteria tambem tapa (menos o vidro e o que se mexe)
C = np.concatenate([p[3] for p in le(cafe) if not p[4].startswith(("porta", "noren", "vidro")) and "glass" not in p[2]]) @ q[:3, :3].T + q[:3, 3]
cena = rtcore_scene.EmbreeScene(); TriangleMesh(cena, np.concatenate([A[~vidro], C.astype(np.float32)]))
cen = A.mean(1); area = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1) / 2; opacos = np.nonzero(~vidro)[0]


def olha(i):
    S = amostras[i].astype(np.float32); r = np.random.default_rng(100 + i); nome = trechos[i]; longe = 52 if nome[0] in "td" else 1e9 if nome == "ceu" else 130; visto = np.zeros(len(A), bool)
    # 1. como uma foto em todas as direcoes: pega tudo o que ocupa espaco na tela, ate o chao visto por uma fresta
    for _ in range(5 if nome == "ceu" else 2):
        n = 400000; O = S[r.integers(len(S), size=n)]; D = r.normal(size=(n, 3)).astype(np.float32); D /= np.linalg.norm(D, axis=1)[:, None]
        if nome == "ceu": D[:, 1] = -np.abs(D[:, 1])
        h = cena.run(O, D, query="INTERSECT"); h = h[(h >= 0) & (h < len(opacos))]; visto[opacos[h]] = True
    # 2. um por um: pega as coisas pequenas (quanto maior a peca, mais pontos dela sao tentados)
    falta = np.nonzero(~visto & (np.linalg.norm(cen - S.mean(0), axis=1) < longe))[0]; voltas = 20 if nome == "ceu" else 9 if nome[0] == "a" else 12
    for k in range(voltas * 5):
        if k >= voltas: falta = falta[area[falta] > 0.05]
        if not len(falta): break
        b = r.dirichlet((0.7, 0.7, 0.7), len(falta)).astype(np.float32); P = (A[falta] * b[:, :, None]).sum(1); O = S[r.integers(len(S), size=len(falta))]; D = P - O; d = np.linalg.norm(D, axis=1); D /= d[:, None]
        t = cena.run(O, D.astype(np.float32), dists=(d + 1).astype(np.float32), query="DISTANCE"); ok = t >= d - 0.006; visto[falta[ok]] = True; falta = falta[~ok]
    return visto


if __name__ == "__main__":
    with Pool(4) as po: R = po.map(olha, range(len(trechos)), 1)
    bits = np.zeros((len(A), 16), np.uint8)
    for i, v in enumerate(R): bits[v, i >> 3] |= 1 << (i & 7)
    nunca = ~bits.any(1); bits[area > 0.12, 15] |= 128  # o ultimo bit marca as pecas grandes: comprimir.mjs guarda as maiores mesmo sem ninguem ver, porque um buraco na parede apareceria
    bits.tofile(saida + ".bin"); ini = np.cumsum([0] + [len(p[3]) for p in pecas])
    json.dump({"z0": Z0, "passo": PASSO, "n": NT, "ar": AR, "trechos": trechos, "malhas": {"%s/%d" % (p[0], p[1]): int(ini[i]) for i, p in enumerate(pecas)}}, open(saida + ".json", "w"))
    print("trechos", len(trechos), "triangulos", len(A), "nunca vistos", int(nunca.sum())); print({t: int(R[i].sum()) for i, t in enumerate(trechos) if t[0] in "tdc" and (i % 4 == 0 or i >= NT)})

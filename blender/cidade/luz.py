"""A luz assada da cidade: quanto ceu cada ponto do beco enxerga e quanta luz quente chega das janelas e lampadas.

O navegador nao calcula luz rebatida; sem isto os beirais e os cantos ficariam claros como o meio da rua. O resultado e uma
grade de pontos (uma textura 3D) com dois valores por ponto. Uso: luz.py cidade.blend SAIDA (gera SAIDA.bin e SAIDA.json)
"""
import json, math, multiprocessing as mp, os, sys
import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

arq, saida = sys.argv[1:3]
P0, P1, D = np.array((-17.0, -41.0, -0.25)), np.array((17.0, 83.0, 11.25)), 0.5
N = np.round((P1 - P0) / D).astype(int) + 1   # x, y, z do Blender
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(arq))
VS, FS, n0 = [], [], 0
for o in bpy.data.objects:
    if o.type != "MESH" or o.name.split("_")[0] in ("fio", "folha", "flor", "letra", "placa", "terra"): continue
    me = o.data; v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3)
    q = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", q); q = q.reshape(-1, 4)
    c = v[q].mean(1); ok = np.all((c > P0 - 14) & (c < P1 + 14), 1); VS.append(v); FS.append(q[ok] + n0); n0 += len(v)
B = BVHTree.FromPolygons(np.concatenate(VS).tolist(), np.concatenate(FS).tolist())
INFO = json.load(open(os.path.splitext(arq)[0] + "-luzes.json")); LZ = np.array(INFO["luzes"]); LZ = LZ[np.all((LZ[:, :3] > P0 - 8) & (LZ[:, :3] < P1 + 8), 1)]
n = 28; i = np.arange(n) + 0.5; zz = (i / n) ** 0.8; r = np.sqrt(1 - zz * zz); a = i * 2.399963
DIR = [Vector((float(r[k] * math.cos(a[k])), float(r[k] * math.sin(a[k])), float(zz[k]))) for k in range(n)]; PESO = 0.35 + 0.65 * zz; PESO /= PESO.sum()


def fatia(iz):
    out = np.zeros((N[1], N[0], 2), np.float32); z = float(P0[2] + iz * D); rc = B.ray_cast
    for iy in range(N[1]):
        y = float(P0[1] + iy * D); perto = LZ[np.abs(LZ[:, 1] - y) < 6.5]
        for ix in range(N[0]):
            p = Vector((float(P0[0] + ix * D), y, z)); ceu = 0.0; dentro = 0
            for k, d in enumerate(DIR):
                h = rc(p, d, 60)
                if h[0] is None: ceu += PESO[k]
                elif h[1].dot(d) > 0: dentro += 1
            if dentro > n * 0.45: out[iy, ix] = -1; continue
            q = 0.0
            for l in perto:
                v = Vector((l[0] - p.x, l[1] - p.y, l[2] - p.z)); d2 = v.length_squared
                if d2 > 42: continue
                dd = math.sqrt(d2) + 1e-6; v /= dd; jan = l[3] or l[4] or l[5]; cs = -(v.x * l[3] + v.y * l[4] + v.z * l[5]) if jan else 0.45
                if cs <= 0.02 or rc(p, v, max(0.01, dd - (0.15 if jan else 0.35)))[0] is not None: continue
                q += l[6] * l[7] * cs / (0.35 + d2)
            out[iy, ix] = (ceu, q)
    return out


if __name__ == "__main__":
    with mp.get_context("fork").Pool(os.cpu_count()) as pool: G = np.stack(pool.map(fatia, range(N[2]), chunksize=1))  # z, y, x, 2
    for _ in range(4):  # os pontos dentro das paredes copiam os vizinhos de fora, para a parede nao puxar escuridao de dentro
        ruim = G[..., 0] < 0; s = np.zeros_like(G); w = np.zeros(G.shape[:3])
        for ax in (0, 1, 2):
            for sh in (1, -1): r = np.roll(G, sh, ax); ok = r[..., 0] >= 0; s += np.where(ok[..., None], r, 0); w += ok
        G[ruim & (w > 0)] = (s / np.maximum(w, 1)[..., None])[ruim & (w > 0)]
    G = np.maximum(G, 0); print("dentro de paredes", round(float(ruim.mean()), 3), "ceu medio", G[..., 0].mean(), "quente max", G[..., 1].max())
    q = np.stack([np.sqrt(G[..., 0]), np.sqrt(np.minimum(1, G[..., 1] / 4))], -1)
    # para o three.js: x = x, y = altura, z = -y do Blender
    q = q.transpose(0, 1, 2, 3)[:, ::-1]           # (altura, z do site, x, 2)
    q = q.transpose(1, 0, 2, 3)                    # a textura 3D anda primeiro em x, depois na altura, depois em z
    (q * 255 + 0.5).astype(np.uint8).tofile(saida + ".bin")
    json.dump({"n": [int(N[0]), int(N[2]), int(N[1])], "min": [float(P0[0]), float(P0[2]), float(-P1[1])], "passo": D, "cafeteria": INFO["cafeteria"],
               "lampadas": [[round(l[0], 2), round(l[2], 2), round(-l[1], 2)] for l in INFO["luzes"] if not (l[3] or l[4] or l[5])]}, open(saida + ".json", "w")); print(N, os.path.getsize(saida + ".bin"))

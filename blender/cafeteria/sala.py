"""A cafeteria do Ato 1 por dentro: um kissaten antigo, escuro, pesado e arrumado. Fica no lugar de verdade, atras da fachada.

Coordenadas: as da fachada da cafeteria em blender/cidade/gerar.py (x ao longo do beco, y para dentro da casa, z para cima;
chao em z = 0,2). O que e grande recebe a luz num mapa (assar.py); o que e miudo, na cor dos vertices.

Uso: /opt/blender/bin/python sala.py --tex PASTA --modelos PASTA --saida sala.blend
"""
import argparse, math, os, random, sys
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

ap = argparse.ArgumentParser(); ap.add_argument("--tex", required=True); ap.add_argument("--modelos", required=True); ap.add_argument("--saida", required=True)
A = ap.parse_args(sys.argv[1:]); R = random.Random(11); U = R.uniform
W, L, Z0, ZT = 4.895, 6.42, 0.2, 2.68   # largura da fachada, fundo, chao, forro
X0, X1, Y0 = 0.13, W - 0.13, 0.12
XP = W * 0.60                            # onde a fachada troca da vitrine para a porta
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene

# ---------------------------------------------------------------- materiais: textura, metros por repeticao, cor, rugosidade
MATS = {
    "madeira": ("dark_wood", 1.3, (0.46, 0.50, 0.56), 0.42), "ebano": ("dark_wood", 1.1, (0.25, 0.28, 0.33), 0.36), "tampo": ("dark_wood", 1.6, (0.60, 0.60, 0.62), 0.18),
    "piso": ("herringbone_parquet", 1.5, (0.55, 0.47, 0.42), 0.3), "parede": ("clay_plaster", 2.2, (0.50, 0.78, 0.95), 0.95), "forro": ("dark_wood", 1.7, (0.34, 0.36, 0.40), 0.6),
    "veludo": ("velour_velvet", 0.5, (0.34, 0.11, 0.14), 1.0), "latao": (None, 1, (0.62, 0.40, 0.17), 0.28), "ferro": (None, 1, (0.02, 0.02, 0.022), 0.4),
    "miudo": (None, 1, None, 0.35), "luz": (None, 1, None, 1), "papel": (None, 1, None, 1), "vidro": (None, 1, (0.8, 0.8, 0.8), 0.05), "quadro": ("quadros", 1, (1, 1, 1), 0.6), "placas": ("placas", 1, (1, 1, 1), 0.55),
}
mats = {}
for nome, (tx, esc, cor, rug) in MATS.items():
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); K = nt.links.new; b.inputs["Roughness"].default_value = rug
    def im(s, cor_):
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(os.path.join(A.tex, f"{tx}_{s}.jpg"), check_existing=True); n.image.colorspace_settings.name = "sRGB" if cor_ else "Non-Color"
        u = nt.nodes.new("ShaderNodeUVMap"); u.uv_map = "UVMap"; K(u.outputs[0], n.inputs[0]); return n
    if tx:
        x = nt.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*cor, 1); K(im("diff", True).outputs[0], x.inputs[6]); K(x.outputs[2], b.inputs["Base Color"])
        if nome not in ("quadro", "placas"): nm = nt.nodes.new("ShaderNodeNormalMap"); nm.uv_map = "UVMap"; nm.inputs["Strength"].default_value = 0.7; K(im("nor_gl", False).outputs[0], nm.inputs["Color"]); K(nm.outputs[0], b.inputs["Normal"])
    elif nome in ("miudo", "luz", "papel"):
        a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Cor"
        if nome == "miudo": K(a.outputs[0], b.inputs["Base Color"])
        else: K(a.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1; b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    else: b.inputs["Base Color"].default_value = (*cor, 1)
    if nome == "latao": b.inputs["Metallic"].default_value = 1
    if nome == "vidro": b.inputs["Transmission Weight"].default_value = 1; b.inputs["IOR"].default_value = 1.03
    mats[nome] = m

# ---------------------------------------------------------------- a malha: um bmesh por grupo ("mapa" = luz em mapa, "vert" = luz no vertice)
MAPA = {"madeira", "ebano", "tampo", "piso", "parede", "forro", "veludo", "quadro", "placas"}
G = {}
def bm_de(mat, grupo=None):
    g = grupo or ("mapa" if mat in MAPA else mat)
    if g not in G:
        b = bmesh.new(); G[g] = (b, b.loops.layers.uv.new("UVMap"), b.loops.layers.float_color.new("Cor"), [])
    b, uv, c, ms = G[g]
    if mat not in ms: ms.append(mat)
    return b, uv, c, ms.index(mat)


def por(mat, V, F, UV=None, cor=(1, 1, 1), grupo=None, liso=True, mtx=None):
    """junta uma malha pronta ao grupo. UV: por vertice, em metros"""
    b, uv, lc, k = bm_de(mat, grupo); esc = MATS[mat][1]; V = [Vector(v) for v in V]; V = [mtx @ v for v in V] if mtx else V; vs = [b.verts.new(v) for v in V]
    for i, f in enumerate(F):
        f = [q for j, q in enumerate(f) if q not in f[:j]]
        if len(f) < 3: continue
        try: fc = b.faces.new([vs[q] for q in f])
        except ValueError: continue
        fc.material_index = k; fc.smooth = liso; co = cor[i] if isinstance(cor, list) else cor
        for lp, q in zip(fc.loops, f): lp[lc] = (*co, 1); lp[uv].uv = (UV[q][0] / esc, UV[q][1] / esc) if UV else (0, 0)


def caixa(mat, x0, x1, y0, y1, z0, z1, ch=0.005, cor=(1, 1, 1), grupo=None, mtx=None, tira=""):
    """caixa com as quinas quebradas (e a quina que pega a luz). O veio segue o lado mais comprido. tira: faces que ninguem ve"""
    a, b = (min(x0, x1), min(y0, y1), min(z0, z1)), (max(x0, x1), max(y0, y1), max(z0, z1)); d = [b[i] - a[i] for i in range(3)]; c = min(ch, min(d) * 0.3); longo = int(np.argmax(d)); oo = (U(0, 1), U(0, 1))
    V, UV, F = [], [], []; ind = {}
    for i, fc in enumerate("xXyYzZ"):   # cada face: 4 vertices recuados
        ax = i // 2; lado = i % 2; o = [q for q in (0, 1, 2) if q != ax]; ids = []
        for s, t in ((0, 0), (1, 0), (1, 1), (0, 1)):
            p = [0, 0, 0]; p[ax] = b[ax] if lado else a[ax]; p[o[0]] = b[o[0]] - c if s else a[o[0]] + c; p[o[1]] = b[o[1]] - c if t else a[o[1]] + c
            v = longo if longo in o else o[1]; u = o[0] if o[1] == v else o[1]; ind[(ax, lado, s, t)] = len(V); ids.append(len(V)); V.append(p); UV.append((p[v] + oo[0], p[u] + oo[1]))   # (o veio das texturas corre em u)
        if fc in tira: continue
        F.append(ids if (lado == 1) == (ax != 1) else ids[::-1])
    if c > 0.0012:
        def q(ax, l, v):  # o vertice da face (ax, l) no canto v = (lx, ly, lz)
            o = [w for w in (0, 1, 2) if w != ax]; return ind[(ax, l, v[o[0]], v[o[1]])]
        for e in (0, 1, 2):
            o = [w for w in (0, 1, 2) if w != e]
            for s in (0, 1):
                for t in (0, 1):
                    if "xXyYzZ"[o[0] * 2 + s] in tira or "xXyYzZ"[o[1] * 2 + t] in tira: continue
                    v0 = [0, 0, 0]; v0[o[0]] = s; v0[o[1]] = t; v1 = list(v0); v1[e] = 1; F.append([q(o[0], s, v0), q(o[0], s, v1), q(o[1], t, v1), q(o[1], t, v0)])
        if not tira:
            for s in range(8): v = (s & 1, s >> 1 & 1, s >> 2 & 1); F.append([q(0, v[0], v), q(1, v[1], v), q(2, v[2], v)])
    por(mat, V, F, UV, cor, grupo, False, mtx)


def torno(mat, perfil, x, y, z, n=18, cor=(1, 1, 1), grupo=None, mtx=None, onda=None):
    """gira um perfil [(raio, altura), ...] em volta de um eixo em pe"""
    V, UV, F, C = [], [], [], []; s = 0
    for i, (r, h) in enumerate(perfil):
        if i: s += math.hypot(r - perfil[i - 1][0], h - perfil[i - 1][1])
        for k in range(n + 1): a = 2 * math.pi * k / n; rr = r * (onda(a, i) if onda else 1); V.append((x + rr * math.cos(a), y + rr * math.sin(a), z + h)); UV.append((max(q for q, _ in perfil) * a, s))
    for i in range(len(perfil) - 1):
        for k in range(n): a, b = i * (n + 1) + k, i * (n + 1) + k + 1; F.append((a, b, b + n + 1, a + n + 1)); C.append(cor(i, k) if callable(cor) else cor)
    por(mat, V, F, UV, C, grupo, True, mtx)


def tubo(mat, pts, r, n=8, cor=(1, 1, 1), grupo=None, onda=None):
    """um tubo por uma lista de pontos; r pode ser um raio para cada ponto"""
    P = [Vector(p) for p in pts]; rr = r if isinstance(r, (list, tuple)) else [r] * len(P); V, UV, F = [], [], []; a0 = None
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]).normalized(); a0 = (a0 - d * a0.dot(d)).normalized() if a0 else d.orthogonal().normalized(); b0 = d.cross(a0)
        for k in range(n + 1): w = 2 * math.pi * k / n; q = rr[i] * (onda(w, i / (len(P) - 1)) if onda else 1); V.append(p + a0 * q * math.cos(w) + b0 * q * math.sin(w)); UV.append((w * 0.05, i * 0.1))
    for i in range(len(P) - 1):
        for k in range(n): a = i * (n + 1) + k; F.append((a, a + 1, a + n + 2, a + n + 1))
    por(mat, V, F, UV, cor, grupo, True)


def plano(mat, p, cor=(1, 1, 1), grupo=None, uv=None):
    p = [Vector(q) for q in p]; u, v = (p[1] - p[0]).length, (p[3] - p[0]).length; e = MATS[mat][1]
    por(mat, p, [(0, 1, 2, 3)], [(a * e, b * e) for a, b in uv] if uv else [(0, 0), (u, 0), (u, v), (0, v)], cor, grupo, False)


def em(x=0, y=0, z=0, rz=0.0, rx=0.0, ry=0.0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X")


# ---------------------------------------------------------------- a caixa: chao, forro, paredes com lambri
plano("piso", [(X0, Y0 - 0.1, Z0), (X1, Y0 - 0.1, Z0), (X1, L, Z0), (X0, L, Z0)])
plano("forro", [(X0, L, ZT), (X1, L, ZT), (X1, Y0, ZT), (X0, Y0, ZT)])
for y in np.arange(0.95, L, 0.91): caixa("ebano", X0, X1, y - 0.07, y + 0.07, ZT - 0.17, ZT, 0.01, tira="ZxX")
for x in (X0 + 0.07, 1.62, 3.3, X1 - 0.07): caixa("ebano", x - 0.05, x + 0.05, Y0, L, ZT - 0.1, ZT, 0.008, tira="ZyY")
LAMBRI = 1.32


def lambri(a, b, fixo, eixo, sinal, z0=Z0, h=LAMBRI, alto=True):
    """parede: almofadas de madeira embaixo, uma regua na altura do ombro e o reboco verde-escuro em cima. sinal: para onde ela olha"""
    def cx(mat, u0, u1, p0, p1, z0_, z1_, ch=0.006, tira=""):  # u ao longo, p para fora da parede
        q0, q1 = sorted((fixo + sinal * p0, fixo + sinal * p1)); (caixa(mat, u0, u1, q0, q1, z0_, z1_, ch, tira=tira) if eixo == "x" else caixa(mat, q0, q1, u0, u1, z0_, z1_, ch, tira=tira))
    if alto:
        p = [(a, fixo, z0 + h), (b, fixo, z0 + h), (b, fixo, ZT), (a, fixo, ZT)] if eixo == "x" else [(fixo, a, z0 + h), (fixo, b, z0 + h), (fixo, b, ZT), (fixo, a, ZT)]
        plano("parede", p if (sinal < 0) == (eixo == "x") else p[::-1]); cx("ebano", a, b, 0, 0.03, ZT - 0.2, ZT - 0.1)
    cx("ebano", a, b, 0, 0.012, z0, z0 + h); cx("ebano", a, b, 0, 0.04, z0, z0 + 0.16); cx("ebano", a, b, 0, 0.055, z0 + h - 0.05, z0 + h, 0.012); cx("ebano", a, b, 0, 0.03, z0 + h - 0.12, z0 + h - 0.05); cx("madeira", a, b, 0, 0.03, z0 + h * 0.66, z0 + h * 0.66 + 0.08)
    n = max(1, round((b - a) / 0.52)); w = (b - a) / n
    for i in range(n + 1): u = a + i * w; cx("madeira", max(a, u - 0.045), min(b, u + 0.045), 0, 0.03, z0 + 0.16, z0 + h - 0.12)
    for i in range(n):
        for c, d in ((z0 + 0.2, z0 + h * 0.66 - 0.04), (z0 + h * 0.66 + 0.12, z0 + h - 0.16)): cx("madeira", a + i * w + 0.085, a + (i + 1) * w - 0.085, 0, 0.024, c, d, 0.012)


lambri(Y0, L, X1, "y", -1); lambri(Y0, L, X0, "y", 1); lambri(X0, X1, L, "x", -1)
# a parede da frente por dentro, em volta da vitrine e da porta
JX0, JX1, JZ0, JZ1, DX0, DX1, DZ1 = 0.30, XP - 0.30, 0.75, 2.25, XP + 0.05, W - 0.2, 2.2
lambri(X0, DX0 - 0.1, Y0, "x", 1, Z0, JZ0 - Z0, False)
for x0, x1, z0, z1 in ((X0, JX0, JZ0, ZT), (JX1, DX0, JZ0, ZT), (JX0, JX1, JZ1, ZT), (DX0, DX1, DZ1, ZT), (DX1, X1, Z0, ZT)): plano("parede", [(x1, Y0, z0), (x0, Y0, z0), (x0, Y0, z1), (x1, Y0, z1)])
for x0, x1, z0, z1 in ((JX0 - 0.08, JX0, JZ0, JZ1), (JX1, JX1 + 0.08, JZ0, JZ1), (JX0 - 0.1, JX1 + 0.1, JZ1, JZ1 + 0.1), (DX0 - 0.1, DX0, Z0, DZ1), (DX1, DX1 + 0.06, Z0, DZ1), (DX0 - 0.1, DX1 + 0.06, DZ1, DZ1 + 0.12)): caixa("ebano", x0, x1, 0.0, Y0 + 0.05, z0, z1, 0.008)
caixa("tampo", JX0 - 0.12, JX1 + 0.12, 0.0, 0.34, JZ0 - 0.05, JZ0, 0.008)   # o peitoril largo da vitrine


# ---------------------------------------------------------------- a porta de correr e a cortina: pecas soltas, porque se mexem
def folha(nome, x0, x1, y):
    for a, b, c, d in ((x0, x0 + 0.075, Z0, DZ1), (x1 - 0.075, x1, Z0, DZ1), (x0, x1, DZ1 - 0.1, DZ1), (x0, x1, Z0, Z0 + 0.13), (x0, x1, 0.92, 1.0)): caixa("ebano", a, b, y, y + 0.035, c, d, 0.005, grupo=nome)
    caixa("madeira", x0 + 0.07, x1 - 0.07, y + 0.01, y + 0.025, Z0 + 0.12, 0.93, 0.003, grupo=nome)
    for k in range(1, 5): z = 1.0 + (DZ1 - 1.1) * k / 5; caixa("ebano", x0 + 0.07, x1 - 0.07, y + 0.006, y + 0.028, z - 0.009, z + 0.009, 0.002, grupo=nome)
    xm = (x0 + x1) / 2; caixa("ebano", xm - 0.009, xm + 0.009, y + 0.006, y + 0.028, 1.0, DZ1 - 0.1, 0.002, grupo=nome)
    plano("vidro", [(x0 + 0.06, y + 0.018, 1.0), (x1 - 0.06, y + 0.018, 1.0), (x1 - 0.06, y + 0.018, DZ1 - 0.09), (x0 + 0.06, y + 0.018, DZ1 - 0.09)], grupo=nome + "_v")
    hx = x0 + 0.037 if nome == "porta_b" else x1 - 0.037; torno("latao", [(0.0, 0.006), (0.014, 0.005), (0.02, 0.0)], 0, 0, 0, 14, grupo=nome, mtx=em(hx, y, 1.12, rx=math.pi / 2))


xm = (DX0 + DX1) / 2; folha("porta_a", DX0, xm + 0.04, -0.005); folha("porta_b", xm - 0.04, DX1, 0.045)
n = 4; w = (DX1 - DX0) / n
for k in range(n):
    a = DX0 + k * w; xs = np.linspace(a + 0.012, a + w - 0.012, 9); zs = np.linspace(1.60, 2.16, 7); V, F, UV = [], [], []
    for z in zs:
        for x in xs: V.append((x, -0.115 - 0.022 * math.sin(x * 17 + k) * (2.2 - z) * 1.9, z)); UV.append(((x - DX0) / (DX1 - DX0), (z - 1.6) / 0.56))
    for i in range(6):
        for j in range(8): q = i * 9 + j; F.append((q, q + 1, q + 10, q + 9))
    por("miudo", V, F, None, (0.035, 0.07, 0.17), f"noren_{k}")
tubo("latao", [(DX0 - 0.04, -0.115, 2.175), (DX1 + 0.04, -0.115, 2.175)], 0.011, 8)


# ---------------------------------------------------------------- o balcao, comprido, com a frente canelada, o apoio de pe e o tampo polido
BX0, BX1, BY0, BY1, BZ = 1.06, 1.60, 1.90, 5.30, Z0 + 1.03
caixa("ebano", BX0 + 0.02, BX1 - 0.05, BY0 + 0.04, BY1 - 0.02, Z0, BZ - 0.05, 0.004, tira="zZ")
caixa("ebano", BX0, BX1 - 0.02, BY0, BY1, Z0, Z0 + 0.14, 0.008, tira="z"); caixa("ebano", BX0, BX1, BY0, BY1, BZ - 0.15, BZ - 0.06, 0.01)
for y in np.arange(BY0 + 0.07, BY1 - 0.03, 0.062):   # as canelas
    V, F, UV = [], [], []
    for j, z in enumerate((Z0 + 0.14, BZ - 0.15)):
        for i in range(6): a = math.pi * i / 5; V.append((BX1 - 0.05 + 0.024 * math.sin(a), y - 0.027 * math.cos(a), z)); UV.append((z, i * 0.014 + y))
    for i in range(5): F.append((i, i + 1, i + 7, i + 6))
    por("madeira", V, F, UV)
for x in np.arange(BX0 + 0.05, BX1 - 0.06, 0.062):
    V, F, UV = [], [], []
    for j, z in enumerate((Z0 + 0.14, BZ - 0.15)):
        for i in range(6): a = math.pi * i / 5; V.append((x - 0.027 * math.cos(a), BY0 + 0.04 - 0.024 * math.sin(a), z)); UV.append((z, i * 0.014 + x))
    for i in range(5): F.append((i, i + 1, i + 7, i + 6))
    por("madeira", V, F, UV)
caixa("tampo", BX0 - 0.03, BX1 + 0.12, BY0 - 0.06, BY1 + 0.03, BZ - 0.06, BZ, 0.014)
tubo("latao", [(BX1 + 0.1, BY0 + 0.05, Z0 + 0.2), (BX1 + 0.1, BY1 - 0.05, Z0 + 0.2)], 0.017, 10)
for y in np.linspace(BY0 + 0.2, BY1 - 0.2, 5): tubo("latao", [(BX1 - 0.03, y, Z0 + 0.2), (BX1 + 0.1, y, Z0 + 0.2)], 0.011, 8); torno("latao", [(0.03, 0), (0.03, 0.01), (0, 0.011)], 0, 0, 0, 12, mtx=em(BX1 - 0.03, y, Z0 + 0.2, ry=math.pi / 2))
# os bancos: pe de ferro torneado, aro de latao e assento de veludo
for y in (2.45, 3.1, 3.75, 4.4, 5.05):
    x = 2.02; torno("ferro", [(0.0, 0.03), (0.09, 0.028), (0.19, 0.012), (0.2, 0.0)], x, y, Z0, 24); torno("ferro", [(0.05, 0.02), (0.026, 0.07), (0.022, 0.3), (0.032, 0.34), (0.022, 0.38), (0.024, 0.62), (0.12, 0.66), (0.0, 0.661)], x, y, Z0, 16)
    torno("latao", [(0.176, 0.655), (0.184, 0.662), (0.184, 0.69), (0.176, 0.697)], x, y, Z0, 28); torno("veludo", [(0.174, 0.68), (0.185, 0.71), (0.178, 0.738), (0.14, 0.752), (0.07, 0.757), (0.0, 0.755)], x, y, Z0, 28)
    V = []; tubo("latao", [(x + 0.15 * math.cos(a), y + 0.15 * math.sin(a), Z0 + 0.26) for a in np.linspace(0, 2 * math.pi, 25)], 0.008, 6)
    for a in (0.4, 0.4 + 2.094, 0.4 + 4.189): tubo("latao", [(x, y, Z0 + 0.26), (x + 0.15 * math.cos(a), y + 0.15 * math.sin(a), Z0 + 0.26)], 0.006, 6)

# ---------------------------------------------------------------- a parede do balcao: armario baixo e quatro prateleiras de xicaras em ordem
SX, SY0, SY1, SD = X0 + 0.03, 1.66, 5.72, 0.30
caixa("ebano", SX, SX + 0.42, SY0, SY1, Z0, Z0 + 0.86, 0.006, tira="xz"); caixa("tampo", SX, SX + 0.46, SY0 - 0.02, SY1 + 0.02, Z0 + 0.86, Z0 + 0.9, 0.01)
nv = 6; wv = (SY1 - SY0) / nv
for i in range(nv):
    a, b = SY0 + i * wv, SY0 + (i + 1) * wv
    for c, d in ((a + 0.03, (a + b) / 2 - 0.01), ((a + b) / 2 + 0.01, b - 0.03)): caixa("madeira", SX + 0.415, SX + 0.435, c, d, Z0 + 0.1, Z0 + 0.8, 0.005); caixa("ebano", SX + 0.43, SX + 0.44, c + 0.05, d - 0.05, Z0 + 0.16, Z0 + 0.74, 0.004)
    for y in ((a + b) / 2 - 0.05, (a + b) / 2 + 0.05): torno("latao", [(0.006, 0), (0.006, 0.012), (0.012, 0.016), (0.011, 0.024), (0, 0.027)], 0, 0, 0, 10, mtx=em(SX + 0.435, y, Z0 + 0.56, ry=math.pi / 2))
PRAT = [Z0 + 1.2, Z0 + 1.47, Z0 + 1.74, Z0 + 2.01]
for i in range(nv + 1): y = SY0 + i * wv; caixa("ebano", SX, SX + SD, y - 0.022, y + 0.022, Z0 + 0.9, ZT - 0.18, 0.005, tira="xz")
for z in PRAT: caixa("madeira", SX, SX + SD - 0.01, SY0, SY1, z - 0.024, z, 0.004, tira="x"); tubo("latao", [(SX + SD - 0.006, SY0, z + 0.035), (SX + SD - 0.006, SY1, z + 0.035)], 0.004, 6)
caixa("ebano", SX, SX + SD + 0.05, SY0 - 0.05, SY1 + 0.05, ZT - 0.2, ZT - 0.1, 0.01, tira="x")
COR = {"marfim": (0.62, 0.55, 0.43), "verde": (0.05, 0.10, 0.075), "vinho": (0.20, 0.03, 0.025), "azul": (0.04, 0.065, 0.13), "preto": (0.018, 0.017, 0.018), "ouro": (0.36, 0.22, 0.07), "palha": (0.42, 0.31, 0.17), "cobre": (0.32, 0.13, 0.06)}


def xicara(x, y, z, cor, a=0.0, e=1.0, cafe=False):
    c = COR[cor]; f = lambda i, k: (COR["ouro"] if i == 3 and cor != "marfim" else c)
    torno("miudo", [(0.0, 0.006), (0.04, 0.004), (0.072, 0.014), (0.074, 0.017), (0.04, 0.009), (0.0, 0.009)], x, y, z, 18, c, mtx=None if e == 1 else None)
    torno("miudo", [(0.02, 0.009), (0.022, 0.016), (0.037, 0.034), (0.0425, 0.06), (0.044, 0.07), (0.0415, 0.07), (0.036, 0.04), (0.0, 0.03)], x, y, z, 16, f)
    if cafe: torno("miudo", [(0.0, 0.0), (0.0405, 0.0)], x, y, z + 0.06, 16, (0.02, 0.008, 0.003))
    tubo("miudo", [(x + math.cos(a) * r, y + math.sin(a) * r, z + h) for r, h in ((0.04, 0.06), (0.06, 0.06), (0.066, 0.045), (0.056, 0.028), (0.036, 0.03))], 0.0042, 5, c)


def lata(x, y, z, cor, h=0.17, r=0.055):
    c, o = COR[cor], COR["ouro"]; torno("miudo", [(0, 0), (r, 0), (r, h * 0.3), (r + 0.0006, h * 0.3), (r + 0.0006, h * 0.66), (r, h * 0.66), (r, h * 0.82), (r + 0.002, h * 0.82), (r + 0.002, h * 0.97), (r - 0.004, h), (0, h)], x, y, z, 18, lambda i, k: COR["palha"] if i == 3 else o if i in (6, 7) else c)


def pote(x, y, z, h=0.19, r=0.058):
    torno("miudo", [(0, 0.004), (r - 0.004, 0.004), (r - 0.004, h * 0.66), (0, h * 0.68)], x, y, z, 16, (0.035, 0.016, 0.008))  # os graos
    torno("vidro", [(r, 0), (r, h * 0.84), (r * 0.8, h * 0.9)], x, y, z, 18); torno("miudo", [(r * 0.84, h * 0.89), (r * 0.86, h * 0.93), (r * 0.84, h), (0.012, h + 0.004), (0.016, h + 0.02), (0, h + 0.026)], x, y, z, 16, COR["ouro"])


linhas = [["vinho", "pote", "vinho", "pote", "preto", "pote"], ["marfim"] * 6, ["verde", "marfim", "azul", "marfim", "vinho", "marfim"], ["marfim", "azul", "marfim", "verde", "marfim", "vinho"]]
for p, z in enumerate(PRAT):
    for v in range(nv):
        a = SY0 + v * wv + 0.1; tp = linhas[p][v]; k = 5 if p == 0 else 4; d = (wv - 0.2) / (k - 1)
        for i in range(k):
            y = a + i * d
            if p == 0: pote(SX + 0.15, y, z) if tp == "pote" else lata(SX + 0.15, y, z, tp if i % 2 == 0 else "verde" if tp == "preto" else "preto")
            else: xicara(SX + 0.17, y, z, tp, -0.5)
# no tampo do armario: moinhos, chaleira, louca empilhada
for i, y in enumerate((2.15, 2.45)):  # moinhos de cafe
    caixa("miudo", SX + 0.14, SX + 0.3, y - 0.08, y + 0.08, Z0 + 0.9, Z0 + 1.02, 0.006, (0.07, 0.03, 0.018)); torno("latao", [(0.07, 0.12), (0.074, 0.13), (0.07, 0.15), (0.045, 0.185), (0.012, 0.2), (0.012, 0.22), (0, 0.222)], SX + 0.22, y, Z0 + 0.9, 16)
    tubo("ferro", [(SX + 0.22, y, Z0 + 1.12), (SX + 0.3, y + 0.05, Z0 + 1.125)], 0.005, 6)
for y in (4.1, 4.28, 4.46):  # pires empilhados
    for i in range(7): torno("miudo", [(0, 0.004), (0.045, 0.002), (0.075, 0.012), (0.076, 0.015), (0.045, 0.007)], SX + 0.24, y, Z0 + 0.9 + i * 0.011, 18, COR["marfim"])
torno("latao", [(0, 0), (0.085, 0.0), (0.095, 0.02), (0.085, 0.08), (0.05, 0.12), (0.045, 0.13), (0.012, 0.14), (0.014, 0.16), (0, 0.166)], SX + 0.24, 3.3, Z0 + 0.9, 22)
tubo("latao", [(SX + 0.24, 3.3 + q, Z0 + 0.9 + h) for q, h in ((0.08, 0.03), (0.13, 0.04), (0.145, 0.09), (0.16, 0.15), (0.2, 0.16))], [0.011, 0.01, 0.008, 0.006, 0.005], 8); tubo("ferro", [(SX + 0.24, 3.3 - q, Z0 + 0.9 + h) for q, h in ((0.07, 0.1), (0.13, 0.12), (0.14, 0.07), (0.1, 0.03))], 0.007, 6)
# as tabuinhas do cardapio, em fila por cima das prateleiras
TAB = 9
for i in range(TAB):
    y = SY0 + 0.25 + (SY1 - SY0 - 0.5) * i / (TAB - 1); x = SX + SD + 0.075; w, h = 0.055, 0.115; caixa("ebano", x - 0.022, x - 0.001, y - w - 0.008, y + w + 0.008, ZT - 0.4, ZT - 0.145, 0.003)
    zc = ZT - 0.272; plano("placas", [(x + 0.001, y - w, zc - h), (x + 0.001, y + w, zc - h), (x + 0.001, y + w, zc + h), (x + 0.001, y - w, zc + h)], uv=[(i / TAB, 0), ((i + 1) / TAB, 0), ((i + 1) / TAB, 1), (i / TAB, 1)])


# ---------------------------------------------------------------- em cima do balcao
def sifao(x, y, z):
    """cafeteira de sifao: dois globos de vidro, haste de latao e a lamparina"""
    torno("miudo", [(0, 0), (0.075, 0), (0.078, 0.008), (0.07, 0.02), (0, 0.021)], x, y, z, 22, (0.05, 0.022, 0.014)); tubo("latao", [(x - 0.06, y, z + 0.015), (x - 0.06, y, z + 0.25)], 0.006, 8); tubo("latao", [(x - 0.06, y, z + 0.235), (x - 0.025, y, z + 0.235)], 0.006, 8)
    torno("latao", [(0.024, 0.225), (0.028, 0.23), (0.028, 0.245), (0.024, 0.25)], x, y, z, 16); torno("latao", [(0, 0.018), (0.03, 0.018), (0.032, 0.04), (0.012, 0.052), (0.008, 0.062)], x, y, z, 14); torno("luz", [(0.007, 0.06), (0.011, 0.072), (0.006, 0.09), (0, 0.1)], x, y, z, 8, (5.0, 1.7, 0.35))
    gl = [(0.0, 0.1), (0.03, 0.106), (0.056, 0.13), (0.062, 0.16), (0.052, 0.195), (0.03, 0.218), (0.022, 0.232)]; torno("vidro", gl, x, y, z, 20); torno("miudo", [(r * 0.93, h + 0.003) for r, h in gl[:4]] + [(0, 0.163)], x, y, z, 18, (0.03, 0.011, 0.004))
    torno("vidro", [(0.022, 0.24), (0.045, 0.258), (0.052, 0.29), (0.05, 0.35), (0.053, 0.365)], x, y, z, 20); torno("miudo", [(0.0, 0.246), (0.02, 0.248), (0.042, 0.262), (0.047, 0.285), (0, 0.287)], x, y, z, 18, (0.045, 0.018, 0.007))


for y in (3.28, 3.62): sifao(BX0 + 0.16, y, BZ)
for y, c in ((2.94, "marfim"), (4.05, "marfim"), (4.72, "verde")): xicara(BX1 - 0.02, y, BZ, c, 0.9, cafe=True)
torno("miudo", [(0, 0), (0.035, 0), (0.045, 0.02), (0.042, 0.06), (0.03, 0.075), (0.03, 0.08), (0.008, 0.09), (0.01, 0.1), (0, 0.104)], BX1 - 0.1, 4.25, BZ, 18, COR["marfim"])  # o acucareiro
FOLHA = (BX0 + 0.34, 2.42)   # onde fica o curriculo
caixa("miudo", -0.19, 0.19, -0.25, 0.25, 0, 0.012, 0.004, (0.045, 0.02, 0.014), mtx=em(FOLHA[0], FOLHA[1], BZ, rz=math.pi / 2 + 0.1))   # a bandeja de couro


# ---------------------------------------------------------------- as cabines: bancos de encosto alto em veludo, mesas e luminarias de vitral
CX0, CX1 = 3.42, X1 - 0.03


def gomos(x0, x1, z0, z1, y, s):
    """encosto em gomos verticais; s: para onde o encosto olha"""
    n = max(3, round((x1 - x0) / 0.115)); wg = (x1 - x0) / n; m = 6; xs, V, F, UV = [], [], [], []
    for i in range(n * m + 1): xs.append(x0 + (x1 - x0) * i / (n * m))
    zs = [z0, z0 + 0.03] + list(np.linspace(z0 + 0.1, z1 - 0.1, 4)) + [z1 - 0.035, z1 - 0.01, z1]
    for z in zs:
        t = min(1, (z - z0) / 0.05, (z1 - z) / 0.06); t = math.sqrt(max(0, 1 - (1 - max(0, t)) ** 2))
        for x in xs: V.append((x, y + s * (0.012 + 0.052 * t * (abs(math.sin(math.pi * (x - x0) / wg)) ** 0.55)), z)); UV.append((x, z))
    k = len(xs)
    for j in range(len(zs) - 1):
        for i in range(k - 1): q = j * k + i; F.append((q, q + 1, q + k + 1, q + k) if s < 0 else (q, q + k, q + k + 1, q + 1))
    por("veludo", V, F, UV)


def almofada(x0, x1, y0, y1, z0, z1):
    nx, ny = 14, 9; V, F, UV = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / ny * 2 - 1; f = lambda t: (1 - abs(t) ** 7); V.append((x0 + (x1 - x0) * (u * 0.5 + 0.5), y0 + (y1 - y0) * (v * 0.5 + 0.5), z0 + (z1 - z0) * (0.25 + 0.75 * max(0, f(u) * f(v)) ** 0.45) + 0.012 * (1 - u * u) * (1 - v * v))); UV.append((V[-1][0], V[-1][1]))
    for j in range(ny):
        for i in range(nx): q = j * (nx + 1) + i; F.append((q, q + 1, q + nx + 2, q + nx + 1))
    por("veludo", V, F, UV); caixa("veludo", x0, x1, y0, y1, z0 - 0.02, z0 + (z1 - z0) * 0.25, 0.006, tira="z")


def banco(y, s, costas):
    """s = +1: quem senta olha para o fundo. y: o plano das costas"""
    p = lambda a, b: sorted((y + s * a, y + s * b)); H = Z0 + 1.2
    caixa("ebano", CX0, CX1, *p(0, 0.05), Z0, H, 0.006); caixa("ebano", CX0 - 0.02, CX1, *p(-0.015, 0.1), H - 0.01, H + 0.035, 0.012); caixa("ebano", CX0 - 0.012, CX0 + 0.04, *p(0, 0.56), Z0, Z0 + 0.66, 0.01)
    caixa("ebano", CX0 - 0.012, CX0 + 0.045, *p(0, 0.11), Z0, H, 0.01); caixa("tampo", CX0 - 0.03, CX0 + 0.055, *p(0.05, 0.6), Z0 + 0.645, Z0 + 0.68, 0.01)
    caixa("ebano", CX0 + 0.03, CX1, *p(0.05, 0.52), Z0, Z0 + 0.34, 0.006); a, b = p(0.1, 0.56); almofada(CX0 + 0.045, CX1, a, b, Z0 + 0.34, Z0 + 0.47); gomos(CX0 + 0.05, CX1 - 0.01, Z0 + 0.47, H - 0.02, y + s * 0.05, s)
    if costas:   # as costas do primeiro banco, viradas para a porta: almofadas de madeira
        nn = 3; wn = (CX1 - CX0) / nn
        for i in range(nn):
            for c, d in ((Z0 + 0.14, Z0 + 0.72), (Z0 + 0.8, H - 0.07)): caixa("madeira", CX0 + i * wn + 0.06, CX0 + (i + 1) * wn - 0.04, *p(-0.018, 0.01), c, d, 0.012)
        caixa("ebano", CX0, CX1, *p(-0.025, 0.01), Z0, Z0 + 0.1, 0.006)


def mesa(y):
    z = Z0 + 0.74; caixa("tampo", CX0 + 0.02, CX1, y - 0.33, y + 0.33, z - 0.045, z, 0.014); caixa("ebano", CX0 + 0.1, CX1, y - 0.26, y + 0.26, z - 0.11, z - 0.045, 0.006)
    x = CX0 + 0.42; torno("ebano", [(0.25, 0.0), (0.25, 0.025), (0.12, 0.05), (0.05, 0.09), (0.045, 0.2), (0.07, 0.3), (0.05, 0.42), (0.05, 0.56), (0.11, 0.63)], x, y, Z0, 22); return z


MY = (2.72, 4.72); banco(1.86, 1, True); ZM = mesa(MY[0]); banco(3.68, -1, False); banco(3.72, 1, False); mesa(MY[1]); banco(5.68, -1, False)
CAD = (CX0 + 0.36, MY[0] - 0.02)   # onde fica o caderno do "Sobre mim"
xicara(CX0 + 0.72, MY[0] + 0.16, ZM, "marfim", 2.2, cafe=True); xicara(CX0 + 0.3, MY[1] - 0.16, ZM, "azul", 0.3, cafe=True); xicara(CX0 + 0.34, MY[1] + 0.17, ZM, "azul", 2.0, cafe=True)


def vitral(x, y, zb):
    """luminaria de vitral: cupula de vidro ambar e vermelho-escuro, com as emendas de chumbo"""
    n = 20; pf = [(0.215, 0.0), (0.212, 0.035), (0.19, 0.085), (0.15, 0.135), (0.095, 0.172), (0.045, 0.19)]
    amb, am2, verm, ver = (0.85, 0.31, 0.065), (0.6, 0.19, 0.035), (0.42, 0.022, 0.014), (0.09, 0.14, 0.035)
    torno("luz", pf, x, y, zb, n, lambda i, k: ver if i == 0 and k % 2 else verm if i == 0 else (verm if k % 5 == 0 else am2 if (k + i) % 2 else amb) if i < 3 else amb)
    for k in range(n): a = 2 * math.pi * k / n; tubo("ferro", [(x + (r + 0.002) * math.cos(a), y + (r + 0.002) * math.sin(a), zb + h) for r, h in pf], 0.0025, 4)
    for r, h in pf: tubo("ferro", [(x + (r + 0.002) * math.cos(a), y + (r + 0.002) * math.sin(a), zb + h) for a in np.linspace(0, 2 * math.pi, n + 1)], 0.003 if h else 0.005, 4)
    torno("latao", [(0.05, 0.188), (0.045, 0.205), (0.015, 0.22), (0.012, 0.25), (0, 0.25)], x, y, zb, 14); tubo("latao", [(x, y, zb + 0.24), (x, y, ZT)], 0.006, 6); torno("latao", [(0, -0.035), (0.03, -0.03), (0.05, -0.006), (0.05, 0)], x, y, ZT, 16)
    torno("luz", [(0, 0.055), (0.028, 0.065), (0.035, 0.09), (0.02, 0.13)], x, y, zb, 12, (7, 4.1, 1.7)); ponto(x, y, zb + 0.02, 9, (1.0, 0.56, 0.24), 0.07)


def ponto(x, y, z, w, cor, r=0.04, cone=None):
    l = bpy.data.lights.new("p", "SPOT" if cone else "POINT"); l.energy = w * 1.9; l.color = cor; l.shadow_soft_size = r; o = bpy.data.objects.new("lampada", l); o.location = (x, y, z); cena.collection.objects.link(o)
    if cone: l.spot_size = cone; l.spot_blend = 0.8
    return o


for y in MY: vitral(CX0 + 0.66, y, Z0 + 1.42)


def pendente(x, y, zb):
    """as luminarias do balcao: um sino de vidro leitoso ambar, aro e haste de latao"""
    pf = [(0.118, 0.0), (0.112, 0.02), (0.098, 0.06), (0.074, 0.11), (0.05, 0.15), (0.036, 0.175)]; torno("luz", pf, x, y, zb, 24, lambda i, k: [(1.15, 0.5, 0.15), (1.3, 0.58, 0.18), (1.05, 0.44, 0.125), (0.72, 0.27, 0.07), (0.42, 0.14, 0.035)][i])
    torno("latao", [(0.115, -0.004), (0.123, 0.0), (0.123, 0.008), (0.117, 0.012)], x, y, zb, 24); torno("latao", [(0.042, 0.17), (0.044, 0.195), (0.02, 0.21), (0.016, 0.25), (0, 0.25)], x, y, zb, 14); tubo("latao", [(x, y, zb + 0.24), (x, y, ZT)], 0.006, 6); torno("latao", [(0, -0.03), (0.028, -0.026), (0.046, -0.005), (0.046, 0)], x, y, ZT, 16)
    torno("luz", [(0, 0.01), (0.026, 0.022), (0.03, 0.045), (0.016, 0.09)], x, y, zb, 12, (9, 5.4, 2.4)); ponto(x, y, zb - 0.03, 10, (1.0, 0.58, 0.26), 0.05, 2.5)


PEND = (2.3, 3.17, 4.04, 4.91)
for y in PEND: pendente((BX0 + BX1) / 2 + 0.06, y, Z0 + 1.66)
# um fio de luz escondido atras da testeira, lavando as prateleiras
for v in range(nv):
    l = bpy.data.lights.new("prat", "AREA"); l.shape = "RECTANGLE"; l.size = 0.03; l.size_y = wv - 0.1; l.energy = 4.2; l.color = (1.0, 0.6, 0.3); o = bpy.data.objects.new("prateleira", l); o.location = (SX + SD + 0.03, SY0 + (v + 0.5) * wv, ZT - 0.21); o.rotation_euler = (0, math.radians(20), 0); cena.collection.objects.link(o)

# ---------------------------------------------------------------- o fundo: a janela redonda (marumado), o aparador e os lirios vermelhos
MX, MZ, MR = 2.62, Z0 + 1.47, 0.56
y = L - 0.02; ng = 64; V = [(MX, y - 0.004, MZ)]; C = []
por("papel", [(MX + r * math.cos(a), y - 0.03, MZ + r * math.sin(a)) for r in (0.001, MR * 0.5, MR) for a in np.linspace(0, 2 * math.pi, ng + 1)], [(j * (ng + 1) + i, (j + 1) * (ng + 1) + i, (j + 1) * (ng + 1) + i + 1, j * (ng + 1) + i + 1) for j in range(2) for i in range(ng)], None, (1, 1, 1))
b, _, lc, _ = G["papel"][0], 0, G["papel"][2], 0
for f in b.faces:
    for lp in f.loops: q = lp.vert.co; d = math.hypot(q.x - MX, q.z - MZ) / MR; k = 0.62 - 0.34 * d ** 1.5 + 0.12 * (q.z - MZ) / MR; lp[lc] = (0.74 * k, 0.86 * k, 0.88 * k, 1)
torno("ebano", [(MR - 0.005, -0.06), (MR - 0.005, 0.07), (MR + 0.03, 0.085), (MR + 0.085, 0.07), (MR + 0.1, 0.0)], 0, 0, 0, 64, mtx=em(MX, L, MZ, rx=math.pi / 2))
for a in (-0.33, -0.11, 0.11, 0.33): h = math.sqrt(MR ** 2 - a * a); caixa("ebano", MX + a - 0.008, MX + a + 0.008, y - 0.05, y - 0.034, MZ - h, MZ + h, 0.002)
for a in (-0.3, 0.0, 0.3): h = math.sqrt(MR ** 2 - a * a); caixa("ebano", MX - h, MX + h, y - 0.046, y - 0.034, MZ + a - 0.007, MZ + a + 0.007, 0.002)
# a sombra de um galho de bordo no papel
def galho(p, d, c, n):
    if n == 0 or c < 0.04: return
    q = [p]; dd = d
    for _ in range(3): dd += U(-0.28, 0.28); p = (p[0] + c / 3 * math.cos(dd), p[1] + c / 3 * math.sin(dd)); q.append(p)
    if all(math.hypot(a - MX, b - MZ) < MR - 0.02 for a, b in q): tubo("ferro", [(a, y - 0.032, b) for a, b in q], [0.0035 * n * k for k in (1, 0.9, 0.8, 0.65)], 5)
    for s in (-1, 1):
        if R.random() < 0.9: galho(p, dd + s * U(0.3, 0.75), c * U(0.6, 0.85), n - 1)
galho((MX + MR * 0.88, MZ - MR * 0.42), 2.45, 0.36, 5)
l = bpy.data.lights.new("lua", "AREA"); l.shape = "DISK"; l.size = MR * 1.9; l.energy = 7; l.color = (0.72, 0.9, 1.0); o = bpy.data.objects.new("lua", l); o.location = (MX, L - 0.12, MZ); o.rotation_euler = (-math.pi / 2, 0, 0); cena.collection.objects.link(o)
AX0, AX1, AZ = MX - 0.72, MX + 0.72, Z0 + 0.76   # o aparador
caixa("ebano", AX0, AX1, L - 0.4, L - 0.04, Z0 + 0.1, AZ - 0.03, 0.006); caixa("tampo", AX0 - 0.03, AX1 + 0.03, L - 0.43, L - 0.03, AZ - 0.035, AZ, 0.01)
for x in (AX0 + 0.03, AX1 - 0.03): caixa("ebano", x - 0.03, x + 0.03, L - 0.4, L - 0.34, Z0, Z0 + 0.12, 0.005)
for i in range(3):
    a = AX0 + 0.03 + i * (AX1 - AX0 - 0.06) / 3; b = a + (AX1 - AX0 - 0.06) / 3 - 0.02; caixa("madeira", a, b, L - 0.415, L - 0.398, Z0 + 0.14, AZ - 0.2, 0.006); caixa("madeira", a, b, L - 0.415, L - 0.398, AZ - 0.17, AZ - 0.055, 0.006)
    torno("latao", [(0.007, 0), (0.007, 0.01), (0.013, 0.015), (0, 0.022)], 0, 0, 0, 10, mtx=em((a + b) / 2, L - 0.415, AZ - 0.112, rx=math.pi / 2))
torno("miudo", [(0, 0), (0.06, 0), (0.062, 0.01), (0.1, 0.07), (0.115, 0.13), (0.1, 0.19), (0.05, 0.235), (0.036, 0.27), (0.046, 0.3), (0.04, 0.3), (0.03, 0.26)], MX, L - 0.22, AZ, 28, (0.016, 0.02, 0.022))


def lirio(x, y, z, h, dx, dy):
    tubo("miudo", [(x, y, z), (x + dx * 0.35, y + dy * 0.35, z + h * 0.55), (x + dx, y + dy, z + h)], 0.0045, 6, (0.05, 0.085, 0.022)); V, F = [], []
    for k in range(20):
        a = k * 2.4 + U(-0.2, 0.2); c, s = math.cos(a), math.sin(a); est = k >= 11; wd = 0.0022 if est else 0.0095; r = U(0.12, 0.15) if est else U(0.075, 0.095); i0 = len(V)
        pr = [(0.0, 0.0), (r * 0.5, 0.04), (r * 0.9, 0.055 if not est else 0.08), (r * 1.05, 0.03 if not est else 0.125), (r * 0.98, 0.0 if not est else 0.15)]
        for q, zz in pr: V += [(x + dx + c * q - s * wd, y + dy + s * q + c * wd, z + h + zz), (x + dx + c * q + s * wd, y + dy + s * q - c * wd, z + h + zz)]
        F += [(i0 + 2 * i, i0 + 2 * i + 1, i0 + 2 * i + 3, i0 + 2 * i + 2) for i in range(4)]
    por("miudo", V, F, None, (0.56, 0.014, 0.014), "flores")


for dx, dy, h in ((-0.17, -0.06, 0.30), (-0.07, -0.1, 0.42), (0.05, -0.05, 0.5), (0.15, -0.09, 0.36), (0.23, -0.02, 0.24), (-0.02, 0.05, 0.33), (-0.25, 0.0, 0.2)): lirio(MX, L - 0.22, AZ + 0.27, h, dx, dy)
ponto(MX - 0.25, L - 0.75, ZT - 0.12, 22, (1.0, 0.62, 0.34), 0.03, 0.72).rotation_euler = (math.radians(24), 0, math.radians(-25)); torno("latao", [(0.035, -0.02), (0.04, -0.004), (0.04, 0)], MX - 0.25, L - 0.75, ZT, 14)

ponto(4.05, L - 1.0, ZT - 0.12, 9, (1.0, 0.62, 0.34), 0.03, 0.75).rotation_euler = (math.radians(32), 0, math.radians(-14)); torno("latao", [(0.035, -0.02), (0.04, -0.004), (0.04, 0)], 4.05, L - 1.0, ZT, 14)

# ---------------------------------------------------------------- quadros de nanquim nas cabines e arandelas de latao
for i, yq in enumerate(MY):
    x = X1; zq = Z0 + 1.86; w, h = 0.27, 0.36
    for a, b, c, d in ((yq - w - 0.035, yq - w, zq - h - 0.035, zq + h + 0.035), (yq + w, yq + w + 0.035, zq - h - 0.035, zq + h + 0.035), (yq - w, yq + w, zq - h - 0.035, zq - h), (yq - w, yq + w, zq + h, zq + h + 0.035)): caixa("ebano", x - 0.035, x, a, b, c, d, 0.006)
    plano("quadro", [(x - 0.012, yq + w, zq - h), (x - 0.012, yq - w, zq - h), (x - 0.012, yq - w, zq + h), (x - 0.012, yq + w, zq + h)], uv=[(i / 2, 0), ((i + 1) / 2, 0), ((i + 1) / 2, 1), (i / 2, 1)])
for x, y, nx in ((X1, 1.35, -1), (X1, 3.7, -1), (X1, 5.95, -1)):
    z = Z0 + 1.72; torno("latao", [(0.05, 0), (0.05, 0.008), (0.03, 0.016), (0, 0.018)], 0, 0, 0, 18, mtx=em(x, y, z, ry=nx * math.pi / 2)); tubo("latao", [(x, y, z), (x + nx * 0.06, y, z - 0.02), (x + nx * 0.11, y, z), (x + nx * 0.11, y, z + 0.03)], 0.007, 8)
    torno("latao", [(0.0, 0.025), (0.03, 0.03), (0.034, 0.042)], x + nx * 0.11, y, z, 16); torno("luz", [(0.03, 0.04), (0.052, 0.075), (0.056, 0.11), (0.046, 0.15), (0.05, 0.165)], x + nx * 0.11, y, z, 18, lambda i, k: [(0.6, 0.25, 0.07), (1.2, 0.55, 0.17), (1.05, 0.46, 0.14), (0.6, 0.22, 0.06)][i]); ponto(x + nx * 0.13, y, z + 0.13, 3.2, (1.0, 0.56, 0.24), 0.05)

# ---------------------------------------------------------------- perto da vitrine: o gramofone, os discos e os livros
GX, GY = 0.50, 1.12; caixa("ebano", GX - 0.3, GX + 0.3, GY - 0.27, GY + 0.27, Z0 + 0.08, Z0 + 0.74, 0.008); caixa("tampo", GX - 0.33, GX + 0.33, GY - 0.3, GY + 0.3, Z0 + 0.74, Z0 + 0.775, 0.01)
for a, b in ((-0.27, -0.01), (0.01, 0.27)): caixa("madeira", GX + a, GX + b, GY - 0.285, GY - 0.268, Z0 + 0.14, Z0 + 0.69, 0.006); caixa("madeira", GX + 0.298, GX + 0.315, GY + a * 0.9, GY + b * 0.9, Z0 + 0.14, Z0 + 0.69, 0.006)
for a in (-0.27, 0.27):
    for c in (-0.24, 0.24): caixa("ebano", GX + a - 0.025, GX + a + 0.025, GY + c - 0.025, GY + c + 0.025, Z0, Z0 + 0.1, 0.005)
zg = Z0 + 0.775; caixa("miudo", GX - 0.2, GX + 0.2, GY - 0.2, GY + 0.2, zg, zg + 0.03, 0.006, (0.05, 0.02, 0.012)); caixa("miudo", GX - 0.18, GX + 0.18, GY - 0.18, GY + 0.18, zg + 0.03, zg + 0.15, 0.006, (0.075, 0.028, 0.015)); caixa("miudo", GX - 0.2, GX + 0.2, GY - 0.2, GY + 0.2, zg + 0.15, zg + 0.17, 0.006, (0.05, 0.02, 0.012))
torno("miudo", [(0.15, 0.172), (0.152, 0.178), (0.15, 0.181)] + [(0.15 - i * 0.011, 0.181 + 0.0006 * (i % 2)) for i in range(9)] + [(0.05, 0.1815), (0, 0.1815)], GX, GY - 0.0, zg, 36, lambda i, k: (0.24, 0.03, 0.02) if i >= 10 else (0.008, 0.008, 0.009)); torno("latao", [(0.004, 0.18), (0.004, 0.19), (0, 0.192)], GX, GY, zg, 8)
p = [(0.0, 0.17, 0.17), (0, 0.2, 0.24), (0, 0.2, 0.33), (0.01, 0.16, 0.42), (0.03, 0.08, 0.48), (0.055, 0.0, 0.525), (0.085, -0.075, 0.56), (0.11, -0.135, 0.585), (0.13, -0.18, 0.605), (0.142, -0.205, 0.615)]
tubo("latao", [(GX - 0.06 + a, GY + b, zg + c) for a, b, c in p], [0.012, 0.014, 0.019, 0.028, 0.044, 0.07, 0.112, 0.17, 0.225, 0.262], 48, onda=lambda w, t: 1 + 0.06 * t ** 3 * abs(math.sin(w * 4)))
tubo("latao", [(GX - 0.06, GY + 0.17, zg + 0.17), (GX - 0.03, GY + 0.13, zg + 0.215), (GX + 0.03, GY + 0.06, zg + 0.205), (GX + 0.05, GY + 0.04, zg + 0.186)], 0.008, 8); tubo("latao", [(GX + 0.18, GY, zg + 0.09), (GX + 0.23, GY, zg + 0.09), (GX + 0.23, GY - 0.05, zg + 0.07), (GX + 0.27, GY - 0.05, zg + 0.07)], 0.006, 6)
# os livros e os discos no peitoril, com uma luminaria de mesa pequena
x = JX0 + 0.95
for i in range(13): w = U(0.02, 0.038); h = U(0.17, 0.23); caixa("miudo", x, x + w - 0.002, 0.12, 0.12 + U(0.12, 0.15), JZ0, JZ0 + h, 0.003, tuple(q * U(0.8, 1.1) for q in COR[R.choice(["vinho", "verde", "azul", "preto", "palha", "vinho", "cobre"])])); x += w
for a in (JX0 + 0.93, x + 0.0): caixa("miudo", a, a + 0.018, 0.13, 0.25, JZ0, JZ0 + 0.12, 0.004, (0.02, 0.018, 0.018))
lx = JX1 - 0.22; torno("latao", [(0, 0.018), (0.05, 0.016), (0.068, 0.004), (0.068, 0)], lx, 0.2, JZ0, 20); tubo("latao", [(lx, 0.2, JZ0 + 0.01), (lx, 0.2, JZ0 + 0.27)], 0.007, 8)
torno("luz", [(0.12, 0.2), (0.1, 0.24), (0.06, 0.3), (0.03, 0.315)], lx, 0.2, JZ0, 20, lambda i, k: [(0.10, 0.34, 0.16), (0.13, 0.42, 0.19), (0.07, 0.24, 0.11)][i]); torno("luz", [(0, 0.2), (0.022, 0.21), (0.025, 0.24), (0.01, 0.27)], lx, 0.2, JZ0, 10, (7, 4.4, 2.0)); ponto(lx, 0.2, JZ0 + 0.19, 4, (1.0, 0.62, 0.3), 0.04)

# ---------------------------------------------------------------- pecas prontas (Poly Haven, CC0): relogio de coluna, caixa registradora, caderno
def pronto(nome, x, y, z, rz, esc, nota, tinta):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(A.modelos, nome, nome + ".gltf")); novos = [o for o in bpy.data.objects if o not in antes]; M = em(x, y, z, rz) @ Matrix.Scale(esc, 4)
    ms = [o for o in novos if o.type == "MESH"]; bpy.context.view_layer.update()
    for o in ms: m = o.matrix_world.copy(); o.parent = None; o.data.transform(M @ m); o.matrix_world = Matrix.Identity(4)
    bpy.ops.object.select_all(action="DESELECT")
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    ms[0].name = "pronto_" + nota
    for o in novos:
        try:
            if o.type != "MESH": bpy.data.objects.remove(o)
        except ReferenceError: pass
    for m in ms[0].data.materials:   # as pecas prontas sao claras demais para esta sala: uma demao escura por cima
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); e = b.inputs["Base Color"]
        if e.links: x = nt.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*tinta, 1); nt.links.new(e.links[0].from_socket, x.inputs[6]); nt.links.new(x.outputs[2], e)
        m["tinta"] = tinta
    v = np.array([q.co for q in ms[0].data.vertices]); print(nota, v.min(0).round(2), v.max(0).round(2)); return ms[0]


pronto("vintage_grandfather_clock_01", 4.28, L - 0.22, Z0, 0.0, 1.0, "relogio", (0.75, 0.7, 0.68)); pronto("CashRegister_01", (BX0 + BX1) / 2 - 0.05, 4.98, BZ, math.pi / 2, 0.72, "caixa", (0.2, 0.12, 0.085)); pronto("binder_notebook", CAD[0], CAD[1], ZM, math.pi / 2 + 0.25, 1.15, "caderno", (0.62, 0.5, 0.42))

# ---------------------------------------------------------------- a luz fria do beco, entrando pela vitrine e pela porta
for x0, x1, z0, z1, e in ((JX0, JX1, JZ0, JZ1, 9), (DX0, DX1, 1.0, DZ1, 4)):
    l = bpy.data.lights.new("rua", "AREA"); l.shape = "RECTANGLE"; l.size = x1 - x0; l.size_y = z1 - z0; l.energy = e; l.color = (0.74, 0.86, 0.9); o = bpy.data.objects.new("rua", l); o.location = ((x0 + x1) / 2, 0.07, (z0 + z1) / 2); o.rotation_euler = (math.pi / 2 - 0.35, 0, 0); cena.collection.objects.link(o)

# ---------------------------------------------------------------- do bmesh para os objetos
tri = 0
for g, (b, uv, lc, ms) in G.items():
    bmesh.ops.recalc_face_normals(b, faces=b.faces) if g == "mapa" and False else None
    me = bpy.data.meshes.new(g); b.to_mesh(me); tri += sum(len(f.verts) - 2 for f in b.faces); b.free()
    for m in ms: me.materials.append(mats[m])
    me.set_sharp_from_angle(angle=math.radians(42)); o = bpy.data.objects.new(g, me); cena.collection.objects.link(o)
print("triangulos", tri, {g: len(bpy.data.meshes[g].polygons) for g in G})
w = bpy.data.worlds.new("escuro"); cena.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0, 0, 0, 1)
cena["pontos"] = {"folha": [FOLHA[0], FOLHA[1], BZ + 0.014], "caderno": [CAD[0], CAD[1], ZM], "porta": [DX0, DX1, DZ1], "lua": [MX, L, MZ], "sala": [X0, X1, Y0, L, Z0, ZT], "lampadas": [[(BX0 + BX1) / 2 + 0.06, y, Z0 + 1.72] for y in PEND] + [[CX0 + 0.66, y, Z0 + 1.5] for y in MY] + [[X1 - 0.11, y, Z0 + 1.83] for y in (1.35, 3.7, 5.95)] + [[JX1 - 0.22, 0.2, JZ0 + 0.24]], "sifoes": [[BX0 + 0.16, y, BZ + 0.3] for y in (3.28, 3.62)], "xicaras": [[CX0 + 0.72, MY[0] + 0.16, ZM + 0.07], [BX1 - 0.02, 2.94, BZ + 0.07]]}
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.saida))

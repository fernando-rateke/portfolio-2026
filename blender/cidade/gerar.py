"""A cidade do Ato 1, modelada no Blender: uma cidadezinha japonesa do interior, dos anos 60, apertada e torta.

Tudo nasce daqui, com uma semente fixa: o beco sinuoso, as casas (nenhuma simetrica, cada uma feita de dois a quatro
volumes remendados), os telhados de telha e de zinco, os comodos que passam por cima do beco, a vala, os muros de
pedra, as fileiras de casas que sobem o morro, os postes e os fios.

Coordenadas: as mesmas do site (public/cidade), em metros. No Blender, X = x do site, Y = -z do site, Z = altura.

Uso: /opt/blender/bin/python gerar.py --tex PASTA_TEXTURAS --saida cidade.blend [--glb cidade.glb]
"""
import argparse, json, math, os, random, sys
import numpy as np
import bpy
from mathutils import Matrix

ap = argparse.ArgumentParser()
ap.add_argument("--tex", required=True)
ap.add_argument("--saida", required=True)
ap.add_argument("--glb")
ap.add_argument("--semente", type=int, default=7)
A = ap.parse_args(sys.argv[1:])
R = random.Random(A.semente)
U = R.uniform


# ---------------------------------------------------------------- materiais: textura, metros por repeticao, brilho
MATS = {
    "ripa": ("dark_planks", 1.9, 1.0),            # tabuas deitadas, cinza
    "ripa2": ("weathered_plank_siding", 2.2, 1.0),  # tabuas deitadas, marrom
    "tabua": ("brown_planks_03", 1.7, 1.0),       # tabuas em pe, claras
    "tabua2": ("weathered_planks", 1.9, 1.0),     # tabuas em pe, marrons
    "viga": ("wood_planks_grey", 1.6, 1.0),       # postes, vigas, caixilhos
    "queimada": ("japanese_wooden_wall", 2.4, 1.0),  # cedro queimado (yakisugi)
    "zinco": ("rusty_corrugated_iron", 1.6, 1.0),
    "zinco2": ("rusty_metal_sheet", 1.8, 1.0),
    "zinco3": ("corrugated_iron_02", 1.6, 1.0),
    "reboco": ("worn_mossy_plasterwall", 2.6, 1.0),
    "reboco2": ("rough_plaster_broken", 2.6, 1.0),
    "pedra": ("mossy_stone_wall", 2.4, 1.0),
    "pedra2": ("japanese_stone_wall", 2.2, 1.0),
    "chao": ("stone_pathway", 2.4, 0.42),
    "terra": ("aerial_grass_rock", 7.0, 1.0),
    "telha": (None, 1, 0.5), "vidro": (None, 1, 0.12), "luz": (None, 1, 0.9), "papel": (None, 1, 0.95),
    "fio": (None, 1, 0.6), "agua": (None, 1, 0.05), "flor": (None, 1, 0.6), "folha": (None, 1, 0.7),
    "ferro": (None, 1, 0.5), "vitrine": (None, 1, 0.1), "pano": (None, 1, 0.95),
}


CLAREAR = {"queimada": 3.2, "ripa2": 1.5, "tabua2": 1.5, "viga": 1.35, "pedra": 1.4}


# ---------------------------------------------------------------- a malha: junta tudo por material e por pedaco do mapa
LUZES = []
LONGE = False   # casas dos morros: sem ondas nas telhas nem chapas dobradas


class Malha:
    def __init__(s): s.d = {}

    def add(s, mat, V, Q, UV, C):
        V = np.asarray(V, float)
        ck = (mat, ("l%d" % (math.floor((V[:, 1].mean() + 70) / 50)) + ("e" if V[:, 0].mean() < 0 else "d")) if LONGE else "p%d" % math.floor((V[:, 1].mean() + 40) / 24))
        if mat == "luz":  # anota de onde vem a luz quente, para a luz assada (luz.py)
            m = V.mean(0); n = np.cross(V[1] - V[0], V[3] - V[0]) if len(V) == 4 else np.zeros(3); a = float(np.linalg.norm(n)); LUZES.append([*m, *(n / a if a else n), a or 0.6, float(np.mean(C))])
        e = s.d.setdefault(ck, [[], [], [], [], 0])
        C = np.asarray(C, float)
        if C.ndim == 1: C = np.tile(C, (len(V), 1))
        e[0].append(V); e[1].append(np.asarray(Q, int) + e[4]); e[2].append(np.asarray(UV, float)); e[3].append(C); e[4] += len(V)


M = Malha()
B = (1.0, 1.0, 1.0)


def tom(c, k): return tuple(min(3.0, x * k) for x in c)


class F:
    """um referencial: x ao longo da parede, y para dentro dela, z para cima (aceita inclinacao, porque e uma matriz)"""
    def __init__(s, m=None): s.m = np.eye(4) if m is None else m

    def p(s, V):
        V = np.asarray(V, float); return V @ s.m[:3, :3].T + s.m[:3, 3]

    def t(s, x=0, y=0, z=0):
        m = np.eye(4); m[:3, 3] = (x, y, z); return F(s.m @ m)

    def rz(s, a):
        c, n = math.cos(a), math.sin(a); m = np.eye(4); m[:2, :2] = [[c, -n], [n, c]]; return F(s.m @ m)

    def rx(s, a):
        c, n = math.cos(a), math.sin(a); m = np.eye(4); m[1:3, 1:3] = [[c, -n], [n, c]]; return F(s.m @ m)

    def ry(s, a):
        c, n = math.cos(a), math.sin(a); m = np.eye(4); m[0, 0] = c; m[0, 2] = n; m[2, 0] = -n; m[2, 2] = c; return F(s.m @ m)

    def torto(s, kx, ky):
        m = np.eye(4); m[0, 2] = kx; m[1, 2] = ky; return F(s.m @ m)


def quad(f, mat, pts, uv=None, c=B):
    pts = np.asarray(pts, float)
    if uv is None:
        t = MATS[mat][1]; a = np.linalg.norm(pts[1] - pts[0]) / t; b = np.linalg.norm(pts[3] - pts[0]) / t; o, q = U(0, 1), U(0, 1)
        uv = [(o, q), (o + a, q), (o + a, q + b), (o, q + b)]
    M.add(mat, f.p(pts), [(0, 1, 2, 3)], uv, c)


def painel(f, mat, x0, x1, z0, z1, y=0.0, c=B, suja=True):
    """parede vista de fora; escurece perto do chao e embaixo do beiral"""
    if x1 - x0 < 0.01 or z1 - z0 < 0.01: return
    t = MATS[mat][1]; o, q = U(0, 1), U(0, 1)
    zs = [z0, min(z1, z0 + 0.5), z1] if suja and z1 - z0 > 0.9 else [z0, z1]
    V, UV, C = [], [], []
    for i, z in enumerate(zs):
        k = (0.55 if i == 0 else 1.0) if suja and len(zs) == 3 else 0.9
        for x in (x0, x1): V.append((x, y, z)); UV.append((o + x / t, q + z / t)); C.append(tom(c, k))
    M.add(mat, f.p(V), [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(zs) - 1)], UV, C)


_FC = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]


def caixa(f, mat, x0, x1, y0, y1, z0, z1, c=B, faces="fdtecb"):
    """caixa; o veio da madeira segue sempre o lado mais comprido"""
    P = np.array([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], float)
    t = MATS[mat][1]; d = [x1 - x0, y1 - y0, z1 - z0]; longo = int(np.argmax(d)); o, q = U(0, 1), U(0, 1)
    V, Q, UV = [], [], []
    for i, fc in enumerate(_FC):
        if "fdtecb"[i] not in faces: continue
        k = len(V); pts = P[list(fc)]; V.extend(pts); Q.append((k, k + 1, k + 2, k + 3))
        nrm = [1, 0, 1, 0, 2, 2][i]; ax = [a for a in (0, 1, 2) if a != nrm]
        v = longo if longo in ax else ax[1]; u = ax[0] if ax[1] == v else ax[1]
        for p in pts: UV.append((o + p[u] / t, q + p[v] / t))
    M.add(mat, f.p(V), Q, UV, c)


def tubo(mat, pts, r, c=B, n=5):
    pts = [np.asarray(p, float) for p in pts]; V, Q, UV = [], [], []
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; d = d / (np.linalg.norm(d) + 1e-9)
        a = np.cross(d, (0, 0, 1.0)); a = np.array((1.0, 0, 0)) if np.linalg.norm(a) < 1e-3 else a / np.linalg.norm(a); b = np.cross(d, a)
        for k in range(n): w = 2 * math.pi * k / n; V.append(p + r * (math.cos(w) * a + math.sin(w) * b)); UV.append((k / n, i * 0.3))
    for i in range(len(pts) - 1):
        for k in range(n): Q.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    M.add(mat, V, Q, UV, c)


def cilindro(f, mat, x, y, z0, z1, r0, r1, c=B, n=10):
    V, Q, UV = [], [], []
    for z, r in ((z0, r0), (z1, r1), (z1, 0.001)):
        for k in range(n): w = 2 * math.pi * k / n; V.append((x + r * math.cos(w), y + r * math.sin(w), z)); UV.append((k / n * 2, z))
    for i in range(2):
        for k in range(n): Q.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    M.add(mat, f.p(V), Q, UV, c)


def grade(f, mat, xs, ys, Z, c=B, esc=None):
    """superficie z(x, y) sobre uma grade; Z tem a forma (len(ys), len(xs))"""
    X, Y = np.meshgrid(xs, ys); V = np.stack([X.ravel(), Y.ravel(), np.asarray(Z).ravel()], 1); nx = len(xs)
    i = np.arange((len(ys) - 1) * nx).reshape(len(ys) - 1, nx)[:, :-1].ravel()
    t = esc or MATS[mat][1]; o, q = U(0, 1), U(0, 1)
    M.add(mat, f.p(V), np.stack([i, i + 1, i + nx + 1, i + nx], 1), np.stack([X.ravel() / t + o, Y.ravel() / t + q], 1), c)


# ---------------------------------------------------------------- telhados. f: x ao longo da cumeeira, y descendo NEGATIVO
def agua_telha(f, W, L, sag, perto, c):
    """uma agua de telha japonesa (sangawara): ondas de lado a lado e um degrau em cada fiada. O beiral fica em y = -L"""
    if LONGE:
        n = max(2, int(L / 0.6)); ys, zs = [], []; xs = np.linspace(0, W, 4); cai = sag * np.sin(math.pi * xs / W)
        for k in range(n): a, b = -L + L * k / n, -L + L * (k + 1) / n - 0.001; ys += [a, b]; zs += [0.05 - cai, 0.0 - cai]
        return grade(f, "telha", xs, ys, zs, c)
    passo, fiada = 0.29, 0.25 if perto else 0.5; am = 5 if perto else 3
    xs = np.linspace(0, W, max(3, int(W / passo) * (am - 1) + 1)); n = max(2, int(L / fiada)); ys, zs = [], []
    onda = np.power(np.abs(np.sin(math.pi * xs / passo)), 0.7) * (0.05 if perto else 0.045); cai = sag * np.sin(math.pi * xs / W)
    for k in range(n + 1):
        y = -L + L * k / n; r = np.array([U(-0.006, 0.006) for _ in range(len(xs) // (am - 1) + 2)]); rr = np.repeat(r, am - 1)[:len(xs)]
        if k > 0: ys.append(y - 0.001); zs.append(onda - cai - 0.0 + rr)
        if k < n: ys.append(y); zs.append(onda - cai + 0.035 + rr)
    grade(f, "telha", xs, ys, zs, c)
    # a ponta das telhas do beiral
    if perto:
        V, Q = [], []
        for i, x in enumerate(xs): z = onda[i] - cai[i] + 0.035; V += [(x, -L, z - 0.07), (x, -L, z)]
        for i in range(len(xs) - 1): Q.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        M.add("telha", f.p(V), Q, [(0, 0)] * len(V), tom(c, 0.7))


def agua_zinco(f, W, L, sag, perto, c):
    """uma agua de chapas de zinco onduladas de verdade, sobrepostas, cada uma com a sua ferrugem e um pouco torta.
    8 cm acima das tabuas: com menos, a madeira do forro atravessava as ondas onde o telhado cede"""
    x = -0.05
    while x < W:
        w = min(U(0.7, 0.95) * (2.2 if LONGE else 1), W - x + 0.08); mat = R.choice(["zinco", "zinco", "zinco2", "zinco2", "zinco3"]); y1 = 0.02
        while y1 > -L + 0.05:
            l = min(U(1.5, 2.3) * (2 if LONGE else 1), L + y1 + U(0.0, 0.12)); n = 1 if LONGE else max(4, int(w / 0.08) * (4 if perto else 2))
            xs = np.linspace(0, w, n + 1); xm = (x + w / 2) / W
            o = 0.014 * np.sin(2 * math.pi * xs / 0.08) if perto else 0.0 * xs
            g = f.t(x, y1, 0.08 + U(0.0, 0.03) - sag * math.sin(math.pi * min(1, max(0, xm)))).rz(U(-0.02, 0.02)).rx(U(-0.008, 0.012))
            k = U(0.55, 1.0); grade(g, mat, xs, [-l, 0], [o, o], tom(c, k)); y1 -= l - 0.12
        x += w - 0.06
    for _ in range(int(W * L / 5)):  # pedras que seguram as chapas
        if perto and R.random() < 0.55: a, b = U(0.2, W - 0.2), U(-L + 0.3, -0.3); s = U(0.08, 0.15); cilindro(f, "pedra2", a, b, 0.06, s, s * 1.1, s * 0.7, tom(B, U(0.4, 0.7)), 6)


def telhado(f, W, L, incl, tipo, perto, sag, c, forro=True):
    """uma agua inclinada: a parte alta em y = 0 e o beiral em y = -L (medidos na horizontal)"""
    g = f.rx(math.atan(incl)); l = L * math.sqrt(1 + incl * incl)
    (agua_telha if tipo == "telha" else agua_zinco)(g, W, l, sag, perto, c)
    if forro:
        quad(g, "tabua2", [(0, 0, -0.06 - sag), (W, 0, -0.06 - sag), (W, -l, -0.05), (0, -l, -0.05)][::-1], c=tom(B, 0.35))
        if perto:
            x = 0.05
            while x < W: caixa(g, "viga", x, x + 0.05, -l + 0.03, min(0, -l + 1.3), -0.13, -0.055, tom(B, 0.5), "fdeb"); x += U(0.4, 0.47)
            caixa(g, "viga", -0.02, W + 0.02, -l - 0.01, -l + 0.03, -0.12, 0.0, tom(B, 0.6))
            for x in (0.0, W - 0.04): caixa(g, "viga", x, x + 0.04, -l, 0, -0.16, 0.02, tom(B, 0.55))  # tabeira


def cumeeira(f, W, z, sag, tipo, c):
    if LONGE: return caixa(f, "telha" if tipo == "telha" else "zinco3", 0, W, -0.13, 0.13, z - sag, z + 0.16, tom(c, 0.9) if tipo == "telha" else (0.5, 0.42, 0.37), "fdte")
    for i in range(6):
        a, b = W * i / 6, W * (i + 1) / 6; za, zb = (z - sag * math.sin(math.pi * k / 6) for k in (i, i + 1)); m = math.atan2(zb - za, b - a); g = f.t(a, 0, za).ry(-m); w = b - a + 0.01
        if tipo == "telha":
            caixa(g, "telha", 0, w, -0.13, 0.13, 0.0, 0.1, tom(c, 0.8)); caixa(g, "telha", 0, w, -0.1, 0.1, 0.1, 0.18, c); tubo("telha", [g.p((0, 0, 0.2)), g.p((w, 0, 0.2))], 0.085, tom(c, 0.9), 6)
        else: caixa(g, "zinco3", 0, w, -0.16, 0.16, 0.0, 0.05, (0.5, 0.42, 0.37))
    if tipo == "telha":
        for x in (-0.05, W): caixa(f, "telha", x, x + 0.06, -0.19, 0.19, z - 0.1, z + 0.34, tom(c, 0.8))


# ---------------------------------------------------------------- os vaos: portas, janelas, trelicas, tapumes
def vidro(f, x0, x1, z0, z1, y, aceso):
    if aceso == "claro":  # a vitrine da cafeteria: vidro de verdade, da para ver la dentro (gasta o mesmo sorteio da janela acesa)
        U(0, 1), U(0, 1), U(0, 1), U(0, 1); M.add("vitrine", f.p([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]), [(0, 1, 2, 3)], [(0, 0)] * 4, (0.5, 0.5, 0.5)); return
    if aceso:
        k = U(0.45, 0.9); V = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]; M.add("luz", f.p(V), [(0, 1, 2, 3)], [(0, 0)] * 4, [tom(B, k * q) for q in (U(0.25, 0.5), U(0.25, 0.5), 1, U(0.8, 1))])
    else:
        r = R.random(); c = (0.03, 0.035, 0.036) if r < 0.35 else tom((0.2, 0.225, 0.22), U(0.5, 1.1)); k = U(0.35, 0.7); V = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
        M.add("vidro", f.p(V), [(0, 1, 2, 3)], [(0, 0)] * 4, [tom(c, k), tom(c, k), c, c])


def vao(f, x0, x1, z0, z1, tipo, aceso, cor):
    e = 0.055; m = tom(cor, U(0.55, 0.85))
    def moldura(y0=-0.09):
        for a in ((x0, x0 + e, z0, z1), (x1 - e, x1, z0, z1), (x0 - 0.03, x1 + 0.03, z1 - e, z1 + 0.02), (x0 - 0.05, x1 + 0.05, z0 - 0.03, z0 + e)): caixa(f, "viga", a[0], a[1], y0, 0.02, a[2], a[3], m)
    if tipo == "trelica":   # koshi: ripas finas em pe
        vidro(f, x0, x1, z0, z1, -0.015, aceso); moldura(-0.1); x = x0 + e + 0.03; p = R.choice([0.075, 0.09, 0.11])
        while x < x1 - e: caixa(f, "viga", x, x + 0.028, -0.085, -0.045, z0 + e, z1 - e, m, "fdc"); x += p
        for z in (z0 + (z1 - z0) * k for k in (0.33, 0.68)): caixa(f, "viga", x0, x1, -0.05, -0.03, z, z + 0.035, m, "fec")
    elif tipo in ("janela", "porta"):
        n = max(2, round((x1 - x0) / (0.75 if tipo == "janela" else 0.8))); w = (x1 - x0) / n; moldura()
        for i in range(n):
            a, b = x0 + i * w, x0 + (i + 1) * w; y = -0.03 - 0.03 * (i % 2); fresta = 0.0
            if tipo == "porta" and i == n - 1 and R.random() < 0.3: fresta = U(0.1, 0.35)
            a -= fresta; b -= fresta; zb = z0 + (0.0 if tipo == "janela" else (z1 - z0) * U(0.28, 0.45))
            if zb > z0: painel(f, "tabua2", a, b, z0, zb, y, tom(m, 0.9), False)
            vidro(f, a, b, zb, z1, y, aceso)
            for q in ((a, a + 0.035, z0, z1), (b - 0.035, b, z0, z1), (a, b, zb, zb + 0.04)): caixa(f, "viga", q[0], q[1], y - 0.025, y, q[2], q[3], m, "fdec")
            nz = R.choice([2, 3, 4]); nx = R.choice([1, 2, 2])
            for k in range(1, nz): z = zb + (z1 - zb) * k / nz; caixa(f, "viga", a, b, y - 0.015, y, z, z + 0.016, m, "fe")
            for k in range(1, nx): x = a + (b - a) * k / nx; caixa(f, "viga", x, x + 0.016, y - 0.015, y, zb, z1, m, "fd")
        if tipo == "janela" and R.random() < 0.45:  # guarda-corpo de madeira
            caixa(f, "viga", x0 - 0.05, x1 + 0.05, -0.36, -0.31, z0 + 0.38, z0 + 0.43, m); caixa(f, "viga", x0 - 0.05, x1 + 0.05, -0.36, 0, z0 - 0.07, z0 - 0.02, m); x = x0 - 0.03
            while x < x1 + 0.04: caixa(f, "viga", x, x + 0.03, -0.35, -0.32, z0 - 0.02, z0 + 0.38, m, "fdt"); x += U(0.13, 0.15)
        elif tipo == "janela" and R.random() < 0.5:  # caixa das folhas de fechar (tobukuro)
            s = U(0.5, 0.75); painel(f, "tabua2", x1 + 0.02, x1 + s, z0 - 0.04, z1 + 0.06, -0.15, tom(cor, 0.7), False); caixa(f, "tabua2", x1 + 0.02, x1 + s, -0.148, 0, z0 - 0.04, z1 + 0.06, tom(cor, 0.55))
    elif tipo == "tapume":  # janela tapada com tabuas tortas
        vidro(f, x0, x1, z0, z1, -0.01, False); moldura(-0.05); z = z0 + 0.06
        while z < z1 - 0.1:
            h = U(0.12, 0.2); g = f.t((x0 + x1) / 2, 0, z + h / 2).ry(U(-0.09, 0.09)); w = (x1 - x0) / 2 + U(0.0, 0.12)
            if R.random() < 0.85: caixa(g, R.choice(["tabua", "viga", "tabua2"]), -w, w, -0.085, -0.055, -h / 2, h / 2, tom(B, U(0.5, 1.0)))
            z += h + U(0.01, 0.09)
    elif tipo == "persiana":  # folhas de madeira fechadas (amado)
        caixa(f, "ripa2", x0, x1, -0.08, 0, z0, z1, tom(cor, 0.8)); moldura(-0.11); xm = x0 + (x1 - x0) * U(0.4, 0.6); caixa(f, "viga", xm - 0.02, xm + 0.02, -0.1, -0.08, z0, z1, m)


def paredes_de(f, W, z0, z1, mats, cor, frente, perto, terreo, aceso):
    """uma parede inteira: o pano de baixo, o remendo de cima, os postes tortos e os vaos, tudo em larguras desiguais"""
    H = z1 - z0; mA, mB = mats; corte = z0 + H * U(0.34, 0.52)
    if R.random() < 0.7: painel(f, mA, 0, W, z0, corte, 0.0, cor); painel(f, mB, 0, W, corte, z1, 0.0, tom(cor, U(0.85, 1.1)), False); caixa(f, "viga", 0, W, -0.035, 0.0, corte - 0.03, corte + 0.04, tom(cor, 0.6), "fec")
    else: painel(f, mA, 0, W, z0, z1, 0.0, cor)
    if not perto:
        guarda = R.getstate()
        x = U(0.2, 1.1)
        while x < W - 0.7:
            p = R.random(); w = U(0.45, 0.7) if p < 0.25 else U(0.8, 1.7); w = min(w, W - x - 0.15); h = H * (U(0.16, 0.26) if p < 0.25 else U(0.3, 0.5)); a = z1 - h - H * U(0.1, 0.22); ac = aceso and R.random() < 0.07
            if p < 0.66:
                painel(f, "luz" if ac else "vidro", x, x + w, a, a + h, -0.02, tom(B, U(0.4, 0.9)) if ac else tom((0.12, 0.135, 0.13), U(0.25, 1.3)), False); m = tom(cor, U(0.45, 0.8))
                if LONGE: painel(f, "viga", x - 0.06, x + w + 0.06, a - 0.06, a + h + 0.06, -0.01, m, False)
                else:
                    for q in ((x - 0.05, x, a, a + h), (x + w, x + w + 0.05, a, a + h), (x - 0.05, x + w + 0.05, a + h, a + h + 0.05), (x - 0.05, x + w + 0.05, a - 0.05, a)): caixa(f, "viga", q[0], q[1], -0.07, 0, q[2], q[3], m, "fdec")
                k = R.choice([1, 2, 3, 3, 7]) if w > 0.7 else 1
                for i in range(1, k): xx = x + w * i / k; caixa(f, "viga", xx - 0.015, xx + 0.015, -0.05, 0, a, a + h, m, "f" if LONGE else "fdc")
                if R.random() < 0.5: zz = a + h * U(0.35, 0.6); caixa(f, "viga", x, x + w, -0.045, 0, zz, zz + 0.03, m, "f")
            elif p < 0.84: caixa(f, R.choice(["tabua", "ripa2", "tabua2"]), x, x + w, -0.07, 0, a - 0.1, a + h, tom(cor, U(0.6, 0.95)), "fdec")  # fechada
            x += w + U(0.35, 2.4)
        R.setstate(guarda); x = U(0.3, 0.9)  # gasta o sorteio como na versao aprovada, para o beco nunca mudar
        while x < W - 1.0: w = U(0.7, 1.3); aceso and R.random(); [R.random() for _ in range(13)]; x += w + U(0.5, 1.8)
        return
    xs = [0.0]
    while xs[-1] < W - 1.0: xs.append(xs[-1] + U(0.7, 2.0))
    xs[-1] = W
    if len(xs) > 2 and W - xs[-2] < 0.6: xs.pop(-2)
    for x in xs:
        g = f.t(min(max(x, 0.055), W - 0.055), 0, 0).ry(U(-0.012, 0.012)); caixa(g, "viga", -0.055, 0.055, -0.05, 0.03, z0, z1, tom(cor, U(0.45, 0.75)), "fdt")
    caixa(f, "viga", 0, W, -0.045, 0, z1 - 0.14, z1, tom(cor, 0.55)); caixa(f, "viga", 0, W, -0.06, 0, z0, z0 + 0.1, tom(cor, 0.45))
    porta = R.randrange(len(xs) - 1) if terreo and frente else -1
    for i in range(len(xs) - 1):
        a, b = xs[i] + 0.1, xs[i + 1] - 0.1; w = b - a; ac = aceso is not False and R.random() < (1.0 if aceso == 2 else 0.1)
        if w < 0.45: continue
        if i == porta: vao(f, a, b, z0 + 0.1, z0 + U(1.9, 2.05), "porta", ac, cor); continue
        p = R.random()
        if frente:
            if p < 0.30: vao(f, a, b, z0 + (U(0.3, 0.8) if terreo else U(0.35, 0.8)), z1 - U(0.25, 0.5), "trelica", ac, cor)
            elif p < 0.56: vao(f, a, b, z0 + U(0.6, 0.9), z1 - U(0.25, 0.6), "janela", ac, cor)
            elif p < 0.68: vao(f, a, b, z0 + U(0.5, 0.9), z1 - U(0.3, 0.6), "tapume", False, cor)
            elif p < 0.80: vao(f, a, b, z0 + U(0.3, 0.7), z1 - U(0.25, 0.5), "persiana", False, cor)
            elif p < 0.92:  # remendo de zinco pregado por cima
                n = max(6, int(w / 0.08) * 4); xx = np.linspace(a, b, n); zz = [z0 + U(0, 0.5), z1 - U(0.1, 0.8)]
                X, Z = np.meshgrid(xx, zz); Y = -0.03 + 0.012 * np.sin(2 * math.pi * X / 0.08); V = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1); mt = R.choice(["zinco", "zinco2", "zinco3"])
                M.add(mt, f.p(V), [(k, k + 1, k + n + 1, k + n) for k in range(n - 1)], np.stack([X.ravel() / 1.6, Z.ravel() / 1.6], 1), tom(B, U(0.5, 0.9)))
        elif p < 0.35: vao(f, a, min(b, a + 1.1), z0 + H * 0.4, z0 + H * 0.78, R.choice(["janela", "tapume", "trelica"]), ac, cor)


def volume(f, W, D, z0, pes, mats, cor, perto, tipo, forma, incl, terreo=True, aceso=True, beiral=0.6, cT=B):
    """um volume da casa: as paredes de cada andar e o telhado. pes = altura de cada andar. Devolve a altura do topo"""
    z = z0
    for i, h in enumerate(pes):
        lados = [(f.t(0, 0, 0), W, True), (f.t(W, 0, 0).rz(math.pi / 2), D, False), (f.t(W, D, 0).rz(math.pi), W, False), (f.t(0, D, 0).rz(-math.pi / 2), D, False)]
        for k, (g, w, fr) in enumerate(lados): paredes_de(g, w, z, z + h, mats[min(i, len(mats) - 1)], cor, fr, perto and k != 2, terreo and i == 0, aceso)
        z += h
        if i < len(pes) - 1 and R.random() < 0.8:  # o telhadinho entre os andares, mais baixo de um lado
            a = U(-0.1, W * 0.25); b = W - U(-0.1, W * 0.25); q = R.choice(["zinco", "zinco", "telha"]); telhado(f.t(a, 0.0, z - U(0.0, 0.18)).ry(U(-0.025, 0.025)), b - a, U(0.55, 0.95), U(0.3, 0.5), q, perto, 0.02, cT if q == "telha" else B)
    sag = U(0.03, 0.12); bo = U(0.2, 0.5)
    if forma == "frente":      # duas aguas, cumeeira paralela ao beco, fora do centro
        k = U(0.38, 0.62); d1, d2 = D * k, D * (1 - k); zr = z + incl * d1; i2 = (zr - z) / d2; g = f.t(-bo, d1, zr)
        telhado(g, W + 2 * bo, d1 + beiral, incl, tipo, perto, sag, cT); telhado(f.t(W + bo, d1, zr).rz(math.pi), W + 2 * bo, d2 + 0.4, i2, tipo, False, sag, cT); cumeeira(g, W + 2 * bo, 0.02, sag, tipo, cT)
        for x, s in ((0.0, 1), (W, -1)):
            p = [(x, 0, z), (x, D, z), (x, d1, zr - 0.03), (x, d1 - 0.01, zr - 0.03)]; quad(f, mats[-1][1], p[::-1] if s > 0 else p, [(0, 0), (D / 2, 0), (d1 / 2, (zr - z) / 2), (d1 / 2, (zr - z) / 2)], tom(cor, 0.8))
        return zr
    if forma == "lado":        # a empena virada para o beco
        k = U(0.36, 0.64); w1, w2 = W * k, W * (1 - k); zr = z + incl * min(w1, w2) * 1.1; L = D + beiral + 0.3
        telhado(f.t(w1, D + 0.3, zr).rz(-math.pi / 2), L, w1 + bo, (zr - z) / w1, tipo, perto, sag, cT); telhado(f.t(w1, -beiral, zr).rz(math.pi / 2), L, w2 + bo, (zr - z) / w2, tipo, perto, sag, cT); cumeeira(f.t(w1, -beiral, zr).rz(math.pi / 2), L, 0.02, sag, tipo, cT)
        p = [(0, 0, z), (W, 0, z), (w1 + 0.01, 0, zr - 0.04), (w1, 0, zr - 0.04)]; uv = [(0, 0), (W / 2, 0), (w1 / 2, (zr - z) / 2), (w1 / 2, (zr - z) / 2)]
        quad(f, mats[-1][1], p, uv, tom(cor, 0.85)); quad(f.t(W, D, 0).rz(math.pi), mats[-1][1], [(0, 0, z), (W, 0, z), (w2 + 0.01, 0, zr - 0.04), (w2, 0, zr - 0.04)], uv, tom(cor, 0.7))
        return zr
    zr = z + incl * D          # uma agua so, caindo para o beco
    telhado(f.t(-bo, D + 0.1, zr + incl * 0.1), W + 2 * bo, D + 0.1 + beiral, incl, tipo, perto, sag, cT)
    for x, s in ((0.0, 1), (W, -1)): p = [(x, 0, z), (x, D, z), (x, D, zr - 0.05), (x, 0, z + 0.01)]; quad(f, mats[-1][1], p[::-1] if s > 0 else p, [(0, 0), (D / 2, 0), (D / 2, (zr - z) / 2), (0, 0)], tom(cor, 0.8))
    painel(f.t(W, D, 0).rz(math.pi), mats[-1][1], 0, W, z, zr - 0.05, 0, tom(cor, 0.7), False)
    return zr


MADEIRAS = ["ripa", "ripa2", "tabua", "tabua2", "queimada", "ripa2", "tabua2"]
ALTOS = ["reboco", "reboco2", "ripa", "tabua", "zinco2", "ripa2", "queimada", "reboco"]


def pele(): return (R.choice(MADEIRAS), R.choice(ALTOS))
def cor_casa(): k = U(0.7, 1.25); q = U(0, 1); return (k * (0.84 + 0.12 * q), k * 0.97, k * (1.04 - 0.1 * q))
def cor_telha(): k = U(0.04, 0.1); return (k, k * U(1.0, 1.08), k * U(1.0, 1.2))


def casa(f, W, D, perto=True, aceso=True, andares=None, zbase=0.0):
    """uma casa: o volume principal e os puxados que foram crescendo em volta e por cima dele"""
    f = f.torto(U(-0.022, 0.022), U(-0.02, 0.012)); cor = cor_casa(); cT = cor_telha(); n = andares or R.choice([1, 2, 2, 2]); fund = U(0.15, 0.45)
    caixa(f, R.choice(["pedra", "pedra2"]), -0.02, W + 0.02, -0.03, D, zbase - 0.6, zbase + fund, tom(B, 0.6))
    z0 = zbase + fund; pes = [U(2.1, 2.5)] + [U(1.9, 2.4) for _ in range(n - 1)]; puxado = R.random() < 0.6 and W > 3.6
    w1 = W - (U(1.2, W * 0.45) if puxado else 0); esq = R.random() < 0.5; x1 = (W - w1) if esq else 0
    balanco = U(0.15, 0.5) if n > 1 and R.random() < 0.55 else 0
    forma = R.choice(["frente", "frente", "lado", "lado", "agua"]); tipo = R.choice(["telha", "telha", "zinco"])
    if balanco:   # o andar de cima avanca sobre o beco, apoiado em maos-francesas
        volume(f.t(x1), w1, D, z0, pes[:1], [pele()], cor, perto, "zinco", "agua", 0.02, True, aceso, 0.0, cT); g = f.t(x1 + U(-0.15, 0.1), -balanco, 0).rz(U(-0.02, 0.02))
        zt = volume(g, w1 + U(-0.1, 0.25), D, z0 + pes[0], pes[1:], [pele()], cor_casa(), perto, tipo, forma, U(0.38, 0.6), False, aceso, U(0.45, 0.75), cT); x = 0.1
        while x < w1: caixa(f.t(x1), "viga", x, x + 0.09, -balanco, 0.0, z0 + pes[0] - 0.14, z0 + pes[0], tom(cor, 0.5)); x += U(0.6, 0.9)
        quad(g, "tabua2", [(0, 0, z0 + pes[0]), (0, balanco + 0.1, z0 + pes[0]), (w1, balanco + 0.1, z0 + pes[0]), (w1, 0, z0 + pes[0])], c=tom(B, 0.3))
    else: zt = volume(f.t(x1), w1, D, z0, pes, [pele() for _ in pes], cor, perto, tipo, forma, U(0.38, 0.6), True, aceso, U(0.45, 0.75), cT)
    if puxado:
        w2 = W - w1; x2 = 0 if esq else w1; r = U(-0.35, 0.5); m = R.choice([1, 1, 2]) if n > 1 else 1
        volume(f.t(x2 + U(0, 0.05), r, 0).rz(U(-0.04, 0.04)), w2, D * U(0.5, 0.9), z0 - U(0, 0.1), [U(1.9, 2.3) for _ in range(m)], [pele() for _ in range(m)], cor_casa(), perto, "zinco", R.choice(["agua", "agua", "lado"]), U(0.15, 0.35), True, aceso, U(0.35, 0.6), cT)
    if perto and n > 1 and R.random() < 0.3 and W > 3.5:  # um quartinho no alto, construido depois
        w = U(1.6, 2.4); volume(f.t(U(0, W - w), D * 0.35, 0).rz(U(-0.06, 0.06)), w, U(1.8, 2.6), zt - 0.9, [U(1.7, 2.0)], [pele()], cor_casa(), perto, "zinco", R.choice(["agua", "lado"]), U(0.2, 0.35), False, aceso, 0.35, cT)
    if perto: miudezas(f, W, z0, pes)
    return z0 + sum(pes)


def miudezas(f, W, z0, pes):
    """cano de descida, medidor de luz, balde, lenha, vasos, engradado, mato e lirio-aranha no pe da parede"""
    if R.random() < 0.8: x = R.choice([0.12, W - 0.12]); z = z0 + sum(pes) - 0.1; tubo("ferro", [f.p((x, -0.1, z - 0.3)), f.p((x + 0.02, -0.11, z * 0.5)), f.p((x, -0.12, 0.05))], 0.035, tom((0.16, 0.1, 0.07), U(0.6, 1.4)), 7)
    if R.random() < 0.6: x = U(0.4, W - 0.4); caixa(f, "ferro", x, x + 0.2, -0.17, -0.04, 1.75, 2.05, (0.12, 0.12, 0.11)); tubo("fio", [f.p((x + 0.1, -0.08, 2.05)), f.p((x + 0.12, -0.07, z0 + sum(pes)))], 0.012, (0.02,) * 3, 4)
    for _ in range(R.choice([1, 2, 3, 3])):
        x = U(0.2, W - 0.7); q = R.random(); y = -U(0.22, 0.36)
        if q < 0.25: cilindro(f, "viga", x, y, 0, U(0.3, 0.6), 0.17, 0.2, tom(B, U(0.6, 1.1)), 12)                       # barril, balde
        elif q < 0.5: caixa(f.t(x, y, 0).rz(U(-0.3, 0.3)), "tabua", 0, U(0.35, 0.6), -0.15, 0.15, 0, U(0.22, 0.4), tom(B, U(0.5, 0.9)))  # engradado
        elif q < 0.8: cilindro(f, "ferro", x, y, 0, 0.2, 0.09, 0.13, (0.2 * U(0.5, 1), 0.09, 0.05), 9); mato(f.t(x, y, 0.18), 10, 0.28, 0.1)
        else:
            for _ in range(14): a, b = U(0, 0.8), U(0, 0.5); caixa(f.t(x + a, -0.2 + U(-0.1, 0.06), b).rz(U(-0.1, 0.1)), "viga", 0, 0.07, -0.18, 0.18, 0, 0.07, tom(B, U(0.5, 1.2)))  # lenha
    for _ in range(int(W * 3.2)):
        if R.random() < 0.75: mato(f.t(U(0, W), -U(0.03, 0.2), 0.0), R.randrange(7, 15), U(0.12, 0.42), 0.1)
    if R.random() < 0.5: x = U(0.5, W - 0.6); [lirio(f.t(x + U(-0.5, 0.5), -U(0.06, 0.36), 0)) for _ in range(R.randrange(6, 15))]


def mato(f, n, h, r):
    V, Q = [], []
    for _ in range(n):
        a = U(0, 6.28); x, y = U(-r, r), U(-r, r); d = U(0.25, 0.8) * h; w = U(0.006, 0.013); c, s = math.cos(a), math.sin(a); hh = h * U(0.5, 1); k = len(V)
        V += [(x - s * w, y + c * w, 0), (x + s * w, y - c * w, 0), (x + c * d * .4 + s * w, y + s * d * .4 - c * w, hh * .7), (x + c * d * .4 - s * w, y + s * d * .4 + c * w, hh * .7), (x + c * d, y + s * d, hh), (x + c * d, y + s * d, hh)]
        Q += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4, k + 5)]
    g = U(0.5, 1.1); M.add("folha", f.p(V), Q, [(0, 0)] * len(V), (0.09 * g, 0.12 * g, 0.04 * g))


def lirio(f):
    """lirio-aranha vermelho (higanbana): a haste nua, as petalas finas viradas para tras e os estames compridos"""
    h = U(0.3, 0.52); dx, dy = U(-0.06, 0.06), U(-0.06, 0.06); tubo("folha", [f.p((0, 0, 0)), f.p((dx * .4, dy * .4, h * .6)), f.p((dx, dy, h))], 0.005, (0.08, 0.12, 0.03), 4); V, Q = [], []
    for k in range(16):
        a = k * 2.4 + U(-0.2, 0.2); c, s = math.cos(a), math.sin(a); est = k >= 10; w = 0.0016 if est else 0.007; r = U(0.1, 0.13) if est else U(0.06, 0.08)
        pr = [(0.0, 0.0), (r * .55, 0.035), (r, 0.07 if est else 0.02), (r * (1.1 if est else .9), 0.11 if est else -0.015)]; i0 = len(V)
        for q, z in pr: V += [(dx + c * q - s * w, dy + s * q + c * w, h + z), (dx + c * q + s * w, dy + s * q - c * w, h + z)]
        Q += [(i0 + 2 * i, i0 + 2 * i + 1, i0 + 2 * i + 3, i0 + 2 * i + 2) for i in range(3)]
    M.add("flor", f.p(V), Q, [(0, 0)] * len(V), (U(0.45, 0.7), 0.012, 0.016))


# ---------------------------------------------------------------- o beco
Y0, Y1 = -34.0, 58.0     # do comeco (z = 34 no site) ate a praca do grande torii (z = -58)
def suave(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def cx(y):
    k = suave(-30, -14, y) * (1 - suave(40, 57, y)); return k * (2.7 * math.sin((y + 12) * 0.145) + 0.9 * math.sin((y + 3) * 0.31))
def meia(y):  # meia largura: respira entre 1,15 m e 2 m, e abre na praca
    return 1.45 + 0.32 * math.sin(y * 0.37 + 1) + 0.2 * math.sin(y * 0.9) + 2.6 * suave(47, 58, y) + 0.5 * (1 - suave(-34, -24, y))
def tang(y): return math.atan((cx(y + 0.5) - cx(y - 0.5)))


def frame_lado(y, lado, rec=0.0):
    """o pe da fachada: lado -1 (esquerda de quem anda) ou +1; x da parede ao longo do beco, y para dentro da casa"""
    a = tang(y); n = (math.cos(a), -math.sin(a)); d = (meia(y) + rec) * lado; px, py = cx(y) + n[0] * d, y + n[1] * d
    return F().t(px, py, 0).rz((math.pi / 2 - a) if lado < 0 else (-math.pi / 2 - a))


ocup = []
CAFE = None
for lado in (-1, 1):
    y = Y0 if lado < 0 else Y0 + 1.5
    while y < Y1 - 1:
        W = U(3.0, 6.2); D = U(4.2, 6.0); W = min(W, Y1 - y + 1); ym = y + W / 2; rec = U(-0.12, 0.3)
        ini = (y if lado < 0 else y + W); cafe = lado < 0 and CAFE is None and y > 11
        # a parede segue a corda entre as duas pontas da casa, com um desvio de angulo
        fa = frame_lado(ini, lado, rec); alvo = frame_lado(ini + (W if lado < 0 else -W), lado, rec); d = alvo.m[:2, 3] - fa.m[:2, 3]; ang = math.atan2(d[1], d[0]) + U(-0.045, 0.045)
        g = F().t(fa.m[0, 3], fa.m[1, 3], 0).rz(ang); W2 = float(np.hypot(*d)) + 0.05
        if cafe: CAFE = (g, W2, D, y)
        else: casa(g, W2, D, True, True)
        ocup.append((lado, y, W, g)); y += W
        if R.random() < 0.3:  # uma fresta entre as casas, com degraus que sobem para o escuro
            v = U(0.7, 1.15); q = frame_lado(y + v / 2, lado, 0.4)
            for k in range(14): caixa(q, "pedra2", -v / 2 - 0.1, v / 2 + 0.1, k * 0.33, k * 0.33 + 0.4, -0.3, 0.1 + k * 0.17, tom(B, U(0.35, 0.55)), "fec")
            y += v

PLACA = []
# ---- a cafeteria: a unica casa com a luz toda acesa. Entrada recuada, vitrine, toldo, placa e cortina
def casca(f, W, D):
    """o predio atras da fachada: paredes dos lados e do fundo, piso e laje, para a cafeteria ter corpo visto de qualquer lugar"""
    guarda = R.getstate(); L = 6.5; zt = 2.72; cor = (0.62, 0.55, 0.48)
    for g, w in ((f.t(W, 0, 0).rz(math.pi / 2), L), (f.t(W, L, 0).rz(math.pi), W), (f.t(0, L, 0).rz(-math.pi / 2), L)):
        painel(g, "queimada", 0, w, 0.16, zt, 0, B)
        for x in np.arange(0.06, w, 1.58): caixa(g, "viga", x - 0.055, x + 0.055, -0.05, 0.03, 0.1, zt, tom(cor, U(0.45, 0.65)), "fdt")
        caixa(g, "viga", 0, w, -0.05, 0, zt - 0.14, zt, tom(cor, 0.5)); caixa(g, "viga", 0, w, -0.045, 0, 1.15, 1.23, tom(cor, 0.5), "fec"); caixa(g, "pedra2", -0.03, w + 0.03, -0.07, 0.02, -0.5, 0.17, tom(B, 0.55), "fdte")
    for z, k in ((0.17, 0.15), (zt, 0.3), (zt + 0.06, 0.3)): quad(f, "tabua2", [(-0.12, -0.34, z), (W + 0.05, -0.34, z), (W + 0.05, L, z), (-0.12, L, z)] if z > 1 else [(0, 0, z), (W, 0, z), (W, L, z), (0, L, z)], c=tom(B, k))
    telhado(f.t(-0.2, D - 0.5, 3.35).rz(0), W + 0.4, 0.02, 0.1, "zinco", False, 0.0, B); telhado(f.t(W + 0.2, D - 0.6, 3.3).rz(math.pi), W + 0.4, L - D + 1.1, 0.3, "zinco", True, 0.03, B)
    R.setstate(guarda)


def cafeteria(f, W, D):
    global M
    cor = (0.62, 0.55, 0.48); cT = (0.05, 0.053, 0.06); f = f.torto(0.008, -0.006)
    caixa(f, "pedra2", -0.02, W + 0.02, -0.06, D, -0.5, 0.16, tom(B, 0.6)); h = 2.55; xp = W * 0.60
    U(0, 1), U(0, 1); depois = R.getstate()
    for a, b, c, d in ((0, 0.3, 0.16, 0.16 + h), (xp - 0.3, xp + 0.05, 0.16, 0.16 + h), (W - 0.2, W, 0.16, 0.16 + h), (0.3, xp - 0.3, 0.16, 0.75), (0.3, xp - 0.3, 2.25, 0.16 + h), (xp + 0.05, W - 0.2, 2.2, 0.16 + h)): painel(f, "queimada", a, b, c, d, 0, B, d - c > 2)
    R.setstate(depois)
    # o vidro, a porta e a cortina sao de blender/cafeteria (mexem-se, e da para ver e andar la dentro). Aqui o sorteio e a luz
    # que eles jogam no beco continuam os da versao aprovada: a peca antiga vai para uma malha que ninguem usa
    valendo, volta = M, R.getstate(); M = Malha(); vao(f, 0.3, xp - 0.3, 0.75, 2.25, "janela", True, cor); M = valendo; segue = R.getstate()
    R.setstate(volta); vao(f, 0.3, xp - 0.3, 0.75, 2.25, "janela", "claro", cor); assert R.getstate() == segue, "a vitrine mudou o sorteio"
    M = Malha(); vao(f, xp + 0.05, W - 0.2, 0.2, 2.2, "porta", True, cor); M = valendo; casca(f, W, D)
    for x in (0.05, xp - 0.12, W - 0.08): caixa(f, "viga", x - 0.07, x + 0.07, -0.1, 0.03, 0.16, 0.16 + h, tom(cor, 0.6))
    caixa(f, "viga", 0, W, -0.1, 0, 2.38, 2.62, tom(cor, 0.5)); caixa(f, "tabua", 0.35, xp - 0.35, -0.42, -0.05, 0.62, 0.68, tom(cor, 0.9))
    for x in np.arange(0.5, xp - 0.5, 0.33): cilindro(f, "ferro", x, -0.25, 0.68, 0.8, 0.045, 0.06, (0.5, 0.47, 0.4), 10)  # vasinhos na vitrine
    guarda = R.getstate(); caixa(f, "tabua", xp * 0.5 - 0.48, xp * 0.5 + 0.42, -0.165, -0.1, 2.28, 2.7, (0.42, 0.34, 0.27))
    tubo("ferro", [f.p((xp * 0.5, -0.1, 2.95)), f.p((xp * 0.5, -0.5, 3.0)), f.p((xp * 0.5, -0.58, 2.9))], 0.015, (0.05,) * 3, 5); cilindro(f, "ferro", xp * 0.5, -0.58, 2.78, 2.9, 0.15, 0.04, (0.08, 0.13, 0.1), 12); cilindro(f, "luz", xp * 0.5, -0.58, 2.73, 2.79, 0.03, 0.045, (2.2, 2.0, 1.6), 8); R.setstate(guarda)
    telhado(f.t(-0.15, 0, 3.02).ry(0.02), W + 0.2, 1.05, 0.38, "telha", True, 0.03, cT)
    valendo = M; M = Malha(); n = 4; w = (W - xp - 0.3) / n  # a cortina da porta (noren), em quatro folhas
    for k in range(n): a = xp + 0.1 + k * w; xs = np.linspace(a + 0.01, a + w - 0.01, 5); zs = [1.62 + U(-0.02, 0.02), 2.2]; X, Z = np.meshgrid(xs, zs); Yy = -0.14 - 0.02 * np.sin(X * 14 + k) * (2.2 - Z) * 2; M.add("pano", f.p(np.stack([X.ravel(), Yy.ravel(), Z.ravel()], 1)), [(i, i + 1, i + 6, i + 5) for i in range(4)], [(0, 0)] * 10, (0.07, 0.13, 0.32))
    M = valendo
    zt = volume(f.t(-0.1, -0.3, 0).rz(0.015), W * 0.72, D, 2.72, [2.2], [("ripa2", "reboco")], (0.85, 0.82, 0.76), True, "telha", "lado", 0.52, False, True, 0.6, cT)
    volume(f.t(W * 0.7, 0.35, 0).rz(-0.03), W * 0.32, D * 0.8, 2.72, [1.85], [("tabua2", "zinco2")], (0.7, 0.68, 0.62), True, "zinco", "agua", 0.22, False, True, 0.5, cT)
    PLACA.append((f, W, xp))
    miudezas(f, W * 0.5, 0.16, [2.5, 2.2])
    # o cavalete com o cardapio, na calcada
    for s, a in ((-1, 0.18), (1, -0.18)): caixa(f.t(xp - 0.45, -0.5 + s * 0.12, 0).rx(a), "viga", -0.22, 0.22, -0.012, 0.012, 0, 0.8, tom(cor, 0.5))
cafeteria(*CAFE[:3])
{"placa": [caixa(f.t(W + 0.02, -0.34, 0).rz(-math.pi / 2), "queimada", 0.08, 0.52, -0.03, 0.03, 3.1, 4.42, tom(B, 1.4)) for f, W, _ in PLACA]}

# ---- os comodos que passam por cima do beco
for y in (-17.5, 27.0, 41.5):
    a = tang(y); w = 2 * meia(y) + 1.6; g = F().t(cx(y), y, 0).rz(-a).t(-w / 2, -1.4, 0).torto(U(-0.02, 0.02), 0); z = U(2.75, 3.0); D = U(2.3, 3.3)
    volume(g, w, D, z, [U(1.9, 2.2)], [pele()], cor_casa(), True, R.choice(["telha", "zinco"]), R.choice(["frente", "agua"]), U(0.3, 0.5), False, True, 0.45, cor_telha())
    quad(g, "tabua2", [(0, 0, z), (0, D, z), (w, D, z), (w, 0, z)], c=tom(B, 0.35))
    for yy in np.arange(0.1, D, 0.55): caixa(g, "viga", 0, w, yy, yy + 0.13, z - 0.2, z, tom(B, 0.45))

# ---- as fileiras de tras: as casas sobem em terracos de pedra, dos dois lados, sem alinhamento
for lado in (-1, 1):
    for fila, (rec, zb) in enumerate(((7.2, 1.9), (13.6, 3.9), (20.5, 5.4))):
        y = Y0 + U(0, 3)
        while y < Y1 - 2:
            W = U(3.6, 7.0); z = zb + U(-0.7, 0.8); ini = y if lado < 0 else y + W; q = frame_lado(ini, lado, rec + U(-0.7, 0.7)); g = q.rz(U(-0.16, 0.16)); casa(g, W, U(4.2, 5.6), False, True, None, z)
            caixa(g, "pedra", -0.8, W + 0.8, -0.5, 6.5, -0.4, z + 0.05, tom(B, U(0.4, 0.6)), "fdec"); y += W + U(-0.3, 1.1)

# ---- o chao: pedra gasta e molhada, com a vala de um lado e as lajes que a atravessam
ys = np.arange(Y0 - 2, Y1 + 12, 0.5); K = np.linspace(-1, 1, 9); V, UV, C = [], [], []
for y in ys:
    m = meia(min(y, Y1)) + 0.9
    for k in K: x = cx(y) + k * m; V.append((x, y, 0.035 * math.sin(x * 2.1 + y * 0.7) * 0.5 + 0.02 * math.sin(y * 2.3) - 0.03 * (1 - abs(k)))); UV.append((x / 2.4, y / 2.4)); C.append(tom((0.66, 0.78, 0.84), 0.85 - 0.45 * abs(k) ** 3))
n = len(K); M_ch = [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for i in range(len(ys) - 1) for k in range(n - 1)]
for i in range(0, len(ys) - 1, 24):  # em pedacos, para entrar nos blocos do mapa
    j = min(len(ys) - 1, i + 24); M.add("chao", V[i * n:(j + 1) * n], [(a * n + k, a * n + k + 1, (a + 1) * n + k + 1, (a + 1) * n + k) for a in range(j - i) for k in range(n - 1)], UV[i * n:(j + 1) * n], C[i * n:(j + 1) * n])
y = Y0
while y < 46:  # a vala: duas guias de pedra e a agua correndo entre elas
    g = frame_lado(y + 0.5, 1, -0.02); caixa(g, "pedra2", -0.56, 0.56, -0.5, -0.4, -0.1, 0.07, tom(B, U(0.4, 0.6))); caixa(g, "pedra2", -0.56, 0.56, -0.08, 0.05, -0.1, 0.08, tom(B, U(0.35, 0.5)))
    quad(g, "agua", [(-0.56, -0.4, 0.025), (0.56, -0.4, 0.025), (0.56, -0.08, 0.025), (-0.56, -0.08, 0.025)], c=(0.02, 0.026, 0.022))
    if R.random() < 0.36: caixa(g, "pedra2", U(-0.5, -0.2), U(0.2, 0.5), -0.55, 0.04, 0.06, 0.14, tom(B, U(0.5, 0.75)))
    y += 1.0

for y in np.arange(Y0 - 2, Y1 + 12, 12): quad(F(), "chao", [(-34, y, -0.13), (34, y, -0.13), (34, y + 12, -0.13), (-34, y + 12, -0.13)], c=(0.2, 0.22, 0.2))  # a terra por baixo de tudo

# ---- o fim do beco: a escada de pedra, o patio dos certificados e o armazem (kura) cuja porta leva ao Pavilhao
YP, ZP = 58.6, 2.24
guarda = R.getstate()
for k in range(14): caixa(F(), "pedra2", -2.3 + U(-0.05, 0.05), 2.3 + U(-0.05, 0.05), YP + k * 0.3, YP + k * 0.3 + 0.34, -0.3, (k + 1) * 0.16, tom(B, U(0.6, 0.85)), "fec")
for sx in (-1, 1):
    a, b = sorted((sx * 2.3, sx * 15)); caixa(F(), "pedra", a, b, YP + 0.2, YP + 4.5, -0.4, ZP + 0.02, tom(B, 0.75))
    a, b = sorted((sx * 2.3, sx * 2.72)); caixa(F(), "pedra2", a, b, YP - 0.1, YP + 4.3, -0.3, ZP + 0.42, tom(B, 0.7))
    for _ in range(26): mato(F().t(sx * U(2.9, 8), YP + U(0.1, 0.5), R.choice([0.0, ZP])), R.randrange(7, 15), U(0.2, 0.5), 0.12)
xs = np.linspace(-15, 15, 31); yy = np.arange(YP + 4.1, 79, 1.0); grade(F(), "chao", xs, yy, [ZP + 0.02 * np.sin(xs * 1.9 + y * 0.8) for y in yy], (0.5, 0.58, 0.62))
for l, x in ((-1, -6.4), (1, 7.0)):
    y = 63.0
    while y < 73: W = U(3.6, 5.4); casa(F().t(x + U(-0.2, 0.2), y if l < 0 else y + W, ZP).rz(l * -math.pi / 2 + U(-0.05, 0.05)), W, U(4.4, 5.6), True, True, 2 if y < 66 else None); y += W + U(0, 0.3)
for _ in range(30): lirio(F().t(4.4 + U(-1.6, 1.9), 69.6 + U(-1.9, 1.5), ZP))
for _ in range(50): mato(F().t(R.choice([-5.9, 6.3, 5.0]) + U(-0.5, 0.4), U(63.2, 73.6), ZP), R.randrange(7, 15), U(0.15, 0.45), 0.12)


def armazem():
    g = F().t(-5.3, 74, ZP).torto(0.006, 0); W, D, H, a, b = 10.6, 9.0, 5.7, 3.45, 7.15; cal = (0.92, 0.9, 0.86); cT = (0.055, 0.058, 0.066); vt = 4.37
    for x0, x1 in ((0, a), (b, W)):
        painel(g, "queimada", x0, x1, 0.35, 2.5, 0, (1.3, 1.3, 1.3)); painel(g, "reboco", x0, x1, 2.5, H, 0, cal, False); caixa(g, "pedra2", x0 - (0.1 if x0 == 0 else -0.05), x1 + (0.1 if x1 == W else -0.05), -0.16, 0.1, -0.2, 0.38, tom(B, 0.75)); caixa(g, "viga", x0, x1, -0.07, 0, 2.44, 2.58, tom(B, 0.7))
    painel(g, "reboco", a, b, vt, H, 0, cal, False)
    for x in (a - 0.3, b): caixa(g, "viga", x, x + 0.3, -0.24, 0.16, 0, vt + 0.35, tom(B, 0.8))
    caixa(g, "viga", a - 0.7, b + 0.7, -0.3, 0.16, vt, vt + 0.36, tom(B, 0.75)); caixa(g, "pedra2", a - 0.5, b + 0.5, -0.9, 0.2, -0.1, 0.03, tom(B, 0.85))
    for q, w in ((g.t(W, 0, 0).rz(math.pi / 2), D), (g.t(0, D, 0).rz(-math.pi / 2), D), (g.t(W, D, 0).rz(math.pi), W)): painel(q, "queimada", 0, w, 0, 2.5, 0, B); painel(q, "reboco", 0, w, 2.5, H, 0, cal, False)
    quad(g, "viga", [(0.1, D - 0.3, 0), (W - 0.1, D - 0.3, 0), (W - 0.1, D - 0.3, H), (0.1, D - 0.3, H)], c=tom(B, 0.05)); quad(g, "viga", [(0, 0.02, 0.02), (W, 0.02, 0.02), (W, D, 0.02), (0, D, 0.02)], c=tom(B, 0.1))
    inc = 0.55; zr = H + inc * W / 2; L = D + 1.4   # a empena virada para o patio, com a janelinha alta dos armazens
    telhado(g.t(W / 2, D + 0.5, zr).rz(-math.pi / 2), L, W / 2 + 0.7, inc, "telha", True, 0.05, cT); telhado(g.t(W / 2, -0.9, zr).rz(math.pi / 2), L, W / 2 + 0.7, inc, "telha", True, 0.05, cT); cumeeira(g.t(W / 2, -0.9, zr).rz(math.pi / 2), L, 0.02, 0.05, "telha", cT)
    quad(g, "reboco", [(0, 0, H), (W, 0, H), (W / 2 + 0.01, 0, zr - 0.05), (W / 2, 0, zr - 0.05)], [(0, 0), (4, 0), (2, 1.1), (2, 1.1)], cal)
    vao(g, W / 2 - 0.55, W / 2 + 0.55, H + 0.5, H + 1.5, "trelica", 2, B); telhado(g.t(a - 0.9, 0, vt + 1.15), b - a + 1.8, 1.15, 0.4, "telha", True, 0.03, cT)
    for x in (a - 0.95, b + 0.95): tubo("ferro", [g.p((x, 0, 3.55)), g.p((x, -0.45, 3.75)), g.p((x, -0.62, 3.6))], 0.02, (0.05,) * 3, 5); cilindro(g, "ferro", x, -0.62, 3.46, 3.6, 0.2, 0.05, (0.08, 0.13, 0.1), 14); cilindro(g, "luz", x, -0.62, 3.39, 3.47, 0.035, 0.05, (2.2, 2.0, 1.6), 8)
    for x in (0.9, 1.7, W - 1.2): cilindro(g, "viga", x, -0.5, 0, U(0.6, 0.85), 0.3, 0.33, tom(B, U(0.6, 0.9)), 14)
    for i in range(34): mato(g.t(U(0, W) if i % 3 else U(0, 3), -0.25, 0), 10, U(0.15, 0.4), 0.1)


armazem()
# a entrada do beco, fechada por uma casa atravessada
casa(F().t(5.2, -37.2, 0).rz(math.pi + 0.05), 5.4, 5, True, True, 2); casa(F().t(-0.3, -38.2, 0).rz(math.pi - 0.06), 5.6, 5, True, True, 2)


# ---- os morros em volta, cobertos de casas ate sumirem na nevoa
def relevo(x, y):
    a = max(0, abs(x) - 23); z = min(4.6, a * 1.2) + max(0, a - 4) * 0.17 if a else 0
    b = max(0, y - 82); d = max(0, -44 - y); return max(z, min(4, b * 0.8) + b * 0.13, min(3, d * 0.6) + d * 0.12) + (0.5 * math.sin(x * 0.11 + y * 0.07) if a or b or d else 0)


LONGE = True
gx, gy = np.arange(-100, 101, 5.0), np.arange(-90, 146, 5.0)
grade(F(), "terra", gx, gy, [[relevo(x, y) - 0.6 for x in gx] for y in gy], (0.15, 0.155, 0.165))
for x in list(np.arange(-28.5, -90, -7.4)) + list(np.arange(29, 90, 7.4)) + list(np.arange(-26, 30, 7.2)):
    y = -80 + U(0, 5); meio = abs(x) < 29
    while y < 134:
        W = U(4, 7.5)
        if meio and -47 < y + W / 2 < 87: y = 87.0; continue
        xx = x + U(-1.2, 1.2); z = relevo(xx, y + W / 2) + U(-0.3, 0.9); g = F().t(xx, y if x < 0 else y + W, 0).rz((math.pi / 2 if x < 0 else -math.pi / 2) + U(-0.3, 0.3) + (math.pi / 2 if R.random() < 0.22 else 0)); casa(g, W, U(4.4, 6), False, True, None, z); caixa(g, "pedra", -0.5, W + 0.5, -0.5, 6.2, z - 2.5, z + 0.05, tom(B, U(0.4, 0.6)), "fdec"); y += W + U(0.1, 2.6)
LONGE = False
R.setstate(guarda)

# ---- postes de madeira, transformador, lampada com prato esmaltado e os fios embolados
topos = []
for i, y in enumerate(np.arange(-27, 50, 8.5)):
    l = 1 if i % 2 else -1; g = frame_lado(y, l, -0.3 if l < 0 else -0.68).torto(U(-0.035, 0.035), U(-0.03, 0.03)); h = U(6.4, 7.6); b = (0.45, 0.4, 0.34)
    cilindro(g, "viga", 0, 0, -0.2, h, 0.12, 0.085, b, 9)
    for z in (h - 0.35, h - 0.95): caixa(g.rz(U(-0.2, 0.2)), "viga", -0.75, 0.75, -0.05, 0.05, z, z + 0.1, tom(b, 0.8)); [cilindro(g, "ferro", x, 0, z + 0.1, z + 0.22, 0.035, 0.025, (0.5, 0.5, 0.47), 6) for x in (-0.65, -0.3, 0.3, 0.65)]
    if i % 3 == 1: cilindro(g, "ferro", 0.28, -0.05, h - 2.1, h - 1.35, 0.2, 0.2, (0.13, 0.14, 0.13), 12)
    tubo("ferro", [g.p((0, 0, 3.5)), g.p((0, -0.5, 3.75)), g.p((0, -0.75, 3.62))], 0.018, (0.06, 0.06, 0.06), 5); cilindro(g, "ferro", 0, -0.75, 3.5, 3.62, 0.2, 0.05, (0.08, 0.13, 0.1), 14); cilindro(g, "luz", 0, -0.75, 3.43, 3.5, 0.035, 0.05, (2.2, 2.0, 1.6), 8)
    topos.append([g.p((x, 0, h - zz)) for zz in (0.13, 0.73) for x in (-0.65, -0.3, 0.3, 0.65)])


def fio(a, b, s, r=0.009):
    a, b = np.asarray(a), np.asarray(b); tubo("fio", [a + (b - a) * t + np.array((0, 0, -s * 4 * t * (1 - t))) for t in np.linspace(0, 1, 9)], r, (0.015,) * 3, 4)


for a, b in zip(topos, topos[1:]):
    for p, q in zip(a, b): fio(p, q, U(0.15, 0.55), R.choice([0.008, 0.01, 0.015]))
for t in topos:
    for _ in range(4): l, yy, w, g = R.choice([o for o in ocup if abs(o[1] - t[0][1]) < 9]); fio(R.choice(t) + np.array((0, 0, -0.3)), g.p((U(0.3, w - 0.3), -0.05, U(3.6, 4.6))), U(0.1, 0.4), 0.008)
# varais com roupa esquecida, de uma janela a outra
for y in (-9.0, 6.0, 20.5, 35.0):
    a, b = frame_lado(y, -1).p((0, -0.1, 4.25)), frame_lado(y + 0.8, 1).p((0, -0.1, 4.1)); LIVRE = y == 35.0  # este ficou de fora: e por ali que a boneca salta (o sorteio continua o mesmo)
    if not LIVRE: fio(a, b, 0.12, 0.006)
    for t in np.arange(0.2, 0.8, 0.19):
        if R.random() < 0.75:
            p = a + (b - a) * t + np.array((0, 0, -0.12 * 4 * t * (1 - t))); d = (b - a) / np.linalg.norm(b - a); w, h = U(0.32, 0.5), U(0.45, 0.85); V, Q = [], []
            for i in range(5):
                for k in range(4): e = d * (i / 4 - .5) * w; V.append(p + e + np.array((0, 0.05 * math.sin(i * 1.7 + k) * k / 3, -h * k / 3)))
            Q = [(i * 4 + k, i * 4 + k + 1, (i + 1) * 4 + k + 1, (i + 1) * 4 + k) for i in range(4) for k in range(3)]; c = R.choice([(0.5, 0.48, 0.42), (0.35, 0.36, 0.36), (0.3, 0.08, 0.06), (0.1, 0.13, 0.2)])
            if not LIVRE: M.add("pano", V, Q, [(0, 0)] * len(V), c)


# ---------------------------------------------------------------- do gerador para o Blender
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
mats = {}
for nome, (tx, esc, br) in MATS.items():
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); L = nt.links.new
    col = nt.nodes.new("ShaderNodeVertexColor"); col.layer_name = "Col"; b.inputs["Roughness"].default_value = br
    if tx:
        def im(s, srgb):
            n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(os.path.join(A.tex, f"{tx}_{s}.jpg"), check_existing=True); n.image.colorspace_settings.name = "sRGB" if srgb else "Non-Color"; return n
        d = im("diff", True); mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1; L(d.outputs[0], mix.inputs[6]); L(col.outputs[0], mix.inputs[7]); L(mix.outputs[2], b.inputs["Base Color"])
        if nome in CLAREAR:  # texturas escuras demais para a luz nublada
            g = nt.nodes.new("ShaderNodeMix"); g.data_type = "RGBA"; g.blend_type = "MULTIPLY"; g.clamp_result = False; g.inputs[0].default_value = 1; g.inputs[7].default_value = (*[CLAREAR[nome]] * 3, 1); L(mix.outputs[2], g.inputs[6]); L(g.outputs[2], b.inputs["Base Color"])
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = 1.0; L(im("nor_gl", False).outputs[0], nm.inputs["Color"]); L(nm.outputs[0], b.inputs["Normal"])
        sep = nt.nodes.new("ShaderNodeSeparateColor"); L(im("arm", False).outputs[0], sep.inputs[0]); mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = br * 0.85; L(sep.outputs[1], mul.inputs[0]); L(mul.outputs[0], b.inputs["Roughness"])
    elif nome == "luz":
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1; mix.inputs[6].default_value = (1.0, 0.5, 0.17, 1); L(col.outputs[0], mix.inputs[7]); L(mix.outputs[2], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.15; b.inputs["Base Color"].default_value = (0.3, 0.2, 0.1, 1)
    elif nome == "vidro": L(col.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.28
    else: L(col.outputs[0], b.inputs["Base Color"])
    mats[nome] = m
tri = 0
for (mat, ped), (V, Q, UV, C, _) in sorted(M.d.items()):
    V, Q, UV, C = (np.concatenate(a) for a in (V, Q, UV, C)); me = bpy.data.meshes.new(f"{mat}_{ped}"); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel()); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.ravel())
    me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4)); uv = me.uv_layers.new(name="UVMap"); uv.data.foreach_set("uv", UV[Q.ravel()].ravel())
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); ca.data.foreach_set("color", np.concatenate([C, np.ones((len(C), 1))], 1).ravel()); me.update(); me.validate(clean_customdata=False)
    if mat in ("telha", "zinco", "zinco2", "zinco3", "fio", "ferro", "pano"): me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(50))
    me.materials.append(mats[mat]); o = bpy.data.objects.new(me.name, me); cena.collection.objects.link(o); tri += len(Q) * 2
# a placa da cafeteria: letras de verdade numa tabua
def letras(f, txt, x, y, z, tam, cor, em_pe=False):
    fonte = bpy.data.fonts.load("/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf", check_existing=True)
    for i, ch in enumerate(txt):
        cu = bpy.data.curves.new("t", "FONT"); cu.body = ch; cu.font = fonte; cu.size = tam; cu.extrude = 0.008; cu.offset = 0.006; cu.align_x = "CENTER"; cu.resolution_u = 3
        o = bpy.data.objects.new("placa_" + ch, cu); cena.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
        g = f.t(x if em_pe else x + i * tam * 1.1, y, z - i * tam * 1.08 if em_pe else z).rx(math.pi / 2); k = bpy.data.objects.new("placa_" + ch, me); k.matrix_world = Matrix(g.m.tolist()); me.materials.clear(); me.materials.append(mats["letra"]); cena.collection.objects.link(k)


ml = bpy.data.materials.new("letra"); ml.use_nodes = True; bb = next(n for n in ml.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); bb.inputs["Base Color"].default_value = (0.75, 0.62, 0.4, 1); bb.inputs["Roughness"].default_value = 0.6; mats["letra"] = ml
f, W, xp = PLACA[0]
letras(f, "珈琲", xp * 0.5 - 0.2, -0.17, 2.36, 0.3, None); letras(f.t(W + 0.02, -0.34, 0).rz(-math.pi / 2), "喫茶店", 0.3, -0.035, 4.0, 0.34, None, True)
letras(f.t(W + 0.02, -0.34, 0).rz(-math.pi / 2).t(0.6, 0, 0).rz(math.pi), "喫茶店", 0.3, -0.035, 4.0, 0.34, None, True)
q = {}
for (m_, c_), e_ in M.d.items(): q[c_[0]] = q.get(c_[0], 0) + sum(len(a) for a in e_[1]) * 2
print("perto/longe", q)
print("triangulos", tri, "malhas", len(M.d), "cafeteria em y =", round(CAFE[3], 1), "porta", [round(float(v), 2) for v in CAFE[0].p((CAFE[1] * 0.78, 0, 1.6))])
letras(F().t(0, 74, ZP), "門", -0.02, -0.34, 4.98 - 0.4, 0.34, None)
ls = [o for o in bpy.data.objects if o.name.startswith("placa_")]
for o in ls: o.select_set(True)
cena.view_layers[0].objects.active = ls[0]; bpy.ops.object.join(); ls[0].name = "letra"
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.saida))
with open(os.path.splitext(A.saida)[0] + "-luzes.json", "w") as q:
    sitio = lambda p: [round(float(p[0]), 3), round(float(p[2]), 3), round(-float(p[1]), 3)]  # do Blender para o site
    f, W = CAFE[0], CAFE[1]; fs = f.torto(0.008, -0.006).m; json.dump({"luzes": LUZES, "cafeteria": {"m": [round(float(v), 6) for v in (np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]]) @ fs).T.ravel()], "W": W, "D": CAFE[2], "a": sitio(f.p((0, -0.1, 0))), "b": sitio(f.p((W, -0.1, 0))), "porta": sitio(f.p((W * 0.78, 0, 1.6)))}}, q)
if A.glb:  # para o site: a cor vai pela metade (o glTF corta acima de 1) e o site multiplica por dois
    for me in bpy.data.meshes:
        ca = me.color_attributes.get("Col")
        if ca: v = np.empty(len(ca.data) * 4); ca.data.foreach_get("color", v); v = v.reshape(-1, 4); v[:, :3] = np.clip(v[:, :3] * 0.5, 0, 1); ca.data.foreach_set("color", v.ravel())
    for m in bpy.data.materials:  # so o nome do material importa: as texturas sao do site
        for n in list(m.node_tree.nodes):
            if n.type == "TEX_IMAGE": m.node_tree.nodes.remove(n)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(A.glb), export_image_format="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False)

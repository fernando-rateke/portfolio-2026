"""O poco do patio: a passagem para o Ato 2. Um poco velho de pedra, com a tampa de tabuas quebrada, a roldana e a corda que
desce; por dentro, o tunel por onde a camera cai de costas; e as coisas que caem junto. Fecha tambem a porta do armazem, que
virou so uma porta trancada. Os nomes dos materiais sao os da cidade (public/cidade/mundo.js escolhe a textura).

Uso: poco.py SAIDA.glb [foto.png]     Medidas em metros; x, y = -z do site, z = altura. Origem: o centro do poco, no chao."""
import math, os, random, sys
import bpy, bmesh
from mathutils import Matrix, Vector, Euler, noise
saida = os.path.abspath(sys.argv[1]); foto = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; R = random.Random(23); U = R.uniform
RI, RE, ALT = 0.95, 1.36, 0.6   # raio de dentro, de fora, altura da mureta
mats = {}
def material(n):
    if n not in mats: m = mats[n] = bpy.data.materials.new(n); m.use_nodes = True
    return mats[n]


class Peca:
    """junta caixas, tubos e pedras num objeto so, com um material por nome, cor por vertice (pela metade) e uv em metros"""
    def __init__(s): s.b = bmesh.new(); s.uv = s.b.loops.layers.uv.new("UVMap"); s.c = s.b.loops.layers.float_color.new("Color"); s.m = []
    def poe(s, V, F, mat, cor, mtx=Matrix(), liso=False, esc=1.5):
        if mat not in s.m: s.m.append(mat)
        vs = [s.b.verts.new(mtx @ Vector(v)) for v in V]; d = (U(0, 9), U(0, 9)); tam = [max(v[i] for v in V) - min(v[i] for v in V) for i in range(3)]
        for f in F:
            try: q = s.b.faces.new([vs[i] for i in f])
            except ValueError: continue
            q.material_index = s.m.index(mat); q.smooth = liso; a = (Vector(V[f[1]]) - Vector(V[f[0]])).cross(Vector(V[f[2]]) - Vector(V[f[0]])); k = max(range(3), key=lambda i: abs(a[i])); i0, i1 = sorted(((1, 2), (0, 2), (0, 1))[k], key=lambda i: -tam[i])  # o veio da madeira corre no comprido
            for l, i in zip(q.loops, f): v = V[i]; l[s.uv].uv = ((v[i0] / esc + d[0]) / 64, (v[i1] / esc + d[1]) / 64); g = cor(v) if callable(cor) else cor; l[s.c] = (*(0.5 * x for x in g), 1)
    def caixa(s, a, b, mat, cor, mtx=Matrix(), ch=0.006, gira=False):
        x0, y0, z0 = a; x1, y1, z1 = b; V = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; s.poe(V, F, mat, cor, mtx)
    def tubo(s, P, r, mat, cor, n=7, mtx=Matrix(), r1=None, esc=1.5):
        P = [Vector(p) for p in P]; V, r1 = [], r if r1 is None else r1
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = t.cross(Vector((0.3, 0.9, 0.1)) if abs(t.y) < 0.9 else Vector((1, 0, 0))).normalized(); b = t.cross(a); q = r + (r1 - r) * i / (len(P) - 1)
            V += [tuple(p + (a * math.cos(k * math.tau / n) + b * math.sin(k * math.tau / n)) * q) for k in range(n)]
        F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(P) - 1) for k in range(n)] + [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))]; s.poe(V, F, mat, cor, mtx, True, esc)
    def pedra(s, a0, a1, r0, r1, z0, z1, mat, cor):  # um bloco curvo da mureta, com as quinas comidas
        n = 4; V = []; sem = Vector((U(0, 50), U(0, 50), U(0, 50))); nz = 3
        for i in range(n + 1):
            for j, r in enumerate((r0, (r0 + r1) / 2, r1)):
                for k in range(nz + 1):
                    u, w = i / n, k / nz; a = a0 + (a1 - a0) * u; z = z0 + (z1 - z0) * w; canto = (abs(u - 0.5) * 2) ** 6 * 0.5 + (abs(w - 0.5) * 2) ** 6 * 0.5; q = Vector((r * math.cos(a), r * math.sin(a), z)); c = Vector(((r0 + r1) / 2 * math.cos((a0 + a1) / 2), (r0 + r1) / 2 * math.sin((a0 + a1) / 2), (z0 + z1) / 2))
                    q = q.lerp(c, 0.13 * canto + (0.03 if j != 1 else 0)); q += noise.noise_vector(q * 7 + sem) * 0.02; V.append(tuple(q))
        I = lambda i, j, k: (i * 3 + j) * (nz + 1) + k; F = []
        for i in range(n):
            for k in range(nz): F += [(I(i, 0, k), I(i, 0, k + 1), I(i + 1, 0, k + 1), I(i + 1, 0, k)), (I(i, 2, k), I(i + 1, 2, k), I(i + 1, 2, k + 1), I(i, 2, k + 1))]
            for j in range(2): F += [(I(i, j, nz), I(i, j + 1, nz), I(i + 1, j + 1, nz), I(i + 1, j, nz)), (I(i, j, 0), I(i + 1, j, 0), I(i + 1, j + 1, 0), I(i, j + 1, 0))]
        for k in range(nz):
            for j in range(2): F += [(I(0, j, k), I(0, j + 1, k), I(0, j + 1, k + 1), I(0, j, k + 1)), (I(n, j, k), I(n, j, k + 1), I(n, j + 1, k + 1), I(n, j + 1, k))]
        s.poe(V, F, mat, cor, liso=True, esc=1.1)
    def objeto(s, nome):
        bmesh.ops.recalc_face_normals(s.b, faces=s.b.faces); me = bpy.data.meshes.new(nome); s.b.to_mesh(me); s.b.free(); me.color_attributes.active_color_index = me.color_attributes.render_color_index = 0; [me.materials.append(material(m)) for m in s.m]; o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); return o
def giro(x=0, y=0, z=0, p=(0, 0, 0)): return Matrix.Translation(p) @ Euler((x, y, z)).to_matrix().to_4x4()
def musgo(c): return lambda v: tuple(a * k for a, k in zip(c, (1, 1, 1))) if noise.noise(Vector(v) * 2.3) + v[2] * 0.5 < 0.25 else (c[0] * 0.5, c[1] * 0.56, c[2] * 0.36)


# ---- a mureta: tres fiadas de pedra desencontradas; em cima, lajes mais largas e uma delas caida no chao
p = Peca(); z = -0.06
for k, (h, n) in enumerate(((0.24, 11), (0.2, 13), (0.22, 10))):
    a = U(0, 1); L = [U(0.75, 1.25) for _ in range(n)]; t = sum(L)
    for i, l in enumerate(L):
        d = math.tau * l / t; meio = (a + d / 2) % math.tau; c = U(0.5, 0.85)
        if not (k == 2 and i == 2): ri, re = (RI, RE) if k < 2 else (RI - 0.03, RE + 0.06); p.pedra(a + 0.008, a + d - 0.008, ri + U(-0.015, 0.02), re + U(-0.05, 0.03), z + 0.004, z + h + (U(-0.02, 0.02) if k == 2 else 0), "pedra2", musgo((c, c * 0.98, c * 0.94)))
        a += d
    z += h
p.pedra(0.2, 0.72, 1.55, 1.95, -0.03, 0.17, "pedra2", musgo((0.6, 0.6, 0.56)))
# dentro da mureta: a escuridao comeca logo abaixo da borda
n = 40; V = [(RI * 1.02 * math.cos(i * math.tau / n), RI * 1.02 * math.sin(i * math.tau / n), z) for z in (0.5, 0.3, 0.012) for i in range(n)]; p.poe(V, [(r * n + i, (r + 1) * n + i, (r + 1) * n + (i + 1) % n, r * n + (i + 1) % n) for r in range(2) for i in range(n)], "pedra2", lambda v: (max(0.0, v[2] - 0.12) ** 1.5 * 0.9,) * 3, esc=1.1)
p.objeto("mureta")
p = Peca(); p.poe([(RI * 1.03 * math.cos(i * math.tau / n), RI * 1.03 * math.sin(i * math.tau / n), 0.012) for i in range(n)], [tuple(range(n))], "breu", (0, 0, 0)); p.objeto("breu")

# ---- a armacao: dois postes tortos, a travessa, a roldana de madeira e a corda que some no escuro
p = Peca(); B = (0.5, 0.46, 0.4)
for s, ix, iy, h in ((-1, 0.05, 0.03, 2.75), (1, -0.02, -0.05, 2.62)):
    m = giro(iy, ix, U(-0.1, 0.1), (s * 1.5, 0, 0)); p.caixa((-0.075, -0.075, -0.3), (0.075, 0.075, h), "viga", B, m); p.caixa((-0.05, -0.05, 0), (0.05, 0.05, 1.25), "viga", tuple(c * 0.8 for c in B), giro(0, 0, 0, (s * 1.5, 0.11, 0)))
    for z in (0.55, 1.2): p.caixa((-0.09, -0.09, z), (0.09, 0.09, z + 0.035), "ferro", (0.1, 0.075, 0.06), m)
p.caixa((-1.95, -0.08, -0.08), (1.95, 0.08, 0.08), "viga", tuple(c * 0.9 for c in B), giro(0.06, 0.035, 0.02, (0, 0, 2.62)))
p.caixa((-1.2, -0.055, -0.05), (1.2, 0.055, 0.05), "viga", tuple(c * 0.7 for c in B), giro(0, 0.03, 0.01, (0.1, 0, 2.22)))
p.tubo([(0.12, -0.075, 2.3), (0.12, 0.075, 2.3)], 0.17, "tabua2", (0.4, 0.34, 0.27), 16); p.tubo([(0.12, -0.11, 2.3), (0.12, 0.11, 2.3)], 0.05, "ferro", (0.09, 0.07, 0.06), 10)
p.objeto("armacao")
CORDA = [(0.285 + 0.012 * math.sin(i * 0.9), 0.012 * math.cos(i * 0.7), 2.3 - 0.45 * i) for i in range(6)]
p = Peca(); p.tubo([(0.12 - 0.17 * math.cos(a), 0, 2.3 + 0.17 * math.sin(a)) for a in (0.0, 0.5, 1.0, 1.57, 2.1, 2.6)] + CORDA, 0.015, "pano", (0.15, 0.115, 0.075), 6); p.tubo([(-0.05, 0, 2.3), (-0.3, -0.05, 1.75), (-0.75, -0.1, 1.15), (-1.3, -0.05, 0.95), (-1.52, 0, 1.0)], 0.015, "pano", (0.15, 0.115, 0.075), 6)
for i in range(3): p.tubo([(-1.5 + 0.11 * math.cos(a), 0.11 * math.sin(a), 0.93 + i * 0.035 + 0.01 * math.sin(a * 2)) for a in [k * math.tau / 10 for k in range(11)]], 0.015, "pano", (0.14, 0.105, 0.07), 6)
p.objeto("corda")
# ---- a tampa de tabuas, quebrada: um pedaco ainda em cima da borda de tras, outro encostado na mureta; o balde no chao
p = Peca()
for i in range(4): w = U(0.2, 0.26); c = U(0.38, 0.6); m = giro(0, 0, U(-0.06, 0.06), (-1.15 + i * 0.07, 0.62 + i * 0.245, 0.62 + U(0, 0.012))); p.caixa((0, 0, 0), (U(1.1, 2.3) if i else 1.9, w, 0.035), "tabua2", (c, c * 0.93, c * 0.84), m)
for i in range(4): c = U(0.34, 0.56); m = giro(0, 0, 0.95, (1.18, -1.28, 0)) @ giro(-1.12, 0, 0) @ giro(0, 0, U(-0.03, 0.03), (i * 0.235 - 0.5, 0, 0)); p.caixa((0, -1.25 + U(0, 0.35), 0), (0.22, 0.0, 0.035), "tabua2", (c, c * 0.93, c * 0.84), m)
M0 = giro(1.45, 0.2, 0.7, (-1.75, -0.75, 0.17)); n = 14
for i in range(n): a = i * math.tau / n; c = U(0.35, 0.5); p.poe([(r * math.cos(a + d), r * math.sin(a + d), z) for z, r in ((0, 0.15), (0.34, 0.18)) for d in (0.015, math.tau / n - 0.015)] + [(r * math.cos(a + d), r * math.sin(a + d), z) for z, r in ((0, 0.13), (0.34, 0.16)) for d in (0.015, math.tau / n - 0.015)], [(0, 1, 3, 2), (4, 6, 7, 5), (2, 3, 7, 6), (0, 4, 5, 1)], "tabua2", (c, c * 0.9, c * 0.78), M0)
p.tubo([(0, 0, 0.0), (0, 0, 0.03)], 0.14, "tabua2", (0.3, 0.26, 0.22), 14, M0)
for z, r in ((0.07, 0.158), (0.27, 0.178)): p.tubo([(r * math.cos(k * math.tau / 20), r * math.sin(k * math.tau / 20), z) for k in range(21)], 0.008, "ferro", (0.12, 0.08, 0.06), 5, M0)
p.objeto("tampa")

# ---- a porta do armazem, trancada: duas folhas de tabuas grossas, ferragens e a trava atravessada. Origem: o meio do vao, no chao
p = Peca(); W, H = 3.72, 4.38
for s in (-1, 1):
    x = 0.0
    while x < W / 2 - 0.02: w = min(U(0.2, 0.32), W / 2 - x); c = U(0.3, 0.46); a, b = sorted((s * (x + 0.006), s * (x + w - 0.006))); p.caixa((a, U(0, 0.02), 0.03), (b, 0.1, H), "ripa", (c, c * 0.95, c * 0.88)); x += w
    for z in (0.45, 1.5, 2.9, 4.0): a, b = sorted((s * 0.05, s * (W / 2 - 0.02))); p.caixa((a, -0.045, z), (b, 0.02, z + 0.1), "ferro", (0.1, 0.075, 0.062)); [p.tubo([(s * q, -0.065, z + 0.05), (s * q, -0.03, z + 0.05)], 0.022, "ferro", (0.13, 0.1, 0.08), 7) for q in (0.2, 0.65, 1.1, 1.55)]
    p.tubo([(s * 0.3 + 0.1 * math.cos(k * math.tau / 14), -0.08, 1.95 + 0.1 * math.sin(k * math.tau / 14)) for k in range(15)], 0.014, "ferro", (0.14, 0.1, 0.08), 6)
p.caixa((-1.5, -0.2, 2.2), (1.5, -0.06, 2.4), "viga", (0.46, 0.42, 0.36), giro(0, 0.025, 0)); [p.caixa((x - 0.06, -0.24, 2.1), (x + 0.06, 0, 2.5), "ferro", (0.1, 0.075, 0.062)) for x in (-1.05, 1.05)]
p.objeto("trancada")

# ---- o chao dos dois lados da escada: a camera agora olha para tras, e ali so havia o topo do aterro. Coordenadas da cidade
p = Peca()
for s in (-1, 1):
    n = 12; xs = [s * (2.7 + 12.3 * i / n) for i in range(n + 1)]; ys = [58.78 + 4.45 * j / 5 for j in range(6)]
    p.poe([(x, y, 2.285 if j < 5 else 2.275) for j, y in enumerate(ys) for x in xs], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)[::s] for j in range(5) for i in range(n)], "chao", lambda v: tuple(c * (0.72 + 0.3 * noise.noise(Vector(v) * 0.6)) for c in (0.5, 0.58, 0.62)), esc=3.0)
p.objeto("terraco")

# ---- o tunel: pedra no comeco, terra e raizes depois, cada vez mais largo; o site pinta a luz pela altura
p = Peca(); n, V, zs = 36, [], [0.0]
while zs[-1] > -46: zs.append(zs[-1] - (0.3 if zs[-1] > -7 else 0.8))
for z in zs:
    r = RI * 1.015 + 2.2 * max(0, min(1, (-z - 5) / 11)) ** 1.5
    for i in range(n): a = i * math.tau / n; q = Vector((math.cos(a) * 2.2, math.sin(a) * 2.2, z * 1.3)); d = (noise.noise(q * 1.7) * 0.09 + abs(noise.noise(q * 4.1)) * 0.05) * min(1, -z * 1.2) * (1 + r * 0.5); V.append(((r + d) * math.cos(a), (r + d) * math.sin(a), z))
i0 = len(p.m); p.m.append("tunel"); vs = [p.b.verts.new(v) for v in V]
for r in range(len(zs) - 1):
    for i in range(n):
        j = (i + 1) % n; q = p.b.faces.new([vs[r * n + i], vs[(r + 1) * n + i], vs[(r + 1) * n + j], vs[r * n + j]]); q.smooth = True
        for l, (ii, zz) in zip(q.loops, ((i, r), (i, r + 1), (i + 1, r + 1), (i + 1, r))): l[p.uv].uv = (ii / n * 5 / 64, -zs[zz] / 1.25 / 64); l[p.c] = (0.5, 0.5, 0.5, 1)
for k in range(34):  # raizes
    a, z = U(0, math.tau), -U(0.8, 9) if k < 24 else -U(9, 16); r = RI + 2.2 * max(0, min(1, (-z - 5) / 11)) ** 1.5 + 0.06; P = []; c = Vector((r * math.cos(a), r * math.sin(a), z)); d = Vector((-math.cos(a), -math.sin(a), -0.5))
    for i in range(7): P.append(tuple(c)); c = c + d * U(0.07, 0.13); d = (d + Vector((U(-0.7, 0.7), U(-0.7, 0.7), -0.55))).normalized() * (0.9 if i < 2 else 1.6)
    if min(math.hypot(q[0], q[1]) for q in P) > 0.45: p.tubo(P, U(0.014, 0.034), "tunel", (0.3, 0.2, 0.14), 5, r1=0.004)
p.objeto("tunel")

# ---- o que cai junto: cada coisa com a origem no meio dela
def coisa(nome, f): q = Peca(); f(q); q.objeto("c_" + nome)
def livro(q):
    c = (0.17, 0.04, 0.035)
    for s in (-1, 1): m = giro(0, -s * 0.32, 0); a, b = sorted((0, s * 0.19)); q.caixa((a, -0.13, 0), (b, 0.13, 0.026), "papel", (0.62, 0.56, 0.45), m); a, b = sorted((0, s * 0.2)); q.caixa((a, -0.14, -0.012), (b, 0.14, 0), "pano", c, m)
def fechado(q): q.caixa((-0.1, -0.14, -0.028), (0.094, 0.14, 0.028), "papel", (0.55, 0.49, 0.38)); [q.caixa((-0.108, -0.15, z), (0.1, 0.15, z + 0.008), "pano", (0.07, 0.13, 0.2)) for z in (-0.036, 0.028)]; q.caixa((-0.112, -0.15, -0.036), (-0.1, 0.15, 0.036), "pano", (0.07, 0.13, 0.2))
def cadeira(q):
    for x in (-0.18, 0.18):
        for y in (-0.18, 0.18): q.caixa((x - 0.018, y - 0.018, -0.45), (x + 0.018, y + 0.018, 0.0 if y < 0 else 0.42), "tabua", (0.5, 0.4, 0.3))
    q.caixa((-0.21, -0.21, 0), (0.21, 0.21, 0.03), "tabua", (0.6, 0.48, 0.36)); [q.caixa((-0.18, 0.17, z), (0.18, 0.19, z + 0.085), "tabua", (0.55, 0.44, 0.33)) for z in (0.15, 0.31)]; q.caixa((-0.17, -0.012, -0.25), (0.17, 0.012, -0.22), "tabua", (0.45, 0.36, 0.28))
def relogio(q):
    q.tubo([(0, 0, -0.04), (0, 0, 0.04)], 0.24, "tabua", (0.42, 0.28, 0.18), 28); q.tubo([(0, 0, 0.04), (0, 0, 0.046)], 0.215, "papel", (0.68, 0.62, 0.5), 28)
    for l, a in ((0.11, 0.9), (0.17, -1.7)): q.caixa((-0.006, -0.02, 0.05), (0.006, l, 0.055), "ferro", (0.03, 0.03, 0.03), giro(0, 0, a))
    for i in range(12): q.caixa((-0.005, 0.17, 0.046), (0.005, 0.2, 0.05), "ferro", (0.03, 0.03, 0.03), giro(0, 0, i * math.pi / 6))
def folha(q): n = 5; q.poe([((x / 2 - 1) * 0.1, (y / 2 - 1) * 0.145, 0.028 * math.sin(x * 1.1 + y * 0.6)) for y in range(n) for x in range(n)], [(y * n + x, y * n + x + 1, y * n + x + n + 1, y * n + x + n) for y in range(n - 1) for x in range(n - 1)], "papel", (0.66, 0.61, 0.5), liso=True)
def lampiao(q):
    for z in (-0.17, 0.15): q.caixa((-0.11, -0.11, z), (0.11, 0.11, z + 0.025), "viga", (0.2, 0.16, 0.13))
    for x in (-0.095, 0.095): [q.caixa((x - 0.01, y - 0.01, -0.15), (x + 0.01, y + 0.01, 0.15), "viga", (0.2, 0.16, 0.13)) for y in (-0.095, 0.095)]
    q.caixa((-0.088, -0.088, -0.145), (0.088, 0.088, 0.15), "luz", (1.1, 1.1, 1.1))
for nome, f in (("livro", livro), ("fechado", fechado), ("cadeira", cadeira), ("relogio", relogio), ("folha", folha), ("lampiao", lampiao)): coisa(nome, f)
print("tri", {o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in bpy.data.objects})
bpy.ops.object.select_all(action="SELECT"); bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", export_yup=True, export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True, export_all_vertex_colors=False, export_image_format="NONE", export_materials="EXPORT")
if foto:
    for o in bpy.data.objects:
        if o.name[:2] == "c_" or o.name in ("tunel",): o.hide_render = True
        if o.name == "trancada": o.location = (0, 3.1, 0)
    for n, m in mats.items(): b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); a = m.node_tree.nodes.new("ShaderNodeVertexColor"); m.node_tree.links.new(a.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.8
    bpy.ops.mesh.primitive_plane_add(size=20); c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cena.collection.objects.link(c); cena.camera = c; c.location = (0.6, -5, 1.9); c.rotation_euler = (Vector((0, 0, 1.0)) - c.location).to_track_quat("-Z", "Y").to_euler(); c.data.lens = 30
    w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0.8, 0.85, 0.85, 1); cena.render.engine = "CYCLES"; cena.cycles.samples = 16; cena.cycles.use_denoising = True; cena.render.resolution_x = 960; cena.render.resolution_y = 600; cena.render.filepath = foto; bpy.ops.render.render(write_still=True)

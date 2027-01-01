"""Quem vive na cidade: os corvos e a boneca de porcelana. Tudo modelado aqui; nada foi copiado de jogo nenhum.

A boneca e um manequim articulado: cada parte e uma peca solta, com a origem na junta, e quem move e o site
(public/cidade/vida.js). Membro comprido demais, rosto quebrado e lirios vermelhos brotando da rachadura.
O corvo voando guarda na coordenada u quanto cada ponto esta longe do ombro (a asa bate no shader).

Uso: vida.py SAIDA.glb SAIDA-boneca.png [foto.png]     Medidas em metros; frente = +y (no site, -z)."""
import math, os, random, sys
import bpy
import bmesh
from mathutils import Matrix, Vector
saida, pintura = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); foto = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; R = random.Random(11)


def material(nome, cor, rug=0.5):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = rug; return m
M_BON, M_CORVO, M_FLOR = material("boneca", (0.7, 0.66, 0.6), 0.35), material("corvo", (0.02, 0.02, 0.025), 0.4), material("lirio", (0.5, 0.01, 0.015), 0.5)


class Malha:
    def __init__(s): s.b = bmesh.new(); s.uv = s.b.loops.layers.uv.new("UVMap"); s.cor = s.b.loops.layers.float_color.new("Color")
    def face(s, vs, cor=(1, 1, 1), us=None, liso=True):
        try: f = s.b.faces.new(vs)
        except ValueError: return
        f.smooth = liso
        for i, l in enumerate(f.loops): l[s.cor] = (*cor, 1); l[s.uv].uv = (us[i], 0) if us else (0, 0)
    def tubo(s, aneis, n=14, cor=(1, 1, 1), mtx=Matrix(), sup=2.0, us=None):
        """aneis: (centro, raio lateral, raio frente, raio tras, eixo lateral, eixo da frente); fecha as duas pontas"""
        V = []
        for c, rx, rf, rt, ex, ey in aneis:
            L = []
            for i in range(n):
                a = math.tau * i / n; cx, cy = math.cos(a), math.sin(a); k = lambda v: math.copysign(abs(v) ** (2 / sup), v); L.append(s.b.verts.new(mtx @ (Vector(c) + Vector(ex) * rx * k(cx) + Vector(ey) * (rf if cy > 0 else rt) * k(cy))))
            V.append(L)
        for k in range(len(V) - 1):
            u = (us[k], us[k], us[k + 1], us[k + 1]) if us else None
            for i in range(n): j = (i + 1) % n; s.face((V[k][i], V[k][j], V[k + 1][j], V[k + 1][i]), cor, u)
        for L, inv in ((V[0], True), (V[-1], False)): s.face(L[::-1] if inv else L, cor, None if not us else [us[0 if inv else -1]] * n)
    def coluna(s, P, n=14, cor=(1, 1, 1), mtx=Matrix(), sup=2.0, us=None):  # P: (z, rx, frente, tras, desvio x, desvio y), de cima para baixo
        s.tubo([((p[4] if len(p) > 4 else 0, p[5] if len(p) > 5 else 0, p[0]), p[1], p[2], p[3], (1, 0, 0), (0, 1, 0)) for p in P], n, cor, mtx, sup, us)
    def bola(s, c, r, n=12, cor=(1, 1, 1), esc=(1, 1, 1)):
        k = n // 2 + 1; s.coluna([(c[2] + r * esc[2] * math.cos(math.pi * i / k), *(r * e * math.sin(math.pi * i / k) for e in (esc[0], esc[1], esc[1])), c[0], c[1]) for i in range(1, k)], n, cor)
    def objeto(s, nome, mat, sub=0, pai=None, pos=(0, 0, 0)):
        bmesh.ops.recalc_face_normals(s.b, faces=s.b.faces); me = bpy.data.meshes.new(nome); s.b.to_mesh(me); s.b.free(); me.color_attributes.active_color_index = me.color_attributes.render_color_index = 0; o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); me.materials.append(mat); o.location = pos
        if pai: o.parent = pai
        if sub: m = o.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = sub; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier="s"); o.select_set(False)
        return o


# ---------------------------------------------------------------- a boneca. Cada peca nasce com a junta na origem
def peca(nome, f, sub=1): m = Malha(); f(m); return m.objeto("b_" + nome, M_BON, sub)
def quadril(m): m.coluna([(0.13, 0.085, 0.07, 0.07), (0.10, 0.115, 0.085, 0.085), (0.04, 0.145, 0.095, 0.11), (-0.03, 0.155, 0.092, 0.118), (-0.08, 0.125, 0.08, 0.1), (-0.12, 0.07, 0.055, 0.065), (-0.135, 0.03, 0.03, 0.03)], 16)
def barriga(m): m.coluna([(0.14, 0.075, 0.058, 0.055), (0.11, 0.1, 0.075, 0.065), (0.06, 0.098, 0.078, 0.062), (0.0, 0.1, 0.075, 0.068), (-0.04, 0.085, 0.066, 0.06), (-0.06, 0.05, 0.04, 0.04)], 16)
def peito(m):
    m.coluna([(0.37, 0.045, 0.04, 0.045, 0, -0.005), (0.345, 0.075, 0.05, 0.06), (0.32, 0.135, 0.065, 0.075), (0.28, 0.172, 0.088, 0.09), (0.22, 0.165, 0.112, 0.097), (0.15, 0.147, 0.113, 0.088), (0.08, 0.125, 0.095, 0.075), (0.02, 0.108, 0.08, 0.066), (-0.01, 0.07, 0.05, 0.045)], 18)
    for s in (-1, 1): m.bola((s * 0.178, 0, 0.275), 0.052)
def pescoco(m): m.coluna([(0.125, 0.03, 0.03, 0.03, 0, 0.012), (0.11, 0.042, 0.042, 0.042, 0, 0.01), (0.05, 0.04, 0.04, 0.042, 0, 0.004), (0.0, 0.047, 0.045, 0.05), (-0.02, 0.03, 0.03, 0.03)], 14)
def coxa(m): m.bola((0, 0, 0), 0.062); m.coluna([(-0.02, 0.055, 0.06, 0.06), (-0.05, 0.078, 0.08, 0.082), (-0.14, 0.08, 0.084, 0.08, 0, 0.004), (-0.28, 0.066, 0.07, 0.062, 0, 0.006), (-0.4, 0.05, 0.053, 0.046, 0, 0.004), (-0.475, 0.047, 0.05, 0.045), (-0.5, 0.032, 0.034, 0.03)], 14)
def canela(m): m.bola((0, 0, 0), 0.046); m.coluna([(-0.02, 0.036, 0.04, 0.034), (-0.05, 0.046, 0.046, 0.048), (-0.14, 0.05, 0.043, 0.066, 0, -0.008), (-0.25, 0.042, 0.037, 0.05, 0, -0.006), (-0.38, 0.029, 0.028, 0.03), (-0.49, 0.026, 0.027, 0.029), (-0.52, 0.02, 0.02, 0.022)], 14)
def pe(m):  # pe de manequim, em ponta
    m.bola((0, 0, 0), 0.033); D = [(0.0, 0.005, 0.026, 0.028), (0.03, -0.035, 0.034, 0.034), (0.08, -0.085, 0.041, 0.028), (0.125, -0.13, 0.044, 0.02), (0.165, -0.16, 0.036, 0.013), (0.185, -0.172, 0.018, 0.007)]; ax = Vector((0, 0.72, -0.69)); nz = Vector((0, 0.69, 0.72))
    m.tubo([((0, y, z), rx, rz, rz, (1, 0, 0), nz) for y, z, rx, rz in D], 12); m.coluna([(0.0, 0.02, 0.01, 0.026, 0, -0.01), (-0.05, 0.022, 0.01, 0.026, 0, -0.018), (-0.085, 0.014, 0.008, 0.016, 0, -0.02)], 10)
def braco(m): m.bola((0, 0, 0), 0.05); m.coluna([(-0.02, 0.042, 0.045, 0.045), (-0.06, 0.05, 0.052, 0.052), (-0.17, 0.044, 0.047, 0.046), (-0.3, 0.035, 0.036, 0.037), (-0.39, 0.035, 0.036, 0.036), (-0.42, 0.024, 0.026, 0.026)], 12)
def antebraco(m): m.bola((0, 0, 0), 0.036); m.coluna([(-0.02, 0.029, 0.03, 0.03), (-0.06, 0.04, 0.038, 0.038), (-0.15, 0.037, 0.034, 0.036), (-0.3, 0.026, 0.023, 0.024), (-0.41, 0.021, 0.018, 0.019), (-0.44, 0.015, 0.014, 0.014)], 12)
def mao(m):  # palma virada para tras (-y), dedos compridos demais, um pouco curvos
    m.bola((0, 0, 0), 0.022); m.coluna([(0, 0.02, 0.014, 0.014), (-0.03, 0.034, 0.015, 0.016), (-0.075, 0.041, 0.014, 0.015), (-0.1, 0.038, 0.011, 0.012)], 12, sup=2.6)
    for x, c, a in ((-0.029, 0.1, -0.1), (-0.0095, 0.118, -0.03), (0.0105, 0.11, 0.04), (0.0295, 0.09, 0.12)):
        P, p, g = [], Vector((x, 0, -0.095)), 0.0
        for k in range(6): r = 0.0098 * (1 - 0.09 * k) * (1.0 if k not in (2, 4) else 1.12); d = Vector((math.sin(a) * math.cos(g), -math.sin(g), -math.cos(a) * math.cos(g))); P.append((tuple(p), r if k < 5 else r * 0.4, r if k < 5 else r * 0.4, r if k < 5 else r * 0.4, (1, 0, 0), (0, math.cos(g), -math.sin(g)))); p = p + d * (c / 5); g += 0.13
        m.tubo(P, 8)
    P = [((0.03, -0.004, -0.03), 0.012, 0.012, 0.012), ((0.052, -0.012, -0.055), 0.0115, 0.0115, 0.0115), ((0.066, -0.02, -0.085), 0.01, 0.01, 0.01), ((0.07, -0.03, -0.108), 0.004, 0.004, 0.004)]; m.tubo([(*q, (0.8, 0, 0.5), (0, 1, 0)) for q in P], 8)
def cabeca():
    """liso, sem rosto; do lado direito a porcelana quebrou e ficou um buraco de borda irregular"""
    m = Malha(); m.coluna([(0.262, 0.02, 0.02, 0.02, 0, -0.02), (0.255, 0.045, 0.046, 0.05, 0, -0.018), (0.225, 0.074, 0.08, 0.088, 0, -0.012), (0.18, 0.087, 0.096, 0.104, 0, -0.006), (0.13, 0.086, 0.1, 0.1), (0.085, 0.076, 0.098, 0.084, 0, 0.002), (0.045, 0.06, 0.09, 0.062, 0, 0.008), (0.012, 0.042, 0.07, 0.045, 0, 0.018), (-0.008, 0.022, 0.032, 0.025, 0, 0.022)], 20); o = m.objeto("b_cabeca", M_BON, 1)
    f = bpy.data.meshes.new("faca"); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=0.062)
    for v in b.verts: v.co *= 1 + 0.28 * math.sin(v.co.x * 90) * math.cos(v.co.z * 70 + 1) + R.uniform(-0.07, 0.07); v.co.z *= 1.2
    b.to_mesh(f); b.free(); k = bpy.data.objects.new("faca", f); cena.collection.objects.link(k); k.location = (0.03, 0.1, 0.16)
    s = o.modifiers.new("casca", "SOLIDIFY"); s.thickness = 0.009; s.offset = -1; x = o.modifiers.new("corte", "BOOLEAN"); x.operation = "DIFFERENCE"; x.object = k; x.solver = "EXACT"; bpy.context.view_layer.objects.active = o; o.select_set(True)
    for md in ("casca", "corte"): bpy.ops.object.modifier_apply(modifier=md)
    o.select_set(False); bpy.data.objects.remove(k); return o
PARTES = {"quadril": quadril, "barriga": barriga, "peito": peito, "pescoco": pescoco, "coxa": coxa, "canela": canela, "pe": pe, "braco": braco, "antebraco": antebraco, "mao": mao}
bon = {n: peca(n, f, 0 if n == "mao" else 1) for n, f in PARTES.items()}; bon["cabeca"] = cabeca()


def lirio(m, p, d, h, esc=1.0):
    """um lirio-aranha: haste curva, seis petalas enroladas para tras e os estames compridos"""
    p, d = Vector(p), Vector(d).normalized(); up = Vector((0, 0, 1)); pts = [p + d * h * t + up * h * 0.45 * t * t for t in (0, 0.35, 0.7, 1)]; lado = d.cross(up).normalized()
    for a, b in zip(pts, pts[1:]):
        e = (b - a).normalized(); x = e.cross(lado).normalized(); r = 0.0032 * esc; A = [m.b.verts.new(q + (lado * math.cos(k * 2.1) + x * math.sin(k * 2.1)) * r) for q in (a, b) for k in range(3)]
        for k in range(3): j = (k + 1) % 3; m.face((A[k], A[j], A[3 + j], A[3 + k]), (0.12, 0.16, 0.05))
    e = (pts[-1] - pts[-2]).normalized(); u = e.cross(lado).normalized(); w = e.cross(u).normalized(); c = pts[-1]
    for k in range(7):
        a = math.tau * k / 7 + R.uniform(-0.2, 0.2); o = u * math.cos(a) + w * math.sin(a); t = o.cross(e).normalized(); L = []
        for i in range(6): g = i / 5; rr = (0.012 + 0.055 * math.sin(g * 2.5)) * esc; zz = (0.02 + 0.055 * g - 0.095 * g ** 3) * esc; wd = 0.0085 * esc * math.sin(math.pi * min(1, 0.18 + g * 0.8)); q = c + o * rr + e * zz; L.append((m.b.verts.new(q - t * wd), m.b.verts.new(q + t * wd)))
        for i in range(5): cr = (1.0, 0.9 + 0.1 * i / 5, 1.0) if i else (0.8, 0.8, 0.8); m.face((L[i][0], L[i][1], L[i + 1][1], L[i + 1][0]), (0.75 * cr[0], 0.02, 0.03))
        q0 = c; q1 = c + o * 0.05 * esc + e * 0.085 * esc; q2 = c + o * 0.085 * esc + e * 0.15 * esc; z = t * 0.0013 * esc; B = [m.b.verts.new(x) for x in (q0 - z, q0 + z, q1 + z, q1 - z, q2 + z, q2 - z)]; m.face((B[0], B[1], B[2], B[3]), (0.8, 0.1, 0.08)); m.face((B[3], B[2], B[4], B[5]), (0.9, 0.35, 0.15))
ml = Malha()  # o ramo que sai da cabeca quebrada (origem = junta da cabeca)
for p, d, h, e in (((0.025, 0.06, 0.16), (0.25, 1, 0.35), 0.085, 0.95), ((0.05, 0.05, 0.19), (0.9, 0.7, 0.7), 0.08, 0.8), ((0.01, 0.05, 0.2), (-0.35, 0.8, 0.9), 0.1, 0.85), ((0.03, 0.05, 0.14), (0.5, 0.9, -0.35), 0.07, 0.7), ((0.045, 0.04, 0.17), (1, 0.35, 0.1), 0.1, 0.7)): lirio(ml, p, d, h, e)
ramo = ml.objeto("b_ramo", M_FLOR)
mf = Malha(); lirio(mf, (0, 0, 0), (0.12, 0, 1), 0.34, 1.5); flor = mf.objeto("lirio", M_FLOR)


# ---------------------------------------------------------------- os corvos
PRETO, AZUL, BICO = (0.022, 0.022, 0.027), (0.035, 0.04, 0.055), (0.05, 0.048, 0.045)
def corpo(m, mtx=Matrix(), pouso=False):
    P = [(-0.17, 0.0, 0.012, 0.008), (-0.12, 0.0, 0.034, 0.03), (-0.05, -0.004, 0.056, 0.056), (0.03, -0.004, 0.062, 0.064), (0.1, 0.006, 0.05, 0.052), (0.145, 0.018, 0.036, 0.037), (0.185, 0.028, 0.034, 0.035), (0.215, 0.028, 0.024, 0.024), (0.232, 0.026, 0.01, 0.01)]
    m.tubo([((0, y, z), rx, rz, rz, (1, 0, 0), (0, 0, 1)) for y, z, rx, rz in P], 10, PRETO, mtx); m.tubo([((0, y, z), r * 0.8, r, r, (1, 0, 0), (0, 0, 1)) for y, z, r in ((0.215, 0.026, 0.0135), (0.25, 0.023, 0.0105), (0.28, 0.016, 0.005), (0.292, 0.01, 0.0015))], 6, BICO, mtx)
    for s in (-1, 1): m.b.verts.ensure_lookup_table(); c = mtx @ Vector((s * 0.03, 0.198, 0.037)); e = [m.b.verts.new(c + (mtx.to_3x3() @ Vector((s * 0.003, math.cos(a) * 0.0055, math.sin(a) * 0.0055)))) for a in (0, 1.57, 3.14, 4.71)]; m.face(e, (0.2, 0.2, 0.22))
    for k in range(7):  # a cauda em leque
        a = (k - 3) * (0.05 if pouso else 0.1); d = Vector((math.sin(a), -math.cos(a), -0.05)); l = Vector((d.y, -d.x, 0)).normalized(); o = Vector((0, -0.14, 0.006 - abs(k - 3) * 0.002)); L = 0.165 - abs(k - 3) * 0.008; V = [m.b.verts.new(mtx @ v) for v in (o - l * 0.008, o + l * 0.008, o + d * L * 0.85 + l * 0.017, o + d * L, o + d * L * 0.85 - l * 0.017)]; m.face(V, AZUL if k % 2 else PRETO)
def asa(m, s):
    """aberta: bracao, mao e as penas separadas na ponta. u = distancia ao ombro, com o sinal do lado"""
    def v(x, y, z=0.0): return m.b.verts.new((s * x, y, 0.03 + z))
    F = [(0.03, 0.085, -0.055), (0.13, 0.115, -0.095), (0.25, 0.14, -0.09), (0.33, 0.125, -0.07), (0.4, 0.1, -0.02)]; L = [(v(x, a, 0.004), v(x, (a * 0.4 + b * 0.6), 0.012), v(x, b, 0.0), x) for x, a, b in F]
    for i in range(4):
        p, q = L[i], L[i + 1]; u = s * p[3], s * q[3]
        for k in range(2): m.face((p[k], p[k + 1], q[k + 1], q[k]), PRETO if k else AZUL, (u[0], u[0], u[1], u[1]))
    def pena(x, y, ang, c, w, z=0.0):
        d = Vector((math.sin(ang), -math.cos(ang))); l = Vector((d.y, -d.x)); q = lambda t, a: v(x + d.x * c * t + l.x * a, y + d.y * c * t + l.y * a, z); P = [q(0, -w * 0.5), q(0, w * 0.5), q(0.6, w * 0.62), q(0.93, w * 0.4), q(1, 0), q(0.9, -w * 0.45), q(0.6, -w * 0.55)]; m.face(P, AZUL if R.random() < 0.4 else PRETO, [p.co.x for p in P])
    for k in range(9): t = k / 8; pena(0.045 + 0.28 * t, -0.045 - 0.035 * math.sin(t * 3), 0.02 + 0.22 * t, 0.1 + 0.015 * t, 0.037, 0.001 * (k % 2))
    for k, (an, c) in enumerate(((0.38, 0.14), (0.58, 0.165), (0.8, 0.185), (1.02, 0.195), (1.23, 0.19), (1.42, 0.17))): pena(0.33 + 0.014 * k, -0.045 + 0.026 * k, an, c, 0.025, 0.002 * k)
mc = Malha(); corpo(mc); asa(mc, -1); asa(mc, 1); voo = mc.objeto("corvo_voo", M_CORVO)
mp = Malha(); G = Matrix.Translation((0, 0, 0.13)) @ Matrix.Rotation(0.5, 4, "X"); corpo(mp, G, True)
for s in (-1, 1):  # asas fechadas, coladas no corpo, e as pernas
    mp.tubo([(G @ Vector((s * (0.048 - 0.02 * t), 0.09 - 0.33 * t, 0.022 - 0.006 * t)), 0.014 * (1 - t * 0.7), 0.045 * math.sin(math.pi * min(1, 0.25 + t * 0.72)) + 0.004, 0.045 * math.sin(math.pi * min(1, 0.25 + t * 0.72)) + 0.004, (s, 0.1, 0), G.to_3x3() @ Vector((0, 0.1, 1))) for t in (0, 0.2, 0.45, 0.7, 0.9, 1)], 8, AZUL)
    mp.tubo([((s * 0.022, -0.012, z), 0.005, 0.005, 0.005, (1, 0, 0), (0, 1, 0)) for z in (0.1, 0.05, 0.004)], 5, BICO)
    for a in (-0.5, 0, 0.5, 3.14): d = Vector((math.sin(a), math.cos(a), 0)) * 0.038; o = Vector((s * 0.022, -0.012, 0.004)); l = Vector((d.y, -d.x, 0)) * 0.09; mp.face([mp.b.verts.new(q) for q in (o - l, o + l, o + d)], BICO)
pouso = mp.objeto("corvo_pouso", M_CORVO)
mq = Malha(); mq.face([mq.b.verts.new((x, y, z)) for x, y, z in ((0, -0.07, 0), (0.013, -0.03, 0.004), (0.012, 0.03, 0.006), (0, 0.06, 0), (-0.012, 0.03, 0.006), (-0.013, -0.03, 0.004))], PRETO); pena = mq.objeto("pena", M_CORVO)

# ---------------------------------------------------------------- a pintura da boneca: porcelana velha, rachada e suja (assada numa imagem)
TODAS = list(bon.values())
for o in bpy.data.objects: o.select_set(False)
for i, o in enumerate(TODAS): o.select_set(True)
bpy.context.view_layer.objects.active = TODAS[0]; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.006, area_weight=0.3); bpy.ops.object.mode_set(mode="OBJECT")
nt = M_BON.node_tree; N, L = nt.nodes.new, nt.links.new; bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); gc = N("ShaderNodeTexCoord"); ob = N("ShaderNodeObjectInfo")
pos = N("ShaderNodeVectorMath"); pos.operation = "ADD"; L(gc.outputs["Object"], pos.inputs[0]); cmb = N("ShaderNodeCombineXYZ"); L(ob.outputs["Random"], cmb.inputs[0]); mu = N("ShaderNodeVectorMath"); mu.operation = "SCALE"; mu.inputs["Scale"].default_value = 23; L(cmb.outputs[0], mu.inputs[0]); L(mu.outputs[0], pos.inputs[1])
def ruido(esc, det=6): n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = esc; n.inputs["Detail"].default_value = det; L(pos.outputs[0], n.inputs["Vector"]); return n
def rampa(e, *ps):
    r = N("ShaderNodeValToRGB"); L(e, r.inputs[0]); el = r.color_ramp.elements
    while len(el) < len(ps): el.new(0.5)
    for x, (p, c) in zip(el, ps): x.position = p; x.color = (c, c, c, 1)
    return r.outputs[0]
def vezes(a, b, modo="MULTIPLY", f=1.0): x = N("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = modo; (x.inputs[0].__setattr__("default_value", f) if isinstance(f, float) else L(f, x.inputs[0])); [L(v, x.inputs[k]) if hasattr(v, "links") else x.inputs[k].__setattr__("default_value", (*v, 1)) for k, v in ((6, a), (7, b))]; return x.outputs[2]
torto = N("ShaderNodeVectorMath"); torto.operation = "ADD"; L(pos.outputs[0], torto.inputs[0]); w = N("ShaderNodeVectorMath"); w.operation = "SCALE"; w.inputs["Scale"].default_value = 0.035; L(ruido(14).outputs["Color"], w.inputs[0]); L(w.outputs[0], torto.inputs[1])
def racha(esc, larg): v = N("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = esc; L(torto.outputs[0], v.inputs["Vector"]); return rampa(v.outputs["Distance"], (0, 0.0), (larg, 1.0))
base = vezes((0.66, 0.6, 0.52), rampa(ruido(3.5).outputs[0], (0.3, 0.62), (0.7, 1.0))); base = vezes(base, rampa(ruido(40, 3).outputs[0], (0.35, 0.86), (0.6, 1.0)))
onde = rampa(ruido(5, 2).outputs[0], (0.46, 0.0), (0.56, 1.0)); base = vezes(base, vezes((1, 1, 1), racha(9, 0.035), f=onde)); base = vezes(base, vezes((1, 1, 1), racha(26, 0.05), f=rampa(ruido(7, 2).outputs[0], (0.52, 0.0), (0.64, 0.7))))
lasca = rampa(ruido(11, 8).outputs[0], (0.62, 0.0), (0.64, 1.0)); base = vezes(base, (0.13, 0.095, 0.07), "MIX", lasca)
ao = N("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = 0.09; ao.samples = 16; base = vezes(base, vezes((0.16, 0.11, 0.085), (1, 1, 1), "MIX", rampa(ao.outputs["AO"], (0.35, 0.0), (0.85, 1.0))))
em = N("ShaderNodeEmission"); L(base, em.inputs[0]); sai = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"); im = bpy.data.images.new("boneca", 1024, 1024); ti = N("ShaderNodeTexImage"); ti.image = im; nt.nodes.active = ti; L(em.outputs[0], sai.inputs["Surface"])
cena.render.engine = "CYCLES"; cena.cycles.samples = 24; cena.render.bake.margin = 6; [o.hide_set(False) for o in TODAS]
for i, o in enumerate(TODAS): o.location = (i * 2 + 5, 0, 0)  # longe uma da outra (e dos corvos), para nao sujar a vizinha
bpy.ops.object.bake(type="EMIT"); im.filepath_raw = pintura; im.file_format = "PNG"; im.save()
L(bs.outputs[0], sai.inputs["Surface"]); ti2 = N("ShaderNodeTexImage"); ti2.image = im; L(ti2.outputs[0], bs.inputs["Base Color"])
for o in TODAS: o.location = (0, 0, 0); o.select_set(False)
bpy.ops.object.select_all(action="SELECT"); bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", export_yup=True, export_apply=True, export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True, export_all_vertex_colors=False, export_image_format="NONE", export_materials="EXPORT")
print("tri", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH"})

if foto:  # a boneca de pe, de quatro, e os corvos, para conferir
    def poe(nome, mtx): o = bpy.data.objects.new("f", (bon.get(nome) or bpy.data.objects[nome]).data); cena.collection.objects.link(o); o.matrix_world = mtx
    def membro(a, b, c, n1, n2, n3, ponta):
        a, b, c = map(Vector, (a, b, c))
        for p, q, n in ((a, b, n1), (b, c, n2)): z = (p - q).normalized(); x = z.cross(Vector((0, -1, 0.01))).normalized(); y = z.cross(x); poe(n, Matrix.Translation(p) @ Matrix((x, y, z)).transposed().to_4x4())
        poe(n3, Matrix.Translation(c) @ ponta)
    for o in list(bpy.data.objects): o.hide_render = True
    for n, z in (("quadril", 1.14), ("barriga", 1.31), ("peito", 1.42), ("pescoco", 1.78)): poe(n, Matrix.Translation((0, 0, z)))
    C = Matrix.Translation((0, 0.01, 1.885)) @ Matrix.Rotation(0.35, 4, "Y") @ Matrix.Rotation(0.2, 4, "Z"); poe("cabeca", C); poe("b_ramo", C)
    for s in (-1, 1): membro((s * 0.085, 0, 1.08), (s * 0.1, 0.03, 0.6), (s * 0.1, 0, 0.17), "coxa", "canela", "pe", Matrix()); membro((s * 0.178, 0, 1.695), (s * 0.26, -0.05, 1.3), (s * 0.27, 0.08, 0.9), "braco", "antebraco", "mao", Matrix.Rotation(0.3, 4, "X"))
    poe("corvo_voo", Matrix.Translation((1.0, 0.2, 1.5)) @ Matrix.Rotation(0.5, 4, "X") @ Matrix.Rotation(-0.5, 4, "Z")); poe("corvo_pouso", Matrix.Translation((0.85, 0.2, 0.9)) @ Matrix.Rotation(0.8, 4, "Z")); poe("lirio", Matrix.Translation((0.9, 0.2, 0.3)))
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cena.collection.objects.link(c); cena.camera = c; c.location = (1.3, 3.6, 1.6); c.rotation_euler = (Vector((0.42, 0, 1.06)) - c.location).to_track_quat("-Z", "Y").to_euler(); c.data.lens = 42
    for p, w, t in (((2.5, 2.5, 3.5), 160, 2), ((-3, 1, 2), 50, 3)): l = bpy.data.lights.new("l", "AREA"); l.energy = w; l.size = t; o = bpy.data.objects.new("l", l); cena.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, 1)) - o.location).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0.18, 0.2, 0.21, 1); cena.cycles.samples = 24; cena.cycles.use_denoising = True; cena.render.resolution_x = 1100; cena.render.resolution_y = 900; cena.render.filepath = foto; bpy.ops.render.render(write_still=True)

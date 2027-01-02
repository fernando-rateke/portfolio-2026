"""Quem vive na cidade: os corvos, a pena e o lirio que brota. Tudo modelado aqui (a boneca e de boneca.py).

O corvo voando guarda na coordenada u quanto cada ponto esta longe do ombro (a asa bate no shader).

Uso: vida.py SAIDA.glb     Medidas em metros; frente = +y (no site, -z)."""
import math, os, random, sys
import bpy
import bmesh
from mathutils import Matrix, Vector
saida = os.path.abspath(sys.argv[1])
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; R = random.Random(11)


def material(nome, cor, rug=0.5):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = rug; return m
M_CORVO, M_FLOR = material("corvo", (0.02, 0.02, 0.025), 0.4), material("lirio", (0.5, 0.01, 0.015), 0.5)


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

bpy.ops.object.select_all(action="SELECT"); bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", export_yup=True, export_apply=True, export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True, export_all_vertex_colors=False, export_image_format="NONE", export_materials="EXPORT")
print("tri", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH"})

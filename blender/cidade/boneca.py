"""A boneca do beco: um manequim errado, com um segundo par de pernas no lugar dos bracos e da cabeca.
Modelada do zero, por formulas: cada perna e cada osso e uma funcao, e tudo se funde numa pele so. Pele de gesso velho,
rachada e encardida, panos sujos enrolados, pontas cortadas. Quem move e o site (public/cidade/vida.js), pelos ossos
OSSOS; aqui ela nasce em pe, com as pernas de cima apontando para o alto.

Uso: PYTHONPATH=(scikit-image) boneca.py PASTA [foto]     Medidas em metros; frente = +y (no site, -z)."""
import math, os, sys
import numpy as np
from skimage.measure import marching_cubes
import bpy
from mathutils import Vector
pasta = os.path.abspath(sys.argv[1]); H = 0.004; rng = np.random.default_rng(4)
X0, X1, Y0, Y1, Z0, Z1 = -0.25, 0.25, -0.2, 0.22, -0.02, 2.26
xs, ys, zs = np.arange(X0, X1, H, np.float32), np.arange(Y0, Y1, H, np.float32), np.arange(Z0, Z1, H, np.float32)
X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij", sparse=True)


def ruido(passo, sem, oit=3):  # ruido liso em 3D, somando oitavas
    r, tot = np.random.default_rng(sem), 0; f = np.zeros((len(xs), len(ys), len(zs)), np.float32)
    for o in range(oit):
        p = passo / 2 ** o; g = r.standard_normal([int((b - a) / p) + 4 for a, b in ((X0, X1), (Y0, Y1), (Z0, Z1))]).astype(np.float32)
        for eixo, (v, a) in enumerate(((xs, X0), (ys, Y0), (zs, Z0))):
            q = (v - a) / p + 1; i = q.astype(int); t = (q - i).astype(np.float32); t = t * t * (3 - 2 * t); fo = [1, 1, 1]; fo[eixo] = -1; t = t.reshape(fo); g = np.take(g, i, eixo) * (1 - t) + np.take(g, i + 1, eixo) * t
        f += g * 0.5 ** o; tot += 0.5 ** o
    return f / tot


def perfil(P):
    """uma coluna vertical: P = (z, meia largura, frente, tras, x, y). Devolve a distancia aproximada ate a pele"""
    P = sorted(P); z = np.array([p[0] for p in P]); m = np.gradient(np.array([p[1:] for p in P]), z, axis=0); i = np.clip(np.searchsorted(z, zs) - 1, 0, len(z) - 2); d = (z[i + 1] - z[i]); t = np.clip((zs - z[i]) / d, 0, 1)
    V = np.array([p[1:] for p in P]); h = lambda c: ((2 * t ** 3 - 3 * t ** 2 + 1) * V[i, c] + (t ** 3 - 2 * t ** 2 + t) * d * m[i, c] + (-2 * t ** 3 + 3 * t ** 2) * V[i + 1, c] + (t ** 3 - t ** 2) * d * m[i + 1, c]).astype(np.float32).reshape(1, 1, -1)
    rx, rf, rt, cx, cy = (h(c) for c in range(5)); dy = Y - cy; ry = np.where(dy > 0, rf, rt); k = np.sqrt(((X - cx) / rx) ** 2 + (dy / ry) ** 2); f = (k - 1) * np.minimum(rx, ry)
    fora = np.maximum(z[0] - Z, Z - z[-1]); return np.where(fora > 0, np.sqrt(np.maximum(f, 0) ** 2 + fora ** 2), np.maximum(f, fora))
def bola(c, r): q = np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2); return (q - 1) * min(r)
def une(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
def tira(a, b, k): h = np.maximum(k - np.abs(-b - a), 0) / k; return np.maximum(a, -b) + h * h * k * 0.25


# ---- o corpo. Junta do quadril em z 0,94; joelho 0,50; as pernas de cima nascem em 1,42 e dobram em 1,85
def perna(s):  # s = lado
    x = s * 0.088; L = [(0.97, 0.07, 0.07, 0.085, s * 0.082, 0), (0.88, 0.083, 0.086, 0.092, x, 0), (0.78, 0.08, 0.088, 0.082, x, 0.004), (0.66, 0.066, 0.074, 0.066, x, 0.006), (0.56, 0.053, 0.056, 0.05, x * 0.97, 0.004), (0.5, 0.05, 0.053, 0.046, x * 0.96, 0.004),
         (0.44, 0.047, 0.045, 0.05, x * 0.96, 0), (0.35, 0.052, 0.04, 0.066, x * 0.97, -0.006), (0.26, 0.044, 0.035, 0.054, x * 0.96, -0.008), (0.17, 0.031, 0.029, 0.035, x * 0.94, -0.006), (0.115, 0.028, 0.028, 0.032, x * 0.93, -0.004)]
    f = perfil(L); f = une(f, bola((x * 0.96, 0.04, 0.505), (0.03, 0.022, 0.038)), 0.03); f = tira(f, bola((x * 0.96, -0.068, 0.49), (0.022, 0.03, 0.05)), 0.03)
    for dx in (-0.016, 0.018): f = une(f, bola((x + dx, -0.045, 0.365), (0.024, 0.03, 0.075)), 0.03)
    if s < 0: f = une(f, perfil([(0.13, 0.028, 0.028, 0.032, x * 0.93, -0.002), (0.09, 0.034, 0.045, 0.034, x * 0.93, 0.004), (0.05, 0.036, 0.042, 0.022, x * 0.93, 0.02), (0.02, 0.028, 0.026, 0.016, x * 0.93, 0.032), (0.0, 0.014, 0.012, 0.01, x * 0.93, 0.036)]), 0.02)  # o pe em ponta
    else: f = une(f, perfil([(0.13, 0.03, 0.03, 0.034, x * 0.93, -0.003), (0.06, 0.033, 0.035, 0.034, x * 0.93, 0), (0.005, 0.03, 0.033, 0.03, x * 0.93, 0.002)]), 0.02)                                                                            # o outro e um toco enfaixado
    return f
def perna_cima(s, fim):  # a mesma perna, de ponta-cabeca, cortada na canela. O joelho olha para as costas: assim ela dobra para a frente
    global Y; Y = -Y; f = _cima(s, fim); Y = -Y; return f
def _cima(s, fim):
    x = s * 0.085; L = [(1.34, 0.055, 0.06, 0.07, s * 0.07, 0), (1.44, 0.076, 0.08, 0.086, x, 0), (1.53, 0.079, 0.086, 0.082, x * 1.02, 0.003), (1.66, 0.066, 0.073, 0.066, x * 1.06, 0.005), (1.78, 0.052, 0.056, 0.05, x * 1.1, 0.004), (1.85, 0.049, 0.053, 0.046, x * 1.12, 0.003), (1.91, 0.047, 0.045, 0.051, x * 1.13, 0), (2.0, 0.052, 0.041, 0.064, x * 1.14, -0.005), (2.1, 0.046, 0.037, 0.055, x * 1.14, -0.007), (2.24, 0.036, 0.032, 0.041, x * 1.14, -0.006)]
    f = perfil(L); f = une(f, bola((x * 1.12, 0.04, 1.845), (0.03, 0.021, 0.038)), 0.03); f = tira(f, bola((x * 1.12, -0.066, 1.86), (0.022, 0.03, 0.05)), 0.03)
    corte = (Z - fim) + (X - x * 1.14) * 0.22 * s + Y * 0.3; f = np.maximum(f, corte); return tira(f, bola((x * 1.14, -0.008, fim + 0.012), (0.033, 0.033, 0.03)), 0.006)  # a ponta cortada, oca
tronco = perfil([(0.86, 0.05, 0.035, 0.05, 0, 0), (0.9, 0.13, 0.075, 0.095, 0, -0.006), (0.96, 0.165, 0.09, 0.115, 0, -0.004), (1.03, 0.156, 0.084, 0.1, 0, 0), (1.1, 0.126, 0.075, 0.072, 0, 0.004), (1.16, 0.108, 0.068, 0.06, 0, 0.005), (1.22, 0.112, 0.07, 0.065, 0, 0.003), (1.3, 0.134, 0.082, 0.082, 0, 0), (1.38, 0.15, 0.084, 0.092, 0, -0.002), (1.45, 0.13, 0.066, 0.078, 0, -0.004), (1.49, 0.06, 0.04, 0.05, 0, -0.004)])
for s in (-1, 1):
    tronco = une(tronco, bola((s * 0.128, 0.045, 1.045), (0.018, 0.034, 0.045)), 0.05); tronco = une(tronco, bola((s * 0.072, -0.07, 0.915), (0.072, 0.058, 0.075)), 0.04)       # ossos do quadril, atras
tronco = tira(tronco, bola((0, 0.085, 1.13), (0.07, 0.022, 0.05)), 0.05); tronco = tira(tronco, bola((0, -0.085, 1.17), (0.012, 0.03, 0.13)), 0.03); tronco = tira(tronco, bola((0, 0.078, 1.118), (0.008, 0.014, 0.011)), 0.01)
tronco = tira(tronco, bola((0, 0.1, 1.5), (0.035, 0.05, 0.06)), 0.04)
pele = tronco
for s in (-1, 1): pele = une(pele, perna(s), 0.045); pele = une(pele, perna_cima(s, 2.2 if s > 0 else 2.13), 0.045)
# ---- os panos: faixas tortas coladas na pele, uma por cima da outra, com dobras
n1, n2, n3 = ruido(0.05, 1), ruido(0.016, 2, 2), ruido(0.11, 3, 2); pano = np.full_like(pele, 9); dobra = np.sin((Z * 1.0 + X * 0.35 + n1 * 0.02) * 260) * 0.0016
def faixa(z0, z1, ix, iy, e, lado=0, x0=0.0):
    global pano
    w = Z + X * ix + Y * iy + n1 * 0.012; f = np.maximum(pele - e - dobra - n2 * 0.002, np.maximum(z0 - w, w - z1))
    if lado: f = np.maximum(f, x0 - X * lado)
    pano = np.minimum(pano, f)
for k in range(5): z = 1.235 + k * 0.043; faixa(z, z + 0.058, rng.uniform(-0.45, 0.45), rng.uniform(-0.25, 0.25), 0.008 + 0.0035 * (k % 3))  # o peito
for s in (-1, 1):
    for z, n, e in (((1.47, 2, 0.008), (1.6, 1, 0.007), (1.9, 2, 0.007), (0.8, 1, 0.007)) if s < 0 else ((1.47, 3, 0.008), (1.74, 2, 0.007), (0.84, 2, 0.008), (0.43, 1, 0.006), (0.01, 4, 0.008))):
        for k in range(n): faixa(z + k * 0.034, z + k * 0.034 + 0.046, rng.uniform(-0.5, 0.5), rng.uniform(-0.35, 0.35), e + 0.003 * (k % 2), s, 0.004)
for k in range(5): faixa(0.825 + k * 0.045, 0.89 + k * 0.045, rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), 0.008 + 0.003 * (k % 2))           # o quadril, todo coberto
lasca = np.clip((n3 - 0.05) * 7, 0, 1) * 0.0022; corpo = pele + n1 * 0.0022 + n2 * 0.0006 - lasca  # o gesso que ainda nao caiu fica um pouco acima
f = np.minimum(corpo, pano); V, F, _, _ = marching_cubes(f, 0.0, spacing=(H,) * 3); V = V + np.array((X0, Y0, Z0)); i = tuple(np.clip(np.round((V - (X0, Y0, Z0)) / H).astype(int).T, 0, np.array(f.shape)[:, None] - 1))
marca = np.stack([(pano[i] < corpo[i] + 0.0008), lasca[i] / 0.0022, np.zeros(len(V)), np.ones(len(V))], 1).astype(np.float32); print("pele fina", len(F))

# ---------------------------------------------------------------- no Blender: a versao leve, a pintura e o relevo
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; cena.render.engine = "CYCLES"
def objeto(nome, V, F): me = bpy.data.meshes.new(nome); me.from_pydata(V.tolist(), [], F[:, ::-1].tolist()); me.polygons.foreach_set("use_smooth", [True] * len(F)); o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); return o
alta = objeto("alta", V, F); a = alta.data.attributes.new("marca", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", marca.ravel())
def usa(o): bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
baixa = alta.copy(); baixa.data = alta.data.copy(); baixa.name = "boneca"; cena.collection.objects.link(baixa); usa(baixa)
m = baixa.modifiers.new("s", "SMOOTH"); m.factor = 0.5; m.iterations = 3; d = baixa.modifiers.new("d", "DECIMATE"); d.ratio = 11000 / len(F); [bpy.ops.object.modifier_apply(modifier=x) for x in ("s", "d")]
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004, area_weight=0.4); bpy.ops.object.mode_set(mode="OBJECT"); print("leve", len(baixa.data.polygons))
mt = bpy.data.materials.new("alta"); mt.use_nodes = True; nt = mt.node_tree; N, L = nt.nodes.new, nt.links.new; alta.data.materials.append(mt); sai = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"); gc = N("ShaderNodeTexCoord"); sp = N("ShaderNodeSeparateXYZ"); L(gc.outputs["Object"], sp.inputs[0])
at = N("ShaderNodeAttribute"); at.attribute_name = "marca"; sm = N("ShaderNodeSeparateColor"); L(at.outputs["Color"], sm.inputs[0]); PANO, GESSO = sm.outputs[0], sm.outputs[1]
def ru(esc, det=6, rug=0.55, alonga=1.0): mp = N("ShaderNodeMapping"); L(gc.outputs["Object"], mp.inputs[0]); mp.inputs["Scale"].default_value = (1, 1, alonga); n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = esc; n.inputs["Detail"].default_value = det; n.inputs["Roughness"].default_value = rug; L(mp.outputs[0], n.inputs["Vector"]); return n.outputs[0]
def ra(e, *ps):
    r = N("ShaderNodeValToRGB"); L(e, r.inputs[0]); el = r.color_ramp.elements
    while len(el) < len(ps): el.new(0.5)
    for x, (p, c) in zip(el, ps): x.position = p; x.color = (*(c if isinstance(c, tuple) else (c, c, c)), 1)
    return r.outputs[0]
def mi(a, b, f=1.0, modo="MIX"):
    x = N("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = modo
    for k, v in ((0, f), (6, a), (7, b)):
        if hasattr(v, "links"): L(v, x.inputs[k])
        else: x.inputs[k].default_value = (*v, 1) if isinstance(v, tuple) else v
    return x.outputs[2]
def zona(a, b): r = N("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; L(sp.outputs[2], r.inputs[0]); r.inputs[1].default_value = a; r.inputs[2].default_value = b; return r.outputs[0]
vz = lambda a, b: mi(a, b, 1.0, "MULTIPLY")
to = N("ShaderNodeVectorMath"); to.operation = "ADD"; L(gc.outputs["Object"], to.inputs[0]); q = N("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = 18; L(gc.outputs["Object"], q.inputs["Vector"]); w = N("ShaderNodeVectorMath"); w.operation = "SCALE"; w.inputs["Scale"].default_value = 0.03; L(q.outputs["Color"], w.inputs[0]); L(w.outputs[0], to.inputs[1])
def racha(esc, larg): v = N("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = esc; L(to.outputs[0], v.inputs["Vector"]); return ra(v.outputs["Distance"], (0, 0.0), (larg, 1.0))
# carne de gesso encardida; por cima, as placas claras que ainda nao cairam, todas rachadas; depois a sujeira que escorre
carne = mi((0.26, 0.17, 0.12), (0.125, 0.07, 0.046), ra(ru(7), (0.36, 0.0), (0.64, 1.0))); carne = mi(carne, (0.13, 0.022, 0.016), ra(ru(4.5, 5), (0.52, 0.0), (0.68, 0.75)))
placa = vz((0.56, 0.5, 0.41), ra(ru(9), (0.3, 0.55), (0.7, 1.0))); placa = vz(placa, mi((0.22, 0.14, 0.1), (1, 1, 1), racha(30, 0.06))); placa = vz(placa, mi((0.5, 0.4, 0.33), (1, 1, 1), racha(75, 0.08))); cor = mi(carne, placa, ra(GESSO, (0.25, 0.0), (0.7, 0.92)))
tecido = mi((0.2, 0.155, 0.112), (0.085, 0.058, 0.04), ra(ru(10, 7), (0.35, 0.0), (0.62, 1.0))); tecido = mi(tecido, (0.075, 0.014, 0.01), ra(ru(6, 5), (0.58, 0.0), (0.7, 0.8))); tr = N("ShaderNodeTexWave"); tr.inputs["Scale"].default_value = 130; tr.bands_direction = "Z"; L(gc.outputs["Object"], tr.inputs["Vector"]); tecido = vz(tecido, ra(tr.outputs[0], (0.2, 0.72), (0.8, 1.0))); cor = mi(cor, tecido, PANO)
cor = vz(cor, ra(ru(26, 8, 0.7, 0.16), (0.36, (0.3, 0.24, 0.2)), (0.58, (1, 1, 1)))); cor = vz(cor, ra(ru(90, 3), (0.3, 0.6), (0.6, 1.0)))
cor = vz(cor, mi((0.1, 0.085, 0.08), (1, 1, 1), zona(0.02, 0.42))); cor = vz(cor, mi((1, 1, 1), (0.3, 0.2, 0.17), zona(2.06, 2.19)))  # as pontas apodrecidas
ge = N("ShaderNodeNewGeometry"); cor = vz(cor, ra(ge.outputs["Pointiness"], (0.44, 0.3), (0.5, 1.0), (0.58, 1.25))); ao = N("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = 0.1; ao.samples = 12; cor = vz(cor, ra(ao.outputs["AO"], (0.25, (0.12, 0.08, 0.06)), (0.9, (1, 1, 1))))
em = N("ShaderNodeEmission"); L(cor, em.inputs[0]); bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); bs.inputs["Roughness"].default_value = 0.62
alt = N("ShaderNodeMath"); alt.operation = "ADD"; L(vz(racha(30, 0.06), ra(GESSO, (0.25, 0.0), (0.7, 1.0))), alt.inputs[0]); L(ru(60, 6), alt.inputs[1]); bu = N("ShaderNodeBump"); bu.inputs["Distance"].default_value = 0.0025; bu.inputs["Strength"].default_value = 0.7; L(alt.outputs[0], bu.inputs["Height"]); L(bu.outputs[0], bs.inputs["Normal"])
ml = bpy.data.materials.new("boneca"); ml.use_nodes = True; baixa.data.materials.clear(); baixa.data.materials.append(ml); cena.render.bake.use_selected_to_active = True; cena.render.bake.cage_extrusion = 0.012; cena.render.bake.max_ray_distance = 0.03; cena.render.bake.margin = 8
bpy.ops.object.select_all(action="DESELECT"); alta.select_set(True); baixa.select_set(True); bpy.context.view_layer.objects.active = baixa; IM = {}
for nome, tipo, am in (("cor", "EMIT", 12), ("relevo", "NORMAL", 6)):
    L((em if tipo == "EMIT" else bs).outputs[0], sai.inputs["Surface"]); cena.cycles.samples = am; im = IM[nome] = bpy.data.images.new(nome, 1024, 1024, float_buffer=False, is_data=tipo == "NORMAL"); ti = ml.node_tree.nodes.new("ShaderNodeTexImage"); ti.image = im; ml.node_tree.nodes.active = ti; bpy.ops.object.bake(type=tipo); im.filepath_raw = os.path.join(pasta, "boneca-%s.png" % nome); im.file_format = "PNG"; im.save(); print(nome)
usa(baixa); bpy.ops.export_scene.gltf(filepath=os.path.join(pasta, "boneca.glb"), use_selection=True, export_format="GLB", export_yup=True, export_image_format="NONE", export_materials="EXPORT"); print("ok")
if len(sys.argv) > 2:  # a versao leve, com a pintura, para conferir
    b = next(n for n in ml.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); nn = ml.node_tree.nodes; b.inputs["Roughness"].default_value = 0.6; im = {n.image.name: n for n in nn if n.type == "TEX_IMAGE"}; ml.node_tree.links.new(im["cor"].outputs[0], b.inputs["Base Color"]); nm = nn.new("ShaderNodeNormalMap"); ml.node_tree.links.new(im["relevo"].outputs[0], nm.inputs["Color"]); ml.node_tree.links.new(nm.outputs[0], b.inputs["Normal"]); alta.hide_render = True
    for x, r in ((-0.55, 0.5), (0.55, math.pi + 0.5)): o = baixa.copy(); cena.collection.objects.link(o); o.location = (x, 0, 0); o.rotation_euler = (0, 0, r)
    baixa.hide_render = True
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cena.collection.objects.link(c); cena.camera = c; c.location = (0, 5.4, 1.35); c.rotation_euler = (Vector((0, 0, 1.1)) - c.location).to_track_quat("-Z", "Y").to_euler(); c.data.lens = 66
    for p, e, t in (((2.5, 2.5, 3.5), 130, 1.2), ((-3, 1, 2), 30, 3)): l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = t; o = bpy.data.objects.new("l", l); cena.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, 1.1)) - o.location).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0.2, 0.22, 0.23, 1); cena.cycles.samples = 24; cena.cycles.use_denoising = True; cena.render.resolution_x = 900; cena.render.resolution_y = 1000; cena.render.filepath = os.path.join(pasta, "foto.png"); bpy.ops.render.render(write_still=True)

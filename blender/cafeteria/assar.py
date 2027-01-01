"""Assa a luz da cafeteria: um mapa de luz (o que e grande) e a cor dos vertices (o que e miudo), e exporta o .glb do site.

Valores guardados como raiz(v / K): K = 4 para luz, 16 para o que brilha. Uso: assar.py sala.blend SAIDA [tamanho] [amostras]
Gera SAIDA.glb (ainda sem compressao), SAIDA-luz.png e SAIDA.json
"""
import json, math, os, sys, time
import bpy, numpy as np
arq, saida = sys.argv[1:3]; TAM = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; AM = int(sys.argv[4]) if len(sys.argv) > 4 else 256
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(arq)); s = bpy.context.scene; t0 = time.time()
s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 6; s.cycles.use_denoising = False; s.cycles.sample_clamp_indirect = 3; s.cycles.use_adaptive_sampling = False
obs = {o.name: o for o in bpy.data.objects if o.type == "MESH"}
BRILHA = ("luz", "papel"); SEM = ("vidro", "porta_a_v", "porta_b_v"); COR = ("miudo", "flores", "noren_0", "noren_1", "noren_2", "noren_3")
for m in bpy.data.materials:   # o metal nao tem luz difusa: para assar, tudo vira fosco
    if m.use_nodes:
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if b: [m.node_tree.links.remove(l) for l in b.inputs["Metallic"].links]; b.inputs["Metallic"].default_value = 0


def so(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o


def gravar(me, v, K):  # grava a cor codificada e deixa so ela na malha
    for c in list(me.color_attributes): me.color_attributes.remove(c)
    a = me.color_attributes.new("Luz", "FLOAT_COLOR", "CORNER"); e = np.ones((len(v), 4), np.float32); e[:, :3] = np.sqrt(np.clip(v[:, :3] / K, 0, 1)); a.data.foreach_set("color", e.ravel()); me.color_attributes.active_color = a; me.color_attributes.render_color_index = 0


bk = s.render.bake; bk.use_pass_direct = bk.use_pass_indirect = True
# ---- o mapa de luz
o = obs["mapa"]; so(o); me = o.data; uv = me.uv_layers.new(name="luz"); me.uv_layers.active = uv
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=2.2 / TAM, margin_method="FRACTION", area_weight=0.0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
img = bpy.data.images.new("luz", TAM, TAM, alpha=False, float_buffer=True); img.colorspace_settings.name = "Non-Color"
for m in me.materials: n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = img; m.node_tree.nodes.active = n; n.select = True
a = np.empty(len(me.loops) * 2, np.float32); me.uv_layers["luz"].data.foreach_get("uv", a); a = a.reshape(-1, 2); ar = 0.0
for p in me.polygons: q = a[list(p.loop_indices)]; ar += 0.5 * abs(np.dot(q[:, 0], np.roll(q[:, 1], 1)) - np.dot(q[:, 1], np.roll(q[:, 0], 1)))
print("ocupacao do mapa", round(ar, 2), "area", round(sum(p.area for p in me.polygons), 1), "m2", flush=True)
s.cycles.samples = AM; bk.use_pass_color = False; bk.target = "IMAGE_TEXTURES"; bk.margin = 6; bk.margin_type = "EXTEND"; bpy.ops.object.bake(type="DIFFUSE"); print("mapa", round(time.time() - t0), "s", flush=True)
px = np.empty(TAM * TAM * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(TAM, TAM, 4)[:, :, :3]; np.save(saida + "-bruto.npy", px)
# ---- os vertices
s.cycles.samples = AM * 2; bk.target = "VERTEX_COLORS"
for nome, o in obs.items():
    me = o.data
    if nome == "mapa" or nome in SEM: continue
    if nome in BRILHA: v = np.empty(len(me.loops) * 4, np.float32); me.color_attributes["Cor"].data.foreach_get("color", v); gravar(me, v.reshape(-1, 4), 16); continue
    c = me.color_attributes.new("assado", "FLOAT_COLOR", "CORNER"); me.color_attributes.active_color = c; so(o); bk.use_pass_color = nome in COR; bpy.ops.object.bake(type="DIFFUSE")
    v = np.empty(len(me.loops) * 4, np.float32); me.color_attributes["assado"].data.foreach_get("color", v); v = v.reshape(-1, 4).copy()
    vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi); nr = np.array([q.vector for q in me.corner_normals]); mi = np.zeros(len(me.loops), np.int64)
    if nome == "miudo": k = np.empty(len(me.loops) * 4, np.float32); me.color_attributes["Cor"].data.foreach_get("color", k); mi = (k.reshape(-1, 4)[:, :3] * 997).astype(np.int64).sum(1)
    # cantos do mesmo vertice com a mesma normal (e a mesma tinta) dividem a media: menos ruido e menos vertices repetidos
    ch = np.concatenate([vi[:, None], np.round(nr * 8).astype(np.int64), mi[:, None]], 1); _, g = np.unique(ch, axis=0, return_inverse=True); g = g.ravel(); qt = np.bincount(g)
    for k in range(3): v[:, k] = (np.bincount(g, v[:, k]) / qt)[g]
    gravar(me, v, 4)
print("vertices", round(time.time() - t0), "s", flush=True)
# ---- para o site: das pecas prontas ficam as texturas; do resto, so o nome do material
for m in bpy.data.materials:
    if not m.use_nodes: continue
    pr = "tinta" in m
    for n in list(m.node_tree.nodes):
        if n.type == "TEX_IMAGE" and (not pr): m.node_tree.nodes.remove(n)
        elif pr and n.type == "MIX": b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); de = n.inputs[6].links[0].from_socket; m.node_tree.nodes.remove(n); m.node_tree.links.new(de, b.inputs["Base Color"])
for im in bpy.data.images:
    if im.size[0] > 512 and im.name != "luz" and im.users: im.scale(512, 512)
for l in [o for o in bpy.data.objects if o.type != "MESH"]: bpy.data.objects.remove(l)
me = obs["mapa"].data
for c in list(me.color_attributes): me.color_attributes.remove(c)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(saida + ".glb"), export_image_format="WEBP", export_image_quality=82, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_extras=True)
json.dump({k: [list(x) if hasattr(x, "__len__") else x for x in v] for k, v in s["pontos"].items()}, open(saida + ".json", "w")); print("pronto", round(time.time() - t0), "s")

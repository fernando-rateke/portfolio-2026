"""Fotos da cidade (Cycles, sem placa de video). A nevoa e a mesma do site: cada material some na cor do ar com a distancia.

Uso: /opt/blender/bin/python render.py cidade.blend PASTA_SAIDA ceu.jpg VISTA [amostras] [largura]
"""
import math, os, sys
import bpy
from mathutils import Vector

arq, saida, ceu, vista = sys.argv[1:5]
am = int(sys.argv[5]) if len(sys.argv) > 5 else 48
larg = int(sys.argv[6]) if len(sys.argv) > 6 else 1280
# cada vista: onde a camera esta, para onde olha, a lente (campo vertical em graus) e a densidade da nevoa
VISTAS = {
    "chegada": ((0.3, -30, 1.6), (-0.6, -14, 2.3), 52, 0.030),
    "beco": ((None, -8, 1.6), (None, 4, 2.2), 52, 0.030),
    "cafeteria": ((-1.15, 10.6, 1.6), (-2.9, 18.0, 2.15), 56, 0.030),
    "passagem": ((None, 20.5, 1.55), (None, 30, 2.4), 52, 0.030),
    "patio": ((0.0, 59.5, 3.0), (1.2, 74, 4.9), 56, 0.024),
    "ceu": ((-30, -38, 34), (2, 10, 0), 48, 0.012),
    "alto": ((-20, -40, 21), (2, 4, 0), 44, 0.016),
}
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(arq))
s = bpy.context.scene
p, o, fov, dens = VISTAS[vista]


def suave(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def cx(y): return suave(-30, -14, y) * (1 - suave(40, 57, y)) * (2.7 * math.sin((y + 12) * 0.145) + 0.9 * math.sin((y + 3) * 0.31))


p = Vector((cx(p[1]) if p[0] is None else p[0], p[1], p[2])); o = Vector((cx(o[1]) if o[0] is None else o[0], o[1], o[2]))
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); s.collection.objects.link(cam); s.camera = cam
cam.location = p; cam.rotation_euler = (o - p).to_track_quat("-Z", "Y").to_euler(); cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(fov); cam.data.clip_end = 400
w = bpy.data.worlds.new("ceu"); s.world = w; w.use_nodes = True; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
NEV = (0.235, 0.262, 0.258)
env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(os.path.abspath(ceu)); lp = nt.nodes.new("ShaderNodeLightPath"); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; br = nt.nodes.new("ShaderNodeMix"); br.data_type = "RGBA"; br.blend_type = "MULTIPLY"; br.inputs[0].default_value = 1; br.inputs[7].default_value = (2.9, 3.05, 3.1, 1)
nt.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); nt.links.new(env.outputs[0], br.inputs[6]); nt.links.new(br.outputs[2], mx.inputs[6]); mx.inputs[7].default_value = (*NEV, 1); nt.links.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = 1.0
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree; out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
    if not out or not out.inputs[0].links: continue
    de = out.inputs[0].links[0].from_socket; N = nt.nodes.new; L = nt.links.new
    cd = N("ShaderNodeCameraData"); a = N("ShaderNodeMath"); a.operation = "MULTIPLY"; a.inputs[1].default_value = dens; L(cd.outputs["View Distance"], a.inputs[0])
    b = N("ShaderNodeMath"); b.operation = "MULTIPLY"; L(a.outputs[0], b.inputs[0]); L(a.outputs[0], b.inputs[1]); c = N("ShaderNodeMath"); c.operation = "MULTIPLY"; c.inputs[1].default_value = -1; L(b.outputs[0], c.inputs[0])
    e = N("ShaderNodeMath"); e.operation = "EXPONENT"; L(c.outputs[0], e.inputs[0]); g = N("ShaderNodeMath"); g.operation = "SUBTRACT"; g.inputs[0].default_value = 1; L(e.outputs[0], g.inputs[1])
    l = N("ShaderNodeLightPath"); k = N("ShaderNodeMath"); k.operation = "MULTIPLY"; L(g.outputs[0], k.inputs[0]); L(l.outputs["Is Camera Ray"], k.inputs[1])
    em = N("ShaderNodeEmission"); em.inputs[0].default_value = (*NEV, 1); mi = N("ShaderNodeMixShader"); L(k.outputs[0], mi.inputs[0]); L(de, mi.inputs[1]); L(em.outputs[0], mi.inputs[2]); L(mi.outputs[0], out.inputs[0])
s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = am; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.cycles.use_adaptive_sampling = True
s.render.resolution_x = larg; s.render.resolution_y = int(larg * 9 / 16); s.view_settings.view_transform = "AgX"; s.view_settings.exposure = 0.35 if vista == "alto" else 1.35; s.view_settings.look = "AgX - Medium High Contrast"
s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = 90; s.render.filepath = os.path.join(os.path.abspath(saida), f"{vista}.jpg")
bpy.ops.render.render(write_still=True)

"""A sala vista do meio dela em 360 graus: e o que o balcao, o piso e os metais refletem no site.
Uso: reflexo.py sala.blend SAIDA.png [amostras]. Valores como raiz(v / 16), ja no giro que o three.js espera."""
import math, os, sys
import bpy, numpy as np
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(sys.argv[1])); s = bpy.context.scene; out = os.path.abspath(sys.argv[2])
c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(c); s.camera = c; c.location = (2.55, 3.3, 1.65); c.rotation_euler = (math.pi / 2, 0, 0); c.data.type = "PANO"; c.data.panorama_type = "EQUIRECTANGULAR"; c.data.clip_start = 0.02
for n in ("rua",):   # as luzes de area nao aparecem para a camera; a vitrine ganha a claridade do beco
    for o in [o for o in bpy.data.objects if o.name.startswith(n)]:
        l = o.data; me = bpy.data.meshes.new("j"); a, b = l.size / 2, l.size_y / 2; x, _, z = o.location; me.from_pydata([(x - a, 0.0, z - b), (x + a, 0.0, z - b), (x + a, 0.0, z + b), (x - a, 0.0, z + b)], [], [(0, 1, 2, 3)]); k = bpy.data.objects.new("j", me); s.collection.objects.link(k)
        m = bpy.data.materials.new("j"); m.use_nodes = True; q = next(y for y in m.node_tree.nodes if y.type == "BSDF_PRINCIPLED"); q.inputs["Emission Color"].default_value = (0.34, 0.4, 0.41, 1); q.inputs["Emission Strength"].default_value = 1; q.inputs["Base Color"].default_value = (0, 0, 0, 1); me.materials.append(m)
s.render.engine = "CYCLES"; s.cycles.samples = int(sys.argv[3]) if len(sys.argv) > 3 else 96; s.cycles.use_denoising = True; s.render.resolution_x = 1024; s.render.resolution_y = 512; s.render.image_settings.file_format = "OPEN_EXR"; s.render.filepath = out + ".exr"; bpy.ops.render.render(write_still=True)
i = bpy.data.images.load(out + ".exr"); i.colorspace_settings.name = "Non-Color"; p = np.empty(1024 * 512 * 4, np.float32); i.pixels.foreach_get(p); p = np.roll(p.reshape(512, 1024, 4), -256, axis=1); np.save(out + ".npy", p[:, :, :3]); os.remove(out + ".exr")

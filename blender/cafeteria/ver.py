"""Fotos da cafeteria (Cycles). Uso: ver.py sala.blend PASTA VISTA [amostras] [largura]"""
import math, os, sys
import bpy
from mathutils import Vector
arq, pasta, v = sys.argv[1:4]; am = int(sys.argv[4]) if len(sys.argv) > 4 else 64; lg = int(sys.argv[5]) if len(sys.argv) > 5 else 960
V = {"entrada": ((2.86, 0.72, 1.72), (2.45, 6.2, 1.18), 56), "balcao": ((2.75, 1.5, 1.65), (0.9, 4.0, 1.25), 52), "cabine": ((2.5, 3.4, 1.6), (4.6, 2.5, 1.0), 56), "volta": ((2.7, 5.4, 1.65), (2.3, 0, 1.3), 58), "rua": ((1.4, -2.6, 1.6), (1.6, 2, 1.45), 50)}
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(arq)); s = bpy.context.scene; p, o, f = V[v]; p, o = Vector(p), Vector(o)
c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(c); s.camera = c; c.location = p; c.rotation_euler = (o - p).to_track_quat("-Z", "Y").to_euler(); c.data.sensor_fit = "VERTICAL"; c.data.angle = math.radians(f); c.data.clip_start = 0.02
s.render.engine = "CYCLES"; s.cycles.samples = am; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.render.resolution_x = lg; s.render.resolution_y = int(lg * 9 / 16); s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = 1.0
s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = 92; s.render.filepath = os.path.join(os.path.abspath(pasta), f"sala-{v}.jpg"); bpy.ops.render.render(write_still=True)

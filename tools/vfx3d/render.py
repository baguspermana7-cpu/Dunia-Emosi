# Blender headless: render each sculta .glb as a 16-frame tumble, transparent, saturated (Standard view transform)
import bpy, sys, math, os
from mathutils import Vector, Euler
argv = sys.argv[sys.argv.index('--') + 1:]
src, out, name = argv[0], argv[1], argv[2]
N, PX = 16, 160
TILT = {'leaf': (0.3, 0.22, 1.0), 'rock': (1, 0.6, 0.5), 'ice': (0.35, 0.15, 1), 'blade': (0.08, 0.1, 1), 'star': (0.3, 0.2, 1), 'gem': (0.6, 0.25, 1), 'drop': (0.25, 0.15, 1), 'glove': (1, 0.25, 0.35)}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in sc.objects if o.type == 'MESH']
piv = bpy.data.objects.new('piv', None); sc.collection.objects.link(piv)
lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
for o in objs:
    for v in o.bound_box:
        w = o.matrix_world @ Vector(v); lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
c = (lo + hi) / 2; size = max(hi - lo)
for o in objs:
    o.location -= c; o.parent = piv
piv.scale = (1.0 / size,) * 3
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 1.32
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); co.location = (0, 0, 6); co.rotation_euler = (0, 0, 0); sc.camera = co
def light(nm, kind, energy, loc, col=(1, 1, 1), size=1.0):
    l = bpy.data.lights.new(nm, kind); l.energy = energy; l.color = col
    if kind == 'AREA': l.size = size
    o = bpy.data.objects.new(nm, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light('key', 'AREA', 420, (-3, 2.5, 4.5), (1, 0.97, 0.9), 3)
light('fill', 'AREA', 140, (4, -2, 2), (0.85, 0.9, 1), 4)
light('rim', 'AREA', 600, (2.5, -3.5, 0.6), (1, 1, 1), 2)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.58, 0.62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
ax = Vector(TILT.get(name, (0.3, 0.5, 1))).normalized()
from mathutils import Matrix
for f in range(N):
    piv.matrix_world = Matrix.Rotation(2 * math.pi * f / N, 4, ax) @ Matrix.Diagonal((1.0 / size, 1.0 / size, 1.0 / size, 1))
    sc.render.filepath = os.path.join(out, '%s-%02d.png' % (name, f))
    bpy.ops.render.render(write_still=True)

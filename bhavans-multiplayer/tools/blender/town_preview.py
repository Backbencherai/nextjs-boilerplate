# Render a quick 3/4 view of a generated building GLB: python preview.py <glb> <out.png> [ao.png]
import bpy, sys, math
from mathutils import Vector
args = [a for a in sys.argv[1:] if not a.startswith("-")]
glb, out = args[0], args[1]
ao = args[2] if len(args) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene
obs = [o for o in sc.objects if o.type == "MESH"]
pts = [o.matrix_world @ v.co for o in obs for v in o.data.vertices]
mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
c = (mn + mx) / 2
size = (mx - mn).length
COL = {"paint": (0.92, 0.9, 0.86), "accent": (0.85, 0.62, 0.42), "trim": (0.75, 0.74, 0.7), "glass": (0.08, 0.1, 0.12), "frame": (0.88, 0.88, 0.86), "metal": (0.55, 0.57, 0.6), "tank": (0.04, 0.04, 0.045), "shutter": (0.55, 0.58, 0.6), "sign": (0.85, 0.15, 0.1), "dark": (0.03, 0.03, 0.035), "tile": (0.62, 0.3, 0.2), "cwall": (0.18, 0.24, 0.3)}
if True:
    img = bpy.data.images.load(ao) if ao else None
    for o in obs:
        for s in o.material_slots:
            nt = s.material.node_tree
            b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
            mul = nt.nodes.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1.0
            mul.inputs[6].default_value = (*COL.get(s.material.name.split(".")[0], (0.8, 0.8, 0.8)), 1)
            if img:
                t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; img.colorspace_settings.name = "Non-Color"
                uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = o.data.uv_layers[1].name
                nt.links.new(uv.outputs[0], t.inputs[0])
                nt.links.new(t.outputs[0], mul.inputs[7])
            nt.links.new(mul.outputs[2], b.inputs["Base Color"])
bpy.ops.mesh.primitive_plane_add(size=200)
g = bpy.context.active_object
gm = bpy.data.materials.new("ground"); gm.diffuse_color = (0.3, 0.28, 0.25, 1)
g.data.materials.append(gm)
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy = 4.0; sun.data.angle = math.radians(1.5)
sun.rotation_euler = (math.radians(50), 0, math.radians(35))
sc.collection.objects.link(sun)
w = bpy.data.worlds.new("w"); sc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.65, 0.9, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.9
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.lens = 35
sc.collection.objects.link(cam); sc.camera = cam
d = Vector((-0.75, -1.0, 0.45)).normalized()
cam.location = c + d * size * 1.25
cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = False
sc.render.resolution_x, sc.render.resolution_y = 800, 600
sc.view_settings.view_transform = "AgX"
sc.render.filepath = out
bpy.ops.render.render(write_still=True)

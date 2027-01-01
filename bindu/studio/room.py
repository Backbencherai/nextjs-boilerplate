"""What the lacquer sees: a quiet room with one big window, and trees in front of it. Everything is made here.
   python room.py out.npy [width] [samples]"""
import sys, math, random, numpy as np, bpy
from mathutils import Vector
out, W, S = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 512, int(sys.argv[3]) if len(sys.argv) > 3 else 200
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; random.seed(4)

def mat(name, col, rough=.8, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough
    if emit: b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emit
    return m
def box(x0, x1, y0, y1, z0, z1, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); o.data.materials.append(m); return o

# Blender: z is up. The site: y is up, so (x, y, z) there = (x, z, -y) here; the light comes from the back left there = (-x, +y) here
wall, ceil, wood, white, dark = mat("wall", (.74, .69, .60)), mat("ceiling", (.86, .84, .80)), mat("floor", (.30, .18, .10), .5), mat("frame", (.82, .80, .75), .4), mat("dark", (.10, .075, .06))
A = math.radians(50)   # the window stands across the way the light comes: 50 degrees to the left of straight ahead
turn = bpy.data.objects.new("turn", None); sc.collection.objects.link(turn)
made = []
def add(*a): made.append(box(*a))
D, WL, WH, SILL, TOP = 1.35, 1.30, 1.30, .02, 1.95    # distance to the window, half widths, sill and top over the table
# the wall with the window in it (along local x, at local y = D)
add(-3.4, -WL, D, D + .22, -.8, 2.5, wall); add(WH, 2.6, D, D + .22, -.8, 2.5, wall); add(-WL, WH, D, D + .22, -.8, SILL, wall); add(-WL, WH, D, D + .22, TOP, 2.5, wall)
for x in (-WL, -WL / 3, WH / 3, WH): add(x - .035, x + .035, D + .04, D + .11, SILL, TOP, white)
for z in (SILL + .03, SILL + .72, SILL + 1.36, TOP - .03): add(-WL, WH, D + .045, D + .105, z - .024, z + .024, white)
add(-WL - .1, WH + .1, D - .10, D + .05, SILL - .05, SILL, white)
# the other walls, the ceiling, the floor, a shelf and a door, so that the dark side is not empty
add(-3.5, -3.4, -4.2, D + .2, -.8, 2.5, wall); add(2.6, 2.7, -4.2, D + .2, -.8, 2.5, wall); add(-3.5, 2.7, -4.3, -4.2, -.8, 2.5, wall); add(-3.5, 2.7, -4.3, D + .3, 2.5, 2.6, ceil); add(-3.5, 2.7, -4.3, D + .3, -.9, -.8, wood)
add(-2.6, -1.0, -4.2, -3.86, -.8, 1.5, dark); add(.7, 1.6, -4.22, -4.15, -.8, 1.3, white); add(1.0, 2.1, 2.0 - 4.0, -1.1, -.8, .1, dark)
for i in range(4): add(-2.5 + i * .36, -2.25 + i * .36, -3.9, -3.84, .1 + (i % 2) * .6, .45 + (i % 2) * .6, mat(f"b{i}", [(.55, .32, .10), (.16, .30, .36), (.60, .50, .34), (.20, .30, .16)][i]))
# trees outside: soft heaps of green, and the trunk that throws the shadows
green = [mat(f"g{i}", c, .7) for i, c in enumerate([(.10, .20, .05), (.16, .28, .07), (.07, .15, .05), (.22, .33, .10)])]
for i in range(130):
    a = random.uniform(-1, 1); far = random.uniform(3.0, 7.5); z = random.uniform(-.6, 1.1) + far * .09 + (random.random() ** 3) * 1.9; x = a * far * 1.2
    if z / (far + D) > .62 and abs(x) < 1.1: continue
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=random.uniform(.18, .52) * (.6 + far * .12), location=(x, D + far, z)); o = bpy.context.object; o.data.materials.append(random.choice(green)); t = bpy.data.textures.new(f"n{i}", "CLOUDS"); t.noise_scale = .12; d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = .22; made.append(o)
add(1.5, 1.72, D + 3.4, D + 3.62, -1, 3.2, dark); add(-7, 7, D + 8.6, D + 8.8, -1, 1.1, mat("house", (.72, .58, .44)))
add(-9, 9, D + .3, D + 12, -1.1, -1.0, mat("grass", (.16, .22, .08)))
for o in made: o.parent = turn
turn.rotation_euler = (0, 0, A)
# the sky behind everything
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; bg = n["Background"]; tc, sp, rp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB"); l.new(tc.outputs["Generated"], sp.inputs[0]); l.new(sp.outputs["Z"], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position = 0; e[0].color = (1.0, .93, .82, 1); e[1].position = .75; e[1].color = (.38, .60, 1.0, 1); k = e.new(.22); k.color = (.86, .92, 1.0, 1); l.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 9.0
# the sun itself is not in this picture, only what it does to the trees and to the sill
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 26; sun.angle = .01; sun.color = (1, .86, .68); so = bpy.data.objects.new("sun", sun); sc.collection.objects.link(so); so.rotation_euler = Vector((-.62, .50, .62)).to_track_quat("Z", "Y").to_euler()
c = bpy.data.cameras.new("c"); c.type = "PANO"; co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); sc.camera = co; c.panorama_type = "EQUIRECTANGULAR"; co.location = (0, 0, .03); co.rotation_euler = (math.pi / 2, 0, 0)
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = S; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 10; sc.cycles.diffuse_bounces = 8; sc.render.resolution_x = W; sc.render.resolution_y = W // 2; sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"; sc.view_settings.view_transform = "Raw"; sc.render.filepath = out.replace(".npy", ".exr"); bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(sc.render.filepath); p = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(p); np.save(out, p.reshape(im.size[1], im.size[0], 4)[::-1, :, :3].copy()); print("room", im.size[:], "done")

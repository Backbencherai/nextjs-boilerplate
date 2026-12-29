"""The film set: puts our shapes into Blender, lights them, takes test pictures and bakes the light."""
import math, os, sys, time
import numpy as np
import bpy

# Blender's z is up, ours is y
def to_b(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


def reset(samples=32, bounces=6):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = bounces
    s.cycles.diffuse_bounces = bounces
    s.cycles.glossy_bounces = 3
    s.cycles.transmission_bounces = 4
    s.cycles.sample_clamp_indirect = 6
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.render.threads_mode = "FIXED"
    s.render.threads = int(os.environ.get("THREADS", "4"))
    s.view_settings.view_transform = "AgX"
    return s


def material(name, color, rough=.4, metal=0.0, emit=None, power=0.0, image=None, uvscale=1.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    b = n.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = power
    if coat: b.inputs["Coat Weight"].default_value = coat
    if image:
        t = n.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(image)
        t.extension = "MIRROR"
        u = n.new("ShaderNodeUVMap"); u.uv_map = "map"
        m.node_tree.links.new(u.outputs[0], t.inputs[0])
        m.node_tree.links.new(t.outputs[0], b.inputs["Base Color"])
    return m


def mesh_object(name, P, N, U, F, mats, matid, uv2=None):
    """one of our meshes as a Blender object, with our own normals"""
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(P)); me.vertices.foreach_set("co", to_b(P).astype(np.float32).ravel())
    me.loops.add(len(F) * 3); me.loops.foreach_set("vertex_index", F.astype(np.int32).ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(0, len(F) * 3, 3, dtype=np.int32))
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set("material_index", np.asarray(matid, np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
    u = me.uv_layers.new(name="map")
    u.data.foreach_set("uv", U[F.ravel()].astype(np.float32).ravel())
    if uv2 is not None:
        v = me.uv_layers.new(name="light")
        v.data.foreach_set("uv", uv2[F.ravel()].astype(np.float32).ravel())
        me.uv_layers.active = v
    me.update()
    me.validate(clean_customdata=False)
    me.normals_split_custom_set_from_vertices(to_b(N).astype(np.float32))
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def copy(o, x=0, y=0, z=0):
    c = bpy.data.objects.new(o.name + "_c", o.data)
    c.location = to_b([x, y, z])
    bpy.context.scene.collection.objects.link(c)
    return c


def light(kind, name, at, color, power, size=.1, to=None, **k):
    L = bpy.data.lights.new(name, kind)
    L.color = color
    L.energy = power
    if kind == "SUN": L.angle = size
    elif kind == "AREA":
        L.shape = "RECTANGLE"; L.size = size; L.size_y = k.pop("size_y", size)
    else: L.shadow_soft_size = size
    for a, b in k.items(): setattr(L, a, b)
    o = bpy.data.objects.new(name, L)
    o.location = to_b(at)
    if to is not None: aim(o, at, to)
    bpy.context.scene.collection.objects.link(o)
    return o


def aim(o, at, to, up="Y"):
    from mathutils import Vector
    d = Vector(to_b(np.subtract(to, at)).tolist())
    o.rotation_euler = d.to_track_quat("-Z", up).to_euler()


def camera(at, to, fov=60, w=540, h=1170):
    s = bpy.context.scene
    c = bpy.data.cameras.new("cam")
    c.sensor_fit = "VERTICAL"
    c.angle = math.radians(fov)
    o = bpy.data.objects.new("cam", c)
    o.location = to_b(at)
    aim(o, at, to)
    s.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    return o


def shoot(path, samples=32, exposure=0.0):
    s = bpy.context.scene
    s.cycles.samples = samples
    s.view_settings.exposure = exposure
    s.render.filepath = path
    s.render.image_settings.file_format = "PNG"
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print("picture", path, round(time.time() - t, 1), "s", flush=True)

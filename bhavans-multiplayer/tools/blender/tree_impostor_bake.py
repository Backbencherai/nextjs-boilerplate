# Bake tree impostors in Blender (Cycles): python bake.py <tree.glb> <out_dir> <name>
# For each of 8 azimuths x 4 elevations, renders an orthographic view of the tree (normalised to height 1):
#   <name>_c_<e>_<a>.png  albedo with baked ambient occlusion (emission render, straight alpha)
#   <name>_n_<e>_<a>.png  normals in camera space (x right, y up, z toward the viewer), crown-softened
# and <name>.json with the frame geometry (centre height, radius).
import bpy, sys, os, math, json
from mathutils import Vector

glb, out, name = sys.argv[-3], sys.argv[-2], sys.argv[-1]
AZ = int(os.environ.get("AZ", 8))
ELS = [float(x) for x in os.environ.get("ELS", "0,20,42,68").split(",")]
RES = int(os.environ.get("RES", 256))
os.makedirs(out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene
meshes = [o for o in sc.objects if o.type == "MESH"]

# normalise: base on the ground, centred, height 1
dg = bpy.context.evaluated_depsgraph_get()
pts = []
for o in meshes:
    ev = o.evaluated_get(dg)
    m = ev.to_mesh()
    pts += [o.matrix_world @ v.co for v in m.vertices]
    ev.to_mesh_clear()
mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
H = mx.z - mn.z
root = bpy.data.objects.new("root", None)
sc.collection.objects.link(root)
for o in sc.objects:
    if o.parent is None and o is not root:
        o.parent = root
root.scale = (1 / H,) * 3
root.location = (-(mn.x + mx.x) / 2 / H, -(mn.y + mx.y) / 2 / H, -mn.z / H)
bpy.context.view_layer.update()
pts = [Vector(((p.x - (mn.x + mx.x) / 2) / H, (p.y - (mn.y + mx.y) / 2) / H, (p.z - mn.z) / H)) for p in pts]
cy = 0.5
R = max((p - Vector((0, 0, cy))).length for p in pts) * 1.02
# where the crown is (for soft, rounded lighting normals): the centre of the upper part
upper = [p for p in pts if p.z > 0.45] or pts
crown = Vector((sum(p.x for p in upper) / len(upper), sum(p.y for p in upper) / len(upper), sum(p.z for p in upper) / len(upper)))
print("height", H, "R", R, "crown", crown)

def build(mat, mode):
    """Turn a glTF material into an emission shader: albedo*AO, or encoded camera-space normals."""
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    out_n = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
    if bsdf is None or out_n is None:
        return
    def src(sock_name, default):
        s = bsdf.inputs[sock_name]
        return s.links[0].from_socket if s.is_linked else default
    col = src("Base Color", None)
    alpha = src("Alpha", None)
    N = nt.nodes
    L = nt.links
    tr = N.new("ShaderNodeBsdfTransparent")
    em = N.new("ShaderNodeEmission")
    mix = N.new("ShaderNodeMixShader")
    if alpha is not None:
        L.new(alpha, mix.inputs["Fac"])
    else:
        mix.inputs["Fac"].default_value = bsdf.inputs["Alpha"].default_value
    L.new(tr.outputs[0], mix.inputs[1])
    L.new(em.outputs[0], mix.inputs[2])
    if mode == "c":
        ao = N.new("ShaderNodeAmbientOcclusion")
        ao.samples = 16
        ao.inputs["Distance"].default_value = 0.12
        if col is not None:
            L.new(col, ao.inputs["Color"])
        else:
            ao.inputs["Color"].default_value = bsdf.inputs["Base Color"].default_value
        m2 = N.new("ShaderNodeMix")
        m2.data_type = "RGBA"
        m2.blend_type = "MULTIPLY"
        m2.inputs["Factor"].default_value = 0.65
        L.new(ao.outputs["Color"], m2.inputs[6])  # (colour A)
        L.new(ao.outputs["AO"], m2.inputs[7])  # (colour B)
        L.new(m2.outputs[2], em.inputs["Color"])
    else:
        geo = N.new("ShaderNodeNewGeometry")
        # flip leaf-card normals that face away, then soften them towards a rounded crown
        flip = N.new("ShaderNodeMath"); flip.operation = "MULTIPLY_ADD"
        L.new(geo.outputs["Backfacing"], flip.inputs[0]); flip.inputs[1].default_value = -2.0; flip.inputs[2].default_value = 1.0
        gN = N.new("ShaderNodeVectorMath"); gN.operation = "SCALE"
        L.new(geo.outputs["Normal"], gN.inputs[0]); L.new(flip.outputs[0], gN.inputs["Scale"])
        rel = N.new("ShaderNodeVectorMath"); rel.operation = "SUBTRACT"
        L.new(geo.outputs["Position"], rel.inputs[0]); rel.inputs[1].default_value = crown
        sph = N.new("ShaderNodeVectorMath"); sph.operation = "NORMALIZE"
        L.new(rel.outputs[0], sph.inputs[0])
        bl = N.new("ShaderNodeMix"); bl.data_type = "VECTOR"; bl.inputs["Factor"].default_value = 0.55 if mode == "nleaf" else 0.0
        L.new(gN.outputs[0], bl.inputs[4]); L.new(sph.outputs[0], bl.inputs[5])
        nrm = N.new("ShaderNodeVectorMath"); nrm.operation = "NORMALIZE"
        L.new(bl.outputs[1], nrm.inputs[0])
        vt = N.new("ShaderNodeVectorTransform"); vt.vector_type = "NORMAL"; vt.convert_from = "WORLD"; vt.convert_to = "CAMERA"
        L.new(nrm.outputs[0], vt.inputs["Vector"])
        enc = N.new("ShaderNodeVectorMath"); enc.operation = "MULTIPLY_ADD"
        L.new(vt.outputs[0], enc.inputs[0]); enc.inputs[1].default_value = (0.5, 0.5, -0.5); enc.inputs[2].default_value = (0.5, 0.5, 0.5)
        L.new(enc.outputs[0], em.inputs["Color"])
    for l in list(out_n.inputs["Surface"].links):
        L.remove(l)
    L.new(mix.outputs[0], out_n.inputs["Surface"])

# keep pristine copies, so each pass starts from the original glTF materials
orig = {}
for o in meshes:
    for i, slot in enumerate(o.material_slots):
        if slot.material:
            orig[(o.name, i)] = slot.material

def is_leaf(mat):
    nm = mat.name.lower()
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    return ("leaf" in nm or "leav" in nm or "frond" in nm or "needle" in nm or "foli" in nm or (bsdf is not None and bsdf.inputs["Alpha"].is_linked))

def apply(mode):
    for o in meshes:
        for i, slot in enumerate(o.material_slots):
            m0 = orig.get((o.name, i))
            if not m0:
                continue
            m = m0.copy()
            build(m, ("nleaf" if is_leaf(m0) else "n") if mode == "n" else "c")
            slot.material = m

# render setup
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 0
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = RES
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.filter_size = 1.2
world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0
sc.world = world
cam_data = bpy.data.cameras.new("cam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 2 * R
cam_data.clip_start = 0.01
cam_data.clip_end = 100
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam
C = Vector((0, 0, cy))

for mode, samples, view in (("c", 24, "Standard"), ("n", 8, "Raw")):
    apply(mode)
    sc.cycles.samples = samples
    sc.view_settings.view_transform = view
    sc.view_settings.look = "None"
    for e, el in enumerate(ELS):
        for a in range(AZ):
            az = a * 2 * math.pi / AZ
            ele = math.radians(el)
            # (three.js dir (sin az cos el, sin el, cos az cos el) is Blender (x, -z, y))
            d = Vector((math.sin(az) * math.cos(ele), -math.cos(az) * math.cos(ele), math.sin(ele)))
            cam.location = C + d * 20
            cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
            sc.render.filepath = os.path.join(out, f"{name}_{mode}_{e}_{a}.png")
            bpy.ops.render.render(write_still=True)
json.dump({"R": R, "cy": cy, "az": AZ, "els": ELS, "crown": list(crown)}, open(os.path.join(out, f"{name}.json"), "w"))
print("done", name)

"""Brings our street into Blender: surfaces, glowing signs, lamps, cameras."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
from kit import MAT, Geo
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ART = f"{HERE}/art"
ROUGH = dict(plaster=.75, concrete=.6, metal=.38, wood=.55, tin=.4, tile=.5, cloth=.9, brick=.8, road=.28, pave=.35, fan=.5, dark=.12, wall=.7, rug=.95)
SODIUM = (1.0, .50, .16)


def surface(name, wet=False):
    """our painted surface, with the colour of the house on it"""
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value = ROUGH[name]
    a = n.new("ShaderNodeVertexColor"); a.layer_name = "tint"; mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
    l.new(a.outputs[0], mx.inputs[6])
    if os.path.exists(f"{ART}/m-{name}.png"):
        t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{ART}/m-{name}.png", check_existing=True); u = n.new("ShaderNodeUVMap"); u.uv_map = "map"; s = n.new("ShaderNodeVectorMath"); s.operation = "SCALE"; s.inputs[3].default_value = 1 / 2.56
        l.new(u.outputs[0], s.inputs[0]); l.new(s.outputs[0], t.inputs[0]); l.new(t.outputs[0], mx.inputs[7])
    else: mx.inputs[7].default_value = (1, 1, 1, 1)
    l.new(mx.outputs[2], b.inputs["Base Color"])
    if wet:      # puddles, and water that is never quite still
        c = n.new("ShaderNodeTexCoord"); q = n.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = .55; q.inputs["Detail"].default_value = 4; r = n.new("ShaderNodeMapRange"); r.inputs[1].default_value = .44; r.inputs[2].default_value = .56; r.inputs[3].default_value = .30; r.inputs[4].default_value = .03
        l.new(c.outputs["Object"], q.inputs[0]); l.new(q.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs["Roughness"]); w = n.new("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = 9; w.inputs["Detail"].default_value = 3; k = n.new("ShaderNodeBump"); k.inputs["Strength"].default_value = .05; k.inputs["Distance"].default_value = .02
        l.new(c.outputs["Object"], w.inputs[0]); l.new(w.outputs[0], k.inputs["Height"]); l.new(k.outputs[0], b.inputs["Normal"])
    return m


def put_geo(name, g, keep=None, uv2=None, arrays=None):
    P, N, U, C, M, K, F = arrays or g.arrays()
    if keep is not None: F = F[keep]
    use = np.unique(F); at = np.zeros(len(P), int); at[use] = np.arange(len(use)); P, N, U, C, M, F = P[use], N[use], U[use], C[use], M[use], at[F]
    ids = sorted(set(M[F[:, 0]])); mats = [bpy.data.materials.get("wet_road") or named(surface("road", True), "wet_road") if MAT[i] == "road" else bpy.data.materials.get(MAT[i]) or surface(MAT[i]) for i in ids]
    o = mesh_object(name, P, N, U, F, mats, np.searchsorted(ids, M[F[:, 0]]), uv2)
    v = o.data.color_attributes.new("tint", "FLOAT_COLOR", "POINT"); v.data.foreach_set("color", np.c_[C, np.ones(len(C))].astype(np.float32).ravel())
    return o


def named(m, n): m.name = n; return m


def glow(name, col, power):
    k = f"glow-{name}"; m = bpy.data.materials.get(k)
    if m: return m
    m = bpy.data.materials.new(k); m.use_nodes = True; n = m.node_tree.nodes; b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (0, 0, 0, 1); b.inputs["Specular IOR Level"].default_value = 0; b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = power
    return m


def sheet(power=(2.6, 1.0, 9.0, 3.0)):
    """the material of all signboards: their own picture, glowing"""
    m = bpy.data.materials.new("signs"); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.remove(n["Principled BSDF"])
    t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{ART}/signs-old.png", check_existing=True); u = n.new("ShaderNodeUVMap"); u.uv_map = "map"; l.new(u.outputs[0], t.inputs[0])
    a = n.new("ShaderNodeVertexColor"); a.layer_name = "tint"; e = n.new("ShaderNodeEmission"); l.new(t.outputs[0], e.inputs[0]); s = n.new("ShaderNodeSeparateColor"); l.new(a.outputs[0], s.inputs[0]); l.new(s.outputs[0], e.inputs[1])
    tr = n.new("ShaderNodeBsdfTransparent"); x = n.new("ShaderNodeMixShader"); l.new(t.outputs[1], x.inputs[0]); l.new(tr.outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], n["Material Output"].inputs[0]); return m


KINDS = ["box", "paint", "neon", "led"]


def put_signs(g, table, power=(2.6, 1.1, 9.0, 3.0)):
    P, N, U, F, C = [], [], [], [], []
    for s in g.signs:
        x, y, w, h = table[s["id"]]["at"]; r, u = s["right"] * s["w"] / 2, s["up"] * s["h"] / 2; c = s["at"]; k = len(P); n = np.cross(s["right"], s["up"])
        P += [c - r - u, c + r - u, c + r + u, c - r + u]; N += [n] * 4; U += [(x / 2048, 1 - (y + h) / 2048), ((x + w) / 2048, 1 - (y + h) / 2048), ((x + w) / 2048, 1 - y / 2048), (x / 2048, 1 - y / 2048)]; F += [[k, k + 1, k + 2], [k, k + 2, k + 3]]; C += [power[KINDS.index(s["kind"])]] * 4
    o = mesh_object("signs", np.array(P), np.array(N), np.array(U), np.array(F), [sheet()], np.zeros(len(F), int)); v = o.data.color_attributes.new("tint", "FLOAT_COLOR", "POINT"); C = np.array(C); v.data.foreach_set("color", np.c_[C, C, C, np.ones(len(C))].astype(np.float32).ravel()); return o


def warmth(t): return tuple(np.array([1, .60, .28]) * (1 - t) + np.array([1, .84, .62]) * t) if t < .82 else (.80, .95, 1.0)


def put_quads(name, quads, mat):
    """quads: (middle, right, up)"""
    P, N, F = [], [], []
    for c, r, u in quads: k = len(P); n = unit3(np.cross(r, u)); P += [c - r - u, c + r - u, c + r + u, c - r + u]; N += [n] * 4; F += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
    return mesh_object(name, np.array(P), np.array(N), np.zeros((len(P), 2)), np.array(F), [mat], np.zeros(len(F), int)) if P else None


def unit3(v): return v / (np.linalg.norm(v) + 1e-9)


def rods(name, lines, rad, mat):
    """glowing sticks: (from, to)"""
    q = Geo()
    for a, b in lines: q.bar(a, b, rad, "metal", sides=5)
    P, N, U, C, M, K, F = q.arrays(); return mesh_object(name, P, N, U, F, [mat], np.zeros(len(F), int))


def put_lights(g, what=("signs", "windows", "tubes", "strings", "lamps", "bulbs"), table=None, k=1.0):
    if "signs" in what: put_signs(g, table)
    if "windows" in what:
        groups = {}
        for w in g.windows:
            if w["lit"] > 0: groups.setdefault(round(w["warm"] * 6) / 6, []).append((w["at"] + .004 * np.cross(w["right"], w["up"]), w["right"] * w["w"] / 2, w["up"] * w["h"] / 2))
        for t, q in groups.items(): put_quads(f"win{t:.2f}", q, glow(f"win{t:.2f}", warmth(t), .55 * k))
        dark = [(w["at"], w["right"] * w["w"] / 2, w["up"] * w["h"] / 2) for w in g.windows if w["lit"] <= 0]; put_quads("windark", dark, bpy.data.materials.get("dark") or surface("dark"))
    if "tubes" in what:
        groups = {}
        for t in g.tubes: groups.setdefault((tuple(np.round(t["col"], 2)), round(t["power"], 1)), []).append((t["a"], t["b"]))
        for i, ((c, p), l) in enumerate(groups.items()): rods(f"tube{i}", l, .02, glow(f"tube{i}", c, 34 * p * k))
    if "strings" in what:
        groups = {}
        for s in getattr(g, "strings", []): groups.setdefault(tuple(np.round(s["col"], 2)), []).extend(zip(s["p"][:-1] - [0, .05, 0], s["p"][1:] - [0, .05, 0]))
        for i, (c, l) in enumerate(groups.items()): rods(f"string{i}", l, .012, glow(f"string{i}", c, 9 * k))
        for i, q in enumerate(getattr(g, "kandils", [])): light("POINT", f"kandil{i}", q["at"], KANDIL[q["c"]], 9 * k, .14)
        for i, u in enumerate(getattr(g, "umbrellas", [])): light("POINT", f"umb{i}", u["at"] - [0, .30, 0], UMBRELLA[u["c"]], 3.2 * k, .12)
    if "bulbs" in what:
        for i, b in enumerate(b for b in g.bulbs if b.get("id") not in ("string", "tail", "blink", "flame")):
            if b.get("id") == "head": continue
            light("POINT", f"bulb{i}", b["at"] + [0, 0, 0], b["col"], 10 * b["power"] * k, b["size"])
    if "lamps" in what:
        for n, p in g.spots.items():
            if n.startswith("lamp"): lamp_light(n, p, k)


KANDIL = [(1, .42, .08), (1, .16, .42), (1, .70, .10), (.30, 1, .35), (.35, .55, 1), (1, .22, .10)]
UMBRELLA = [(1, .20, .12), (1, .62, .08), (.12, .75, .40), (.15, .40, 1), (.95, .18, .60), (.10, .75, .85), (1, .85, .30)]


def lamp_light(n, p, k=1.0):
    o = light("AREA", n, np.asarray(p) - [0, .03, 0], SODIUM, 420 * k, .34, to=np.asarray(p) - [0, 5, .001], spread=math.radians(150)); return o


def world(col, power):
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = power


def rope(name, wires, tint=(.01, .01, .01)):
    q = Geo()
    for w in wires: 
        for a, b in zip(w["p"][:-1], w["p"][1:]): q.bar(a, b, w["r"], "metal", tint, 3)
    P, N, U, C, M, K, F = q.arrays(); m = material("rope", tint, .5); return mesh_object(name, P, N, U, F, [m], np.zeros(len(F), int))


def shops_simple(g):
    """until the real shops are painted: a lit box behind every opening"""
    q = Geo()
    for s in g.shops:
        T = np.eye(4); T[:3, 0], T[:3, 1], T[:3, 2], T[:3, 3] = s["right"], s["up"], np.cross(s["right"], s["up"]), s["at"]; b = Geo(); w, h, d = s["w"] / 2, s["h"], s["depth"]; c = (.55, .50, .42)
        b.quad((-w, 0, -d), (w, 0, -d), (w, h, -d), (-w, h, -d), "plaster", c); b.quad((-w, 0, 0), (-w, 0, -d), (-w, h, -d), (-w, h, 0), "plaster", c); b.quad((w, 0, -d), (w, 0, 0), (w, h, 0), (w, h, -d), "plaster", c); b.quad((-w, 0, 0), (w, 0, 0), (w, 0, -d), (-w, 0, -d), "pave"); b.quad((-w, h, -d), (w, h, -d), (w, h, 0), (-w, h, 0), "plaster", c)
        for y in (.5, .95, 1.4, 1.85): b.box(-w + .1, w - .1, y, y + .03, -d + .01, -d + .35, "wood", (.6, .4, .25)); [b.box(x, x + .16, y + .03, y + .03 + .22, -d + .08, -d + .28, "metal", ((hash((s["kind"], k, y)) % 97) / 97, (hash((k, y)) % 89) / 89, (hash((y, k, 3)) % 83) / 83)) for k, x in enumerate(np.arange(-w + .15, w - .3, .21))]
        b.box(-w * .8, w * .8, 0, .92, -.75, -.25, "wood", (.5, .33, .2)); q.join(b, T)
    return put_geo("shops", q)

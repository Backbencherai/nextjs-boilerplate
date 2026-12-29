"""Six letters in paper that is printed with gold, each closed with wax and a small round mirror in it. And the hand mirror one reads
them with. All of it lies on the table, seen from right above, in the light of a candle.
    letters.py OUT_FOLDER name[,name] [width] [samples]        names: closed, closed-gold, back, pocket, flap, flap-gold, inside, hand
Every envelope is made of white paper here; pack_letters.py dyes it (name.mask.npy says where there is paper)."""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, cv2
from mathutils import Vector
from parts import *
from denoise import denoise
from niches import Paint, leaf, arch, GOLD
W, H, FW, FH = 1.62, 1.08, 1.74, 1.20; TIP = -.150; MASK = False                              # the envelope, the picture, how far down the flap comes
D = math.radians
def soft(p, r, n=9):
    """a flat shape whose corners are rounded, every one by its own radius"""
    out = []; p = [np.array(q, float) for q in p]; r = r if hasattr(r, "__len__") else [r] * len(p)
    for i, q in enumerate(p):
        a, b = p[i - 1] - q, p[(i + 1) % len(p)] - q; la, lb = np.linalg.norm(a), np.linalg.norm(b); k = min(r[i], la * .45, lb * .45)
        for t in np.linspace(0, 1, n): out.append((1 - t) ** 2 * (q + a / la * k) + 2 * t * (1 - t) * q + t * t * (q + b / lb * k))
    return np.array(out)
def bow(foot, tip, a, lobes=7, deep=.030):
    """the edge of the flap: the arch of the hall, upside down"""
    return np.array([(x, foot + (tip - foot) * y) for x, y in arch(a, 0, .16, 1.0, lobes, deep)])
def flat(points, depth, m, bevel=.003, box_=(W, H), **k):
    """cut out of a sheet, and what is printed on the sheet stays where it was"""
    o = cut(points, depth, m, bevel, **k); C.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target="MESH"); o = C.object; me = o.data
    while len(me.uv_layers): me.uv_layers.remove(me.uv_layers[0])
    uv = me.uv_layers.new(name="map"); uv.active_render = True; co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); li = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", li); uv.data.foreach_set("uv", (co[li, :2] / box_ + .5).astype(np.float32).ravel()); o.select_set(False); return o
def plain(v):
    m = bpy.data.materials.new("p"); m.use_nodes = True; t = m.node_tree; e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (v, v, v, 1); t.links.new(e.outputs[0], t.nodes["Material Output"].inputs[0]); return m, e, t
def stuff(col, *a, **k): return plain(0.0)[0] if MASK else mat(col, *a, **k)
def image(t, a, name):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1))], -1)[::-1].astype(np.float32).ravel()); im.update(); i = t.nodes.new("ShaderNodeTexImage"); i.image = im; i.extension = "EXTEND"; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["UV"], i.inputs[0]); return i
def printed(P, dyed=True):
    """handmade paper with gold on it: fibres, a cloudy tone, and the gold a little smoother than the rest"""
    if MASK:
        m, e, t = plain(1.0); i = image(t, np.repeat((1 - P.g if dyed else 0 * P.g)[..., None], 3, 2), "m"); t.links.new(i.outputs[0], e.inputs[0]); return m
    m = mat("#ffffff", .82, bump=.20, scale=52); t = m.node_tree; b = t.nodes["Principled BSDF"]; n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 5.5; n.inputs["Detail"].default_value = 8; n.inputs["Roughness"].default_value = .66; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["Object"], n.inputs["Vector"]); r = t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .30; r.color_ramp.elements[1].position = .74; r.color_ramp.elements[0].color = (.66, .66, .66, 1); r.color_ramp.elements[1].color = (.82, .82, .82, 1); t.links.new(n.outputs[0], r.inputs[0])
    i, g = image(t, P.c, "c"), image(t, np.repeat(P.g[..., None], 3, 2), "g"); x = t.nodes.new("ShaderNodeMixRGB"); x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; t.links.new(i.outputs[0], x.inputs[1]); t.links.new(r.outputs[0], x.inputs[2]); y = t.nodes.new("ShaderNodeMixRGB"); t.links.new(g.outputs[0], y.inputs[0]); t.links.new(x.outputs[0], y.inputs[1]); y.inputs[2].default_value = (*lin("#e0a23c"), 1); t.links.new(y.outputs[0], b.inputs["Base Color"]); t.links.new(g.outputs[0], b.inputs["Metallic"])
    k = t.nodes.new("ShaderNodeMapRange"); k.inputs[3].default_value = .82; k.inputs[4].default_value = .30; t.links.new(g.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], b.inputs["Roughness"]); return m
def buti(P, x, y, s, turn=0.0):
    """one small flower of the kind that is printed with a wooden block"""
    c, q = math.cos(turn), math.sin(turn); f = lambda pts: [(x + (u * c - v * q) * s, y + (u * q + v * c) * s) for u, v in pts]
    # a tulip: a cup of three round petals, a bowed stem, two leaves, a dot above it
    side = lambda k: f(smooth([(0, -.02), (k * .20, .02), (k * .40, .20), (k * .47, .46), (k * .40, .80), (k * .30, .56), (k * .17, .34), (k * .06, .16)], 6, True)); P.fill([side(-1), side(1), f(smooth([(0, .14), (.13, .32), (.17, .54), (0, .88), (-.17, .54), (-.13, .32)], 6, True))], GOLD, 1)
    P.strokes([f(smooth([(0, .02), (.05, -.30), (0, -.72)], 8))], .055 * s, GOLD, 1); P.fill([f(leaf(.02, -.62, D(52), .56, .085, .5)), f(leaf(.02, -.62, D(128), .56, .085, -.5))], GOLD, 1); P.fill([f([(math.cos(a) * .065, 1.05 + math.sin(a) * .065) for a in np.linspace(0, 6.283, 16)])], GOLD, 1)
P0 = (W / 2, H / 2)
def cloth(edge=None, kind="pocket"):
    """what is printed on it"""
    P = Paint(W, H, 900, "#ffffff"); mv = lambda L: [(x + P0[0], y + P0[1]) for x, y in L]
    if kind == "pocket":
        for j, y in enumerate(np.arange(.085, H, .155)):
            for i in range(-1, 9): buti(P, (i + .5 + (j % 2) * .5) * .205, y, .044)
        for s, w in ((.030, .0055), (.046, .0025)): P.strokes([[(s, H + 1), (s, s), (W - s, s), (W - s, H + 1)]], w, GOLD, 1)
    if kind == "flap":
        E = np.array(edge); d = np.gradient(E, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1); n = n * np.sign((n * (np.array([0, H * .4]) - E)).sum(1))[:, None]
        for s, w in ((.022, .0065), (.042, .0028)): q = E + n * s; k = max(2, len(q) // 200); P.strokes([mv(q[2:-2:1])], w, GOLD, 1)
        for i in range(-9, 10):                                                                # a row of leaves under the fold, like a hem
            x = i * .082 + P0[0]; P.fill([[(x + u, H - .030 + v) for u, v in leaf(0, 0, D(-90), .052, .012, 0)]], GOLD, 1); P.fill([[(x + .041 + math.cos(a) * .0055, H - .040 + math.sin(a) * .0055) for a in np.linspace(0, 6.283, 12)]], GOLD, 1)
        P.strokes([[(0, H - .024), (W, H - .024)]], .004, GOLD, 1)
        for x, y, s, a in ((0, .235, .115, 180), (-.27, .300, .070, 197), (.27, .300, .070, 163), (-.49, .372, .048, 204), (.49, .372, .048, 156)): buti(P, x + P0[0], y + P0[1], s, D(a))
    return P
def lining():
    """inside: dark red, with small golden mirrors in rows"""
    P = Paint(W, H, 900, "#7a1420")
    for j, y in enumerate(np.arange(.04, H + .1, .088)):
        for i in range(-1, 18):
            x = (i + (j % 2) * .5) * .101; P.fill([[(x + math.cos(a) * .0125, y + math.sin(a) * .0125) for a in np.linspace(0, 6.283, 22)]], GOLD, 1); P.fill([[(x + u, y + v) for u, v in leaf(.0185 * math.cos(k), .0185 * math.sin(k), k, .017, .0048, 0)] for k in np.arange(4) * math.pi / 2 + math.pi / 4], GOLD, 1)
    return P
def seal(z, gold):
    """wax, pressed flat by a ring, and a small round mirror in the middle of it. A flame stands above it"""
    y = TIP + .062; t = np.linspace(0, 2 * np.pi, 160, endpoint=False); r = .142 * (1 + .040 * np.sin(3 * t + 1.2) + .034 * np.sin(5 * t + .4) + .020 * np.sin(9 * t) + .010 * np.sin(14 * t + 2)); wax = stuff("#b07a2a" if gold else "#8f0b17", .30 if gold else .34, .75 if gold else 0, coat=.35, sss=0 if gold else .05, bump=.05, scale=16)
    cut(np.stack([r * np.cos(t), r * np.sin(t)], 1), .034, wax, .0165, at=(0, y, z + .002)); a = np.linspace(0, 2 * np.pi, 97); prof = [(.119, .0150), (.114, .0255), (.107, .0300), (.101, .0265), (.098, .0205), (.080, .0195)]; turned(smooth(prof, 6), wax, 96, 60, at=(0, y, z)); rod(.099, .004, wax, .001, at=(0, y, z + .0205))
    g = stuff("#e2a93f", .20, 1.0); ring(.0640, .0072, g, at=(0, y, z + .0265)); rod(.0620, .004, stuff("#f6f6f2", .015, 1.0), .001, at=(0, y, z + .0255))
    for i in range(20): q = i / 20 * 6.283; ball(.0064, g, at=(.0860 * math.cos(q), y + .0860 * math.sin(q), z + .0245))
    return y
def flame(x, y, s, power, z=3.0):
    """only mirrors see it"""
    if MASK: return
    a = np.linspace(0, 1, 40); w = np.sin(np.pi * a ** .62) ** .9 * .26 * (1 - .35 * a); P = np.stack([np.stack([v * w, a - .4, 0 * a], -1) for v in np.linspace(-1, 1, 15)], 1) * s; m = bpy.data.materials.new("f"); m.use_nodes = True; t = m.node_tree; e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (1, .56, .20, 1); e.inputs[1].default_value = power; t.links.new(e.outputs[0], t.nodes["Material Output"].inputs[0]); o = grid(P, m, at=(x, y, z)); o.visible_camera = o.visible_shadow = o.visible_diffuse = False
def envelope(name):
    gold = name.endswith("gold"); n = name.split("-")[0]; edge = bow(H / 2 - .012, TIP, W / 2 - .010); lid = np.concatenate([[(-W / 2 + .004, H / 2)], edge, [(W / 2 - .004, H / 2)]])[::-1]; back = soft([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (-W / 2, H / 2)], .020); front = soft([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2 - .012), (W / 2 - .02, H / 2 - .012), (.075, .030), (-.075, .030), (-W / 2 + .02, H / 2 - .012), (-W / 2, H / 2 - .012)], [.02, .02, .01, .01, .09, .09, .01, .01]); low = soft([(-W / 2 + .03, -H / 2 + .004), (W / 2 - .03, -H / 2 + .004), (.085, .012), (-.085, .012)], [.02, .02, .08, .08])
    pocket = printed(cloth()); dyed = printed(Paint(W, H, 60, "#ffffff"))
    if n in ("closed", "back"): flat(back, .010, dyed, .003)
    if n == "back": k = .022; flat(soft([(-W / 2 + k, -H / 2 + k), (W / 2 - k, -H / 2 + k), (W / 2 - k, H / 2 - k), (-W / 2 + k, H / 2 - k)], .01), .002, printed(lining(), False), .0006, at=(0, 0, .006))
    if n in ("closed", "pocket"): flat(front, .010, pocket, .004, at=(0, 0, .014)); flat(low, .010, pocket, .004, at=(0, 0, .025))
    if n in ("closed", "flap"): flat(lid, .011, printed(cloth(edge, "flap")), .004, at=(0, 0, .040)); y = seal(.046, gold); flame(.006, y - .004, .078, 30)
    if n == "inside":
        flat((lid * [1, -1])[::-1], .011, dyed, .004, at=(0, 0, .040)); g = np.concatenate([[(-W / 2 + .030, H / 2 - .008)], bow(H / 2 - .040, TIP + .040, W / 2 - .040, 7, .028), [(W / 2 - .030, H / 2 - .008)]]); flat((g * [1, -1]), .002, printed(lining(), False), .0006, at=(0, 0, .0472))
    return FW, FH, 0
def drop(L, h, n=8): return smooth(L, n)
def hand():
    """the old mirror from the front. The glass itself is left out: there is something else to see in it. Its radius is .5"""
    sil = lambda r=.15, b=.010: stuff("#dcdcdb", r, 1.0, bump=b, scale=70); g, old, au = sil(), stuff("#7e776b", .36, 1.0), stuff("#d9a243", .20, 1.0); R = .5
    # a thin rim that holds the glass, a hollow, a rope, and a hem of small petals
    prof = [(R - .004, .006), (R + .002, .020), (R + .009, .027), (R + .017, .022), (R + .023, .012), (R + .036, .009), (R + .046, .016), (R + .056, .022), (R + .066, .018), (R + .072, .008), (R + .074, -.004), (R + .066, -.016), (R + .010, -.020)]; turned(smooth(prof, 6), g, 256, 60); pearls(R + .0295, 118, .0078, au, up=empty((0, 0, .013)))
    n = 132; a = np.linspace(0, 2 * np.pi, n * 14, endpoint=False); tw = a * n; b = np.linspace(0, 2 * np.pi, 13); rr = .0078 * (1 + .22 * np.cos(tw[None] + 2 * b[:, None])); grid(np.stack([(R + .053 + rr * np.cos(b)[:, None]) * np.cos(a), (R + .053 + rr * np.cos(b)[:, None]) * np.sin(a), .021 + rr * np.sin(b)[:, None]], -1), g, closed_u=True, uv=False)
    for i in range(72): q = (i + .5) / 72 * 2 * math.pi; cut(np.array(leaf(0, 0, 0, .036, .0165, 0)), .010, g, .0046, at=((R + .058) * math.cos(q), (R + .060) * math.sin(q), .002), turn=(0, D(9), q)); q = i / 72 * 2 * math.pi; ball(.0050, au, at=((R + .088) * math.cos(q), (R + .088) * math.sin(q), .002))
    # on top: a small sun with a ruby, two leaves beside it
    def gem(x, y, r, col="#a30a1e", z=.034): cut(np.stack([r * np.cos(np.linspace(0, 6.283, 40, endpoint=False)), r * 1.12 * np.sin(np.linspace(0, 6.283, 40, endpoint=False))], 1), .02, stuff("#5a3a18", .4, 1), .004, at=(x, y, z - .010)); s = ball(r * .90, stuff(col, .03, coat=1, glass=.35), at=(x, y, z)); s.scale = (1, 1.12, .55); ring(r * 1.02, r * .16, au, 64, 12, at=(x, y, z)).scale = (1, 1.12, 1)
    for i in range(11): q = D(90 + (i - 5) * 19); L = .125 - .011 * abs(i - 5); cut(np.array(leaf(0, 0, 0, L, .0185, 0)), .012, g if i % 2 else au, .005, at=(.030 * math.cos(q), R + .098 + .030 * math.sin(q), .004), turn=(0, D(6), q))
    gem(0, R + .098, .034)
    for s in (-1, 1):                                                                           # leaves that lie along the rim and curl up at the end
        for x0, up_, L, w, turn, m_ in ((.070, .098, .24, .020, 0, g), (.066, .118, .150, .015, .10, au)): q = math.asin(x0 / (R + up_)); cut(np.array(leaf(0, 0, (0 if s > 0 else math.pi) - s * q, L, w, s * turn - s * L / R * .80)), .011, m_, .005, at=(s * x0, (R + up_) * math.cos(q) - .010, .006))
    # the neck: two leaves that hold the rim, and a ruby between them
    for s in (-1, 1):
        for up_, L, w, more, m_ in ((.094, .34, .026, 0, g), (.122, .22, .017, .02, au)): cut(np.array(leaf(0, 0, 0 if s > 0 else math.pi, L, w, s * (L / (R + up_) * 1.12 + more))), .015, m_, .0065, at=(s * .014, -R - up_, .010))
    # the handle: turned, with rings and a long fluted belly
    L = [(.0, 0), (.026, 0), (.040, .012), (.044, .028), (.034, .044), (.022, .056), (.026, .072), (.036, .082), (.030, .096), (.022, .108), (.026, .150), (.038, .230), (.043, .320), (.040, .420), (.030, .520), (.022, .575), (.030, .590), (.038, .602), (.030, .616), (.021, .628), (.027, .646), (.043, .668), (.050, .694), (.043, .722), (.026, .742), (.014, .752), (.018, .764), (.014, .778), (0, .782)]; Q = smooth(L, 6); a = np.linspace(0, 2 * np.pi, 144, endpoint=False); f = np.clip((Q[:, 1] - .125) / .05, 0, 1) * np.clip((.560 - Q[:, 1]) / .05, 0, 1); rad = Q[:, :1] * (1 - .075 * f[:, None] * (.5 + .5 * np.cos(a * 16)) ** 3)
    grid(np.stack([rad * np.cos(a), -R - .100 - Q[:, 1:] + 0 * a, .006 + rad * np.sin(a) * .8], -1), g, closed_u=True, uv=False, sharp=40)
    for y, r in ((.028, .0445), (.082, .0365), (.602, .0385), (.694, .0505)): e = empty((0, -R - .100 - y, .006), (math.pi / 2, 0, 0)); e.scale = (1, .8, 1); ring(r, .0042, au, 64, 12, up=e)
    gem(0, -R - .128, .030, z=.050)
    if not MASK:                                                                                # what the silver sees: warm light on one side, the night on the other
        flame(-.9, 1.1, .9, 5, 2.4)
    y0, y1 = -R - .90, R + .255; return 1.30, y1 - y0, (y0 + y1) / 2
def world(s):
    """the hall: dark, and full of small lamps"""
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]
    if MASK: bg.inputs[1].default_value = 0; return
    R = np.random.default_rng(3); yy, xx = np.mgrid[0:256, 0:512]; el, az = (.5 - (yy + .5) / 256) * math.pi, (xx + .5) / 512 * 2 * math.pi; env = np.exp(-(el / .6) ** 2)[..., None] * np.array([.16, .085, .040]) + np.clip(el, 0, 2)[..., None] * np.array([.060, .050, .050])
    for _ in range(150): a_, e_ = R.uniform(0, 6.283), R.uniform(.05, 1.45); d_ = np.cos(el) * math.cos(e_) * np.cos(az - a_) + np.sin(el) * math.sin(e_); env = env + (np.clip((d_ - math.cos(R.uniform(.012, .045))) * 6000, 0, 1) * R.uniform(1.5, 7))[..., None] * np.array([1.0, .66, .34])
    for a_, e_, r_, p_ in ((2.3, .85, .34, 1.5), (5.6, .7, .28, .55), (2.0, 1.36, .62, .42)): d_ = np.cos(el) * math.cos(e_) * np.cos(az - a_) + np.sin(el) * math.sin(e_); env = env + (np.exp(-((1 - d_) / (r_ * r_ * .5)) ** 2) * p_)[..., None] * np.array([1.0, .74, .46])
    i = image(w.node_tree, env, "hall"); t = w.node_tree; e = t.nodes.new("ShaderNodeTexEnvironment"); e.image = i.image; t.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.7
def shoot(name, out, px, spp):
    global MASK
    t0 = time.time(); got = {}
    for MASK in ((False,) if name == "hand" else (False, True)):
        bpy.ops.wm.read_factory_settings(use_empty=True); s = C.scene; r = s.render; r.engine = "CYCLES"; c = s.cycles; c.device = "CPU"; c.samples = 64 if MASK else spp; c.use_denoising = False; c.max_bounces = 6; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False; r.threads_mode = "FIXED"; r.threads = int(os.environ.get("THREADS", "4")); s.view_settings.view_transform = "Raw"; r.image_settings.file_format = "OPEN_EXR"; r.image_settings.color_depth = "32"; r.image_settings.color_mode = "RGBA"; r.film_transparent = True
        world(s); w, h, cy = (hand if name == "hand" else lambda: envelope(name))(); q = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", q); s.collection.objects.link(cam); s.camera = cam; q.type = "ORTHO"; q.ortho_scale = max(w, h); cam.location = (0, cy, 4); r.resolution_x, r.resolution_y, r.resolution_percentage = px, round(px * h / w), 100
        if not MASK:
            for at, power, size, col in (((-1.7, 1.9, 1.7), 165, .10, (1, .74, .46)), ((2.2, -.4, 2.6), 46, .9, (1, .82, .64))): l = bpy.data.lights.new("l", "POINT"); l.energy = power; l.color = col; l.shadow_soft_size = size; o = bpy.data.objects.new("l", l); s.collection.objects.link(o); o.location = at
        p = os.path.join(out, f"{name}.exr"); r.filepath = p; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(p); X, Y = i.size; a = np.empty(X * Y * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(Y, X, 4)[::-1].copy(); bpy.data.images.remove(i); os.remove(p); al = np.clip(a[..., 3], 0, 1); got["mask" if MASK else "rgb"] = (np.clip(a[..., 0], 0, 1) if MASK else denoise(a[..., :3].copy())); got.setdefault("al", al)
    np.savez_compressed(os.path.join(out, name + ".npz"), **{k: v.astype(np.float16) for k, v in got.items()}); print(name, got["rgb"].shape, round(time.time() - t0), "s", flush=True)
if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2].split(","): shoot(n, sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 800, int(sys.argv[4]) if len(sys.argv) > 4 else 128)

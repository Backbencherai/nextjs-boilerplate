"""The small things that sit inside the drops at home. Each one is photographed close up in the light of the garden, far things out of focus.
    python studio/things.py garden/leaf-rise-done.npy OUT_FOLDER name[,name] [width] [samples]"""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from PIL import Image
from stage import reset
from film import film
C = bpy.context
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))
def mat(col, rough=.5, metal=0.0, coat=0.0, sss=0.0, glass=0.0, bump=0.0, scale=60.0, emit=None, image=None, thin=0.0):
    m = bpy.data.materials.new("m"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; I = b.inputs; I["Base Color"].default_value = (*(lin(col) if isinstance(col, str) else col), 1); I["Roughness"].default_value = rough; I["Metallic"].default_value = metal; I["Coat Weight"].default_value = coat; I["Coat Roughness"].default_value = .06
    if sss: I["Subsurface Weight"].default_value = sss; I["Subsurface Radius"].default_value = (.10, .03, .02)
    if glass: I["Transmission Weight"].default_value = glass; I["IOR"].default_value = 1.333
    if thin:   # light comes through it: a leaf
        a = t.nodes.new("ShaderNodeBsdfTranslucent"); a.inputs[0].default_value = (*(np.array(lin(col)) * [1.5, 1.35, .6]).clip(0, 1), 1); x = t.nodes.new("ShaderNodeMixShader"); x.inputs[0].default_value = thin; o = t.nodes["Material Output"]; t.links.new(b.outputs[0], x.inputs[1]); t.links.new(a.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0])
    if bump: n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 5; p = t.nodes.new("ShaderNodeBump"); p.inputs["Strength"].default_value = bump; p.inputs["Distance"].default_value = .02; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["Object"], n.inputs["Vector"]); t.links.new(n.outputs[0], p.inputs["Height"]); t.links.new(p.outputs[0], I["Normal"])
    if image is not None:
        h, w = image.shape[:2]; im = bpy.data.images.new("pic", w, h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([image, np.ones((h, w, 1))], -1)[::-1].astype(np.float32).ravel()); im.update(); i = t.nodes.new("ShaderNodeTexImage"); i.image = im; i.extension = "EXTEND"; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["UV"], i.inputs[0]); t.links.new(i.outputs[0], I["Emission Color" if emit else "Base Color"]); I["Emission Strength"].default_value = emit or 0
    elif emit: I["Emission Color"].default_value = I["Base Color"].default_value; I["Emission Strength"].default_value = emit
    return m
def own(o, m, at=(0, 0, 0), turn=(0, 0, 0), up=None):
    o.location = at; o.rotation_euler = turn; o.data.materials.clear(); o.data.materials.append(m)
    if hasattr(o.data, "polygons"):
        for p in o.data.polygons: p.use_smooth = True
    if up: o.parent = up
    return o
def box(w, d, h, m, bevel=.02, **k):
    bpy.ops.mesh.primitive_cube_add(size=1); o = C.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True); b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 5; b.limit_method = "ANGLE"; n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = True; return own(o, m, **k)
def rod(r, h, m, bevel=.01, **k): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=96); o = C.object; b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 4; b.limit_method = "ANGLE"; n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = True; return own(o, m, **k)
def ball(r, m, **k): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24); return own(C.object, m, **k)
def cut(points, depth, m, bevel=.01, **k):
    """a flat shape with this outline, as thick as depth, its edges rounded"""
    c = bpy.data.curves.new("c", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = max(0, depth / 2 - bevel); c.bevel_depth = bevel; c.bevel_resolution = 4; s = c.splines.new("POLY"); s.points.add(len(points) - 1); s.points.foreach_set("co", np.c_[points, np.zeros(len(points)), np.ones(len(points))].astype(np.float32).ravel()); s.use_cyclic_u = True; o = bpy.data.objects.new("c", c); C.scene.collection.objects.link(o); return own(o, m, **k)
def line(points, r, m, **k):
    c = bpy.data.curves.new("l", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; s = c.splines.new("NURBS"); s.points.add(len(points) - 1); s.points.foreach_set("co", np.c_[points, np.ones(len(points))].astype(np.float32).ravel()); s.use_endpoint_u = True; s.order_u = 4; o = bpy.data.objects.new("l", c); C.scene.collection.objects.link(o); return own(o, m, **k)
def sheet(w, h, m, bend=0.0, n=24, **k):
    """paper: stands in x and z, looks towards the eye (-y)"""
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); P = np.stack([(u - .5) * w, bend * ((u - .5) ** 2 * 4 + .6 * (v - .5) ** 2), (v - .5) * h], -1).reshape(-1, 3); i = (np.arange(n - 1)[:, None] * n + np.arange(n - 1)[None]).ravel(); me = bpy.data.meshes.new("s"); me.from_pydata(P.tolist(), [], np.stack([i, i + 1, i + n + 1, i + n], 1).tolist()); l = me.uv_layers.new(name="map"); q = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", q); l.data.foreach_set("uv", np.stack([u.ravel()[q], v.ravel()[q]], 1).astype(np.float32).ravel()); o = bpy.data.objects.new("s", me); C.scene.collection.objects.link(o); return own(o, m, **k)
def empty(at=(0, 0, 0), turn=(0, 0, 0)): o = bpy.data.objects.new("e", None); o.location = at; o.rotation_euler = turn; C.scene.collection.objects.link(o); return o
def heart(k=1.0, n=120, round_=2.2):
    """its two corners a little rounded"""
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); p = np.stack([16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t) + 2], 1) / 16 * k; d = np.minimum(np.arange(n), n - np.arange(n)); g = np.exp(-(d / (round_ * n / 120)) ** 2 / 2); g /= g.sum(); return np.stack([np.real(np.fft.ifft(np.fft.fft(p[:, i]) * np.fft.fft(g))) for i in (0, 1)], 1)
def rounded(w, h, r, n=12): a = np.linspace(0, np.pi / 2, n); return np.concatenate([np.stack([x * (w / 2 - r) + r * np.cos(a + q), y * (h / 2 - r) + r * np.sin(a + q)], 1) for x, y, q in ((1, 1, 0), (-1, 1, np.pi / 2), (-1, -1, np.pi), (1, -1, 1.5 * np.pi))])
def wet(seed, n=46, spread=2.4, near=1.0, size=.05):
    """dew around it"""
    R = np.random.default_rng(seed); g = mat("#ffffff", .0, glass=1)
    for _ in range(n):
        x, y = R.uniform(-spread, spread), R.uniform(-1.6, spread); r = size * R.uniform(.25, 1) ** 1.6
        if abs(x) < near and -.55 < y < .55: continue
        ball(r, g, at=(x, y, r * .72))
def floor(col="#1c4a16"): bpy.ops.mesh.primitive_plane_add(size=16); own(C.object, mat(col, .62, bump=.5, scale=5.0))
def soft_wave(w, h):
    """one drop of light, half of it on every phone: seen as one picture 2 w wide"""
    y, x = np.mgrid[0:h, 0:2 * w]; a = 2 * w / h; X = (x + .5) / w - 1; Y = 1 - 2 * (y + .5) / h; X = X * a; d = np.hypot(X, Y + .12); bg = np.array(lin("#0f3a2a")) * (1.1 + .5 * Y[..., None]) + np.array(lin("#ffcf80")) * .22 * np.exp(-(d / .55) ** 2)[..., None]
    t = np.linspace(0, 2 * np.pi, 400); H = heart(1, 400, 1.2) * .43 + [0, -.12]; import cv2; m = np.zeros((h * 2, 4 * w), np.uint8); q = np.stack([(H[:, 0] / a + 1) * w * 2, (1 - H[:, 1]) * h], 1); cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); m = cv2.resize(m, (2 * w, h), interpolation=cv2.INTER_AREA)[..., None] / 255; r_ = .17; ux = np.abs(((x + .5) % w) / w - .5) * 2; uy = np.abs(Y); qx = np.maximum(ux * w / h - (w / h - r_), 0); qy = np.maximum(uy - (1 - r_), 0); edge = np.clip((r_ - np.hypot(qx, qy)) * h / 2, 0, 1)[..., None]; s = np.array(lin("#ffd98f")) * (1.15 + .55 * Y[..., None]) + np.array([1, .5, .25]) * .25 * X[..., None] / a; return (bg * (1 - m) + s * m) * edge
# ---- the things
def letters():
    e = empty((0, .05, .56), (math.radians(-24), 0, math.radians(-7))); p = mat("#f3e6cf", .82, bump=.12, scale=140); W, H = 1.62, 1.10; box(W, .05, H, p, .022, up=e); f = mat("#efe0c5", .82, bump=.12, scale=140)
    cut([(-W / 2 + .02, -H / 2 + .02), (W / 2 - .02, -H / 2 + .02), (.10, .10), (0, .13), (-.10, .10)], .018, f, .006, at=(0, -.036, 0), turn=(math.pi / 2, 0, 0), up=e)
    cut([(-W / 2 + .015, H / 2 - .015), (W / 2 - .015, H / 2 - .015), (.12, -.10), (.05, -.15), (0, -.16), (-.05, -.15), (-.12, -.10)], .026, p, .010, at=(0, -.056, 0), turn=(math.pi / 2, 0, 0), up=e)
    w = mat("#b3121f", .22, coat=.6, sss=.15); t = np.linspace(0, 2 * np.pi, 72, endpoint=False); r = .235 * (1 + .035 * np.sin(5 * t + 1) + .025 * np.sin(9 * t)); cut(np.stack([r * np.cos(t), r * np.sin(t)], 1), .075, w, .030, at=(0, -.095, -.13), turn=(math.pi / 2, 0, 0), up=e); cut(heart(.115), .05, w, .018, at=(0, -.135, -.135), turn=(math.pi / 2, 0, 0), up=e); wet(1); return dict(eye=(0, -5.6, 1.25), to=(0, 0, .56), lens=88)
def paper():
    e = empty((0, .1, .74), (math.radians(-26), 0, math.radians(8))); p = mat("#f6ecd9", .85, bump=.10, scale=150); sheet(1.30, 1.56, p, .05, up=e); ink = mat("#4d3a2d", .7); R = np.random.default_rng(3)
    cut(heart(.13), .012, mat("#b3121f", .3, coat=.4), .004, at=(0, -.012, .50), turn=(math.pi / 2, 0, 0), up=e)
    for i, w in enumerate((.88, .94, .80, .90)): box(w * .92, .006, .026, ink, .003, at=((w - .94) * .3, -.010, .26 - i * .125), up=e)
    b = mat("#1c2c8a", .35)
    for x0, q in ((-.54, 4.3), (.08, 3.4)): t = np.linspace(0, 1, 90); line(np.stack([x0 + t * .37 + .040 * np.cos(q * 6.283 * t + 2) * (1 - t * .3), 0 * t - .012, -.41 + (.062 - .028 * t) * np.sin(q * 6.283 * t + x0 * 9) + .03 * t], 1), .0085, b, up=e); box(.44, .005, .008, ink, .002, at=(x0 + .2, -.009, -.52), up=e)
    k = empty((.60, -.36, .52), (math.radians(20), math.radians(38), math.radians(8))); body = mat("#101418", .12, coat=1); gold = mat("#e8b04a", .16, 1.0); rod(.070, .95, body, .02, at=(0, 0, .36), up=k); rod(.075, .035, gold, .01, at=(0, 0, .10), up=k); rod(.074, .03, gold, .01, at=(0, 0, .62), up=k); bpy.ops.mesh.primitive_cone_add(radius1=.045, radius2=.066, depth=.24, vertices=64); own(C.object, body, at=(0, 0, -.23), up=k); bpy.ops.mesh.primitive_cone_add(radius1=.004, radius2=.042, depth=.24, vertices=48); o = own(C.object, gold, at=(0, 0, -.46), up=k); o.scale = (1, .45, 1); ball(.066, body, at=(0, 0, .835), up=k); box(.03, .02, .42, gold, .008, at=(0, -.085, .60), up=k); wet(2); return dict(eye=(0, -5.8, 1.55), to=(.04, 0, .74), lens=84)
def camera():
    e = empty((0, 0, 0), (0, 0, math.radians(-16))); silver = mat("#cfd2d4", .24, 1.0); lea = mat("#7a3e22", .55, bump=.9, scale=70, coat=.15); black = mat("#0b0c0e", .25, coat=.8); box(1.62, .52, .62, lea, .10, at=(0, 0, .42), up=e); box(1.64, .54, .26, silver, .09, at=(0, 0, .84), up=e); box(1.64, .54, .13, silver, .05, at=(0, 0, .085), up=e); box(.52, .46, .20, silver, .06, at=(0, 0, 1.02), up=e)
    q = (math.pi / 2, 0, 0); rod(.40, .16, silver, .03, at=(0, -.30, .50), turn=q, up=e); rod(.355, .30, black, .03, at=(0, -.38, .50), turn=q, up=e); rod(.33, .05, silver, .015, at=(0, -.53, .50), turn=q, up=e); rod(.285, .04, black, .01, at=(0, -.55, .50), turn=q, up=e); g = ball(.25, mat("#0d1a2b", .02, coat=1), at=(0, -.52, .50), up=e); g.scale = (1, .30, 1); g2 = ball(.12, mat("#2a1450", .03, coat=1), at=(.03, -.575, .52), up=e); g2.scale = (1, .2, 1)
    box(.34, .03, .11, black, .02, at=(0, -.235, 1.02), up=e); box(.20, .03, .11, black, .02, at=(-.55, -.275, .86), up=e); rod(.085, .10, silver, .02, at=(-.58, 0, 1.01), up=e); rod(.125, .09, silver, .02, at=(.55, 0, 1.0), up=e); rod(.05, .03, mat("#c4182b", .25, coat=.8), .01, at=(.50, -.285, .84), turn=q, up=e); wet(3); return dict(eye=(0, -6.2, 1.30), to=(0, 0, .56), lens=84)
def prints():
    pano = PANO; h, w = pano.shape[:2]; pic = film(pano[int(h * .30):int(h * .30) + int(w * .17), int(w * .41):int(w * .41) + int(w * .17)], .3, 1.15) ** 2.2; twine = mat("#b99a63", .9, bump=.6, scale=90); t = np.linspace(-1, 1, 9); line(np.stack([t * 2.4, 0 * t, 1.36 + .10 * t ** 2 + .03 * t], 1), .016, twine)
    for x, a, f, y in ((-.86, 5, 1, .10), (.80, -7, 2, .06), (0, -2.5, 0, -.10)):
        e = empty((x, y, 1.36), (math.radians(4), math.radians(a), math.radians(-6 if x < 0 else 5))); W, H = .88, 1.06; box(W, .012, H, mat("#fbf7ee", .55), .006, at=(0, 0, -H / 2 + .04), up=e); q = pic if f == 0 else pic[:, ::-1] * (1.0, .8, .9) if f == 1 else pic * (.8, .95, 1.25); sheet(W - .12, W - .12, mat("#ffffff", .35, image=q, coat=.3), 0, 2, at=(0, -.0085, -W / 2 + .035), up=e); wood = mat("#cf9d62", .55, bump=.25, scale=30)
        for s in (-1, 1): box(.085, .042, .34, wood, .012, at=(0, s * .030, .02), turn=(s * .05, 0, 0), up=e)
        line([(-.055, -.055, .03), (-.02, -.062, .03), (.02, -.062, .03), (.055, -.055, .03)], .010, mat("#b8bcc0", .2, 1.0), up=e)
    return dict(eye=(0, -6.0, 1.0), to=(0, 0, .90), lens=82)
def side():
    im = soft_wave(260, 540); black = mat("#090b0c", .10, coat=1); rim = mat("#c9ccd0", .2, 1.0)
    for s in (-1, 1):
        e = empty((s * .43, 0, .92), (math.radians(-9), 0, math.radians(-s * 4))); q_ = (math.pi / 2, 0, 0); cut(rounded(.81, 1.66, .135), .085, rim, .030, turn=q_, up=e); cut(rounded(.775, 1.625, .120), .02, black, .006, at=(0, -.038, 0), turn=q_, up=e); half = im[:, :260] if s < 0 else im[:, 260:]; sheet(.725, 1.575, mat("#000000", .06, coat=1, emit=1.0, image=half), 0, 2, at=(0, -.0495, 0), up=e)
    wet(4, near=1.1); return dict(eye=(0, -7.2, 1.35), to=(0, 0, .88), lens=88)
def yours():
    R = np.random.default_rng(4); bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=260, ring_count=130); o = own(C.object, mat("#2c1a10", .98, bump=1.2, scale=26), at=(0, 0, -.80)); o.scale = (2.9, 1.8, 1); d = o.modifiers.new("d", "DISPLACE"); x = bpy.data.textures.new("n", "CLOUDS"); x.noise_scale = .10; x.noise_depth = 4; d.texture = x; d.strength = .22
    for _ in range(260): a, q = R.uniform(0, 6.283), R.uniform(.1, 1.0) ** .5; r = .018 + .05 * R.uniform() ** 2; b = ball(r, mat("#2c1a0f" if R.uniform() < .6 else "#5a3a22", .95), at=(2.6 * q * math.cos(a), 1.5 * q * math.sin(a), .26 - .62 * q * q)); b.scale = (1, .8, .7)
    g = mat("#8cc63a", .35, thin=.45, coat=.3); line([(0, 0, .15), (.02, 0, .42), (-.03, 0, .72), (.01, 0, 1.02)], .040, mat("#a9d162", .4, sss=.3))
    for s, L, up in ((-1, .80, .46), (1, .72, .58)):
        n, m = 26, 15; u = np.linspace(0, 1, n)[:, None]; v = np.linspace(-1, 1, m)[None]; w = .235 * np.sin(np.pi * np.clip(u, 0, 1) ** .82) ** .72 * (1 - .10 * u); X = s * (L * np.sin(u * 1.35) / 1.0); Z = 1.02 + up * np.sin(u * 2.0) * .62 - .16 * u ** 2 + .30 * (np.abs(v) * w) * 1.1; Y = v * w - .10 * u; P = np.stack([X + 0 * v, Y, Z], -1).reshape(-1, 3); i = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)[None]).ravel(); me = bpy.data.meshes.new("leaf"); me.from_pydata(P.tolist(), [], np.stack([i, i + 1, i + m + 1, i + m], 1).tolist()); o = bpy.data.objects.new("leaf", me); C.scene.collection.objects.link(o); own(o, g); z = o.modifiers.new("t", "SOLIDIFY"); z.thickness = .018; z = o.modifiers.new("s", "SUBSURF"); z.levels = z.render_levels = 1
    ball(.085, mat("#ffffff", 0, glass=1), at=(.40, -.13, 1.46)); ball(.045, mat("#ffffff", 0, glass=1), at=(-.36, -.17, 1.37)); return dict(eye=(0, -6.0, 1.55), to=(0, 0, .82), lens=80, bare=True)
THINGS = dict(letters=letters, paper=paper, camera=camera, prints=prints, side=side, yours=yours)
def shoot(name, out, W, spp):
    t0 = time.time(); s = reset(spp, 6); s.view_settings.view_transform = "Raw"; s.cycles.use_denoising = False; s.cycles.transmission_bounces = 8; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; h_, w_ = PANO.shape[:2]; im = bpy.data.images.new("pano", w_, h_, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([np.roll(PANO, -w_ // 4, 1), np.ones((h_, w_, 1), np.float32)], -1)[::-1].astype(np.float32).ravel()); im.update(); t = w.node_tree; e = t.nodes.new("ShaderNodeTexEnvironment"); e.image = im; t.links.new(e.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = 1.0
    # what one sees behind it is the shade under the leaves: dark and green, so that the thing itself stands out
    lp = t.nodes.new("ShaderNodeLightPath"); mu = t.nodes.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; mu.inputs[0].default_value = 1; mu.inputs[7].default_value = (.115, .24, .085, 1); t.links.new(e.outputs[0], mu.inputs[6]); b2 = t.nodes.new("ShaderNodeBackground"); t.links.new(mu.outputs[2], b2.inputs[0]); mx = t.nodes.new("ShaderNodeMixShader"); t.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); t.links.new(t.nodes["Background"].outputs[0], mx.inputs[1]); t.links.new(b2.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes["World Output"].inputs[0])
    o = THINGS[name]()
    if not o.get("bare") and name != "prints": floor()
    def lamp(kind, at, to, power, col, size): l = bpy.data.lights.new("l", kind); l.energy = power; l.color = col; q = bpy.data.objects.new("l", l); s.collection.objects.link(q); q.location = at; from mathutils import Vector; q.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); (setattr(l, "size", size) if kind == "AREA" else setattr(l, "angle", size)); return q
    lamp("AREA", (-3.2, -4.6, 4.6), (0, 0, .6), 330, (1.0, .93, .84), 2.6); lamp("SUN", (1.6, 6, 3.0), (0, 0, .6), 3.6, (1.0, .74, .44), .14); lamp("AREA", (4.0, -1.0, 2.2), (0, 0, .6), 90, (1.0, .72, .46), 2.0)
    from mathutils import Vector
    c = bpy.data.cameras.new("c"); q = bpy.data.objects.new("c", c); s.collection.objects.link(q); q.location = o["eye"]; q.rotation_euler = (Vector(o["to"]) - Vector(o["eye"])).to_track_quat("-Z", "Y").to_euler(); c.lens = o["lens"]; c.sensor_width = 36; c.dof.use_dof = True; c.dof.focus_distance = (Vector(o["to"]) - Vector(o["eye"])).length - .15; c.dof.aperture_fstop = .22; s.camera = q
    s.render.resolution_x = s.render.resolution_y = W; s.render.resolution_percentage = 100; p = os.path.join(out, name + ".exr"); s.render.filepath = p; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(p); a = np.empty(W * W * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(W, W, 4)[::-1, :, :3].copy(); os.remove(p)
    from denoise import denoise
    a = denoise(a); np.save(os.path.join(out, name + ".npy"), a.astype(np.float16)); Image.fromarray((film(a, .35, 1.12, 1.06) * 255 + .5).astype(np.uint8)).save(os.path.join(out, name + ".png")); print(name, round(time.time() - t0), "s", flush=True)
if __name__ == "__main__":
    PANO = np.load(sys.argv[1]).astype(np.float32); import cv2; PANO = cv2.resize(PANO, (2048, 1024), interpolation=cv2.INTER_AREA); os.makedirs(sys.argv[2], exist_ok=True)
    for n in sys.argv[3].split(","): shoot(n, sys.argv[2], int(sys.argv[4]) if len(sys.argv) > 4 else 480, int(sys.argv[5]) if len(sys.argv) > 5 else 96)

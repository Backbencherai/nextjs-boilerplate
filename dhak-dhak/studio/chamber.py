"""The four chambers of the heart, lit in Blender.
python chamber.py look ruby out.png [samples w h]      a picture from where she comes in
python chamber.py bake ruby [samples]                  -> public/art/ruby.webp: everything one sees from one point, sharpest straight ahead
python chamber.py code ruby                            only writes the picture again"""
import math, os, sys, time
import numpy as np
import bpy, cv2
from mathutils import Matrix
import stage as T
from shapes import Bag, TAU, balls, grid, spline, tube, turned, unit

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = f"{HERE}/out"; PUB = f"{HERE}/../public/art"
EYE = np.array([0, .25, 2.5])                     # where the picture is taken from
FLOOR, DOOR_Y, DOOR_Z, DOOR_R = -1.7, -.02, -3.93, .84
WALL = spline([(3.55, -1.62), (3.66, -1.45), (3.98, -.9), (4.15, -.1), (4.06, .7), (3.86, 1.14)], 40)
DOME = spline([(3.74, 1.44), (3.47, 2.0), (2.86, 2.75), (1.95, 3.3), (1.14, 3.56)], 40)
RIBS = 12; A0 = TAU / RIBS / 2
G, PANEL, UPPER, FL1, FL2, BULB, PEARL, STRIP, DARK, GLASS, SKYL, BACK = range(12)
rnd = np.random.default_rng(4)

STYLE = dict(
    ruby=dict(gold=(1, .60, .25), panel=(.42, .003, .012), upper=(.26, .002, .008), floor=(.12, .002, .006), bulb=(1, .58, .26), bulbs=30., sky=(1, .76, .55), skyp=95, strip=(1, .40, .18), stripp=3.6, spot=150, base="barley", top="barley", exp=1.7),
    pearl=dict(gold=(1, .60, .40), panel=(.80, .72, .66), upper=(.70, .52, .50), floor=(.46, .36, .34), bulb=(1, .74, .50), bulbs=20., sky=(1, .90, .82), skyp=150, strip=(1, .62, .48), stripp=2.6, spot=130, base="shell", top="sun", exp=.3),
    mirror=dict(gold=(1, .62, .27), panel=(.008, .018, .09), upper=(.008, .018, .09), floor=(.004, .006, .016), bulb=(1, .55, .22), bulbs=64., sky=(.36, .50, 1), skyp=26, strip=(.16, .28, 1), stripp=.8, spot=34, base="mirror", top="mirror", exp=.25),
    rose=dict(gold=(1, .61, .27), panel=(.003, .070, .034), upper=(.002, .040, .022), floor=(.10, .036, .014), bulb=(1, .48, .16), bulbs=40., sky=(1, .68, .44), skyp=60, strip=(1, .45, .16), stripp=3.4, spot=130, base="feather", top="feather", exp=2.0),
)


def pattern(kind, w=1024, h=2048):
    """how the metal under the enamel is cut, as a height picture for a panel two wide and four high"""
    y, x = np.mgrid[0:4:h * 1j, -1:1:w * 1j]; f = f"{OUT}/cut-{kind}.png"
    if os.path.exists(f): return f
    if kind == "barley":
        y0 = 2.0; r = np.hypot(x, y - y0); q = r * 11; i = np.floor(q); th = np.arctan2(y - y0, x); q = q + .62 * np.cos(th * 36 + np.pi * (i % 2)) * np.clip(r / .2, 0, 1); e = q % 1 - .5; H = 4 * e * e
    elif kind == "sun":
        r = np.hypot(x, y - 4.2); th = np.arctan2(x, 4.2 - y); q = th * 46 + .7 * np.sin(r * 14); e = q % 1 - .5; H = 4 * e * e
    elif kind == "feather":
        q = y * 7 - np.abs((x * 3.0 + 40) % 2 - 1) * 2.6; row = np.floor((x * 3 + 40)); e = (q + .5 * (row % 2)) % 1 - .5; H = 4 * e * e * .8 + .2 * (np.abs((x * 3.0 + 40) % 1 - .5) < .04)
    elif kind == "shell":
        q = np.zeros_like(x); H = np.zeros_like(x); s = .23
        for k in (0, 1, 2):      # scales, one row over the other
            yy = y / (s * .62) ; row = np.floor(yy) - k; cx = ((x / s + .5 * (row % 2)) % 1) - .5; d = np.hypot(cx, (yy - row) * .62 - 0.0); ok = d < .62; q = np.where(ok, d, q)
        H = np.clip(1 - q / .62, 0, 1) ** .7 * .9 + .1 * np.cos(q * 60)
    cv2.imwrite(f, np.clip(H * 65535, 0, 65535).astype(np.uint16)); return f


def cut(m, f, strength=.5, dist=.02, coat=True):
    """the picture as bumps in the metal; the glass over it stays smooth"""
    t = m.node_tree; b = t.nodes["Principled BSDF"]; i = t.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f); i.image.colorspace_settings.name = "Non-Color"; i.extension = "REPEAT"; u = t.nodes.new("ShaderNodeUVMap"); u.uv_map = "map"; t.links.new(u.outputs[0], i.inputs[0])
    n = t.nodes.new("ShaderNodeBump"); n.inputs["Strength"].default_value = strength; n.inputs["Distance"].default_value = dist; t.links.new(i.outputs[0], n.inputs["Height"]); t.links.new(n.outputs[0], b.inputs["Normal"])
    if coat: b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = .04
    return m


def nacre(m):
    """mother of pearl: every piece shows another corner of a picture with slow clouds of pink, green, blue and gold"""
    f = f"{OUT}/nacre.png"
    if not os.path.exists(f):
        r = np.random.default_rng(3); n = 512; c = np.zeros((n, n, 3)); base = np.array([.86, .77, .69])
        for col, amp in (((.95, .58, .58), .8), ((.55, .80, .70), .7), ((.62, .70, .92), .6), ((1.0, .82, .52), .7)):
            q = cv2.GaussianBlur(np.tile(r.normal(0, 1, (n, n)), (3, 3)).astype(np.float32), (0, 0), 38)[n:2 * n, n:2 * n]; q = np.clip(q / q.std() * .5, 0, 1)[..., None] * amp; c = c + q * (np.array(col) - base)
        cv2.imwrite(f, (np.clip(base + c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1])
    t = m.node_tree; b = t.nodes["Principled BSDF"]; i = t.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f); u = t.nodes.new("ShaderNodeUVMap"); u.uv_map = "map"; t.links.new(u.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], b.inputs["Base Color"]); b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = .07; b.inputs["Roughness"].default_value = .2; b.inputs["Metallic"].default_value = .6; return m


def build(style):
    S = STYLE[style]; b = Bag(); panel_uv = lambda n, m: np.stack(np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, n)), -1)
    prof = {0: WALL, 1: DOME}
    # panels between the ribs, a little deeper than the ribs, each in a frame of gold wire
    for k in range(RIBS):
        mid = k * TAU / RIBS
        for part, p in prof.items():
            marg = .165; half = np.maximum(.02, A0 - marg / p[:, 0]); u = np.linspace(-1, 1, 25); a = mid + half[:, None] * u[None]; r = p[:, 0][:, None] + .03; P = np.stack([r * np.sin(a), np.broadcast_to(p[:, 1][:, None], a.shape), r * np.cos(a)], -1); door = part == 0 and k == RIBS // 2
            pts, N, U, F = grid(P, panel_uv(len(p), 25), flip=False); U = np.stack([U[:, 0], U[:, 1] * (1 if part == 0 else .8)], 1)
            if S["base"] == "mirror": b.add(pts, N, U, F, PANEL); tiles(b, p, mid, half, door)
            elif S["base"] == "shell" and part == 0: b.add(pts, N, U, F, PANEL); tiles(b, p, mid, half, door, .088, .06)
            else: b.add(pts, N, U, F, PANEL if part == 0 else UPPER)
            ring = np.concatenate([P[0], P[1:-1, -1], P[-1, ::-1], P[-2:0:-1, 0]]); ring = ring * [1, 1, 1] - np.c_[ring[:, 0], np.zeros(len(ring)), ring[:, 2]] * (.05 / np.hypot(ring[:, 0], ring[:, 2]))[:, None]
            b.add(*grid(tube(ring, .021, 8, True), flip=True), G)
    # ribs from the floor to the light
    line = np.vstack([WALL, [[3.72, 1.29]], DOME])
    for k in range(RIBS):
        a = A0 + k * TAU / RIBS
        for off, r, in_ in ((0, .052, .06), (-.10, .022, .035), (.10, .022, .035)):
            rr = line[:, 0] - in_; aa = a + off / np.maximum(rr, .5); b.add(*grid(tube(np.stack([rr * np.sin(aa), line[:, 1], rr * np.cos(aa)], 1), r, 10), flip=True), G)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
        for off in (-.062, .062): at = np.arange(.1, s[-1] - .1, .062); rr = np.interp(at, s, line[:, 0]) - .055; yy = np.interp(at, s, line[:, 1]); aa = a + off / rr; b.add(*balls(np.stack([rr * np.sin(aa), yy, rr * np.cos(aa)], 1), .024), PEARL)
    # the ring with the lamps
    corn = [(3.90, 1.12), (3.80, 1.14), (3.74, 1.19), (3.70, 1.19), (3.66, 1.23), (3.66, 1.29), (3.60, 1.31), (3.57, 1.36), (3.60, 1.41), (3.67, 1.42), (3.67, 1.40), (3.80, 1.40)]
    b.add(*grid(turned(corn, 192), flip=True), G); b.add(*grid(turned([(3.86, 1.415), (3.70, 1.415)], 96), flip=False), STRIP)
    n = 180; a = np.arange(n) / n * TAU; b.add(*balls(np.stack([3.655 * np.sin(a), np.full(n, 1.26), 3.655 * np.cos(a)], 1), .034), G)
    n = 48; a = (np.arange(n) + .5) / n * TAU; c = np.stack([3.52 * np.sin(a), np.full(n, 1.30), 3.52 * np.cos(a)], 1); b.add(*balls(c, .036, 12, 8), BULB); b.add(*balls(c + [0, .045, 0] + np.c_[c[:, 0], np.zeros(n), c[:, 2]] * .008, .03), G)
    # floor: rings of enamel, gold between them, a low table in the middle
    b.add(*grid(turned([(3.62, FLOOR), (2.42, FLOOR)], 160), flip=False), FL1); b.add(*grid(turned([(2.36, FLOOR), (1.2, FLOOR)], 160), flip=False), FL2)
    for r in (3.52, 2.39, 1.52): b.add(*grid(turned([(r + .035, FLOOR), (r + .02, FLOOR + .012), (r - .02, FLOOR + .012), (r - .035, FLOOR)], 160), flip=False), G)
    b.add(*grid(turned([(1.38, FLOOR), (1.38, FLOOR + .03), (1.33, FLOOR + .05), (1.33, FLOOR + .10), (1.36, FLOOR + .115), (1.36, FLOOR + .14), (1.30, FLOOR + .15)], 160), flip=False), G); b.add(*grid(turned([(1.30, FLOOR + .15), (.001, FLOOR + .15)], 160), flip=False), DARK)
    n = 150; a = np.arange(n) / n * TAU; b.add(*balls(np.stack([1.335 * np.sin(a), np.full(n, FLOOR + .075), 1.335 * np.cos(a)], 1), .024), PEARL)
    b.add(*grid(turned([(3.70, -1.70), (3.55, -1.69), (3.52, -1.64), (3.55, -1.60), (3.62, -1.58)], 160), flip=True), G)
    # the opening in the roof
    b.add(*grid(turned([(1.20, 3.52), (1.12, 3.50), (1.05, 3.54), (1.05, 3.62), (1.0, 3.64), (1.0, 4.1)], 120), flip=True), G); n = 96; a = np.arange(n) / n * TAU; b.add(*balls(np.stack([1.09 * np.sin(a), np.full(n, 3.50), 1.09 * np.cos(a)], 1), .030), PEARL); b.add(*grid(turned([(1.2, 4.1), (.001, 4.1)], 64), flip=True), SKYL)
    # the door she leaves through: a round frame like the setting of a stone
    for z, R, r in ((DOOR_Z + .02, DOOR_R + .10, .060), (DOOR_Z - .05, DOOR_R + .22, .035), (DOOR_Z + .03, DOOR_R + .015, .022)):
        t = np.linspace(0, TAU, 97)[:-1]; b.add(*grid(tube(np.stack([R * np.cos(t), DOOR_Y + R * np.sin(t), np.full(96, z)], 1), r, 12, True), flip=True), G)
    n = 60; t = np.arange(n) / n * TAU; b.add(*balls(np.stack([(DOOR_R + .165) * np.cos(t), DOOR_Y + (DOOR_R + .165) * np.sin(t), np.full(n, DOOR_Z)], 1), .036), PEARL)
    n = 36; t = (np.arange(n) + .5) / n * TAU; R = DOOR_R + .31; b.add(*balls(np.stack([R * np.cos(t), DOOR_Y + R * np.sin(t), np.full(n, DOOR_Z - .05)], 1), .05), G)
    q = turned([(DOOR_R + .34, 0), (DOOR_R + .33, .05), (DOOR_R + .02, .06), (DOOR_R, .04), (DOOR_R, -.2)], 120); P = np.stack([q[..., 0], q[..., 2] + DOOR_Y, q[..., 1] + DOOR_Z - .08], -1); b.add(*grid(P, flip=True), G)
    q = turned([(DOOR_R + .01, 0), (.001, 0)], 60); b.add(*grid(np.stack([q[..., 0], q[..., 2] + DOOR_Y, q[..., 1] + DOOR_Z - .06], -1), flip=True), BACK)
    if style == "mirror": swags(b)
    return b


def tiles(b, p, mid, half, door, size=.098, wild=.055):
    """little mirrors (or shells) in rows, none of them quite straight; every one has a colour of its own"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; T_ = np.gradient(p, s, axis=0)
    for v in np.arange(size * .7, s[-1] - size * .4, size):
        r = np.interp(v, s, p[:, 0]) + .012; y = np.interp(v, s, p[:, 1]); h = np.interp(v, s, half); tr, ty = np.interp(v, s, T_[:, 0]), np.interp(v, s, T_[:, 1]); n = int((2 * h * r - .05) / size)
        if n < 1: continue
        a = mid + (np.arange(n) - (n - 1) / 2) * size / r; C = np.stack([r * np.sin(a), np.full(n, y), r * np.cos(a)], 1); right = np.stack([np.cos(a), np.zeros(n), -np.sin(a)], 1); up = unit(np.stack([tr * np.sin(a), np.full(n, ty), tr * np.cos(a)], 1)); nn = unit(np.cross(up, right)); nn *= np.sign((nn * -C * [1, 0, 1]).sum(1))[:, None]
        if door: ok = np.hypot(C[:, 0], C[:, 1] - DOOR_Y) > DOOR_R + .38; C, right, up, nn = C[ok], right[ok], up[ok], nn[ok]; n = len(C)
        if n < 1: continue
        w = rnd.normal(0, wild, (n, 2)); hue = rnd.random((n, 1, 2)) * .86; nn = unit(nn + right * w[:, :1] + up * w[:, 1:]); right = unit(right - nn * (right * nn).sum(1, keepdims=True)); up = np.cross(nn, right); e = size * .5 - .005; q = e - .009
        for (x0, y0, d) in ((q, q, .014),):
            c = [C + right * sx * x0 + up * sy * y0 + nn * d for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; o = [C + right * sx * e + up * sy * e + nn * .004 for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            P = np.stack(c, 1); i = np.arange(n)[:, None] * 4; b.add(P, np.repeat(nn, 4, 0), (hue + np.array([[0, 0], [.14, 0], [.14, .14], [0, .14]])[None]).reshape(-1, 2), np.concatenate([i + [0, 1, 2], i + [0, 2, 3]]), GLASS)
            for k in range(4):
                j = (k + 1) % 4; Q = np.stack([o[k], o[j], c[j], c[k]], 1); m = unit(np.cross(Q[:, 1] - Q[:, 0], Q[:, 3] - Q[:, 0])); m *= np.sign((m * nn).sum(1))[:, None]; b.add(Q, np.repeat(m, 4, 0), np.broadcast_to(hue, (n, 4, 2)).reshape(-1, 2), np.concatenate([i + [0, 1, 2], i + [0, 2, 3]]), GLASS)


def swags(b):
    """strings of lamps from the roof to the walls, as on that evening"""
    C = []; W = []
    for k in range(16):
        a = (k + .5) / 16 * TAU; p, q = np.array([1.12 * math.sin(a), 3.45, 1.12 * math.cos(a)]), np.array([3.5 * math.sin(a), 1.62, 3.5 * math.cos(a)]); t = np.linspace(0, 1, 30)[:, None]; L = p + (q - p) * t; L[:, 1] -= .55 * np.sin(t[:, 0] * np.pi) ** 1.2; W.append(L); C.append(L[1:-1:2] - [0, .05, 0])
    for w in W: b.add(*grid(tube(w, .006, 5), flip=True), DARK)
    b.add(*balls(np.vstack(C), .027, 10, 7), BULB)


def scene(style, light=1.0):
    S = STYLE[style]; s = T.reset(32, 5); s.cycles.glossy_bounces = 4; s.cycles.sample_clamp_indirect = 5; s.cycles.sample_clamp_direct = 0; s.view_settings.view_transform = "Standard"
    M = [None] * 12; M[G] = T.material("gold", S["gold"], .17, 1.0); M[DARK] = T.material("dark", (.012, .010, .012), .12, 0, coat=1.0); M[PEARL] = T.material("pearl", (.80, .72, .64), .22, 0, coat=1.0); M[BULB] = T.material("bulb", (1, 1, 1), .4, 0, S["bulb"], S["bulbs"]); M[STRIP] = T.material("strip", (1, 1, 1), .5, 0, S["strip"], S["stripp"]); M[SKYL] = T.material("sky", (1, 1, 1), .5, 0, S["sky"], 3.0); M[GLASS] = T.material("glass", (.93, .92, .90), .02, 1.0); M[BACK] = T.material("back", (.01, .008, .008), .5, 0)
    metal = .9 if style != "pearl" else .0
    M[PANEL], M[UPPER], M[FL2] = T.material("panel", S["panel"], .26, metal), T.material("upper", S["upper"], .28, metal), T.material("fl2", S["floor"], .22, metal * .8); M[FL1] = T.material("fl1", tuple(c * .55 for c in S["floor"]), .10, .0, coat=1.0)
    if S["base"] != "mirror": (cut(M[PANEL], pattern(S["base"]), .55, .03) if S["base"] != "shell" else 0); cut(M[UPPER], pattern(S["top"]), .5, .03); cut(M[FL2], pattern("sun"), .4, .02)
    else: cut(M[FL2], pattern("sun"), .4, .02)
    if style == "pearl": nacre(M[GLASS]); M[PANEL] = T.material("grout", (.62, .36, .22), .3, 1.0); M[UPPER].node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = .6
    P, N, U, F, m = build(style).arrays(); o = T.mesh_object("chamber", P, N, U, F, M, m)
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0
    L = T.light("AREA", "roof", (0, 3.95, 0), S["sky"], S["skyp"], 1.7, (0, 0, 0)); L.visible_glossy = False; L = T.light("SPOT", "spot", (-.9, 3.3, .9), (1, .88, .74), S["spot"], .22, (0, -1.6, 0), spot_size=math.radians(46), spot_blend=1.0); L.visible_glossy = False
    return s


FACES = dict(front=((1, 0, 0), (0, 1, 0), (0, 0, -1)), back=((-1, 0, 0), (0, 1, 0), (0, 0, 1)), right=((0, 0, 1), (0, 1, 0), (1, 0, 0)), left=((0, 0, -1), (0, 1, 0), (-1, 0, 0)), up=((1, 0, 0), (0, 0, 1), (0, 1, 0)), down=((1, 0, 0), (0, 0, -1), (0, -1, 0)))


def eye(at, r, u, f, fov, w, h):
    s = bpy.context.scene; c = bpy.data.cameras.new("cam"); c.sensor_fit = "VERTICAL"; c.angle = math.radians(fov); c.clip_start = .02; o = bpy.data.objects.new("cam", c); R, Up, Bk, at = (T.to_b(np.array(v, float)) for v in (r, u, -np.array(f, float), at)); o.matrix_world = Matrix(((R[0], Up[0], Bk[0], at[0]), (R[1], Up[1], Bk[1], at[1]), (R[2], Up[2], Bk[2], at[2]), (0, 0, 0, 1))); s.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100


def shot(path, spp):
    """one picture, as light"""
    s = bpy.context.scene; s.cycles.samples = spp; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "16"; s.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(path); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); print(os.path.basename(path), w, h, round(time.time() - t, 1), "s", flush=True); return a.reshape(h, w, 4)[::-1, :, :3]


def film(x):
    """the film curve of the page (engine/glsl.ts), so that a look here is a look there"""
    l = (x @ [.2627, .678, .0593])[..., None]; t = np.clip((l - 1.4) / 9.6, 0, 1); x = x + (l - x) * (t * t * (3 - 2 * t)) * .6; y = np.clip(x * (2.35 * x + .045) / (x * (2.28 * x + .60) + .12), 0, 1); return np.where(y <= .0031308, 12.92 * y, 1.055 * np.maximum(y, 1e-6) ** (1 / 2.4) - .055)


C_ = 1.2; WARP = lambda th: np.arctan(C_ * th) / math.atan(C_ * math.pi)      # how far from the middle a direction lands


def whole(style, spp, size=2048, fine=1.0):
    """six pictures become one"""
    scene(style); W = {k: int(v * fine) for k, v in dict(front=1300, back=256, left=640, right=640, up=640, down=640).items()}; fov = 96.; k = math.tan(math.radians(fov / 2)); pics = {}
    for n, (r, u, f) in FACES.items(): eye(EYE, r, u, f, fov, W[n], W[n]); pics[n] = shot(f"{OUT}/{style}-{n}.exr", spp if n != "back" else spp // 2)
    y, x = np.mgrid[0:size, 0:size].astype(np.float32); x = (x + .5) / size * 2 - 1; y = 1 - (y + .5) / size * 2; r = np.hypot(x, y); th = np.tan(np.clip(r, 0, .9999) * math.atan(C_ * math.pi)) / C_; q = np.sin(th) / np.maximum(r, 1e-6); D = np.stack([x * q, y * q, -np.cos(th)], -1)
    sumc, sumw = np.zeros((size, size, 3), np.float32), np.zeros((size, size, 1), np.float32)
    for n, (R, U, F) in FACES.items():
        f = D @ np.array(F, float); a = (D @ np.array(R, float)) / np.maximum(f, 1e-4); b = (D @ np.array(U, float)) / np.maximum(f, 1e-4); m = np.maximum(abs(a), abs(b)); w = np.clip((k - m) / (k - 1) / 1.6, 0, 1) * (f > .05); w = (w * w * (3 - 2 * w))[..., None]; s = W[n]
        c = cv2.remap(np.maximum(pics[n], 0).astype(np.float32), ((a / k * .5 + .5) * s - .5).astype(np.float32), ((.5 - b / k * .5) * s - .5).astype(np.float32), cv2.INTER_CUBIC if n == "front" else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); sumc += np.maximum(c, 0) * w; sumw += w
    return np.where((r <= 1)[..., None], sumc / np.maximum(sumw, 1e-5), 0)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); os.makedirs(PUB, exist_ok=True); what, style = sys.argv[1:3]
    if what == "look":
        spp, w, h = (int(a) for a in (sys.argv[4:7] if len(sys.argv) > 6 else (24, 360, 720))); scene(style); eye(EYE + [0, .1, .6], (1, 0, 0), (0, 1, 0), (0, 0, -1), 62, w, h); a = shot(f"{OUT}/look-{style}.exr", spp); cv2.imwrite(sys.argv[3], (film(a * 2 ** STYLE[style]["exp"])[..., ::-1] * 255).astype(np.uint8))
    else:
        from PIL import Image
        if what == "bake": small = len(sys.argv) > 4; np.save(f"{OUT}/{style}.npy", whole(style, int(sys.argv[3]) if len(sys.argv) > 3 else 64, 1024 if small else 2048, float(sys.argv[4]) if small else 1.0).astype(np.float16))
        # the third root of the light, so that the dark corners keep their steps
        a = np.load(f"{OUT}/{style}.npy").astype(np.float32) * 2 ** STYLE[style]["exp"]; v = np.cbrt(np.clip(a / 8, 0, 1)); v = np.clip(v * 255 + (rnd.random(v.shape) - .5) * .9 + .5, 0, 255).astype(np.uint8); Image.fromarray(v).save(f"{PUB}/{style}.webp", quality=int(os.environ.get("Q", 80)), method=6); print(style, "bright", np.percentile(a, [50, 90, 99, 99.9]).round(3), os.path.getsize(f"{PUB}/{style}.webp") // 1024, "KB")

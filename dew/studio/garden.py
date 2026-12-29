"""The garden around the drop: a pond with lotus, trees that grew leaf by leaf, grass, mist. Photographed all the way round at every hour.
What comes out is light, not a picture (OpenEXR numbers): from it are made the sharp world that every drop turns upside down, and the soft one behind it.
    python studio/garden.py OUT eye hour[,hour] [width] [samples]        eye: leaf (under the tree) or pond (just over the water)
VIEW=-48,48,-34,50 python studio/garden.py ...  only this part of it (degrees: left, right, down, up), as wide as `width` says"""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plants import *
import lotus
SKY = os.environ.get("SKYRAW", "/tmp/claude-0/s/583698761883/scratchpad/dx/sky/")
VIEW = [float(v) for v in os.environ["VIEW"].split(",")] if os.environ.get("VIEW") else None
def size(W): return (W, W // 2) if not VIEW else (W, int(round(W * (VIEW[3] - VIEW[2]) / (VIEW[1] - VIEW[0]))))
EYES = {"leaf": (0, 1.5, 0), "pond": (-1.2, .17, -7.2)}
# sky, how far it is turned, how bright, where the sun stands then (degrees), how strong and which colour, how bright the sky itself is
HOURS = {
    "dawn": dict(sky="dusk", yaw=-12, ev=6.0, sun=(10, 1.2), power=.55, col=(1.0, .50, .36), sat=1.25), "rise": dict(sky="golden", yaw=-20, ev=3.1, sun=(10, 6.5), power=9.0, col=(1.0, .62, .30), sat=1.2),
    "day": dict(sky="morning", yaw=-40, ev=2.1, sun=(24, 34), power=8.5, col=(1.0, .90, .74), sat=1.1), "gold": dict(sky="golden", yaw=-52, ev=3.2, sun=(-22, 8), power=9.5, col=(1.0, .55, .22), sat=1.3),
    "night": dict(sky="night", yaw=0, ev=-1.4, sun=(-16, 27), power=.9, col=(.62, .78, 1.0), sat=.9), "rain": dict(sky="rain", yaw=0, ev=-.6, sun=(-50, 60), power=.4, col=(.9, .95, 1.0), sat=.8),
    "lights": dict(sky="night", yaw=0, ev=-1.9, sun=(-16, 27), power=.35, col=(.62, .78, 1.0), sat=.9, lamps=1),
}
def heart(at, down, face, size, rng, cols):
    """many leaves of the peepal at once: a heart with a long thin tip, folded a little along the middle"""
    t = np.array([0, .04, .12, .26, .42, .58, .70, .80, .90, 1.0]); w = np.array([.10, .30, .43, .47, .40, .26, .13, .055, .025, .004]); n, m = len(at), len(t); d, f = U(down), np.asarray(face, float); sd = U(np.cross(d, f)); f = np.cross(sd, d); L = np.asarray(size, float)[:, None]; P, C = [], []; c = tones(rng, n, cols, .14)
    for a, b in zip(t, w): q = at + d * L * a - f * L * .16 * a * a; P += [q - sd * L * b + f * L * b * .22, q, q + sd * L * b + f * L * b * .22]; C += [c * .96, c * 1.12, c * .96]
    F = np.array([[(3 * i + k, 3 * i + k + 1, 3 * i + 4 + k), (3 * i + k, 3 * i + 4 + k, 3 * i + 3 + k)] for i in range(m - 1) for k in (0, 1)]).reshape(-1, 3); return np.stack(P, 1).reshape(-1, 3), (np.arange(n)[:, None, None] * 3 * m + F[None]).reshape(-1, 3), np.stack(C, 1).reshape(-1, 3)
def mesh(name, P, F, C, mat, smooth=True):
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set("co", to_b(P).astype(np.float32).ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set("vertex_index", np.asarray(F).astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, len(F) * 3, 3, dtype=np.int32)); me.polygons.foreach_set("use_smooth", np.full(len(F), smooth)); me.update()
    if C is not None: a = me.color_attributes.new("col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[C, np.ones(len(C))].astype(np.float32).ravel())
    me.materials.append(mat); return me
def put(me, at, turn=0, size=1.0, tilt=0.0):
    o = bpy.data.objects.new(me.name, me); o.location = to_b(np.array(at, float)); o.rotation_euler = (tilt, 0, turn); o.scale = (size,) * 3; bpy.context.scene.collection.objects.link(o); return o
def ground(x, z):
    """how high the land lies: a hollow for the pond, soft waves, a bank that rises towards the trees"""
    r = np.sqrt(((x + 1.0) / 9.5) ** 2 + ((z + 9.5) / 6.0) ** 2) + .05 * np.sin(np.arctan2(z + 9.5, x + 1) * 5 + 1) + .03 * np.sin(np.arctan2(z + 9.5, x + 1) * 9); d = np.hypot(x, z); return np.clip((r - 1) * 1.6, -.5, .28) + .10 * np.sin(x * .32 + 1) * np.sin(z * .27) * np.clip((r - 1) * 2, 0, 1) + .012 * np.clip(d - 14, 0, 60), r
def daisy(seed):
    g = Grow(seed); R = g.R
    for _ in range(3):
        o = np.array([R.normal(0, .05), 0, R.normal(0, .05)]); h = R.uniform(.38, .62); top = o + [R.normal(0, .05), h, R.normal(0, .05)]; g.tube([o, (o + top) / 2 + [.01, 0, 0], top], .0035, lin("#6f8f3a"), 4); a = np.linspace(0, 2 * np.pi, 13, endpoint=False); d = np.stack([np.cos(a), 0 * a + .15, np.sin(a)], 1); g.leaves(np.tile(top, (13, 1)), d, np.tile([0, 1., 0], (13, 1)), .026, .011, tones(R, 13, ("#ffffff", "#f6f1ff"), .04), shape="petal"); g.tube([top, top + [0, .008, 0]], .008, lin("#f2b51d"), 7)
    return g, .6
def bulbs(R):
    """strings of small lamps between the trees, and little oil lamps that swim on the pond. Where they are, how large, how bright, which colour"""
    out = []; posts = [((-9, 5.4, -13.5), (-1.5, 6.4, -17.5)), ((-1.5, 6.4, -17.5), (9.4, 5.2, -13)), ((-12, 4.6, -9), (-9, 5.4, -13.5)), ((9.4, 5.2, -13), (12, 4.4, -7)), ((-6.5, 3.8, -4.2), (-12, 4.6, -9)), ((12, 4.4, -7), (6.6, 3.6, -3.4)), ((-9, 3.4, -17), (0, 4.4, -19.5)), ((0, 4.4, -19.5), (9.5, 3.4, -17)), ((-6.5, 3.8, -4.2), (-8, 4, 6)), ((6.6, 3.6, -3.4), (9, 4, 6)), ((-8, 4, 6), (9, 4, 6))]
    for a, b in posts:
        a, b = np.array(a), np.array(b); n = int(np.linalg.norm(b - a) / .30)
        for t in np.linspace(0, 1, n): out.append((*(a + (b - a) * t - np.array([0, .13 * np.linalg.norm(b - a) * 4 * t * (1 - t), 0])), .026, 120 * R.uniform(.7, 1.2), 0 if R.uniform() < .8 else R.integers(1, 5)))
    for _ in range(46):
        a, d = R.uniform(0, 6.283), np.sqrt(R.uniform()) * .93; out.append((-1 + 9 * d * np.cos(a), .075, -9.5 + 5.4 * d * np.sin(a), .021, 170 * R.uniform(.7, 1.3), 5))
    return out
def build(eye, lamps=False):
    s = reset(48, 6); s.view_settings.view_transform = "Raw"; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"; s.cycles.use_denoising = False; s.cycles.transparent_max_bounces = 8; R = np.random.default_rng(5); t0 = time.time()
    earth = bpy.data.materials.new("earth"); earth.use_nodes = True; b = earth.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (.035, .045, .014, 1); b.inputs["Roughness"].default_value = 1
    g = np.concatenate([-np.geomspace(140, .4, 70), np.linspace(-.3, .3, 3), np.geomspace(.4, 140, 70)]); X, Z = np.meshgrid(g * 1.0 - 1, g * 1.0 - 6); Y, _ = ground(X, Z); n = len(g); i = (np.arange(n - 1)[:, None] * n + np.arange(n - 1)[None]).ravel(); put(mesh("land", np.stack([X, Y, Z], -1).reshape(-1, 3), np.concatenate([np.stack([i, i + n + 1, i + 1], 1), np.stack([i, i + n, i + n + 1], 1)]), None, earth), (0, 0, 0))
    # the water: nearly a mirror, a breath of wind in it
    w = bpy.data.materials.new("water"); w.use_nodes = True; t = w.node_tree; p = t.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (.006, .014, .010, 1); p.inputs["Roughness"].default_value = .015; p.inputs["IOR"].default_value = 1.333; ns = t.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 1.6; ns.inputs["Detail"].default_value = 3; bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .05; bp.inputs["Distance"].default_value = .02; tc = t.nodes.new("ShaderNodeTexCoord"); t.links.new(tc.outputs["Object"], ns.inputs["Vector"]); t.links.new(ns.outputs[0], bp.inputs["Height"]); t.links.new(bp.outputs[0], p.inputs["Normal"])
    put(mesh("pond", np.array([[-13, 0, -18], [11, 0, -18], [11, 0, -2], [-13, 0, -2.]]), [(0, 2, 1), (0, 3, 2)], None, w, False), (0, 0, 0))
    def plant(name, spots, seed=0, grown=None):
        _, _, obs = make(name, grown); keep = [o.data for o in obs]; [bpy.data.objects.remove(o) for o in obs]
        for x, z, k, a in spots:
            y = float(ground(np.array(x), np.array(z))[0]) - .05
            for me in keep: put(me, (x, y, z), a, k)
        print(name, len(spots), round(time.time() - t0), "s", flush=True)
    # big ones left and right, an opening in the middle where the sun comes up
    plant("round", [(-13, -19, 1.05, .3), (17, -30, 1.2, 2.1), (-30, -34, 1.3, 4), (13, 9, 1.0, 1), (-11, 12, 1.1, 5.2), (30, -52, 1.5, 3), (-52, -48, 1.5, .8), (24, 20, 1.2, 2)]); plant("wide", [(14.5, -17.5, .95, 1.2), (-24, -52, 1.3, 3.4), (-17, 2, .9, .5), (40, -30, 1.3, 2.5), (3, 21, 1.1, 4.4), (-36, 8, 1.2, 1)])
    plant("tall", [(-8.5, -27, 1.0, 2), (24, -24, 1.1, 5), (-19, -13, .9, .4), (20, -4, 1, 3), (26, -44, 1.1, 1), (-14, -60, 1.3, 2.2), (55, -60, 1.5, 0), (-40, -20, 1.2, 1.7)]); plant("small", [(9.8, -12.8, .62, 0), (-10.8, -9.5, .60, 2), (-1.4, -33, .9, 1), (-6.5, -40, 1.0, 4), (30, -58, 1.3, 3), (-33, -62, 1.4, 2), (7, 7.5, .7, 1), (-6, 8.5, .75, 5), (35, -14, 1.1, 1)])
    plant("coco1", [(10.6, -26, .86, 0), (-5.2, -36, .98, 2.4), (17.4, -40, 1.05, 4.2)]); plant("coco3", [(13.2, -29.5, .84, 1.3), (-20, -36, .95, .2)]); plant("coco2", [(-6.9, -30, .9, 5.1), (27, -40, 1.1, 3)]); plant("banana", [(-10.6, -14.8, .85, 0), (11.8, -9.0, .8, 2), (-12, -6, .8, 4)]); plant("bamboo", [(-15, -24, .9, 0), (19, -13, .85, 2)])
    plant("bougain", [(7.2, -17.6, .85, 0), (-8.6, -17.6, .7, 3), (6.5, 5.5, .8, 1)]); plant("bush1", [(a, z, k, q) for a, z, k, q in zip(R.uniform(-30, 30, 26), R.uniform(-46, -17.2, 26), R.uniform(.8, 1.6, 26), R.uniform(0, 6, 26))] + [(8, 3, 1.1, 0), (-8, 4, 1.2, 1), (4, 12, 1.4, 2)]); plant("bush2", [(a, z, k, q) for a, z, k, q in zip(R.uniform(-14, 14, 14), -17.3 - R.uniform(0, 3, 14), R.uniform(.6, 1.1, 14), R.uniform(0, 6, 14))]); plant("lantana", [(5.6, -4.6, .75, 0), (-7.4, -5.2, .8, 2), (2.6, -2.7, .42, 1), (-3.4, -3.0, .48, 4), (7.5, 1.0, .8, 3)])
    plant("kaash1", [(-5.6, -4.3, .62, 0), (-6.6, -5.0, .7, 1), (6.4, -5.4, .66, 2), (9.2, -8.0, .75, 3), (-9.6, -8.2, .8, 4), (-9.9, -12, .8, 5), (4.6, -16.6, .7, .4)]); plant("kaash2", [(-7.6, -6.2, .62, 0), (8.2, -6.6, .62, 2), (-6.2, -16.6, .7, 4)])
    q = 74; a = np.arange(q) / q * 2 * np.pi + R.normal(0, .03, q); d = R.uniform(58, 118, q); far_ = np.stack([np.sin(a) * d, -np.cos(a) * d, R.uniform(1.1, 1.9, q), R.uniform(0, 6.28, q)], 1); ty = R.integers(0, 4, q); az = np.degrees(np.arctan2(far_[:, 0], -far_[:, 1])); gap = (az > 1) & (az < 20); far_[gap, 2] *= .34; far_[gap, :2] *= (125 / d[gap])[:, None]
    for j, nm in enumerate(("round", "wide", "tall", "coco1")): plant(nm, [tuple(v) for v in far_[ty == j]])
    # flowers near the eye: marigolds, and small white ones in the grass
    plant("mari", [(-2.1, -3.1, 1.0, 0), (-2.9, -2.4, .9, 2), (2.3, -3.7, 1.0, 4), (3.3, -3.2, .85, 1), (-4.4, -4.0, 1.1, 3), (4.7, -2.4, 1.0, 5), (-3.6, 1.6, 1, 1), (3.4, 2.2, 1.1, 2), (-1.3, 3.2, .9, 0)], grown=bush(41, .55, .55, ("#4e7a2e", "#5d8a36"), n=5200, leaf=(.05, .02), flowers=(("#f58a12", "#f7a51c", "#ee6d10", "#f9bb2c"), .16, .034)))
    q = 420; a = R.uniform(-np.pi, np.pi, q); d = 1.4 + 9 * R.uniform(size=q); plant("daisy", [(np.sin(u) * v, -np.cos(u) * v, k, u * 3) for u, v, k in zip(a, d, R.uniform(.7, 1.3, q)) if ground(np.sin(u) * v, -np.cos(u) * v)[1] > 1.02], grown=daisy(6))
    # grass: thick near the eye, thinner far away
    q = 5200; a = R.uniform(-np.pi, np.pi, q); d = 1.0 + 34 * R.uniform(size=q) ** 1.7; x, z = np.sin(a) * d, -np.cos(a) * d; _, r = ground(x, z); k = r > .99; x, z, d = x[k], z[k], d[k]; sz = R.uniform(.35, .85, len(x)) * (1 + d / 40); tu = R.integers(0, 3, len(x)); tw = R.uniform(0, 6.28, len(x))
    for j, (nm, gr) in enumerate((("tuft1", None), ("tuft2", None), ("tuftf", lambda: grass(8, .62, .8, 700, cols=("#6f8f34", "#86a03f", "#54742b"), wide=.016)))): plant(nm, [(x[i], z[i], sz[i], tw[i]) for i in np.flatnonzero(tu == j)], grown=gr() if gr else None)
    # lotus on the water
    lf, pt = stuff("leaf"), bpy.data.materials.new("petal"); pt.use_nodes = True; t = pt.node_tree; pr = t.nodes["Principled BSDF"]; at = t.nodes.new("ShaderNodeAttribute"); at.attribute_name = "col"; t.links.new(at.outputs[0], pr.inputs["Base Color"]); pr.inputs["Roughness"].default_value = .55; tr = t.nodes.new("ShaderNodeBsdfTranslucent"); t.links.new(at.outputs[0], tr.inputs[0]); mx = t.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .5; o_ = t.nodes["Material Output"]; t.links.new(pr.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o_.inputs[0])
    pads = [mesh("pad%d" % i, *lotus.pad(R, .30, (.02, .16, .30)[i % 3], .05), lf) for i in range(6)]; blooms = [mesh("bloom%d" % i, *lotus.flower(R, .125, o), pt) for i, o in enumerate((.95, .72, .5, .22))]; stem = stuff("wood")
    m = 420; a = R.uniform(0, 6.283, m); d = np.sqrt(R.uniform(size=m)); x, z = -1 + 9.2 * d * np.cos(a), -9.5 + 5.7 * d * np.sin(a); lump = np.sin(x * .9 + 1) * np.sin(z * 1.2 + 2) + .5 * np.sin(x * 2.1) * np.cos(z * 1.7); near = np.hypot(x - EYES["pond"][0], z - EYES["pond"][2]); ok = (lump > .12 - .5 * (d > .78)) & (near > .75) & ~((np.abs(x - .25 - (z + 7) * -.12) < .9) & (z < -7.4) & (z > -14)); x, z = x[ok], z[ok]
    for i in range(len(x)):
        up = R.uniform() < .35; h = R.uniform(.12, .5) if up else .012; put(pads[(1 + 3 * R.integers(0, 2) + (R.uniform() < .5)) if up else 3 * R.integers(0, 2)], (x[i], h, z[i]), R.uniform(0, 6.28), R.uniform(.55, 1.15), R.normal(0, .16) if up else 0)
        if up: put(mesh("st", *lotus.stalk((x[i], -.3, z[i]), (x[i], h, z[i]), .006), stem), (0, 0, 0))
    j = 0
    for i in R.permutation(len(x))[:46]:
        px, pz = x[i] + R.normal(0, .22), z[i] + R.normal(0, .22); h = R.uniform(.22, .62)
        if np.hypot(px - EYES["pond"][0], pz - EYES["pond"][2]) < .9: continue
        put(blooms[j % 4], (px, h, pz), R.uniform(0, 6.28), R.uniform(.8, 1.2), R.normal(0, .14)); put(mesh("st", *lotus.stalk((px, -.3, pz), (px, h, pz), .0055), stem), (0, 0, 0)); j += 1
    if eye == "pond":
        for dx, h, dz, k, sz in ((-.95, .44, -1.75, 0, 1.15), (1.25, .40, -2.3, 1, 1.1), (-1.9, .55, -3.2, 1, 1.2), (.15, .30, -4.6, 0, 1.0), (2.6, .5, -3.6, 0, 1.2), (.75, .26, -3.2, 3, 1.0), (-.4, .24, -2.9, 2, 1.0), (-2.6, .4, -1.6, 0, 1.1), (2.2, .36, -1.2, 2, 1.0)): e = np.array([EYES["pond"][0] + dx, h, EYES["pond"][2] + dz]); put(blooms[k], e, dx * 5, sz, .12 * np.sign(dx)); put(mesh("st", *lotus.stalk(e * [1, 0, 1] - [0, .3, 0], e, .0055), stem), (0, 0, 0))
    print("lotus", len(x), j, flush=True)
    if eye == "leaf":
        # the branch it hangs from: leaves over the head and to the sides
        # twigs that end in bunches of heart leaves, all hanging down; the middle, where the sun comes up, stays open
        g_ = Grow(77); r_ = g_.R; twigs = [((-3.4, 3.3, .4), (-.75, 2.55, -1.6)), ((-3.0, 3.6, -1.0), (-1.5, 2.75, -2.6)), ((3.2, 3.5, .2), (.95, 2.62, -1.9)), ((3.4, 3.3, -1.4), (1.9, 2.55, -3.0)), ((-2.2, 3.7, 1.6), (.4, 3.05, -.7)), ((2.4, 3.6, 1.8), (-.6, 3.0, 1.4)), ((-3, 3.4, 2.4), (-1.4, 2.6, 2.2)), ((3, 3.4, 2.6), (1.6, 2.6, 2.0))]; at_ = []
        for a, b in twigs:
            a, b = np.array(a), np.array(b); q = np.linspace(0, 1, 12)[:, None]; p = a + (b - a) * q + np.array([0, .25, 0]) * np.sin(np.pi * q); g_.tube(p, np.linspace(.028, .006, 12), BARK, 6)
            for t in r_.uniform(.12, 1, 62): i = min(int(t * 11), 10); c = p[i] + (p[i + 1] - p[i]) * (t * 11 - i); e = c + r_.normal(0, .15, 3) * [1, .5, 1] - [0, r_.uniform(.03, .13), 0]; g_.tube([c, (c + e) / 2 + [0, .02, 0], e], .0022, lin("#a8b05c"), 3); at_.append(e)
        at_ = np.array(at_); n_ = len(at_); P_, F_, C_ = heart(at_, np.stack([r_.normal(0, .28, n_), -np.ones(n_), r_.normal(0, .28, n_)], 1), r_.normal(size=(n_, 3)) + [0, .1, .6], r_.uniform(.12, .20, n_), r_, ("#4f7f28", "#5f9030", "#74a03a", "#8aa83e")); g_.leaf.append((P_, F_, C_))
        make("branch", (g_, 3))
    if lamps:
        cols = ((1.0, .56, .20), (1.0, .22, .30), (.30, .62, 1.0), (.35, 1.0, .45), (1.0, .35, .85), (1.0, .50, .14)); th = np.linspace(0, np.pi, 6)[:, None]; ph = np.linspace(0, 2 * np.pi, 8, endpoint=False)[None]; P0 = np.stack([np.sin(th) * np.cos(ph), np.cos(th) + 0 * ph, np.sin(th) * np.sin(ph)], -1).reshape(-1, 3); F0 = lotus.grid(6, 8, True); L_ = bulbs(np.random.default_rng(12)); np.save(os.path.join(sys.argv[1], "bulbs.npy"), np.array(L_, np.float32)); ms = []
        for k, c in enumerate(cols): m_ = bpy.data.materials.new("lamp%d" % k); m_.use_nodes = True; t = m_.node_tree; t.nodes.clear(); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = 130 if k < 5 else 200; o_ = t.nodes.new("ShaderNodeOutputMaterial"); t.links.new(e.outputs[0], o_.inputs[0]); ms.append(mesh("lamp%d" % k, P0, F0, None, m_))
        for x_, y_, z_, r_, _, k in L_: put(ms[int(k)], (x_, y_, z_), 0, r_)
    L = bpy.data.lights.new("sun", "SUN"); o = bpy.data.objects.new("sun", L); s.collection.objects.link(o); w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    c = bpy.data.cameras.new("cam"); c.type = "PANO"
    try: c.panorama_type = "EQUIRECTANGULAR"
    except Exception: c.cycles.panorama_type = "EQUIRECTANGULAR"
    if VIEW:
        q = c if hasattr(c, "longitude_min") else c.cycles; q.longitude_min, q.longitude_max, q.latitude_min, q.latitude_max = (math.radians(v) for v in VIEW)
    c.clip_start = .02; c.clip_end = 1000; o = bpy.data.objects.new("cam", c); o.location = to_b(np.array(EYES[eye], float)); o.rotation_euler = (math.pi / 2, 0, 0); s.collection.objects.link(o); s.camera = o; v = s.view_layers[0]; v.use_pass_z = True; v.use_pass_normal = False; print("built", round(time.time() - t0), "s", flush=True); return s
def dome(h, W=2048):
    """the whole sky as light, from the panorama of that hour: mirrored behind the back, fading into one colour over the head"""
    import cv2; from skies import moonlit
    q = np.fromfile(SKY + "S4096-%s.raw" % h["sky"], np.float32)
    f = q[len(q) - 4096 * 1024 * 4:].reshape(1024, 4096, 4); f = moonlit(f) if h["sky"] == "night" else f; rgb = f[..., :3] * 2 ** h["ev"]; H = W // 2; yaw = ((np.arange(W) + .5) / W * 360 - 180 - h["yaw"] + 180) % 360 - 180; ab = np.abs(yaw); yaw = np.where(ab > 100, np.sign(yaw) * (100 - (ab - 100) * .45), yaw); el = 90 - (np.arange(H) + .5) / H * 180; X, Y = np.meshgrid(((yaw + 100) / 200 * 4096 - .5).astype(np.float32), ((47 - np.clip(el, -.2, 46.5)) / 50 * 1024 - .5).astype(np.float32)); d = cv2.remap(rgb.astype(np.float32), X, Y, cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    # behind the back both ends of the panorama melt into each other
    back = np.clip((ab - 150) / 30, 0, 1); back = (back * back * (3 - 2 * back) * .5)[None, :, None]; X2, _ = np.meshgrid(((-yaw + 100) / 200 * 4096 - .5).astype(np.float32), el); d = d * (1 - back) + cv2.remap(rgb.astype(np.float32), X2.astype(np.float32), Y, cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE) * back
    top = rgb[:40].mean((0, 1)); k = np.clip((el - 30) / 40, 0, 1)[:, None, None]; k = k * k * (3 - 2 * k); d = d * (1 - k) + top * k; l = d @ np.array([.2126, .7152, .0722]); d = l[..., None] + (d - l[..., None]) * h["sat"]; return np.maximum(d, 0).astype(np.float32)
def hour(name, eye, out, W, spp):
    s = bpy.context.scene; h = HOURS[name]; d = dome(h); np.save(out + "dome-%s.npy" % name, d.astype(np.float16)); im = bpy.data.images.new("dome" + name, d.shape[1], d.shape[0], float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([np.roll(d, -d.shape[1] // 4, 1), np.ones((*d.shape[:2], 1), np.float32)], -1)[::-1].ravel()); im.update(); t = s.world.node_tree; [t.nodes.remove(n) for n in list(t.nodes) if n.type == "TEX_ENVIRONMENT"]; e = t.nodes.new("ShaderNodeTexEnvironment"); e.image = im; t.links.new(e.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = 1
    L = bpy.data.lights["sun"]; L.energy = h["power"]; L.color = h["col"]; L.angle = math.radians(.8 if name != "rain" else 40); a, q = (math.radians(v) for v in h["sun"]); sunto([math.sin(a) * math.cos(q), math.sin(q), -math.cos(a) * math.cos(q)])
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = *size(W), 100; s.cycles.samples = spp; s.cycles.sample_clamp_indirect = 4; s.cycles.sample_clamp_direct = 40; t0 = time.time(); p = out + "%s-%s.exr" % (eye, name); s.render.image_settings.file_format = "OPEN_EXR"
    s.render.filepath = p; bpy.ops.render.render(write_still=True); im2 = bpy.data.images.load(p); a = np.empty(im2.size[0] * im2.size[1] * 4, np.float32); im2.pixels.foreach_get(a); a = a.reshape(im2.size[1], im2.size[0], 4)[::-1].copy(); bpy.data.images.remove(im2); os.remove(p)
    from denoise import denoise
    f = denoise(a[..., :3]); np.save(out + "%s-%s.npy" % (eye, name), f.astype(np.float16)); print(eye, name, f.shape, "mean", f.mean((0, 1)).round(3), round(time.time() - t0), "s", flush=True); return f
def far(eye, out, W):
    """how far away everything is: a picture where distance is the colour"""
    s = bpy.context.scene; mats = {}; m = bpy.data.materials.new("far"); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); c = t.nodes.new("ShaderNodeCameraData"); e = t.nodes.new("ShaderNodeEmission"); o = t.nodes.new("ShaderNodeOutputMaterial"); t.links.new(c.outputs["View Distance"], e.inputs[1]); t.links.new(e.outputs[0], o.inputs[0]); s.view_layers[0].material_override = m; bpy.data.lights["sun"].energy = 0; b = s.world.node_tree.nodes["Background"]; [s.world.node_tree.links.remove(l) for l in list(b.inputs[0].links)]; b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = 2000; s.cycles.samples = 1; s.cycles.pixel_filter_type = "BOX"; s.render.resolution_x, s.render.resolution_y = size(W); s.cycles.sample_clamp_direct = 0; s.cycles.sample_clamp_indirect = 0; s.cycles.max_bounces = 0; p = out + "%s-far.exr" % eye; s.render.filepath = p; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(p); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1, :, 0].copy(); os.remove(p); np.save(out + "%s-far.npy" % eye, a.astype(np.float32)); print("far", a.min(), np.median(a), flush=True)
if __name__ == "__main__":
    out, eye, hours = sys.argv[1], sys.argv[2], sys.argv[3].split(","); W = int(sys.argv[4]) if len(sys.argv) > 4 else 1024; spp = int(sys.argv[5]) if len(sys.argv) > 5 else 16; build(eye, "lights" in hours)
    for n in hours: hour(n, eye, out, W, spp)
    if "lights" not in hours: far(eye, out, W)

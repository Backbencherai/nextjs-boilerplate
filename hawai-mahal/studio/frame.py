"""The window that photos stand in: a scalloped arch (or, for wide photos, a straight opening) in a pink wall, marigolds above it, an empty enamel plate below. The opening is transparent.
frame.py out.png tall|wide [samples] [width]"""
import sys, math, numpy as np, bpy
from stage import *
from shapes import *
import palace
from palace import *
from look import lin, PAINT, put

SHAPE = dict(tall=dict(w=1.0, h=1.36, a=.395, spring=.90, apex=1.178, floor=.185, foils=4), # in wide photos the faces often reach up to the edge, so this window is straight: only two small bites in its upper corners
    wide=dict(w=1.36, h=1.06, a=.580, spring=.60, apex=.868, floor=.170, foils=0))

def rich(points, r=.034, mats=("marigold", "saffron"), every=5):
    """a marigold one can look at: three rings of small petals"""
    o = Mesh(); b = {}
    for m in mats:
        q = Mesh()
        for k, (rr, n, tilt, up) in enumerate(((1.0, 13, 20, 0.0), (.80, 11, 42, .22), (.55, 9, 62, .40), (.30, 6, 80, .52))):
            for i in range(n): q.join(at(lathe([(0, 0), (.20, .05), (.27, .22), (.20, .42), (0, .50)], m, seg=6, sharp=80), s=1.0), turn(360 * i / n + 17 * k) @ move(0, up, rr * .52) @ turn(90 - tilt, "x") @ scale(.95, 1.05, .34))
        q.join(at(ball(.62, m, seg=10, rings=6), y=.10)); b[m] = q
    for i, p in enumerate(points): o.join(b[mats[(i // every) % len(mats)]], move(*p) @ turn(palace.R.uniform(-28, 28)) @ turn(90 + palace.R.uniform(-24, 24), "x") @ turn(palace.R.uniform(0, 360)) @ scale(r))
    return o

def build(kind):
    S = SHAPE[kind]; w, h, a, sp, ap, fl = (S[k] for k in ("w", "h", "a", "spring", "apex", "floor")); palace.R = np.random.default_rng(3); g = opening(a, sp, ap, fl, foils=S["foils"], seg=12) if S["foils"] else box(-a, fl, a, ap).difference(unary_union([Point(s * a, ap).buffer(.040, quad_segs=14) for s in (-1, 1)]))
    g = g.buffer(.016, quad_segs=6).buffer(-.016, quad_segs=6) if S["foils"] else g; o = Mesh()
    o.join(slab(box(-w / 2 - .3, -.3, w / 2 + .3, h + .3).difference(g), -.16, 0, "wall")); o.join(slab(rim(g, .030), -.02, .030, "trim", bevel=.008)); o.join(slab(rim(g.buffer(.040), .005), -.01, .010, "trim"))
    # painted lines and flowers in the corners
    m = .026; o.join(slab(rim(box(-w / 2 + m, m, w / 2 - m, h - m), .010, False), 0, .007, "trim", sides=False)); o.join(slab(rim(box(-w / 2 + m + .018, m + .018, w / 2 - m - .018, h - m - .018), .0035, False), 0, .006, "trim", sides=False))
    for s in (-1, 1): o.join(at(rosette(.044, n=10), x=s * (w / 2 - .112), y=h - .108)); o.join(at(rosette(.026), x=s * (w / 2 - .080), y=.080)); o.join(at(rosette(.017), x=s * (w / 2 - .112) + s * -.082, y=h - .070)); o.join(at(rosette(.017), x=s * (w / 2 - .112) + s * .030, y=h - .190))
    # the sill
    o.join(slab(box(-a - .060, fl - .030, a + .060, fl), -.17, .060, "trim", bevel=.010))
    # marigolds: two swags over the arch, and a string on each side
    n = 21 if kind == "tall" else 25; x0 = w / 2 - .055; top = h - .047; z = .040
    for s0, s1 in ((-x0, 0), (0, x0)): o.join(rich(hang((s0, top, z), (s1, top, z), .070 if kind == "tall" else .064, n)[1:-1], r=.0245, every=4))
    o.join(rich([(0, top, z + .02), (-x0, top, z + .02), (x0, top, z + .02)], r=.034, mats=("saffron",))); k = 11 if kind == "tall" else 8
    for s in (-1, 1):
        o.join(rich([(s * x0 + .003 * math.sin(i * 1.9), top - .058 - i * .0405, z) for i in range(k)], r=.0225, every=3)); o.join(at(lathe([(.003, 0), (.008, -.006), (.013, -.022), (.021, -.038), (.023, -.044), (0, -.044)][::-1], "brass", seg=18, sharp=50), x=s * x0, y=top - .058 - (k - 1) * .0405 - .024, z=z))
    pos, out = [], []
    for i in range(46): x = -x0 + 2 * x0 * (i + .5) / 46; pos.append([x, top + .016 + palace.R.uniform(-.004, .010), z - .012]); out.append([0, .2, 1.])
    f = scatter(Mesh(), np.array(pos), np.array(out), .042, ("leaf", "leaf2"), tilt=1.0); o.join(f)
    # the plate: blue enamel, nothing written on it yet
    pw, ph = (.52, .094) if kind == "tall" else (.56, .088); py = (fl - .030) / 2 + .010; r = .016; B = lambda d: rounded(pw - 2 * d, ph - 2 * d, max(.003, r - d), 0, py - ph / 2 + d); o.join(slab(B(0), 0, .010, "plate", bevel=.004)); o.join(slab(B(.007).difference(B(.0115)), .009, .0112, "line", bevel=.0004))
    for s in (-1, 1): o.join(at(lathe([(.0052, 0), (.0046, .0022), (0, .0032)], "brass", seg=12, sharp=60), x=s * (pw / 2 - .0225), y=py, z=.0105, rx=90))
    return o, S

if __name__ == "__main__":
    out, kind = sys.argv[1], sys.argv[2]; smp = int(sys.argv[3]) if len(sys.argv) > 3 else 48; W = int(sys.argv[4]) if len(sys.argv) > 4 else 500
    PAINT.update(plate=("#0E2F86", .16, 0), line=("#F6F1E4", .3, 0)); PAINT["wall"] = ("#D9695B", .85, 0); s = reset(smp, 5); s.render.film_transparent = True; o, S = build(kind); put(o, "frame"); bpy.data.materials["plate"].node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = .8
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (.62, .77, 1, 1); b.inputs[1].default_value = 1.05
    light("SUN", "sun", (-3.4, 5.6, 6), (1, .93, .82), 4.6, .018, to=(0, 0, 0)); s.view_settings.look = "AgX - Punchy"
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.sensor_fit = "HORIZONTAL"; c.ortho_scale = S["w"]; co = bpy.data.objects.new("c", c); s.collection.objects.link(co); s.camera = co; m = S["h"] / 2; co.location = to_b([0, m, 5]); aim(co, (0, m, 5), (0, m, 0))
    s.render.resolution_x, s.render.resolution_y = W, round(W * S["h"] / S["w"]); s.render.image_settings.color_mode = "RGBA"; shoot(out, smp, .28)
    # and once more: only where the wall is, so that it can be painted in another colour
    for q in bpy.data.materials:
        if not q.use_nodes: continue
        t = q.node_tree; e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (1, 1, 1, 1) if q.name == "wall" else (0, 0, 0, 1); t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
    b.inputs[1].default_value = 0; bpy.data.objects["sun"].hide_render = True; s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"; s.render.film_transparent = False; s.cycles.use_denoising = False; s.render.resolution_percentage = 60; shoot(out.replace(".png", "-m.png"), 8, 0)

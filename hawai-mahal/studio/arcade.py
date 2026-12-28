"""The row of arches at the top of every room: one tile, two arches wide, that repeats without a seam. The sky shines through it.
arcade.py out/ [samples] [colour ...]"""
import sys, numpy as np, bpy, math
from stage import *
from shapes import *
import palace
from palace import *
from look import PAINT, lin

ROOMS = dict(pink="#D9695B", sky="#4E97D3", sand="#F4C77A", blue="#486BC1", teal="#15807C", gold="#EE921A", white="#F6EFDA")
A, SPRING, APEX, TOP, BAND = .40, .66, .985, 1.30, .27          # half an opening, where the arch begins and ends, the end of the picture, the parapet

def unit_(seed):
    palace.R = np.random.default_rng(seed); o = Mesh(); g = opening(A, SPRING, APEX, BAND, foils=4); net = box(-.385, .050, .385, BAND - .035)
    o.join(wall(1.0, 1.9, [g, net], th=.30), move(0, 0, 0)); o.join(slab(rim(g, .040), -.02, .034, "trim", bevel=.009)); o.join(slab(rim(g.buffer(.058), .012), -.01, .014, "trim"))
    # a half column between two arches
    for s in (-1, 1): o.join(at(column(APEX - BAND + .10, .046, "trim", shaft="wall"), x=.5 * s, y=BAND, z=.012))
    for s in (-1, 1): o.join(at(rosette(.050), x=.27 * s, y=APEX + .035, z=.0))
    # parapet: a net of stone between two rails
    o.join(jali(.78, BAND - .080, cell=.098, bar=.017, th=.05, edge=.02), move(0, .047, -.05)); o.join(slab(rim(net, .014), -.01, .012, "trim", bevel=.004))
    return o

def rails(x0, x1):
    """what runs through without an end: the two rails of the parapet, the cornice, and the wall above it"""
    o = Mesh(); o.join(slab(box(x0, -.030, x1, .042), -.10, .040, "trim", bevel=.010)); o.join(slab(box(x0, BAND - .035, x1, BAND + .012), -.12, .060, "trim", bevel=.012)); o.join(slab(box(x0, 1.165, x1, 1.185), -.1, .05, "trim", bevel=.008)); o.join(slab(box(x0, 1.205, x1, 1.9), -.1, .035, "wall")); return o

def flowers(seed):
    palace.R = np.random.default_rng(seed); o = Mesh(); h = 1.150; z = .105; n = 25
    p = hang((-.5, h, z), (.5, h, z), .155, n + 1)[1:-1] if False else hang((-.5, h, z), (.5, h, z), .150, n + 1)[:-1]; o.join(marigolds(p, r=.0290, every=5)); q = hang((-.5, h + .012, z + .012), (.5, h + .012, z + .012), .060, n)[:-1]; o.join(marigolds(q, r=.0215, mats=("saffron", "marigold"), every=6))
    # a string that hangs down at every column, with a small bell
    for i in range(9): o.join(marigolds([(-.5 + .003 * math.sin(i * 1.7), h - .045 - i * .041, z + .012)], r=.0265 if i < 8 else .0265, mats=(("marigold", "saffron")[i // 3 % 2],)))
    o.join(at(lathe([(.004, 0), (.010, -.008), (.017, -.030), (.026, -.048), (.028, -.056), (0, -.056)][::-1], "brass", seg=14, sharp=50), x=-.5, y=h - .045 - 8 * .041 - .020, z=z + .012))
    lf = Mesh(); pos = []; out = []
    for i in range(26): x = -.5 + (i + .5) / 26; y = h + .018 - 0 * x; pos.append([x, y + palace.R.uniform(-.008, .012), z - .01]); out.append([0, -.5, 1.])
    return scatter(o, np.array(pos), np.array(out), .055, ("leaf", "leaf2"), tilt=.9)

if __name__ == "__main__":
    out = sys.argv[1]; smp = int(sys.argv[2]) if len(sys.argv) > 2 else 96; todo = sys.argv[3:] or list(ROOMS); s = reset(smp, 5); s.render.film_transparent = True
    from look import put
    U = rails(-4, 6)
    # a flower has more edges here than on the palace: one can see it from very near
    def full(points, r=.034, mats=("marigold", "saffron"), every=5):
        o = Mesh(); a = np.linspace(-np.pi / 2, np.pi / 2, 9); b = {m: lathe(np.c_[np.cos(a) * r * (1 + .05 * np.cos(np.arange(9) * np.pi)), np.sin(a) * r * .84], m, seg=22, sharp=20, lobes=11, depth=.16) for m in mats}
        for i, p in enumerate(points): o.join(b[mats[(i // every) % len(mats)]], move(*p) @ turn(palace.R.uniform(0, 360)) @ turn(palace.R.uniform(-50, 50), "x"))
        return o
    globals()["marigolds"] = full
    for i in range(-3, 5): U.join(unit_(5), move(i, 0, 0)); U.join(flowers(11 + i % 2), move(i, 0, 0))
    o = put(U, "arcade"); W = bpy.data.worlds.new("w"); s.world = W; W.use_nodes = True; b = W.node_tree.nodes["Background"]; b.inputs[0].default_value = (.60, .76, 1, 1); b.inputs[1].default_value = 1.05
    light("SUN", "sun", (-3.2, 6.4, 6), (1, .93, .82), 4.6, .02, to=(0, 0, 0)); s.view_settings.look = "AgX - Punchy"
    # the floor in front throws warm light back up
    f = bpy.data.meshes.new("floor"); f.from_pydata([tuple(to_b(p)) for p in ((-9, -.9, .4), (9, -.9, .4), (9, -.9, 7), (-9, -.9, 7))], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new("floor", f); s.collection.objects.link(fo); f.materials.append(material("fl", (.75, .62, .50), .9)); fo.visible_camera = False
    tilt = math.radians(13); h = TOP * math.cos(tilt); w, H = 2.0, TOP + .02; px = 288
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.sensor_fit = "HORIZONTAL"; c.ortho_scale = w; co = bpy.data.objects.new("c", c); s.collection.objects.link(co); s.camera = co; mid = (TOP - .02) / 2; d = 6
    co.location = to_b([.5, mid - math.sin(tilt) * d, math.cos(tilt) * d]); aim(co, (.5, mid - math.sin(tilt) * d, math.cos(tilt) * d), (.5, mid, 0)); s.render.resolution_x, s.render.resolution_y = px * 2, round(px * (TOP + .02) * math.cos(tilt)); s.render.image_settings.color_mode = "RGBA"
    for k in todo: bpy.data.materials["wall"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*lin(ROOMS[k]), 1); shoot(f"{out}/arcade-{k}.png", smp, .28)

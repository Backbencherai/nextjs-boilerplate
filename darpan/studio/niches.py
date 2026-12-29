"""The eight niches at home, each with something in it. Every niche is photographed many times: once for every place where her flame
can be, once with its own little lamp, once in the light of the sky, once in the sun. pack_niches.py makes one small picture of it all.
    niches.py OUT_FOLDER name[,name] [samples] [which lights: all, or a list like f17,lamp,sky,sun]     THREADS=4 MIX=1 saves a test picture"""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, cv2
from mathutils import Vector
from parts import *
from denoise import denoise
# one niche: half of the opening, where the bows begin, the tip, half of the room behind it, how deep, how high the dome
A, SPRING, TIP, HALF, DEEP, DOME, WALL = .40, .58, 1.0, .445, .40, .47, .05
W, H, TILT = 320, 416, math.radians(11)                                                    # the picture: so many dots; we look down a little
X0, X1, Z0, Z1 = -.42, .42, -.022, 1.070                                                    # what it shows (in the plane of the wall, already seen from above)
GX, GZ, FRONT = (-3.0, -1.35, -.62, 0.0, .62, 1.35, 3.0), (-1.7, -.35, .42, 1.15, 2.5), .44   # the places of her flame
D = math.radians
def arch(a, foot, spring, tip, lobes=7, deep=.035, n=260):
    """the same line as in world/arch.ts"""
    E = []
    for i in range(n + 1): u = i / n * 2 - 1; f = (1 - abs(u)) * math.pi / 2; E.append((math.copysign(a * math.cos(f) ** .94, u) if u else 0, spring + (tip - spring) * (.90 * math.sin(f) + .10 * (1 - abs(u)) ** 7)))
    L = [0]
    for i in range(1, n + 1): L.append(L[-1] + math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]))
    out = []
    for i in range(n + 1):
        p, q = E[max(0, i - 1)], E[min(n, i + 1)]; dx, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dy) or 1; nx, ny = dy / l, -dx / l; u = L[i] / L[-1]; bow = abs(math.sin(math.pi * lobes * u)) ** .72; top = math.exp(-(((u - .5) * lobes * 2.1) ** 2)); k = deep * (1 - max(bow, 0)) * (1 - top); out.append((E[i][0] + nx * k, E[i][1] + ny * k))
    return [(-a, foot)] + out + [(a, foot)]

# ---- the paint: small plants on polished lime, gold lines, a night-blue dome with ribs of gold
def small(P, k): return P[:-1:k] + [P[-1]]
def leaf(x, y, a, L, w, bend, n=14):
    mid = []; px, py, d = x, y, a
    for i in range(n + 1): mid.append((px, py, d)); px += math.cos(d) * L / n; py += math.sin(d) * L / n; d += bend / n
    l, r = [], []
    for i, (u, v, d) in enumerate(mid): t = i / n; k = w * (math.sin(math.pi * t ** .62) ** .9) * (1 - .25 * t); l.append((u - math.sin(d) * k, v + math.cos(d) * k)); r.append((u + math.sin(d) * k, v - math.cos(d) * k))
    return l + r[::-1]
class Paint:
    def __init__(s, wide, high, dots, ground): s.k = dots; s.w, s.h = int(wide * dots), int(high * dots); s.c = np.zeros((s.h, s.w, 3), np.float32) + np.array(lin(ground), np.float32); s.g = np.zeros((s.h, s.w), np.float32)
    def mask(s, polys):
        m = np.zeros((s.h, s.w), np.uint8)
        for p in polys: cv2.fillPoly(m, [np.round(np.stack([np.asarray(p)[:, 0] * s.k, (s.h - np.asarray(p)[:, 1] * s.k)], -1) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        return m.astype(np.float32) / 255
    def fill(s, polys, col, gold=0.0):
        m = s.mask(polys)[..., None]; s.c = s.c * (1 - m) + np.array(lin(col), np.float32) * m; s.g = s.g * (1 - m[..., 0]) + gold * m[..., 0]
    def strokes(s, lines, w, col, gold=0.0):
        P = []
        for l in lines: l = np.asarray(l, float); d = np.gradient(l, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; q = np.stack([-d[:, 1], d[:, 0]], 1) * w / 2; P.append(np.concatenate([l + q, (l - q)[::-1]]))
        s.fill(P, col, gold)
    def band(s, y, h, col, gold=0.0): s.fill([[(-1, y), (9, y), (9, y + h), (-1, y + h)]], col, gold)
GOLD, RED, BLUE, GREEN, IVORY = "#d8a045", "#a3152a", "#1f3f92", "#2f6b3e", "#efe3cb"
def sprig(P, x, y, s, kind, way):
    """a small plant: one stem, three flowers, leaves"""
    f = lambda pts: [(x + way * u * s, y + v * s) for u, v in pts]
    stem = lambda pts: f(smooth(pts, 8)); L = [stem([(0, 0), (.02, .25), (-.03, .50), (.0, .74)]), stem([(.01, .22), (.12, .36), (.22, .56)]), stem([(-.01, .34), (-.13, .46), (-.24, .60)])]; P.strokes(L, .018 * s, GREEN)
    P.fill([f(leaf(*q)) for q in ((.0, .05, .55, .26, .038, .7), (.0, .05, 2.6, .26, .038, -.7), (.01, .17, .30, .20, .030, .8), (-.01, .20, 2.85, .20, .030, -.8), (-.02, .46, .9, .16, .026, .5), (-.02, .50, 2.3, .15, .026, -.5), (.10, .34, -.1, .12, .022, .4), (-.10, .43, 3.3, .12, .022, -.4))], GREEN)
    big, small = (RED, BLUE) if kind == 0 else (BLUE, RED) if kind == 1 else ("#d0752a", RED)
    for u, v, r, n, col in ((.0, .84, .15, 7, big), (.25, .64, .085, 5, small), (-.27, .68, .085, 5, small)):
        P.fill([f(leaf(u, v, k / n * 2 * math.pi + .3, r, r * .34, 0)) for k in range(n)], col); P.fill([f([(u + math.cos(a) * r * .27, v + math.sin(a) * r * .27) for a in np.linspace(0, 6.283, 20)])], GOLD, 1)
def painted():
    long = math.pi * math.sqrt((HALF ** 2 + DEEP ** 2) / 2); wall = Paint(long, SPRING, 1100, IVORY); n = 9; d = long / n
    for j, y in enumerate((.095, .305)):
        for i in range(-1, n + 1): sprig(wall, (i + .5 + (j % 2) * .5) * d, y, .158, (i + j) % 3, 1 if (i + j) % 2 else -1)
    for j, y in enumerate((.185, .395)):                                                    # tiny flowers between them
        for i in range(-1, n + 1): x = (i + .5 + ((j + 1) % 2) * .5) * d; wall.fill([[(x + u, y + v) for u, v in leaf(0, 0, k * math.pi / 2 + .785, .016, .005, 0)] for k in range(4)], GOLD, 1)
    wall.band(.0, .058, RED); wall.band(.050, .006, GOLD, 1); wall.band(.066, .0035, GOLD, 1); wall.band(.004, .004, GOLD, 1); m = 44
    for i in range(m): x = (i + .5) * long / m; wall.fill([[(x + u, .029 + v) for u, v in leaf(-.013, 0, 0, .026, .0065, 0)]], GOLD, 1); wall.fill([[(x + long / m / 2 + math.cos(a) * .0036, .029 + math.sin(a) * .0036) for a in np.linspace(0, 6.283, 14)]], IVORY)
    wall.band(.492, .004, GOLD, 1); wall.band(.502, .078, "#173a5e"); wall.band(.500, .006, GOLD, 1); wall.band(.572, .008, GOLD, 1); m = 34
    for i in range(m): x = (i + .5) * long / m; e = long / m; wall.fill([[(x + u, .511 + v) for u, v in leaf(0, 0, math.pi / 2, .052, e * .40, 0)]], GOLD, 1); wall.fill([[(x + u, .514 + v) for u, v in leaf(0, 0, math.pi / 2, .040, e * .28, 0)]], RED); wall.fill([[(x + e / 2 + math.cos(a) * .0042, .553 + math.sin(a) * .0042) for a in np.linspace(0, 6.283, 14)]], GOLD, 1)
    dome = Paint(long, .60, 1000, "#14305f"); n = 11
    for i in range(n + 1): x = i * long / n; dome.strokes([[(x, -.1), (x, .3), (x, .7)]], .012, GOLD, 1)
    for i in range(n):
        x = (i + .5) * long / n; e = long / n; dome.fill([[(x + u, .02 + v) for u, v in leaf(0, 0, math.pi / 2, .52, e * .40, 0)]], GOLD, 1); dome.fill([[(x + u, .03 + v) for u, v in leaf(0, 0, math.pi / 2, .49, e * .355, 0)]], "#1b4079")
    return wall, dome
def skin(P, rough=.30):
    """polished paint, and gold where there is gold"""
    m = mat("#ffffff", rough, coat=.25, image=P.c); t = m.node_tree; b = t.nodes["Principled BSDF"]; h, w = P.g.shape; im = bpy.data.images.new("gold", w, h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.repeat(P.g[::-1, :, None], 4, 2).astype(np.float32).ravel()); im.update(); i = t.nodes.new("ShaderNodeTexImage"); i.image = im; i.extension = "EXTEND"; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["UV"], i.inputs[0]); t.links.new(i.outputs[0], b.inputs["Metallic"])
    for l in list(t.links):                                                                 # it does not shine by itself
        if l.to_socket == b.inputs["Emission Color"]: t.links.remove(l)
    b.inputs["Emission Strength"].default_value = 0; return m
def niche():
    wall, dome = painted(); th = np.linspace(0, math.pi, 97); z = np.linspace(0, SPRING, 25)[:, None]; e = WALL * .8
    grid(np.stack([-HALF * np.cos(th) + 0 * z, e + DEEP * np.sin(th) + 0 * z, z + 0 * th], -1), skin(wall)); f = np.linspace(0, math.pi / 2 * .999, 40)[:, None]
    grid(np.stack([-HALF * np.cos(th) * np.cos(f), e + DEEP * np.sin(th) * np.cos(f), SPRING + DOME * np.sin(f) + 0 * th], -1), skin(dome, .35)); g = mat(GOLD, .28, 1.0)
    for y, r in ((SPRING, .0075), (.503, .004), (.053, .004)): line(np.stack([-(HALF - .003) * np.cos(th), e + (DEEP - .003) * np.sin(th), y + 0 * th], 1), r, g)
    # ribs of the dome stand out a little
    for i in range(12): a = i / 11 * math.pi; s = f[:, 0]; line(np.stack([-(HALF - .002) * math.cos(a) * np.cos(s), e + (DEEP - .002) * math.sin(a) * np.cos(s), SPRING + (DOME - .002) * np.sin(s)], 1), .0052, g)
    # the floor: white marble, polished; it sticks out a little in front
    bpy.ops.mesh.primitive_cube_add(size=1); s = C.object; s.scale = (1.4, .62, .04); s.location = (0, .24, -.02); own(s, mat("#e9dfd0", .16, bump=.03, scale=9), at=(0, .24, -.02)); s.scale = (1.4, .62, .04)
    # the wall in front with the hole
    P = arch(A, 0, SPRING, TIP); n = len(P); big = [(-3, -.04), (-3, 3), (3, 3), (3, -.04)]; dark = mat("#2a0c08", .5); from mathutils.geometry import tessellate_polygon
    outer = [Vector((x, 0, z)) for x, z in [(-4, -3), (4, -3), (4, 4), (-4, 4)]]; hole = [Vector((x, 0, z)) for x, z in P]; T = tessellate_polygon([outer, hole]); me = bpy.data.meshes.new("w"); me.from_pydata([v[:] for v in outer + hole], [], [tuple(t) for t in T]); o = bpy.data.objects.new("w", me); C.scene.collection.objects.link(o); o.data.materials.append(dark)
    q = np.array(P); grid(np.stack([np.stack([q[:, 0], 0 * q[:, 0] + y, q[:, 1]], -1) for y in (0, WALL)], 0), mat(GOLD, .35, 1.0)); del big, n
def diya(x, y, turn, s=.062):
    """the clay lamp, pinched at one end (the same bowl as in world/lamps.ts). Gives back where its flame stands"""
    L = [(0, 0), (.52, 0), (.80, .10), (.98, .30), (1.02, .42), (.95, .44), (.86, .32), (.76, .20), (0, .19)]; a = np.linspace(0, 2 * np.pi, 72, endpoint=False); R = []
    for r, h in smooth([(*p,) for p in L], 5): z = np.cos(a); k = np.maximum(0, z) ** 6 * (1 if r > .5 else r * 2); R.append(np.stack([np.sin(a) * r * (1 - .35 * k), -z * r * (1 + .34 * k), h + .05 * k], -1))
    grid(np.array(R) * s, mat("#8e3f22", .72, bump=.25, scale=240), closed_u=True, uv=False, at=(x, y, 0), turn=(0, 0, turn)); rod(.74 * s, .004, mat("#7a3a08", .04, coat=1), .001, at=(x, y, .197 * s)); f = Vector((0, -1.12 * s, .62 * s)); f.rotate(Vector((0, 0, 1)).rotation_difference(Vector((0, 0, 1)))); c, q = math.cos(turn), math.sin(turn); return (x - q * f.y, y + c * f.y, .95 * s)

# ---- what stands in them
def letters():
    e = empty((-.055, .30, .185), (D(-15), 0, D(5))); back = mat("#e6d3ae", .85, bump=.12, scale=300); front = mat("#f4e8d0", .82, bump=.10, scale=300); fold = mat("#eddcbc", .82, bump=.10, scale=300)
    box(.40, .010, .27, back, .003, at=(.045, .030, .062), turn=(0, D(9), 0), up=e); box(.40, .010, .27, mat("#d9b9a6", .85, bump=.12, scale=300), .003, at=(-.02, .016, .035), turn=(0, D(-6), 0), up=e)
    q = (math.pi / 2, 0, 0); w, h = .41, .275; k = empty((0, 0, 0), (0, D(1.5), 0)); k.parent = e; box(w, .010, h, front, .003, up=k)
    cut([(-w / 2 + .004, -h / 2 + .004), (w / 2 - .004, -h / 2 + .004), (.022, .020), (0, .028), (-.022, .020)], .005, fold, .0015, at=(0, -.0075, 0), turn=q, up=k); cut([(-w / 2 + .003, h / 2 - .003), (w / 2 - .003, h / 2 - .003), (.028, -.022), (.010, -.034), (-.010, -.034), (-.028, -.022)], .006, front, .002, at=(0, -.012, 0), turn=q, up=k)
    wax = mat("#9c0d1a", .38, coat=.2, sss=.08); t = np.linspace(0, 2 * np.pi, 72, endpoint=False); r = .050 * (1 + .045 * np.sin(5 * t + 1) + .030 * np.sin(9 * t)); cut(np.stack([r * np.cos(t), r * np.sin(t)], 1), .017, wax, .007, at=(0, -.021, -.026), turn=q, up=k); cut(heart(.026), .010, wax, .004, at=(0, -.031, -.027), turn=q, up=k)
    # ink, and a feather in it
    g = mat("#c98d38", .22, 1.0); turned(smooth([(0, 0), (.050, 0), (.058, .008), (.046, .018), (.056, .034), (.060, .054), (.048, .076), (.026, .086), (.024, .094), (.034, .100), (.032, .104), (.020, .102), (.018, .088), (0, .086)], 5), g, at=(.245, .165, 0)); pearls(.0605, 26, .0042, g, up=empty((.245, .165, .052)))
    n = 90; s = np.linspace(0, 1, n); ax = np.stack([.245 - .015 * s - .105 * s ** 2.1, .165 + .055 * s, .085 + .60 * s - .045 * s ** 3], 1); d = np.gradient(ax, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); si = np.cross(d, [.15, -1, .1]); si /= np.linalg.norm(si, axis=1, keepdims=True); up = np.cross(si, d); line(ax, .0030, mat("#efe6d2", .4))
    v = np.linspace(-1, 1, 31)[:, None]; f = np.clip((s - .20) / .80, 0, 1); wide = .060 * np.sin(np.pi * f ** .62) ** .75 * (f > 0) * (1 - .15 * f); left = 1 - .32 * (v > 0); cutin = 1 - .30 * np.exp(-((f - .46 - .03 * v) / .012) ** 2) * (v > 0) - .24 * np.exp(-((f - .70) / .010) ** 2) * (v < 0); P = ax[None] + si[None] * (v * wide * left * cutin)[..., None] - d[None] * (np.abs(v) ** 1.3 * wide * .75)[..., None] + up[None] * (.012 * np.abs(v) ** 1.5 - .004)[..., None]
    grid(P, mat("#fbf6ea", .75, thin=.35, bump=.05, scale=900), thick=.0016); return dict(lamp=(-.262, .055, .35))
def paper():
    e = empty((0, .285, .345), (D(-9), 0, D(-4))); p = mat("#f3e6c8", .84, bump=.10, scale=260); w, h = .345, .440; v = np.linspace(-1, 1, 60)[:, None]; u = np.linspace(-1, 1, 30)[None]; grid(np.stack([u * w / 2 + 0 * v, .010 * np.cos(v * 1.5) + .006 * u ** 2 - .008, v * h / 2 + 0 * u], -1), p, thick=.0025, up=e)
    wood, g = mat("#4a1c10", .30, coat=.6, bump=.05, scale=30), mat("#d09a3e", .20, 1.0)
    for s in (-1, 1):
        t = np.linspace(0, 1, 90) * 2 * math.pi * 2.6; r = .016 + .0045 * t / 6.283; c = np.stack([-r * np.cos(t), -s * r * np.sin(t)], 1); u2 = np.linspace(-1, 1, 24)[None]; grid(np.stack([u2 * w / 2 + 0 * c[:, :1], c[:, :1] - .016 + 0 * u2, s * h / 2 + c[:, 1:] + 0 * u2], -1), p, thick=.0022, up=e)
        for q in (-1, 1): turned(smooth([(.0115, .0), (.0115, .030), (.021, .034), (.023, .042), (.014, .049), (.018, .060), (.016, .072), (.007, .080), (0, .082)], 5), g, 40, at=(q * w / 2, -.016, s * h / 2), turn=(0, q * math.pi / 2, 0), up=e)
        rod(.012, w, wood, .002, at=(0, -.016, s * h / 2), turn=(0, math.pi / 2, 0), up=e)
    ink = mat("#5a3a26", .7); q = (math.pi / 2, 0, 0); cut(heart(.030), .003, mat("#a50f1c", .4), .001, at=(0, -.0075, .150), turn=q, up=e)
    for i, (a, x) in enumerate(((.22, 0), (.25, -.004), (.235, .004), (.25, 0), (.16, -.045))): box(a, .0014, .0062, ink, .0006, at=(x, -.0062, .098 - i * .031), up=e)
    pen = mat("#1b2f86", .4)
    for x0, f, ph in ((-.140, 3.6, 0), (.026, 3.0, 1.3)): t = np.linspace(0, 1, 90); line(np.stack([x0 + t * .110 + .011 * np.cos(f * 6.283 * t + 2 + ph) * (1 - .3 * t), 0 * t - .0070, -.098 + (.018 - .008 * t) * np.sin(f * 6.283 * t + ph) + .008 * t], 1), .0019, pen, up=e); box(.122, .0012, .0022, ink, .0004, at=(x0 + .056, -.0064, -.126), up=e)
    wax = mat("#9c0d1a", .38, coat=.2, sss=.08); t = np.linspace(0, 2 * np.pi, 60, endpoint=False); r = .027 * (1 + .035 * np.sin(5 * t + 1) + .030 * np.sin(8 * t) + .02 * np.sin(13 * t)); cut(np.stack([r * np.cos(t), r * np.sin(t)], 1), .010, wax, .004, at=(0, -.012, -.166), turn=q, up=e)
    red = mat("#b0131f", .55); [ribbon(smooth([(0, -.012, -.166), (s * .010, -.044, -.204), (s * .022, -.054, -.236), (s * .034, -.050, -.292)], 8), .016, red, side=(1, 0, .2 * s), thick=.001, up=e) for s in (-1, 1)]
    # two pens lie in front of it, one across the other
    for a, col, y in ((D(24), "#141a2c", .085), (D(-18), "#7b1020", .105)): k = empty((.035, y, .012 + (.012 if a < 0 else 0)), (0, D(-2 if a < 0 else 0), a)); b = mat(col, .16, coat=1); turned([(0, -.13), (.004, -.129), (.0072, -.10), (.0090, -.04), (.0090, .118), (.006, .126), (0, .127)], b, 40, turn=(0, math.pi / 2, 0), up=k); rod(.0096, .008, g, .002, at=(-.028, 0, 0), turn=(0, math.pi / 2, 0), up=k); rod(.0094, .006, g, .002, at=(.110, 0, 0), turn=(0, math.pi / 2, 0), up=k); turned([(.0038, 0), (.0034, .012), (.0006, .028), (0, .029)], g, 24, at=(-.128, 0, 0), turn=(0, -math.pi / 2, 0), up=k)
    return dict(lamp=(-.262, .055, .35))
def mirror():
    g = mat("#cfc8bb", .20, 1.0, bump=.02, scale=80); old = mat("#8f8777", .32, 1.0); e = empty((0, .26, .565), (D(-7), 0, 0)); q = (math.pi / 2, 0, 0); k = empty((0, 0, 0), q); k.parent = e
    glass_ = mat("#f4f4ee", .015, 1.0); rod(.152, .012, glass_, .004, at=(0, 0, .006), up=k)["glass"] = 1; ring(.166, .017, g, flat=.8, at=(0, 0, .010), up=k); ring(.150, .005, g, at=(0, 0, .018), up=k); ring(.186, .005, old, at=(0, 0, .008), up=k); pearls(.200, 54, .0092, g, up=k); rod(.204, .010, old, .003, at=(0, 0, -.004), up=k); c = empty((0, 0, .022)); c.parent = k; pearls(.166, 40, .0050, old, up=c)
    for i in range(9): a = D(90 + (i - 4) * 17); r = .203 + .006 * math.cos((i - 4) * .5); l = np.array(leaf(0, 0, 0, .058 + .022 * math.cos((i - 4) * .55), .0125, 0)); cut(l, .010, g, .004, at=(r * math.cos(a), r * math.sin(a), 0), turn=(0, 0, a), up=k)
    # its foot: turned silver
    turned(smooth([(.0, -.200), (.018, -.202), (.026, -.212), (.020, -.226), (.012, -.234), (.015, -.262), (.022, -.292), (.015, -.322), (.011, -.338), (.022, -.350), (.026, -.360), (.018, -.374), (.013, -.386), (.016, -.420), (.034, -.448), (.030, -.462), (.060, -.488), (.094, -.512), (.105, -.528), (.105, -.540), (.098, -.545), (0, -.545)], 6), g, at=(0, .260, .562)); pearls(.100, 40, .0052, g, up=empty((0, .26, .036))); return dict(lamp=(.258, .060, -.35))
def prints():
    g, o, rose = mat("#d6a24a", .24, 1.0, bump=.05, scale=70), mat("#b98232", .34, 1.0), mat("#d9a08a", .24, 1.0); pic = mat("#dedede", .30, coat=.35); spots = []; q = (math.pi / 2, 0, 0)
    def frame(at, turn, w, h, kind, m, rim):
        e = empty(at, turn); k = empty((0, 0, 0), q); k.parent = e; N = 96
        if kind == "oval": L = [(w / 2 * math.cos(a), h / 2 * math.sin(a)) for a in np.linspace(0, 2 * np.pi, N, endpoint=False)]
        elif kind == "arch": L = [(x, y - h / 2) for x, y in small(arch(w / 2, 0, h - w * .52, h, 5, w * .045), 4)]
        else: L = [tuple(p) for p in rounded(w, h, .006, 4)]
        L = np.array(L); cut(L, .004, pic, .0008, at=(0, 0, .003), up=k); c = L.mean(0)
        for s, r, z, mm in ((rim * .62, rim * .62, .006, m), (rim * 1.5, rim * .42, .003, o), (.002, rim * .24, .010, o)):
            d = np.gradient(np.concatenate([L[-1:], L, L[:1]]), axis=0)[1:-1]; d /= np.linalg.norm(d, axis=1, keepdims=True); P = L + np.stack([d[:, 1], -d[:, 0]], 1) * s; cv = bpy.data.curves.new("l", "CURVE"); cv.dimensions = "3D"; cv.bevel_depth = r; cv.bevel_resolution = 6; sp = cv.splines.new("POLY"); sp.points.add(len(P) - 1); sp.points.foreach_set("co", np.c_[P, np.full(len(P), z), np.ones(len(P))].astype(np.float32).ravel()); sp.use_cyclic_u = True; ob = bpy.data.objects.new("l", cv); C.scene.collection.objects.link(ob); own(ob, mm, up=k)
        cut(L * (1 + 2.4 * rim / np.abs(L).max()) if kind != "arch" else (L - c) * (1 + 2.0 * rim / np.abs(L).max()) + c, .012, o, .003, at=(0, 0, -.010), up=k)
        s_ = .0; box(.030, .006, h * .55, o, .002, at=(0, .052, -h * .20 + s_), turn=(D(-22), 0, 0), up=e); spots.append((e, w, h, kind))
    frame((-.115, .275, .232), (D(-10), 0, D(9)), .215, .285, "rect", g, .020); frame((.165, .215, .165), (D(-10), 0, D(-12)), .150, .195, "oval", rose, .015); frame((-.020, .105, .100), (D(-13), 0, D(-3)), .105, .130, "arch", g, .012); return dict(lamp=(.262, .050, -.35), spots=spots)
def scope():
    b, d = mat("#d9a441", .17, 1.0, bump=.015, scale=50), mat("#9a6a24", .30, 1.0); wood = mat("#3b160c", .28, coat=.7, bump=.05, scale=24); a = D(58); e = empty((-.015, .27, .435), (0, a, D(-14)))
    L = [(0, -.245), (.026, -.245), (.034, -.240), (.036, -.228), (.031, -.218), (.040, -.206), (.045, -.200), (.045, -.110), (.049, -.106), (.049, -.092), (.045, -.088), (.046, .070), (.050, .074), (.050, .090), (.046, .094), (.050, .128), (.060, .150), (.066, .156), (.066, .226), (.062, .232), (.054, .234), (.052, .226), (0, .226)]; turned(L, b, 96, 25, up=e)
    for z in (-.175, -.140, .0, .030, .172, .208): ring(.0455 if z < .1 else .0665, .0026, d, at=(0, 0, z), up=e)
    R = np.random.default_rng(7)
    for z, r, n in ((-.050, .047, 14), (.190, .067, 18)):
        for i in range(n): t = i / n * 6.283; ball(.0062, mat(("#c0101f", "#0f8a45", "#1735b8")[i % 3], .04, coat=1, sss=.2), at=(r * math.cos(t), r * math.sin(t), z), up=e)
    # the stand: a turned foot with a fork
    turned(smooth([(0, .0), (.115, .0), (.120, .008), (.112, .020), (.080, .030), (.050, .046), (.030, .066), (.022, .090), (.032, .112), (.034, .126), (.020, .142), (.014, .170), (.017, .210), (.026, .236), (.022, .254), (.012, .262), (0, .262)], 5), wood, at=(.0, .27, 0)); g2 = empty((0, .27, 0)); ring(.105, .004, b, at=(0, 0, .021), up=g2); ring(.0345, .0036, b, at=(0, 0, .119), up=g2); t = np.linspace(-1.15, 1.15, 40) - math.pi / 2; line(np.stack([0 * t - .012, .27 + .056 * np.cos(t), .345 + .078 * np.sin(t)], 1), .0085, b); 
    for s in (-1, 1): ball(.013, b, at=(-.012, .27 + s * .058, .345 + .0))
    # bangles of glass
    def bangle(col, at, turn, r=.074, w=.0062): ring(r, w, mat(col, .03, coat=1, glass=.55), at=at, turn=turn)
    for i, c in enumerate(("#c40d22", "#e09a1a", "#0d8f4b", "#c40d22")): bangle(c, (.225 + .004 * math.sin(i * 2), .120 + .003 * math.cos(i * 3), .0065 + i * .0128), (D(1.2 * math.sin(i)), D(1.5 * math.cos(i)), 0))
    bangle("#1437b5", (.142, .080, .068), (D(82), 0, D(28)), .068); bangle("#0d8f4b", (-.205, .095, .0065), (0, 0, 0), .060); bangle("#e09a1a", (-.150, .062, .0145), (D(8), D(7), 0), .056); return dict(lamp=(-.268, .180, .55))
def lantern():
    """a hanging lamp of brass with holes cut into it: its light falls on the walls as stars"""
    b, d = mat("#d8a23f", .22, 1.0), mat("#94631f", .34, 1.0); k = 1100; long, high = 2 * math.pi * .118, .235; P = Paint(long, high, k, "#ffffff"); hole = np.zeros((P.h, P.w), np.float32); n = 8; e = long / n
    star = lambda x, y, r, m=8, q=.46, t=0: [(x + (r if i % 2 == 0 else r * q) * math.cos(i * math.pi / m + t), y + (r if i % 2 == 0 else r * q) * math.sin(i * math.pi / m + t)) for i in range(2 * m)]; S = []
    for i in range(n):
        x = (i + .5) * e; S += [star(x, high * .50, .030, 8, .60, math.pi / 8)]; S += [leaf(x + math.cos(t) * .036, high * .50 + math.sin(t) * .036, t, .017, .0052, 0) for t in np.linspace(0, 6.283, 8, endpoint=False)]
        for y in (high * .15, high * .85): S += [star(i * e, y, .0135, 4, .5), star(x, y, .0095, 6, .55)]; S += [[(i * e + s * .031 + .0045 * math.cos(a), y + .0045 * math.sin(a)) for a in np.linspace(0, 6.283, 14)] for s in (-1, 1)]
        S += [star(i * e, high * .5, .017, 6, .5)] + [[(i * e + .0052 * math.cos(a), high * .5 + s * .032 + .0052 * math.sin(a)) for a in np.linspace(0, 6.283, 14)] for s in (-1, 1)]
    hole = P.mask(S); m = mat("#d8a23f", .24, 1.0); t = m.node_tree; im = bpy.data.images.new("holes", P.w, P.h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.repeat((1 - hole)[::-1, :, None], 4, 2).astype(np.float32).ravel()); im.update(); i = t.nodes.new("ShaderNodeTexImage"); i.image = im; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["UV"], i.inputs[0]); t.links.new(i.outputs[0], t.nodes["Principled BSDF"].inputs["Alpha"])
    z0, y0 = .255, .235; a = np.linspace(0, 2 * np.pi, 97); v = np.linspace(0, 1, 25)[:, None]; r = .108 + .012 * np.sin(v * math.pi); grid(np.stack([r * np.cos(a), y0 + r * np.sin(a), z0 + high * v + 0 * a], -1), m); o = empty((0, y0, z0))
    for z, w in ((-.004, .0075), (high + .004, .0075)): ring(.110, w, b, at=(0, 0, z), up=o)
    turned(smooth([(.108, 0), (.100, -.010), (.066, -.030), (.034, -.040), (.020, -.050), (.022, -.060), (.012, -.072), (0, -.078)], 6), b, up=o); turned(smooth([(.112, .0), (.106, .016), (.092, .050), (.060, .092), (.030, .114), (.018, .124), (.024, .134), (.020, .146), (.008, .152), (0, .153)], 6), b, at=(0, 0, high + .004), up=o)
    for j in range(8): t_ = j / 8 * 6.283; s = np.linspace(0, 1, 20); line(np.stack([(.1105 - .080 * s ** 1.7) * np.cos(t_), (.1105 - .080 * s ** 1.7) * np.sin(t_), high + .008 + .104 * s ** .72], 1), .0026, d, up=o)
    top = z0 + high + .152; zs = np.arange(top, SPRING + DOME * .86, .017)
    for j, z in enumerate(zs): l = ring(.0085, .0020, b, 32, 10, at=(0, y0, z + .008), turn=(math.pi / 2, 0, math.pi / 2 * (j % 2)))
    # a small silver moon hangs beside it
    si = mat("#d8d6cc", .16, 1.0); t = np.linspace(D(48), D(312), 60); R_, r2, dx = .062, .052, .027; q = [(R_ * math.cos(x), R_ * math.sin(x)) for x in t]; t2 = np.linspace(math.atan2(q[-1][1], q[-1][0] - dx), math.atan2(q[0][1], q[0][0] - dx) - 2 * math.pi, 60); q += [(dx + r2 * math.cos(x), r2 * math.sin(x)) for x in t2 if 1]; cut(q, .012, si, .005, at=(.232, .15, .47), turn=(math.pi / 2, D(20), 0)); line([(.228, .15, .530), (.225, .16, .70), (.215, .17, .93)], .0013, si); return dict(lamp=None, light=(0, y0, z0 + high * .42))
def real():
    b, d = mat("#d6a24a", .20, 1.0, bump=.02, scale=60), mat("#97661f", .32, 1.0); wood = mat("#4a1a0e", .26, coat=.7, bump=.06, scale=20); yaw = D(-19); e = empty((.050, .30, .30), (D(-5), 0, yaw)); q = (math.pi / 2, 0, 0); k = empty((0, 0, 0), q); k.parent = e; w, h = .300, .430
    L = np.array([(x, y - h / 2) for x, y in small(arch(w / 2, 0, h * .62, h, 5, .012), 3)]); cut(L, .006, mat("#f4f4ee", .012, 1.0), .002, at=(0, 0, .004), up=k)["glass"] = 1; dd = np.gradient(np.concatenate([L[-1:], L, L[:1]]), axis=0)[1:-1]; dd /= np.linalg.norm(dd, axis=1, keepdims=True); nn = np.stack([-dd[:, 1], dd[:, 0]], 1)
    for s, r, z, mm in ((.010, .0115, .006, b), (.024, .0060, .002, d), (-.002, .0035, .012, d)): P = L + nn * s; cv = bpy.data.curves.new("l", "CURVE"); cv.dimensions = "3D"; cv.bevel_depth = r; cv.bevel_resolution = 6; sp = cv.splines.new("POLY"); sp.points.add(len(P) - 1); sp.points.foreach_set("co", np.c_[P, np.full(len(P), z), np.ones(len(P))].astype(np.float32).ravel()); sp.use_cyclic_u = True; ob = bpy.data.objects.new("l", cv); C.scene.collection.objects.link(ob); own(ob, mm, up=k)
    # it stands on a small chest
    c = empty((.050, .285, .040), (0, 0, yaw)); box(.33, .14, .070, wood, .006, at=(0, 0, 0), up=c); box(.35, .155, .010, b, .003, at=(0, 0, .038), up=c); box(.35, .155, .010, b, .003, at=(0, 0, -.034), up=c); box(.27, .006, .044, mat("#5d2413", .26, coat=.7), .003, at=(0, -.071, 0), up=c); ball(.0075, b, at=(0, -.081, 0), up=c)
    # her phone in front of it, the bright side towards the glass
    p = empty((-.190, .110, .122), (D(7), 0, D(-36))); body = mat("#23252b", .22, coat=1); cut(rounded(.112, .232, .018), .011, body, .004, turn=q, up=p); cut(rounded(.034, .040, .010), .004, mat("#15161a", .2, coat=1), .0015, at=(-.030, -.0068, .083), turn=q, up=p)
    for u, v in ((-.037, .091), (-.023, .076)): rod(.0062, .003, mat("#05070c", .05, coat=1), .001, at=(u, -.0092, v), turn=q, up=p)
    im = np.zeros((464, 224, 3), np.float32) + [.055, .012, .020]; m = np.zeros((464, 224), np.uint8); hh = heart(66, 200, 1.2); cv2.fillPoly(m, [np.round((np.stack([hh[:, 0] + 112, 232 - hh[:, 1]], 1)) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); f = cv2.GaussianBlur(m, (0, 0), 26).astype(np.float32)[..., None] / 255; im = im + f * [.9, .25, .12]; m = m[..., None] / 255.; im = im * (1 - m) + np.array([1.0, .80, .52]) * m * 1.9; glow = mat("#000000", .06, coat=1, emit=1.0, image=im.astype(np.float32)); sheet(.104, .224, glow, 0, 2, at=(0, .0062, 0), turn=(0, 0, math.pi), up=p); return dict(lamp=(.268, .060, -.35), glow=glow)
def gift():
    pa = mat("#0f5a3c", .34, coat=.35, bump=.02, scale=200); g = mat("#e2ae52", .28, .75, coat=.3); e = empty((0, .245, 0), (0, 0, D(24))); w, h = .270, .175; box(w, w, h, pa, .004, at=(0, 0, h / 2 + .001), up=e); box(w + .018, w + .018, .050, pa, .004, at=(0, 0, h + .012), up=e); t = .040
    for a in (0, math.pi / 2):
        k = empty((0, 0, 0), (0, 0, a)); k.parent = e; box(t, w + .004, h + .001, g, .001, at=(0, 0, h / 2 + .001), up=k); box(t, w + .0215, .0525, g, .001, at=(0, 0, h + .0125), up=k)
    top = h + .038; o = empty((0, .245, top), (0, 0, D(-8)))
    def loop(s, L, high, yaw, lean=0.0):
        P = smooth([(0, 0, .010), (s * L * .30, 0, high * .52), (s * L * .74, 0, high * .98), (s * L * 1.02, 0, high * .80), (s * L * .96, 0, high * .36), (s * L * .56, 0, high * .10), (0, 0, .006)], 9); u = np.linspace(0, 1, len(P)); wide = .020 + .034 * np.sin(np.pi * np.clip(u, 0, 1)) ** .8; k = empty((0, 0, 0), (lean, 0, yaw)); k.parent = o; ribbon(P, wide, g, thick=.0022, up=k)
    loop(1, .150, .110, D(8)); loop(-1, .150, .110, D(-6)); loop(1, .105, .128, D(58), .12); loop(-1, .105, .128, D(62), -.12); loop(1, .100, .120, D(-52), -.1); loop(-1, .100, .120, D(-50), .1); b = ball(.024, g, at=(0, 0, .022), up=o); b.scale = (1.1, 1.0, .85)
    for s, yaw in ((1, -22), (-1, 26)): k = empty((0, 0, 0), (0, 0, D(yaw))); k.parent = o; ribbon(smooth([(0, 0, .010), (s * .070, -.030, .012), (s * .130, -.055, -.004), (s * .170, -.078, -.055), (s * .182, -.090, -.120)], 9), .032, g, side=(.25 * s, 1, .1), thick=.0022, up=k)
    ta = empty((-.150, .062, .066), (D(-16), D(-7), D(-14))); cut(rounded(.092, .128, .010), .0025, mat("#f5ead2", .8), .0008, turn=(math.pi / 2, 0, 0), up=ta); cut(heart(.024), .0016, mat("#a50f1c", .4), .0006, at=(0, -.0022, -.008), turn=(math.pi / 2, 0, 0), up=ta); return dict(lamp=(.262, .055, -.35))
THINGS = dict(letters=letters, paper=paper, mirror=mirror, prints=prints, scope=scope, lantern=lantern, real=real, gift=gift)

def seen(p): """where a point is in the picture (0..1 from the left, 0..1 from below)"""; x, y, z = p; v = z * math.cos(TILT) + y * math.sin(TILT); return ((x - X0) / (X1 - X0), (v - Z0) / (Z1 - Z0))
BIG = dict(gift=1.20, prints=1.10, lantern=1.10, real=1.10, letters=1.05, scope=1.04, paper=1.05)
def shoot(name, out, spp, which):
    import json
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); s = C.scene; r = s.render; r.engine = "CYCLES"; c = s.cycles; c.device = "CPU"; c.samples = spp; c.use_denoising = False; c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 5; c.caustics_reflective = c.caustics_refractive = False; r.threads_mode = "FIXED"; r.threads = int(os.environ.get("THREADS", "4")); r.use_persistent_data = True; s.view_settings.view_transform = "Raw"; r.image_settings.file_format = "OPEN_EXR"; r.image_settings.color_depth = "32"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; R = np.random.default_rng(3); yy, xx = np.mgrid[0:256, 0:512]; el, az = (.5 - (yy + .5) / 256) * math.pi, (xx + .5) / 512 * 2 * math.pi; ho = np.exp(-(el / .5) ** 2)[..., None]; env = ho * np.array([.085, .040, .017]) + np.clip(el, 0, 2)[..., None] * np.array([.010, .012, .022])
    for _ in range(90): a_, e_ = R.uniform(0, 6.283), R.uniform(-.35, .75) * R.uniform(.3, 1); d_ = np.cos(el) * math.cos(e_) * np.cos(az - a_) + np.sin(el) * math.sin(e_); env = env + (np.clip((d_ - math.cos(R.uniform(.012, .035))) * 9000, 0, 1) * R.uniform(.8, 4))[..., None] * np.array([1.0, .62, .30])
    t = w.node_tree; im = bpy.data.images.new("hall", 512, 256, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([env, np.ones((256, 512, 1))], -1)[::-1].astype(np.float32).ravel()); im.update(); e = t.nodes.new("ShaderNodeTexEnvironment"); e.image = im; lp = t.nodes.new("ShaderNodeLightPath"); bg = t.nodes["Background"]; far = t.nodes.new("ShaderNodeMath"); far.operation = "MULTIPLY"; far.inputs[1].default_value = 1.0; t.links.new(e.outputs[0], bg.inputs[0]); t.links.new(lp.outputs["Is Glossy Ray"], far.inputs[0]); t.links.new(far.outputs[0], bg.inputs[1]); niche(); was = set(C.scene.objects); T = THINGS[name](); k = BIG.get(name, 1); O = bpy.data.objects.new("all", None); C.scene.collection.objects.link(O); mid = (0, .22, 0); O.scale = (k, k, k); O.location = tuple(m * (1 - k) for m in mid)
    for o in list(C.scene.objects):
        if o not in was and o is not O and o.parent is None: o.parent = O
    if T.get("light"): T["light"] = tuple(a * k + m * (1 - k) for a, m in zip(T["light"], mid))
    info = {"flame": None, "spots": []}; at = T.get("light")
    if T["lamp"]: f = diya(*T["lamp"]); at = f; info["flame"] = [*seen(f), f[0], f[1], f[2]]
    else: info["flame"] = [*seen(at), *at]
    C.view_layer.update()
    for e, pw, ph, kind in T.get("spots", []): M = e.matrix_world; info["spots"].append({"kind": kind, "at": [seen(M @ Vector(p)) for p in ((-pw / 2, -.0055, -ph / 2), (pw / 2, -.0055, -ph / 2), (pw / 2, -.0055, ph / 2), (-pw / 2, -.0055, ph / 2))]})
    json.dump(info, open(os.path.join(out, name + ".json"), "w"))
    q = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", q); s.collection.objects.link(cam); s.camera = cam; q.type = "ORTHO"; q.ortho_scale = max(X1 - X0, Z1 - Z0); cam.rotation_euler = (math.pi / 2 - TILT, 0, 0); mid = (Z0 + Z1) / 2; back = Vector((0, -math.cos(TILT), math.sin(TILT))); upv = Vector((0, math.sin(TILT), math.cos(TILT))); cam.location = upv * mid + back * 9; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100
    def lamp(kind, at, power, size, to=None):
        l = bpy.data.lights.new("l", kind); l.energy = power; q = bpy.data.objects.new("l", l); s.collection.objects.link(q); q.location = at
        if to is not None: q.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        if kind == "AREA": l.size = size
        elif kind == "SUN": l.angle = size
        else: l.shadow_soft_size = size; q.light_linking.receiver_collection = blind if len(blind.objects) else None
        return q
    blind = bpy.data.collections.new("glass"); [blind.objects.link(o) for o in C.scene.objects if o.get("glass")]
    for q in blind.collection_objects: q.light_linking.link_state = "EXCLUDE"
    L = {}
    for j, z in enumerate(GZ):
        for i, x in enumerate(GX): d2 = x * x + FRONT ** 2 + (z - .42) ** 2; L[f"f{j * len(GX) + i}"] = [lamp("POINT", (x, -FRONT, z), 40 * (d2 + .12), .085)]
    L["lamp"] = [lamp("POINT", (at[0], at[1], at[2] + .012), 1.15 if T["lamp"] else 3.2, .011 if T["lamp"] else .008)]; L["sky"] = [lamp("AREA", (.9, -3.2, 1.9), 260, 3.4, (0, .1, .4))]; L["sun"] = [lamp("SUN", (3.3, -2.5, 1.35), 4.2, .03, (0, 0, 0))]; glow = T.get("glow")
    names = [n for n in L if which == "all" or n in which.split(",")]; mixd = None
    for n in names:
        for k, v in L.items():
            for o in v: o.hide_render = k != n
        if glow: glow.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.6 if n == "lamp" else 1.3 if n == "sky" else 0.0
        far.inputs[1].default_value = {"sky": 3.0, "sun": .5, "lamp": .35}.get(n, .8); c.samples = spp * (2 if n in ("lamp", "sky") else 1); p = os.path.join(out, f"{name}_{n}.exr"); r.filepath = p; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(p); a = np.empty(W * H * 4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); os.remove(p); a = denoise(a.reshape(H, W, 4)[::-1, :, :3].copy()); np.save(os.path.join(out, f"{name}_{n}.npy"), a.astype(np.float16)); k = {"lamp": (1.0, .60, .28), "sky": (.10, .11, .13), "sun": (.0, .0, .0)}.get(n, (.35, .20, .09)); mixd = a * k + (0 if mixd is None else mixd)
    if os.environ.get("MIX"): x = mixd * float(os.environ["MIX"]); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); from PIL import Image; Image.fromarray((np.clip(x, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(os.path.join(out, name + ".png"))
    print(name, len(names), "pictures", round(time.time() - t0), "s", flush=True)
if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in (list(THINGS) if sys.argv[2] == "all" else sys.argv[2].split(",")): shoot(n, sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 64, sys.argv[4] if len(sys.argv) > 4 else "all")

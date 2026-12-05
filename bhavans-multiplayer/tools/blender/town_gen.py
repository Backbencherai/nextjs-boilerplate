# Procedural Indian town buildings in Blender: python gen.py <out_dir> [only_name]
# Each variant: <name>.glb (materials by name, UV0 in metres for tiling textures, UV1 for the baked AO)
#               <name>_ao.png (Cycles ambient occlusion, 1024 px)
# Building origin: centre of the footprint at ground level; Blender Z up (glTF export makes it Y up).
import bpy, bmesh, math, random, sys, os, json
from mathutils import Vector

ARGS = [a for a in sys.argv[1:] if not a.startswith("-")]
OUT = ARGS[0]
ONLY = ARGS[1] if len(ARGS) > 1 else None
os.makedirs(OUT, exist_ok=True)
AO_RES = int(os.environ.get("AO_RES", 1024))
AO_SAMPLES = int(os.environ.get("AO_SAMPLES", 48))

MATS = {
    "paint": (0.92, 0.9, 0.86),
    "accent": (0.85, 0.62, 0.42),
    "trim": (0.75, 0.74, 0.7),
    "glass": (0.08, 0.1, 0.12),
    "frame": (0.88, 0.88, 0.86),
    "metal": (0.55, 0.57, 0.6),
    "tank": (0.04, 0.04, 0.045),
    "shutter": (0.55, 0.58, 0.6),
    "sign": (1.0, 1.0, 1.0),
    "dark": (0.03, 0.03, 0.035),
    "tile": (0.62, 0.3, 0.2),
    "cwall": (0.18, 0.24, 0.3),
}
NAMES = list(MATS)
Z = Vector((0, 0, 1))


class Geo:
    def __init__(s):
        s.bm = bmesh.new()
        s.col = s.bm.loops.layers.color.new("Col")

    def quad(s, mat, pts, want=None, color=(1, 1, 1, 1)):
        vs = [s.bm.verts.new(p) for p in pts]
        f = s.bm.faces.new(vs)
        f.normal_update()
        if want is not None and f.normal.dot(want) < 0:
            f.normal_flip()
        f.material_index = NAMES.index(mat)
        for l in f.loops:
            l[s.col] = color
        return f

    def box(s, mat, a, b, color=(1, 1, 1, 1)):
        (x0, y0, z0), (x1, y1, z1) = a, b
        x0, x1 = min(x0, x1), max(x0, x1)
        y0, y1 = min(y0, y1), max(y0, y1)
        z0, z1 = min(z0, z1), max(z0, z1)
        P = lambda x, y, z: Vector((x, y, z))
        s.quad(mat, [P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0)], -Z, color)
        s.quad(mat, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], Z, color)
        s.quad(mat, [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], Vector((0, -1, 0)), color)
        s.quad(mat, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], Vector((1, 0, 0)), color)
        s.quad(mat, [P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1)], Vector((0, 1, 0)), color)
        s.quad(mat, [P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1)], Vector((-1, 0, 0)), color)

    def obox(s, mat, F, u0, u1, v0, v1, d0, d1, color=(1, 1, 1, 1)):
        """A box in a facade's frame: u along the wall, v up, d inward (negative = sticking out).
        The back face is left out when the box touches the wall (nobody sees it)."""
        p = F.p
        N, U = F.N, F.U
        s.quad(mat, [p(u0, v0, d0), p(u1, v0, d0), p(u1, v1, d0), p(u0, v1, d0)], N, color)  # front
        if d1 < -1e-6:
            s.quad(mat, [p(u0, v0, d1), p(u1, v0, d1), p(u1, v1, d1), p(u0, v1, d1)], -N, color)
        s.quad(mat, [p(u0, v1, d0), p(u1, v1, d0), p(u1, v1, d1), p(u0, v1, d1)], Z, color)  # top
        s.quad(mat, [p(u0, v0, d0), p(u1, v0, d0), p(u1, v0, d1), p(u0, v0, d1)], -Z, color)  # bottom
        s.quad(mat, [p(u0, v0, d0), p(u0, v1, d0), p(u0, v1, d1), p(u0, v0, d1)], -U, color)  # left
        s.quad(mat, [p(u1, v0, d0), p(u1, v1, d0), p(u1, v1, d1), p(u1, v0, d1)], U, color)  # right

    def fquad(s, mat, F, u0, u1, v0, v1, d, color=(1, 1, 1, 1)):
        """Just the front of a thin thing (window frames, grille bars)."""
        p = F.p
        s.quad(mat, [p(u0, v0, d), p(u1, v0, d), p(u1, v1, d), p(u0, v1, d)], F.N, color)

    def cyl(s, mat, x, y, z0, h, r, seg=14, color=(1, 1, 1, 1)):
        ring0 = [Vector((x + r * math.cos(a), y + r * math.sin(a), z0)) for a in [i * 2 * math.pi / seg for i in range(seg)]]
        ring1 = [p + Vector((0, 0, h)) for p in ring0]
        for i in range(seg):
            j = (i + 1) % seg
            mid = (ring0[i] + ring0[j]) / 2
            s.quad(mat, [ring0[i], ring0[j], ring1[j], ring1[i]], Vector((mid.x - x, mid.y - y, 0)), color)
        s.quad(mat, list(reversed(ring0)), -Z, color)
        s.quad(mat, ring1, Z, color)


class Face:
    """One side of a building: origin at its bottom-left seen from outside; U along it, N out of it."""

    def __init__(s, O, U, N, L):
        s.O, s.U, s.N, s.L = Vector(O), Vector(U), Vector(N), L

    def p(s, u, v, d=0.0):
        return s.O + s.U * u + Z * v - s.N * d


def faces_of(W, D):
    return [
        Face((-W / 2, -D / 2, 0), (1, 0, 0), (0, -1, 0), W),  # front
        Face((W / 2, -D / 2, 0), (0, 1, 0), (1, 0, 0), D),  # right
        Face((W / 2, D / 2, 0), (-1, 0, 0), (0, 1, 0), W),  # back
        Face((-W / 2, D / 2, 0), (0, -1, 0), (-1, 0, 0), D),  # left
    ]


def wall_with_openings(g, F, v0, v1, openings, mat="paint"):
    """Wall quads around rectangular openings (u0,u1,w0,w1,depth,inner_mat), then reveals and the inner pane."""
    us = sorted({0.0, F.L} | {o[0] for o in openings} | {o[1] for o in openings})
    vs = sorted({v0, v1} | {o[2] for o in openings} | {o[3] for o in openings})
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            cu = (us[i] + us[i + 1]) / 2
            cv = (vs[j] + vs[j + 1]) / 2
            if any(o[0] <= cu <= o[1] and o[2] <= cv <= o[3] for o in openings):
                continue
            g.quad(mat, [F.p(us[i], vs[j]), F.p(us[i + 1], vs[j]), F.p(us[i + 1], vs[j + 1]), F.p(us[i], vs[j + 1])], F.N)
    for (u0, u1, w0, w1, dep, inner) in openings:
        g.quad("trim", [F.p(u0, w0), F.p(u0, w0, dep), F.p(u0, w1, dep), F.p(u0, w1)], F.U)  # left reveal
        g.quad("trim", [F.p(u1, w0), F.p(u1, w1), F.p(u1, w1, dep), F.p(u1, w0, dep)], -F.U)  # right
        g.quad("trim", [F.p(u0, w0), F.p(u1, w0), F.p(u1, w0, dep), F.p(u0, w0, dep)], Z)  # bottom
        g.quad("trim", [F.p(u0, w1), F.p(u0, w1, dep), F.p(u1, w1, dep), F.p(u1, w1)], -Z)  # top
        g.quad(inner, [F.p(u0, w0, dep), F.p(u1, w0, dep), F.p(u1, w1, dep), F.p(u0, w1, dep)], F.N)


def window(g, F, uc, vf, rng, w=1.5, h=1.35, sill=0.9, ac=0.0, grill=False):
    """Openings list entry plus the bits around it: frame and mullion, sill, chajja (sunshade), maybe an AC box."""
    u0, u1 = uc - w / 2, uc + w / 2
    w0, w1 = vf + sill, vf + sill + h
    dep = 0.16
    # frame ring and a mullion, set back in the opening
    for (a, b, c, d) in ((u0, u0 + 0.06, w0, w1), (u1 - 0.06, u1, w0, w1), (u0, u1, w0, w0 + 0.06), (u0, u1, w1 - 0.06, w1), (uc - 0.03, uc + 0.03, w0, w1)):
        g.fquad("frame", F, a, b, c, d, dep - 0.04)
    g.obox("trim", F, u0 - 0.1, u1 + 0.1, w0 - 0.07, w0, -0.12, 0.0)  # sill
    g.obox("trim", F, u0 - 0.22, u1 + 0.22, w1 + 0.12, w1 + 0.2, -0.55, 0.0)  # chajja
    if grill:
        for k in range(1, 6):
            uu = u0 + (u1 - u0) * k / 6
            g.fquad("metal", F, uu - 0.014, uu + 0.014, w0, w1, -0.09)
        g.fquad("metal", F, u0, u1, (w0 + w1) / 2 - 0.014, (w0 + w1) / 2 + 0.014, -0.091)
    if ac > 0 and rng.random() < ac:
        side = 1 if rng.random() < 0.5 else -1
        ax = uc + side * (w / 2 + 0.55)
        g.obox("metal", F, ax - 0.42, ax + 0.42, w0 - 0.1, w0 + 0.48, -0.32, 0.0)
        g.obox("dark", F, ax - 0.25, ax + 0.25, w0 + 0.0, w0 + 0.38, -0.325, -0.31)  # fan grille
    return (u0, u1, w0, w1, dep, "glass")


def balcony(g, F, uc, vf, bw, rng, solid=True, tint=(1, 1, 1, 1)):
    """A door to a balcony slab with a parapet (solid painted, or a steel railing)."""
    u0, u1 = uc - 0.65, uc + 0.65
    w0, w1 = vf + 0.15, vf + 2.25
    bu0, bu1 = uc - bw / 2, uc + bw / 2
    g.obox("trim", F, bu0, bu1, vf - 0.05, vf + 0.15, -1.25, 0.0)  # slab
    if solid:
        g.obox("accent", F, bu0, bu1, vf + 0.15, vf + 1.05, -1.25, -1.13, tint)
        g.obox("accent", F, bu0, bu0 + 0.12, vf + 0.15, vf + 1.05, -1.25, 0.0, tint)
        g.obox("accent", F, bu1 - 0.12, bu1, vf + 0.15, vf + 1.05, -1.25, 0.0, tint)
        g.obox("trim", F, bu0 - 0.03, bu1 + 0.03, vf + 1.05, vf + 1.11, -1.29, 0.0)
    else:
        g.obox("metal", F, bu0, bu1, vf + 0.98, vf + 1.03, -1.22, -1.17)
        g.obox("metal", F, bu0, bu1, vf + 0.55, vf + 0.58, -1.21, -1.18)
        n = max(2, int((bu1 - bu0) / 0.6))
        for k in range(n + 1):
            uu = bu0 + 0.03 + (bu1 - bu0 - 0.06) * k / n
            g.obox("metal", F, uu - 0.02, uu + 0.02, vf + 0.15, vf + 1.0, -1.22, -1.18)
        # (a bar pattern between the rails, drawn as thin front faces)
        uu = bu0 + 0.1
        while uu < bu1 - 0.05:
            g.fquad("metal", F, uu - 0.01, uu + 0.01, vf + 0.58, vf + 0.98, -1.2)
            uu += 0.15
        for side in (bu0 + 0.03, bu1 - 0.03):
            g.obox("metal", F, side - 0.02, side + 0.02, vf + 0.15, vf + 1.03, -1.22, -0.02)
    # (laundry and potted plants would be nice; a few balconies get a plant box)
    if rng.random() < 0.3:
        g.obox("dark", F, bu0 + 0.2, bu0 + 0.8, vf + 0.15, vf + 0.45, -1.1, -0.8)
    for (a, b, c, d) in ((u0, u0 + 0.07, w0, w1), (u1 - 0.07, u1, w0, w1), (u0, u1, w1 - 0.07, w1), (uc - 0.035, uc + 0.035, w0, w1)):
        g.fquad("frame", F, a, b, c, d, 0.12)
    return (u0, u1, w0, w1, 0.16, "glass")


def roof_stuff(g, W, D, H, rng, tanks=2, mumty=True, solar=0.0, parapet=1.0):
    t = 0.2
    g.quad("trim", [Vector((-W / 2 + t, -D / 2 + t, H + 0.05)), Vector((W / 2 - t, -D / 2 + t, H + 0.05)), Vector((W / 2 - t, D / 2 - t, H + 0.05)), Vector((-W / 2 + t, D / 2 - t, H + 0.05))], Z)  # roof slab
    for (a, b) in (((-W / 2, -D / 2), (W / 2, -D / 2 + t)), ((-W / 2, D / 2 - t), (W / 2, D / 2)), ((-W / 2, -D / 2 + t), (-W / 2 + t, D / 2 - t)), ((W / 2 - t, -D / 2 + t), (W / 2, D / 2 - t))):
        g.box("paint", (a[0], a[1], H), (b[0], b[1], H + parapet))
    for (a, b) in (((-W / 2 - 0.04, -D / 2 - 0.04), (W / 2 + 0.04, -D / 2 + t + 0.04)), ((-W / 2 - 0.04, D / 2 - t - 0.04), (W / 2 + 0.04, D / 2 + 0.04)), ((-W / 2 - 0.04, -D / 2 + t + 0.04), (-W / 2 + t + 0.04, D / 2 - t - 0.04)), ((W / 2 - t - 0.04, -D / 2 + t + 0.04), (W / 2 + 0.04, D / 2 - t - 0.04))):
        g.box("trim", (a[0], a[1], H + parapet), (b[0], b[1], H + parapet + 0.07))
    mx, my = (rng.uniform(-0.25, 0.25) * W, rng.uniform(-0.2, 0.2) * D)
    if mumty:
        g.box("paint", (mx - 1.7, my - 1.6, H), (mx + 1.7, my + 1.6, H + 2.8))
        g.box("trim", (mx - 1.8, my - 1.7, H + 2.8), (mx + 1.8, my + 1.7, H + 2.92))
        g.box("dark", (mx - 0.5, my - 1.62, H + 0.05), (mx + 0.5, my - 1.58, H + 2.1))  # door
        # the water tanks sit up on the stair tower, as they do
        for k in range(tanks):
            tx = mx - 0.85 + k * 1.7 if tanks > 1 else mx
            g.box("trim", (tx - 0.75, my - 0.75, H + 2.92), (tx + 0.75, my + 0.75, H + 3.05))
            g.cyl("tank", tx, my, H + 3.05, 1.3, 0.66, 16)
            g.cyl("tank", tx, my, H + 4.35, 0.12, 0.25, 10)
    else:
        for k in range(tanks):
            tx, ty = rng.uniform(-0.3, 0.3) * W, rng.uniform(-0.3, 0.3) * D
            g.box("trim", (tx - 0.75, ty - 0.75, H), (tx + 0.75, ty + 0.75, H + 0.6))
            g.cyl("tank", tx, ty, H + 0.6, 1.3, 0.66, 16)
    if solar > 0 and rng.random() < solar:
        sx = -mx * 0.8
        for r in range(2):
            y0 = -D / 2 + 2 + r * 2.2
            # a tilted panel row on legs
            g.quad("glass", [Vector((sx - 2.5, y0, H + 0.6)), Vector((sx + 2.5, y0, H + 0.6)), Vector((sx + 2.5, y0 + 1.6, H + 1.4)), Vector((sx - 2.5, y0 + 1.6, H + 1.4))], Vector((0, -0.5, 1)))
            g.box("metal", (sx - 2.5, y0 + 1.5, H), (sx - 2.4, y0 + 1.6, H + 1.4))
            g.box("metal", (sx + 2.4, y0 + 1.5, H), (sx + 2.5, y0 + 1.6, H + 1.4))
    if rng.random() < 0.5:  # a dish
        g.cyl("frame", W / 2 - 1.5, D / 2 - 1.5, H + parapet - 0.2, 0.06, 0.45, 12)


def residential(name, W, D, floors, seed, fh=3.1, bay=3.4, shops=False, balc=0.45, solid=0.6, ac=0.25, grill=0.3, tanks=2, solar=0.3):
    rng = random.Random(seed)
    g = Geo()
    gf = 3.6 if shops else fh
    H = gf + (floors - 1) * fh
    tint = (1, 1, 1, 1)
    for fi, F in enumerate(faces_of(W, D)):
        n = max(1, int(F.L // bay))
        b = F.L / n
        front = fi in (0, 2)
        ops = []
        # ground floor
        for i in range(n):
            uc = (i + 0.5) * b
            if shops and fi == 0:
                u0, u1 = uc - b / 2 + 0.35, uc + b / 2 - 0.35
                ops.append((u0, u1, 0.25, 3.0, 0.35, "dark" if rng.random() < 0.45 else "shutter"))
                g.obox("trim", F, u0 - 0.35, u1 + 0.35, 3.0, 3.12, -1.1, 0.0)  # canopy
                c = rng.choice([(0.85, 0.12, 0.1, 1), (0.1, 0.35, 0.75, 1), (0.95, 0.75, 0.1, 1), (0.1, 0.55, 0.3, 1), (0.95, 0.95, 0.92, 1), (0.6, 0.1, 0.45, 1)])
                g.obox("sign", F, u0, u1, 3.15, 3.55, -0.12, -0.02, c)
                g.obox("dark", F, u0 + 0.05, u1 - 0.05, 2.45, 3.0, 0.3, 0.33)  # rolled-up shutter box
            elif shops:
                ops.append(window(g, F, uc, 0.0, rng, w=1.2, h=1.2, sill=1.2, grill=True))
            else:
                if i == n // 2 and fi == 0:
                    ops.append((uc - 0.8, uc + 0.8, 0.0, 2.3, 0.3, "dark"))  # entrance
                    g.obox("trim", F, uc - 1.5, uc + 1.5, 2.6, 2.75, -1.6, 0.0)
                else:
                    ops.append(window(g, F, uc, 0.0, rng, grill=rng.random() < 0.7, ac=ac * 0.5))
        # upper floors
        pattern = [rng.random() < balc for _ in range(n)] if front else [False] * n
        for f in range(1, floors):
            vf = gf + (f - 1) * fh
            for i in range(n):
                uc = (i + 0.5) * b
                if pattern[i] and b > 2.6:
                    ops.append(balcony(g, F, uc, vf, min(b - 0.3, 3.4), rng, solid=rng.random() < solid, tint=tint))
                else:
                    ops.append(window(g, F, uc, vf, rng, w=1.5 if b > 2.6 else 1.1, ac=ac, grill=rng.random() < grill))
            g.obox("trim", F, -0.04, F.L + 0.04, vf - 0.08, vf + 0.06, -0.06, 0.0)  # floor band
        wall_with_openings(g, F, -1.5, H, ops)
        g.obox("trim", F, -0.05, F.L + 0.05, -1.5, 0.45, -0.05, 0.0)  # plinth
    roof_stuff(g, W, D, H, rng, tanks=tanks, solar=solar)
    return g, {"kind": "facade" if floors > 3 else "house", "w": W, "d": D, "h": H + 1.0, "floors": floors}


def house_tiled(name, W, D, floors, seed, fh=3.1):
    """A house with a hipped clay-tile roof and deep eaves."""
    rng = random.Random(seed)
    g = Geo()
    H = floors * fh
    for fi, F in enumerate(faces_of(W, D)):
        n = max(1, int(F.L // 3.2))
        b = F.L / n
        ops = []
        for f in range(floors):
            vf = f * fh
            for i in range(n):
                uc = (i + 0.5) * b
                if f == 0 and fi == 0 and i == n // 2:
                    ops.append((uc - 0.6, uc + 0.6, 0.0, 2.2, 0.25, "dark"))
                else:
                    ops.append(window(g, F, uc, vf, rng, w=1.2, h=1.3, grill=rng.random() < 0.6))
            if f:
                g.obox("trim", F, -0.04, F.L + 0.04, vf - 0.08, vf + 0.06, -0.06, 0.0)
        wall_with_openings(g, F, -1.5, H, ops)
        g.obox("trim", F, -0.05, F.L + 0.05, -1.5, 0.45, -0.05, 0.0)
    o = 0.9
    rise = min(W, D) * 0.32
    ridge = max(0.0, (W - D) / 2)
    A = [Vector((-W / 2 - o, -D / 2 - o, H)), Vector((W / 2 + o, -D / 2 - o, H)), Vector((W / 2 + o, D / 2 + o, H)), Vector((-W / 2 - o, D / 2 + o, H))]
    R0, R1 = Vector((-ridge, 0, H + rise)), Vector((ridge, 0, H + rise))
    g.quad("tile", [A[0], A[1], R1, R0], Vector((0, -1, 1)))
    g.quad("tile", [A[2], A[3], R0, R1], Vector((0, 1, 1)))
    g.quad("tile", [A[1], A[2], R1], Vector((1, 0, 1)))
    g.quad("tile", [A[3], A[0], R0], Vector((-1, 0, 1)))
    # the underside of the eaves
    g.quad("trim", [A[0] + Vector((0, 0, -0.12)), A[1] + Vector((0, 0, -0.12)), A[2] + Vector((0, 0, -0.12)), A[3] + Vector((0, 0, -0.12))], -Z)
    g.box("trim", (-ridge - 0.1, -0.12, H + rise - 0.05), (ridge + 0.1, 0.12, H + rise + 0.12))
    return g, {"kind": "house", "w": W, "d": D, "h": H + rise, "floors": floors}


def tower(name, W, D, floors, seed, fh=3.8, setback=0, ribbon=False):
    """A glass office tower: curtain wall with fins or ribbon windows, an optional setback, a crown."""
    rng = random.Random(seed)
    g = Geo()
    H = floors * fh
    tiers = [(W, D, 0, H)] if not setback else [(W, D, 0, H * 0.62), (W - setback * 2, D - setback * 2, H * 0.62, H)]
    for (w, d, z0, z1) in tiers:
        for F in faces_of(w, d):
            F.O.z = 0
            if ribbon:
                # bands of glass between solid spandrels
                v = z0
                for f in range(int(round((z1 - z0) / fh))):
                    vf = z0 + f * fh
                    g.quad("paint", [F.p(0, vf), F.p(F.L, vf), F.p(F.L, vf + 1.1), F.p(0, vf + 1.1)], F.N)
                    g.quad("cwall", [F.p(0, vf + 1.1), F.p(F.L, vf + 1.1), F.p(F.L, vf + fh), F.p(0, vf + fh)], F.N)
                    g.obox("trim", F, -0.05, F.L + 0.05, vf + 1.0, vf + 1.12, -0.25, 0.0)
            else:
                g.quad("cwall", [F.p(0, z0), F.p(F.L, z0), F.p(F.L, z1), F.p(0, z1)], F.N)
                n = int(F.L // 1.5)
                for i in range(n + 1):
                    u = i * F.L / n
                    g.obox("metal", F, u - 0.05, u + 0.05, z0, z1, -0.28 if i % 4 == 0 else -0.1, 0.0)
                for f in range(1, int(round((z1 - z0) / fh))):
                    vf = z0 + f * fh
                    g.obox("metal", F, -0.05, F.L + 0.05, vf - 0.1, vf + 0.1, -0.12, 0.0)
        g.box("trim", (-w / 2, -d / 2, z1), (w / 2, d / 2, z1 + 0.3))
        g.box("metal", (-w / 2, -d / 2, z1 + 0.3), (w / 2, d / 2, z1 + 1.3))  # parapet
    # a stone plinth (the ground slopes), the lobby, plant rooms and a crown on top
    g.box("trim", (-W / 2 - 0.3, -D / 2 - 0.3, -2.0), (W / 2 + 0.3, D / 2 + 0.3, 0.6))
    g.box("dark", (-W / 2 + 0.6, -D / 2 - 0.02, 0), (W / 2 - 0.6, -D / 2 + 0.3, 4.2))
    g.box("trim", (-W / 2 - 1, -D / 2 - 3, 4.4), (W / 2 + 1, -D / 2 + 0.2, 4.7))
    tw, td = tiers[-1][0], tiers[-1][1]
    g.box("metal", (-tw * 0.3, -td * 0.25, H + 0.3), (tw * 0.25, td * 0.3, H + 4.5))
    for k in range(3):
        x = -tw * 0.35 + k * 2.6
        g.box("metal", (x, td * 0.32, H + 0.3), (x + 2.0, td * 0.32 + 2.0, H + 1.9))
    g.box("trim", (-0.3, -0.3, H + 4.5), (0.3, 0.3, H + 12))  # mast
    return g, {"kind": "tower", "w": W, "d": D, "h": H + 12, "floors": floors}


VARIANTS = {
    # mid-rise apartments (4-12 floors)
    "apt_a": lambda: residential("apt_a", 20, 15, 5, 11, balc=0.5),
    "apt_b": lambda: residential("apt_b", 24, 17, 7, 12, balc=0.4, solid=0.3, grill=0.5),
    "apt_c": lambda: residential("apt_c", 22, 14, 4, 13, shops=True, balc=0.5, ac=0.35),
    "apt_d": lambda: residential("apt_d", 26, 20, 9, 14, balc=0.55, solid=0.8, solar=0.6),
    "apt_e": lambda: residential("apt_e", 17, 17, 6, 15, balc=0.3, grill=0.6, ac=0.4),
    "apt_f": lambda: residential("apt_f", 26, 22, 12, 16, balc=0.5, solid=0.5, solar=0.5),
    "apt_g": lambda: residential("apt_g", 20, 16, 5, 17, shops=True, balc=0.35, solid=0.2),
    # houses (2-4 floors)
    "house_a": lambda: residential("house_a", 11, 10, 2, 21, bay=3.2, balc=0.5, tanks=1, ac=0.3, solar=0.2),
    "house_b": lambda: residential("house_b", 9, 13, 3, 22, bay=3.0, balc=0.6, tanks=1, solid=0.8),
    "house_c": lambda: house_tiled("house_c", 12, 10, 2, 23),
    "house_d": lambda: residential("house_d", 13, 11, 3, 24, bay=3.2, balc=0.4, tanks=2, shops=True),
    "house_e": lambda: house_tiled("house_e", 10, 9, 1, 25),
    # towers
    "tower_a": lambda: tower("tower_a", 26, 26, 18, 31),
    "tower_b": lambda: tower("tower_b", 30, 24, 26, 32, setback=4),
    "tower_c": lambda: tower("tower_c", 28, 20, 12, 33, ribbon=True),
    "tower_d": lambda: tower("tower_d", 24, 24, 32, 34, setback=3, ribbon=True),
}


def mk_materials():
    out = {}
    for n, c in MATS.items():
        m = bpy.data.materials.new(n)
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (*c, 1)
        bsdf.inputs["Roughness"].default_value = 0.15 if n == "glass" else 0.8
        out[n] = m
    return out


def build_one(name, idx):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    g, meta = VARIANTS[name]()
    me = bpy.data.meshes.new(name)
    bm = g.bm
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    # UV0: box projection in metres (for tiling plaster, concrete, glass and tile textures)
    uv0 = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for l in f.loops:
            c = l.vert.co
            if az >= ax and az >= ay:
                l[uv0].uv = (c.x, c.y)
            elif ax >= ay:
                l[uv0].uv = (c.y * (1 if n.x > 0 else -1), c.z)
            else:
                l[uv0].uv = (c.x * (-1 if n.y > 0 else 1), c.z)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    mats = mk_materials()
    for n in NAMES:
        me.materials.append(mats[n])
    # drop unused material slots so the glTF only carries what's there
    used = sorted({p.material_index for p in me.polygons})
    # UV1 for the AO bake
    ao_uv = me.uv_layers.new(name="AO")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    me.uv_layers.active = ao_uv
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    # bake ambient occlusion (with the ground under it)
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
    ground = bpy.context.active_object
    ground.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = AO_SAMPLES
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.light_settings.distance = 4.0
    img = bpy.data.images.new(name + "_ao", AO_RES, AO_RES, alpha=False)
    for m in me.materials:
        nt = m.node_tree
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img
        uvn = nt.nodes.new("ShaderNodeUVMap")
        uvn.uv_map = "AO"
        nt.links.new(uvn.outputs[0], tn.inputs[0])
        nt.nodes.active = tn
    sc.render.bake.margin = 6
    bpy.ops.object.bake(type="AO", margin=6, use_clear=True)
    img.filepath_raw = os.path.join(OUT, name + "_ao.png")
    img.file_format = "PNG"
    img.save()
    # move the AO UVs into this variant's cell of a 4x4 atlas (inset a little, so mip-maps don't bleed between cells)
    cx, cy = idx % 4, idx // 4
    for l in me.uv_layers["AO"].data:
        u, v = l.uv
        l.uv = ((cx + 0.02 + 0.96 * u) / 4, (cy + 0.02 + 0.96 * v) / 4)
    # clean up for export: remove the bake nodes and the ground
    for m in me.materials:
        nt = m.node_tree
        for nd in list(nt.nodes):
            if nd.type in ("TEX_IMAGE", "UVMAP"):
                nt.nodes.remove(nd)
    bpy.data.objects.remove(ground)
    me.uv_layers.active = me.uv_layers["UVMap"]
    me.color_attributes.active_color = me.color_attributes["Col"]
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + ".glb"), export_format="GLB", use_selection=False, export_texcoords=True, export_normals=True, export_vertex_color="ACTIVE", export_materials="EXPORT", export_yup=True, export_apply=True)
    meta["tris"] = sum(len(p.vertices) - 2 for p in me.polygons)
    print("built", name, meta)
    return meta


if __name__ == "__main__":
    allv = list(VARIANTS)
    names = [ONLY] if ONLY else allv
    metas = {}
    for n in names:
        metas[n] = build_one(n, allv.index(n))
        metas[n]["cell"] = allv.index(n)
    if not ONLY:
        json.dump(metas, open(os.path.join(OUT, "town.json"), "w"), indent=1)
        # everything in one file: one mesh per variant, named after it
        bpy.ops.wm.read_factory_settings(use_empty=True)
        for n in allv:
            bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, n + ".glb"))
        for o in bpy.context.scene.objects:
            o.location = (0, 0, 0)
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "town.glb"), export_format="GLB", export_texcoords=True, export_normals=True, export_vertex_color="ACTIVE", export_materials="EXPORT", export_yup=True)

"""The builder's kit for an Indian street: windows, balconies, shutters, water tanks, wires, houses.
Units are metres, y is up. A house is made in its own place first: x along the wall, z out into the street.
Nothing here is imported from anywhere."""
import numpy as np
import shapes as S
from shapes import move, turn, scale, unit

MAT = ["plaster", "concrete", "metal", "wood", "tin", "tile", "cloth", "brick", "road", "pave", "fan", "dark", "wall", "rug"]


def hexc(h):
    h = h.lstrip("#"); h = "".join(c * 2 for c in h) if len(h) == 3 else h
    return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (0, 2, 4))


class Geo:
    """corners with place, direction, picture place (in metres), colour and material.
    small = too thin for a place of its own in the light plan (bars, pipes, ropes): it gets its light from the air around it"""

    def __init__(s):
        s.a = []          # (P, N, U, C, M, small, F)
        s.n = 0
        s.signs, s.windows, s.bulbs, s.tubes, s.shops, s.posters, s.wires, s.spots = [], [], [], [], [], [], [], {}

    def add(s, P, N, U, F, mat, tint=(1, 1, 1), small=False):
        P = np.asarray(P, float).reshape(-1, 3); n = len(P)
        if not n: return s
        N = np.broadcast_to(np.asarray(N, float), P.shape); U = np.asarray(U, float).reshape(-1, 2)
        C = np.broadcast_to(np.asarray(tint, float), P.shape)
        s.a.append((P, N, U, C, np.full(n, MAT.index(mat)), np.full(n, small), np.asarray(F, int).reshape(-1, 3))); s.n += n
        return s

    def mesh(s, m, tint=(1, 1, 1), small=False, T=None):
        """a piece from shapes.py"""
        if not m.count: return s
        P, N, U, F, M = m.arrays()
        if T is not None:
            P, N, F = tf(T, P, N, F)
        s.add(P, N, U, F, M[0], tint, small)
        return s

    def quad(s, a, b, c, d, mat, tint=(1, 1, 1), small=False, uv=None, off=(0, 0)):
        """corners against the clock, seen from the front"""
        a, b, c, d = (np.asarray(q, float) for q in (a, b, c, d))
        n = np.cross(b - a, d - a); L = np.linalg.norm(n)
        if L < 1e-9: n = np.cross(c - b, a - b); L = np.linalg.norm(n) or 1
        n = n / L
        if uv is None:
            w, h = np.linalg.norm(b - a), np.linalg.norm(d - a)
            o = np.array(off, float)
            uv = np.array([[0, 0], [w, 0], [np.linalg.norm(c - d), h], [0, h]]) + o
        return s.add([a, b, c, d], n, uv, [[0, 1, 2], [0, 2, 3]], mat, tint, small)

    def box(s, x0, x1, y0, y1, z0, z1, mat, tint=(1, 1, 1), faces="xXyYzZ", small=False, off=None):
        """faces: x left, X right, y below, Y above, z back, Z front. The picture runs in metres across the wall"""
        if x1 < x0: x0, x1 = x1, x0
        if y1 < y0: y0, y1 = y1, y0
        if z1 < z0: z0, z1 = z1, z0
        ox, oy = off if off is not None else (0, 0)
        P, N, U = [], [], []
        def f(a, b, c, d, n, u): P.extend([a, b, c, d]); N.extend([n] * 4); U.extend(u)
        if "Z" in faces: f((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), (0, 0, 1), [(x0 + ox, y0 + oy), (x1 + ox, y0 + oy), (x1 + ox, y1 + oy), (x0 + ox, y1 + oy)])
        if "z" in faces: f((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (0, 0, -1), [(-x1 + ox, y0 + oy), (-x0 + ox, y0 + oy), (-x0 + ox, y1 + oy), (-x1 + ox, y1 + oy)])
        if "X" in faces: f((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (1, 0, 0), [(-z1 + ox + .7, y0 + oy), (-z0 + ox + .7, y0 + oy), (-z0 + ox + .7, y1 + oy), (-z1 + ox + .7, y1 + oy)])
        if "x" in faces: f((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), (-1, 0, 0), [(z0 + ox + .3, y0 + oy), (z1 + ox + .3, y0 + oy), (z1 + ox + .3, y1 + oy), (z0 + ox + .3, y1 + oy)])
        if "Y" in faces: f((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), (0, 1, 0), [(x0 + ox, -z1 + oy), (x1 + ox, -z1 + oy), (x1 + ox, -z0 + oy), (x0 + ox, -z0 + oy)])
        if "y" in faces: f((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (0, -1, 0), [(x0 + ox, z0 + oy), (x1 + ox, z0 + oy), (x1 + ox, z1 + oy), (x0 + ox, z1 + oy)])
        k = np.arange(len(P) // 4)[:, None] * 4
        return s.add(P, N, U, np.concatenate([k + [0, 1, 2], k + [0, 2, 3]]), mat, tint, small)

    def bar(s, p, q, r, mat="metal", tint=(.1, .1, .1), sides=3, small=True):
        """a thin rod from p to q"""
        p, q = np.asarray(p, float), np.asarray(q, float); d = unit(q - p)
        a = unit(np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0])); b = np.cross(d, a)
        t = np.arange(sides + 1) / sides * 2 * np.pi; n = np.cos(t)[:, None] * a + np.sin(t)[:, None] * b
        L = np.linalg.norm(q - p); k = sides + 1; i = np.arange(sides)
        P = np.concatenate([p + n * r, q + n * r]); U = np.concatenate([np.c_[t * r, np.zeros(k)], np.c_[t * r, np.full(k, L)]])
        F = np.concatenate([np.stack([i, i + k, i + k + 1], 1), np.stack([i, i + k + 1, i + 1], 1)])
        g = np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]])
        if g @ n[0] < 0: F = F[:, ::-1]
        return s.add(P, np.concatenate([n, n]), U, F, mat, tint, small)

    def pipe(s, pts, r, mat="metal", tint=(.12, .12, .12), sides=6, small=True):
        s.mesh(S.tube(pts, r, mat, seg=sides), tint, small); return s

    def join(s, o, T=None):
        T = np.eye(4) if T is None else T
        for (P, N, U, C, M, K, F) in o.a:
            P2, N2, F2 = tf(T, P, N, F)
            s.a.append((P2, N2, U, C, M, K, F2)); s.n += len(P)
        R = T[:3, :3]; at = lambda p: (R @ np.asarray(p, float) + T[:3, 3])
        for g in o.signs: s.signs.append({**g, "at": at(g["at"]), "right": R @ g["right"], "up": R @ g["up"]})
        for g in o.windows: s.windows.append({**g, "at": at(g["at"]), "right": R @ g["right"], "up": R @ g["up"]})
        for g in o.shops: s.shops.append({**g, "at": at(g["at"]), "right": R @ g["right"], "up": R @ g["up"]})
        for g in o.posters: s.posters.append({**g, "at": at(g["at"]), "right": R @ g["right"], "up": R @ g["up"]})
        for g in o.bulbs: s.bulbs.append({**g, "at": at(g["at"])})
        for g in o.tubes: s.tubes.append({**g, "a": at(g["a"]), "b": at(g["b"])})
        for w in o.wires: s.wires.append({**w, "p": w["p"] @ R.T + T[:3, 3]})
        for k, p in o.spots.items(): s.spots[k] = at(p)
        return s

    def arrays(s):
        at = np.concatenate([[0], np.cumsum([len(a[0]) for a in s.a])[:-1]])
        return [np.concatenate([a[i] for a in s.a]) for i in range(6)] + [np.concatenate([a[6] + k for a, k in zip(s.a, at)])]


def tf(T, P, N, F):
    R = T[:3, :3]; P = P @ R.T + T[:3, 3]; N = unit(N @ np.linalg.inv(R))
    if np.linalg.det(R) < 0: F = F[:, ::-1]
    return P, N, F


LEFT = lambda x, z: np.array([[0, 0, 1, x], [0, 1, 0, 0], [-1, 0, 0, z], [0, 0, 0, 1]], float)      # wall on the left, looks to +x
RIGHT = lambda x, z: np.array([[0, 0, -1, x], [0, 1, 0, 0], [1, 0, 0, z], [0, 0, 0, 1]], float)     # wall on the right, looks to -x
X, Y, Z = np.eye(3)


class R:
    """dice that fall the same way every time"""
    def __init__(s, seed): s.r = np.random.default_rng(seed % 100003)
    def f(s, a=0., b=1.): return float(s.r.uniform(a, b))
    def i(s, a, b): return int(s.r.integers(a, b + 1))
    def p(s, q): return bool(s.r.random() < q)
    def of(s, l): return l[int(s.r.integers(len(l)))]


WALLS = [hexc(c) for c in ("#d9c08a", "#c9a08a", "#9fc0b4", "#a9bcd0", "#d8a65c", "#c98f7a", "#b9b48e", "#d7cdb8", "#8fb0a0", "#c4849a", "#7f9fc0", "#cfa9a0")]
TRIM = [hexc(c) for c in ("#e9e2d2", "#8a4b32", "#3f6b63", "#c9b27a", "#6d7f94", "#b56a4a")]
CLOTH = [hexc(c) for c in ("#c2185b", "#f2a516", "#1e7d4f", "#2357a8", "#d43f2a", "#7b2f8f", "#f3e6cf", "#0f8a8a", "#e86a9a", "#efc94c")]
IRON = (.035, .035, .040); GREY = hexc("#8d8c86"); BLACK = (.012, .012, .014)


# ── parts of a house ────────────────────────────────────────────

def window(g, r, x, y, w=1.1, h=1.25, wall=0.0, lit=None, trim=(.6, .55, .45), grille=True, shade=True, kind=None):
    """x, y: the middle of the sill. The hole in the wall is painted dark by the window itself"""
    x0, x1, y0, y1 = x - w / 2, x + w / 2, y, y + h; d = .10; z = wall
    # frame standing a little out of the wall, glass behind it
    f = .055
    for a in ((x0 - f, x0, y0 - f, y1 + f), (x1, x1 + f, y0 - f, y1 + f)): g.box(*a, z, z + .045, "wood", trim, "xXZ")
    g.box(x0, x1, y1, y1 + f, z, z + .045, "wood", trim, "yYZ"); g.box(x0 - f - .05, x1 + f + .05, y0 - f - .03, y0, z, z + .10, "concrete", (.9, .9, .9), "xXyYZ")
    n = 2 if w > .8 else 1
    for i in range(1, n + (1 if w > 1.5 else 0)):
        q = x0 + w * i / (n + (1 if w > 1.5 else 0)); g.box(q - .02, q + .02, y0, y1, z, z + .03, "wood", trim, "xXZ", True)
    if h > 1.0: g.box(x0, x1, y1 - .34, y1 - .305, z, z + .03, "wood", trim, "yYZ", True)
    lit = r.p(.55) if lit is None else lit
    g.windows.append(dict(at=np.array([x, (y0 + y1) / 2, z + .008]), right=X, up=Y, w=w, h=h, lit=float(r.f(.55, 1.0)) if lit else 0.0, room=r.i(0, 15), warm=r.f(), kind=kind or "room"))
    if grille:
        m = max(4, round(w / .13))
        for i in range(m + 1): g.bar((x0 + w * i / m, y0, z + .075), (x0 + w * i / m, y1, z + .075), .007, tint=IRON)
        for q in (.22, .78): g.bar((x0, y0 + h * q, z + .078), (x1, y0 + h * q, z + .078), .008, tint=IRON)
    if shade:
        o, t = r.f(.42, .62), .07; a, b = x0 - .16, x1 + .16; yy = y1 + .13; k = .05
        g.quad((a, yy - k, o + z), (b, yy - k, o + z), (b, yy + t - k, o + z), (a, yy + t - k, o + z), "concrete", (1.1, 1.1, 1.1))
        g.quad((a, yy + t - k, o + z), (b, yy + t - k, o + z), (b, yy + t, z), (a, yy + t, z), "concrete", (.8, .8, .8))
        g.quad((a, yy, z), (b, yy, z), (b, yy - k, o + z), (a, yy - k, o + z), "concrete", (1.1, 1.1, 1.1))
        g.quad((a, yy, z), (a, yy - k, o + z), (a, yy + t - k, o + z), (a, yy + t, z), "concrete"); g.quad((b, yy - k, o + z), (b, yy, z), (b, yy + t, z), (b, yy + t - k, o + z), "concrete")


def cooler(g, r, x, y, z=0.0):
    """an air conditioner on its brackets"""
    w, h, d = .82, .56, .30; t = (.75, .75, .72)
    g.box(x - w / 2, x + w / 2, y, y + h, z + .10, z + .10 + d, "metal", t, "xXyY")
    g.quad((x - w / 2, y, z + .1 + d), (x + w / 2, y, z + .1 + d), (x + w / 2, y + h, z + .1 + d), (x - w / 2, y + h, z + .1 + d), "fan", (.8, .8, .77), uv=np.array([[0, 0], [1.42, 0], [1.42, .98], [0, .98]]) * 2.56)
    for q in (-.3, .3): g.bar((x + q, y - .02, z), (x + q, y - .02, z + .42), .015, tint=IRON)
    g.pipe([(x + w / 2 - .05, y + .1, z + .12), (x + w / 2 + .10, y + .05, z + .05), (x + w / 2 + .10, y - 1.3, z + .04)], .018, tint=(.6, .6, .55), sides=4)


def clothes(g, r, x0, x1, y, z):
    """today's washing"""
    g.wires.append(dict(p=np.array([(x0, y, z), ((x0 + x1) / 2, y - .05, z), (x1, y, z)], float), r=.004))
    x = x0 + r.f(.05, .2)
    while x < x1 - .3:
        w, h = r.f(.28, .62), r.f(.45, .95); c = r.of(CLOTH); n = 4; dz = r.f(.02, .06); ph = r.f(0, 6)
        if x + w > x1: break
        t = np.linspace(0, 1, n + 1); P, N, U, F = [], [], [], []
        for j, v in enumerate((0, 1)):
            for i, u in enumerate(t):
                P.append((x + w * u, y - .02 - h * v + (.03 * np.sin(u * 7 + ph) if v else 0), z + dz * np.sin(u * 9 + ph) * (v * .8 + .2))); N.append((-.5 * np.cos(u * 9 + ph), .1, 1)); U.append((x + w * u, -h * v))
        for i in range(n): F += [[i, i + n + 1, i + n + 2], [i, i + n + 2, i + 1]]
        g.add(P, unit(np.array(N)), U, F, "cloth", c, True); g.add(np.array(P) - unit(np.array(N)) * .0015, -unit(np.array(N)), U, np.array(F)[:, ::-1], "cloth", np.array(c) * .7, True)
        x += w + r.f(.04, .22)


def pot(g, r, x, y, z, s=1.0):
    """a plant that somebody waters every morning"""
    c = r.of([hexc("#a4532f"), hexc("#8b3f26"), hexc("#d8d0c0"), hexc("#2f6f8f")])
    g.mesh(S.lathe([(.075 * s, 0), (.115 * s, .19 * s), (.13 * s, .19 * s), (.13 * s, .23 * s), (.10 * s, .23 * s), (.09 * s, .20 * s)], "plaster", seg=8), c, True, move(x, y, z))
    n = r.i(7, 11); col = r.of([(.05, .16, .035), (.035, .12, .04), (.08, .19, .03)])
    for i in range(n):
        a, b, L = r.f(0, 6.28), r.f(.25, .95), r.f(.18, .42) * s; d = np.array([np.cos(a) * np.sin(b), np.cos(b), np.sin(a) * np.sin(b)]); o = np.array([x, y + .21 * s, z])
        q = unit(np.cross(d, [0, 1, .01])) * .045 * s; m = o + d * L * .6; e = o + d * L + np.array([0, -.05 * s, 0])
        nn = unit(np.cross(q, d)); nn = nn if nn[1] > 0 else -nn
        for sg in (1, -1): g.add(np.array([o, m + q, e, m - q]) + nn * sg * .0007, nn * sg, [[0, 0], [.1, .2], [.05, .4], [0, .2]], [[0, 1, 2], [0, 2, 3]] if (np.cross(m + q - o, e - o) @ (nn * sg)) > 0 else [[0, 2, 1], [0, 3, 2]], "cloth", np.array(col) * r.f(.8, 1.5), True)


def balcony(g, r, x0, x1, y, depth=1.05, wall=(.7, .6, .5), trim=(.6, .55, .45), rail=None, washing=None, plants=None, lit=None):
    """a slab with a railing, a door and a window behind it"""
    rail = rail or r.of(["bars", "bars", "wall", "wave"])
    g.box(x0, x1, y - .14, y, 0, depth, "concrete", (1, 1, 1), "xXyYZ")
    hr = .95
    if rail == "wall":
        t = .09
        g.box(x0, x1, y, y + hr, depth - t, depth, "plaster", wall, "xXZzY"); g.box(x0, x0 + t, y, y + hr, 0, depth - t, "plaster", wall, "xXY"); g.box(x1 - t, x1, y, y + hr, 0, depth - t, "plaster", wall, "xXY")
        n = max(2, round((x1 - x0) / .8))
        for i in range(n):           # openings in the parapet
            c = x0 + (x1 - x0) * (i + .5) / n; g.box(c - .24, c + .24, y + .25, y + .70, depth, depth + .012, "dark", (.03, .03, .03), "Z");
            for q in (-.16, 0, .16): g.box(c + q - .03, c + q + .03, y + .25, y + .70, depth, depth + .03, "plaster", trim, "xXZ", True)
        g.box(x0 - .03, x1 + .03, y + hr, y + hr + .06, depth - .13, depth + .04, "concrete", (1.1, 1.1, 1.1), "xXyYZz")
    else:
        c = IRON if r.p(.5) else r.of([hexc("#2d6e6a"), hexc("#7b2d26"), hexc("#d8d3c4")]); n = max(4, round((x1 - x0) / .12)); k = max(3, round(depth / .13))
        for i in range(n + 1):
            x = x0 + .02 + (x1 - x0 - .04) * i / n
            if rail == "wave" and i < n and i % 2 == 0: g.pipe([(x + (x1 - x0) / n * (.5 + .55 * np.sin(q * 6.283)), y + .06 + .86 * q, depth - .03) for q in np.linspace(0, 1, 7)], .008, tint=c, sides=3)
            else: g.bar((x, y, depth - .03), (x, y + hr, depth - .03), .008, tint=c)
        for i in range(k):
            for x in (x0 + .02, x1 - .02): g.bar((x, y, depth * i / k), (x, y + hr, depth * i / k), .008, tint=c)
        for a, b in (((x0, y + hr, depth - .03), (x1, y + hr, depth - .03)), ((x0 + .02, y + hr, 0), (x0 + .02, y + hr, depth - .03)), ((x1 - .02, y + hr, 0), (x1 - .02, y + hr, depth - .03)), ((x0, y + .09, depth - .03), (x1, y + .09, depth - .03))): g.bar(a, b, .020, tint=c, sides=4)
    w = x1 - x0; dx = x0 + min(.75, w * .28)
    # the door, and a window beside it
    lit = r.p(.6) if lit is None else lit
    g.box(dx - .47, dx + .47, y, y + 2.12, 0, .05, "wood", trim, "xXYZ"); room, warm = r.i(0, 15), r.f(); L = r.f(.6, 1) if lit else 0.0
    g.windows.append(dict(at=np.array([dx, y + 1.05, .058]), right=X, up=Y, w=.78, h=1.95, lit=L, room=room, warm=warm, kind="door"))
    if w > 2.2: window(g, r, x0 + w * .70, y + .85, min(1.15, w * .36), 1.15, 0, lit, trim, True, False); g.windows[-1].update(room=room, warm=warm, lit=L)
    if r.p(.55): g.bulbs.append(dict(at=np.array([dx + .62, y + 2.2, .16]), col=(1, .72, .38), size=.045, power=.6))
    if washing if washing is not None else r.p(.5): clothes(g, r, x0 + .08, x1 - .08, y + 1.75, depth * .72)
    for _ in range(plants if plants is not None else r.i(0, 3)): pot(g, r, r.f(x0 + .2, x1 - .2), y + (hr + .06 if rail == "wall" and r.p(.5) else 0), depth - (.08 if rail == "wall" else .22), r.f(.8, 1.15))
    if r.p(.25):           # a saree over the rail
        c = r.of(CLOTH); a = r.f(x0 + .3, max(x0 + .35, x1 - 1.0)); b = min(a + r.f(.6, 1.1), x1 - .1); h = r.f(.6, 1.0)
        g.quad((a, y + hr + .07 - h, depth + .035), (b, y + hr + .07 - h * .92, depth + .035), (b, y + hr + .07, depth + .03), (a, y + hr + .07, depth + .03), "cloth", c, True)


def tank(g, r, x, y, z, s=1.0):
    """a black water tank"""
    p = [(.50, 0)]; h = 0
    for k in range(5): p += [(.52, h + .03), (.52, h + .17), (.495, h + .20)]; h += .20
    p += [(.50, h + .03), (.34, h + .20), (.20, h + .24), (.20, h + .30), (0, h + .31)]
    for a in (0, 1.57, 3.14, 4.71): g.box(x + np.cos(a) * .3 * s - .06, x + np.cos(a) * .3 * s + .06, y, y + .25, z + np.sin(a) * .3 * s - .06, z + np.sin(a) * .3 * s + .06, "brick", (1, 1, 1), "xXzZ", True)
    g.mesh(S.lathe(np.array(p) * s, "metal", seg=12), (.022, .022, .025), False, move(x, y + .25, z))


def dish(g, r, x, y, z):
    a = turn(-60, "x"); T = move(x, y + .55, z) @ turn(r.f(-40, 40)) @ a
    m = S.lathe([(0, 0), (.16, .02), (.28, .07), (.34, .12)], "metal", seg=12); g.mesh(m, (.5, .5, .5), True, T)
    m2 = S.lathe([(.34, .12), (.28, .062), (.16, .012), (0, -.008)], "metal", seg=12); g.mesh(m2, (.3, .3, .3), True, T); g.bar((x, y, z), (x, y + .55, z), .018)


def awning(g, r, x0, x1, y, out=1.25, drop=.38, kind=None):
    kind = kind or r.of(["cloth", "tin", "tin", "tarp"])
    if kind == "tin":
        g.quad((x0, y - drop, out), (x1, y - drop, out), (x1, y, .02), (x0, y, .02), "tin", (.8, .8, .8)); g.quad((x0, y - .015, .02), (x1, y - .015, .02), (x1, y - drop - .015, out), (x0, y - drop - .015, out), "tin", (.45, .45, .45))
    else:
        c1, c2 = (r.of(CLOTH), hexc("#f1ead9")) if kind == "cloth" else (hexc("#1d5fa8"), hexc("#1d5fa8")); n = max(4, round((x1 - x0) / .34))
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; c = c1 if i % 2 == 0 else c2
            g.quad((a, y - drop, out), (b, y - drop, out), (b, y, .02), (a, y, .02), "cloth", c); g.quad((a, y - .01, .02), (b, y - .01, .02), (b, y - drop - .01, out), (a, y - drop - .01, out), "cloth", np.array(c) * .8)
            g.quad((a, y - drop - .17, out + .005), (b, y - drop - .17, out + .005), (b, y - drop, out), (a, y - drop, out), "cloth", np.array(c) * .95)
    for x in (x0 + .06, x1 - .06): g.bar((x, y - drop - .03, out - .06), (x, y - .75, .02), .014)


def goods(g, r, x0, x1, kind):
    """what stands in front of the shop"""
    if kind == "flowers":
        for i in range(max(3, round((x1 - x0) / .42))):
            x = x0 + .25 + i * .42; c = r.of([hexc("#ff9f1a"), hexc("#ffd21c"), hexc("#d81e3a"), hexc("#ff5d8f"), hexc("#fff4ea")])
            g.mesh(S.lathe([(.12, 0), (.18, .28), (.19, .30), (.17, .30)], "wood", seg=9), (.5, .33, .2), True, move(x, .16, .45))
            for k in range(9): a = k * 2.4; q = .13 * np.sqrt(k / 9); g.mesh(S.ball(.062, "cloth", seg=7, rings=4), np.array(c) * r.f(.7, 1.2), True, move(x + np.cos(a) * q, .48 + .05 * (1 - k / 9), .45 + np.sin(a) * q))
        for i in range(max(4, round((x1 - x0) / .30))):      # garlands
            x = x0 + .15 + i * .30; c = r.of([hexc("#ff9f1a"), hexc("#ffc21c"), hexc("#e23b1a"), hexc("#fff0d0")]); L = r.f(.6, 1.15)
            for k in range(int(L / .085)): g.mesh(S.ball(.047, "cloth", seg=6, rings=3), np.array(c) * (.8 + .4 * ((k * 7 + i) % 3) / 2), True, move(x + .01 * np.sin(k), 2.45 - k * .085, .16))
    elif kind == "crates":
        for i in range(r.i(2, 4)):
            x = r.f(x0 + .3, x1 - .3); h = r.f(.26, .34); g.box(x - .27, x + .27, .15, .15 + h, .25, .62, "wood", r.of([(.7, .45, .25), (.5, .08, .06), (.06, .16, .4), (.75, .5, .08)]), "xXYZ")
            for k in range(8): g.mesh(S.ball(.055, "cloth", seg=6, rings=4), r.of([(.75, .22, .02), (.60, .03, .03), (.55, .42, .03)]), True, move(x - .19 + (k % 4) * .125, .15 + h + .02, .34 + (k // 4) * .16))
    elif kind == "chairs":
        for i in range(2): chair(g, r, x0 + .5 + i * .75, .15, .55, r.f(-20, 20), r.of([(.55, .03, .03), (.03, .12, .45), (.7, .7, .66)]))


def chair(g, r, x, y, z, rot, c):
    q = Geo(); w = .23
    q.box(-w, w, .40, .43, -w, w, "metal", c, "xXyYzZ"); q.box(-w, w, .52, .86, -w - .03, -w, "metal", c, "xXYzZy")
    for a in (-1, 1):
        for b in (-1, 1): q.bar((a * w * .85, .4, b * w * .85), (a * w * 1.05, 0, b * w * 1.05), .018, "metal", c, 4)
        q.bar((a * w, .43, -w), (a * w, .62, w * .5), .016, "metal", c, 4)
    g.join(q, move(x, y, z) @ turn(rot))


def shop(g, r, x0, x1, h=2.55, depth=2.4, kind=0, wall=(.7, .6, .5), step=.15):
    """an open shop: a real little room with shelves, a shutter rolled up under the ceiling"""
    y0 = step
    g.shops.append(dict(at=np.array([(x0 + x1) / 2, y0, 0.]), right=X, up=Y, w=x1 - x0, h=h - y0, depth=depth, kind=kind))
    g.box(x0 - .02, x0 + .05, y0, h, -.06, .06, "metal", (.25, .25, .27), "xXZ", True); g.box(x1 - .05, x1 + .02, y0, h, -.06, .06, "metal", (.25, .25, .27), "xXZ", True)
    g.box(x0, x1, h, h + .30, .0, .22, "metal", (.42, .44, .47), "xXyYZ")
    t = r.of([(.92, 1, .97), (.92, 1, .97), (1, .84, .60)])
    g.tubes.append(dict(a=np.array([x0 + (x1 - x0) * .22, h - .10, -depth * .45]), b=np.array([x0 + (x1 - x0) * .78, h - .10, -depth * .45]), col=t, power=1.0, r=.020))


def sign(g, id, x, y, z=.16, table=None, k=1.0, rot=None, **q):
    """a board on the wall; x, y is its middle"""
    s = table[id]; w, h = s["w"] * k, s["h"] * k; box = s["kind"] in ("box", "led", "paint") and id != "nopark"
    d = .16 if s["kind"] in ("box", "led") else .045
    if box: g.box(x - w / 2 - .02, x + w / 2 + .02, y - h / 2 - .02, y + h / 2 + .02, z - d, z - .004, "metal", (.10, .10, .11), "xXyY")
    g.signs.append(dict(id=id, at=np.array([x, y, z]), right=X, up=Y, w=w, h=h, kind=s["kind"], **q))
    if s["kind"] == "paint" and id not in ("nopark", "gali", "lawyer"):      # its own lamp on two arms
        for a in (x - w * .3, x + w * .3): g.pipe([(a, y + h / 2, z), (a, y + h / 2 + .16, z + .16), (a, y + h / 2 + .13, z + .42)], .010, sides=4)
        g.tubes.append(dict(a=np.array([x - w * .36, y + h / 2 + .10, z + .44]), b=np.array([x + w * .36, y + h / 2 + .10, z + .44]), col=(1, .86, .62), power=.55, r=.016, hood=True))
        g.box(x - w * .38, x + w * .38, y + h / 2 + .115, y + h / 2 + .14, z + .38, z + .50, "metal", (.05, .06, .06), "xXYZz")


def blade(g, id, x, y, table, out=.18, k=1.0):
    """a board that sticks out from the wall, to be read from along the street, on both sides"""
    s = table[id]; w, h = s["w"] * k, s["h"] * k; c = np.array([x, y, out + w / 2])
    if s["kind"] in ("box", "paint"):
        g.box(x - .09, x + .09, y - h / 2 - .03, y + h / 2 + .03, out - .03, out + w + .03, "metal", (.10, .10, .11), "yYZz")
    else: g.box(x - .05, x + .05, y - h / 2 + .02, y + h / 2 - .02, out + .02, out + w - .02, "metal", (.016, .016, .020), "xXyYZz")
    for q in (-.36, .36): g.bar((x, y + h * q, 0), (x, y + h * q, out + w * .9), .016)
    for sx in (-1, 1):
        # seen from the right side of the wall (looking to -x) the board runs outwards to the left
        g.signs.append(dict(id=id, at=c + np.array([sx * .10, 0, 0]), right=Z * -sx, up=Y, w=w, h=h, kind=s["kind"]))


def house(r, w, floors, table, style="flat", wall=None, trim=None, front=None, boards=(), blades=(), fh=3.05, gh=3.85, back=9.0, awn=None, good=None, posters=0, shopkind=0):
    """one house. front: 'shop', 'two' (two shops), 'gate', 'wall'"""
    g = Geo(); wall = wall or r.of(WALLS); trim = trim or r.of(TRIM); H = gh + floors * fh; off = (r.f(0, 2.5), r.f(0, 2.5))
    front = front or "shop"
    # the ground floor
    pier = .42
    if front in ("shop", "two"):
        n = 2 if front == "two" else 1; sw = (w - pier * (n + 1)) / n
        for i in range(n + 1): a = i * (sw + pier); g.box(a, a + pier, 0, gh, -.3, 0, "plaster", wall, "xXZ", off=off)
        g.box(0, w, 2.85, gh, -.3, 0, "plaster", wall, "yZ", off=off)
        for i in range(n):
            a = pier + i * (sw + pier); k = shopkind[i] if isinstance(shopkind, (list, tuple)) else shopkind + i
            shop(g, r, a, a + sw, kind=k, wall=wall)
            q = awn[i] if isinstance(awn, (list, tuple)) else awn
            if q: awning(g, r, a - .15, a + sw + .15, 2.98, kind=None if q is True else q)
            q = good[i] if isinstance(good, (list, tuple)) else good
            if q: goods(g, r, a + .1, a + sw - .1, q)
        g.box(0, w, 0, .15, -.3, .45, "concrete", (1, 1, 1), "xXYZ")
    else:
        g.box(0, w, 0, gh, -.3, 0, "plaster", wall, "Z", off=off)
        if front == "gate":
            c = r.of([hexc("#1f5c56"), hexc("#7a2c22"), hexc("#28456e")]); g.box(w * .5 - 1.0, w * .5 + 1.0, .15, 2.6, 0, .06, "wood", c, "xXYZ")
            for q in np.linspace(-.8, .8, 5): g.box(w * .5 + q - .13, w * .5 + q + .13, .45, 1.2, .06, .085, "wood", np.array(c) * 1.25, "xXyYZ"); g.box(w * .5 + q - .13, w * .5 + q + .13, 1.4, 2.35, .06, .085, "wood", np.array(c) * 1.25, "xXyYZ")
            for q in (-1.12, 1.0): g.box(w * .5 + q, w * .5 + q + .12, 0, 2.75, 0, .11, "concrete", (1, 1, 1), "xXZ")
            g.box(w * .5 - 1.25, w * .5 + 1.25, 2.75, 2.92, 0, .22, "concrete", (1, 1, 1), "xXyYZ"); g.bulbs.append(dict(at=np.array([w * .5, 3.12, .2]), col=(1, .70, .36), size=.07, power=1.4))
        elif w > 3: window(g, r, w * .5, 1.2, 1.2, 1.3, trim=trim)
        g.box(0, w, 0, .15, -.3, .30, "concrete", (1, 1, 1), "xXYZ")
    # floors above
    g.box(0, w, gh, H, -.3, 0, "plaster", wall, "Z", off=off)
    g.box(0, w, 0, H + .9, -back, -.02, "plaster", np.array(wall) * .8, "xX", off=off)
    if style != "tiled":
        g.box(0, w, H - .02, H, -back, 0, "concrete", (.8, .8, .8), "Y")
        g.box(0, w, H, H + .88, -.12, .03, "plaster", wall, "xXZzY", off=off); g.box(0, w, H, H + .88, -back, -back + .12, "plaster", wall, "ZY", off=off)
        g.box(-.02, w + .02, H + .88, H + .94, -.16, .08, "concrete", (1.1, 1.1, 1.1), "xXyYZz")
    for f in range(floors):
        y = gh + f * fh
        if style != "old": g.box(-.01, w + .01, y - .10, y + .06, 0, .07, "concrete", (1.05, 1.05, 1.05), "xXyYZ")
        if style == "old": jharokha(g, r, w, y, fh, wall, trim); continue
        n = max(1, round(w / 2.9)); b = w / n; kinds = [r.of(["win", "win", "bal", "wide"]) for _ in range(n)]
        i = 0
        while i < n:
            x = b * (i + .5); k = kinds[i]
            if k == "bal" and i + 1 < n and r.p(.5): balcony(g, r, b * i + .12, b * (i + 2) - .12, y + .04, r.f(.9, 1.2), wall, trim); i += 2; continue
            if k == "bal": balcony(g, r, b * i + .15, b * (i + 1) - .15, y + .04, r.f(.85, 1.1), wall, trim)
            elif k == "wide": window(g, r, x, y + .92, min(1.9, b * .72), 1.35, trim=trim)
            else:
                window(g, r, x + r.f(-.15, .15), y + .92, r.f(.95, 1.2), r.f(1.2, 1.4), trim=trim)
                if r.p(.4): cooler(g, r, x + b * .5 - .5 if b > 2.4 else x, y + (.25 if b > 2.4 else .02) + r.f(0, .2))
            i += 1
    if style == "tiled":
        t = np.tan(np.radians(27)); e = .75
        g.quad((-.2, H - e * t + .2, e), (w + .2, H - e * t + .2, e), (w + .2, H + 3.4 * t + .2, -3.4), (-.2, H + 3.4 * t + .2, -3.4), "tile"); g.quad((-.2, H + .14, -.0), (w + .2, H + .14, 0), (w + .2, H - e * t + .13, e), (-.2, H - e * t + .13, e), "wood", (.4, .3, .22))
        g.quad((w + .2, H - e * t + .2, -6.8 - e), (-.2, H - e * t + .2, -6.8 - e), (-.2, H + 3.4 * t + .2, -3.4), (w + .2, H + 3.4 * t + .2, -3.4), "tile"); g.box(-.2, w + .2, H - e * t + .10, H - e * t + .20, e - .01, e + .02, "wood", (.4, .3, .22), "xXyYZ")
        for x in (0, w): g.add([(x, H, 0), (x, H, -6.8), (x, H + 3.4 * t + .1, -3.4)], (np.sign(x - .1), 0, 0), [[0, 0], [6.8, 0], [3.4, 2]], [[0, 1, 2]] if x == 0 else [[0, 2, 1]], "plaster", wall)
    # pipes and meters
    for x in ((.16, w - .16) if r.p(.4) else (.16,)): g.pipe([(x, .2, .07), (x, H - .1, .07)], .048, tint=r.of([(.35, .33, .30), (.10, .10, .11), (.16, .22, .20)]))
    if r.p(.6): g.box(w - .85, w - .45, 1.35, 1.95, 0, .14, "metal", (.3, .32, .32), "xXyYZ")
    # the roof
    if style != "tiled":
        for _ in range(r.i(1, 2)): tank(g, r, r.f(.8, w - .8), H, r.f(-4.5, -1.6), r.f(.85, 1.15))
        for _ in range(r.i(0, 2)): dish(g, r, r.f(.5, w - .5), H + .9, -.05)
        if r.p(.5): a = r.f(.2, .4) * w; g.box(a, a + 2.2, H, H + 2.3, -back + .1, -back + 2.6, "plaster", wall, "xXYZ")
        if r.p(.5): clothes(g, r, .3, w - .3, H + 1.9, -1.5)
    for id, x, y, *k in boards: sign(g, id, x, y, .30 if front in ("shop", "two") and y < gh + .1 else .14, table, *(k or [1.0]))
    for id, x, y, *k in blades: blade(g, id, x, y, table, .18, *(k or [1.0]))
    for i in range(posters): g.posters.append(dict(at=np.array([r.f(.5, w - .5), r.f(1.35, 1.7), .012]), right=X, up=Y, w=.62, h=.88, tilt=r.f(-.05, .05)))
    g.H = H; g.w = w
    return g


def jharokha(g, r, w, y, fh, wall, trim):
    """an old wooden gallery with carved posts and arches between them"""
    d = .95; c = np.array(trim); n = max(2, round((w - .5) / 1.15)); a, b = .25, w - .25; s = (b - a) / n; lit = r.p(.75)
    g.box(a, b, y - .10, y + .06, 0, d, "wood", c, "xXyYZ"); g.box(a, b, y + fh - .55, y + fh - .38, 0, d + .10, "wood", c, "xXyYZ")
    for i in range(int((b - a) / .55) + 1): x = a + .1 + i * .55; g.box(x - .05, x + .05, y - .24, y - .10, 0, .26, "wood", c * .9, "xXyZ")
    for i in range(n + 1):
        x = a + s * i; g.box(x - .055, x + .055, y + .06, y + fh - .55, d - .13, d - .02, "wood", c, "xXzZ")
        for q in (.28, .98, 1.9): g.box(x - .08, x + .08, y + q, y + q + .07, d - .155, d + .005, "wood", c * 1.1, "xXyYZ", True)
    for i in range(n):
        x0, x1 = a + s * i + .055, a + s * (i + 1) - .055; m = (x0 + x1) / 2; top = y + fh - .55; R0 = (x1 - x0) / 2
        t = np.linspace(0, np.pi, 11); arc = [(m + R0 * np.cos(q), top - .40 + .34 * np.sin(q) + .05 * np.abs(np.sin(2.5 * q))) for q in t]
        for p, q in zip(arc[:-1], arc[1:]): g.quad((q[0], q[1], d - .06), (p[0], p[1], d - .06), (p[0], top, d - .06), (q[0], top, d - .06), "wood", c * .95)
        g.box(x0, x1, y + .06, y + .86, d - .10, d - .06, "wood", c * .8, "zZ")
        for q in range(3): u = x0 + (x1 - x0) * (q + .5) / 3; g.box(u - .10, u + .10, y + .18, y + .74, d - .06, d - .035, "wood", c * 1.12, "xXyYZ", True)
        g.box(x0 - .03, x1 + .03, y + .86, y + .92, d - .14, d - .01, "wood", c * 1.1, "yYZz")
    k = max(1, round((b - a) / 1.7)); room, warm, L = r.i(0, 15), r.f(), r.f(.7, 1) if lit else 0.
    for i in range(k): x = a + (b - a) * (i + .5) / k; g.windows.append(dict(at=np.array([x, y + 1.15, .012]), right=X, up=Y, w=.95, h=1.95, lit=L, room=room, warm=warm, kind="door")); g.box(x - .55, x + .55, y + .06, y + 2.2, 0, .008, "wood", c * .8, "Z")
    if r.p(.7): g.bulbs.append(dict(at=np.array([(a + b) / 2, y + fh - .72, d * .5]), col=(1, .68, .34), size=.05, power=.9))
    for _ in range(r.i(0, 2)): pot(g, r, r.f(a + .2, b - .2), y + .92, d - .075, .75)

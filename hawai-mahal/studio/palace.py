"""Hawai Mahal: a very small palace for two. Metres, y up, the front looks to +z, the ground is y = 0.
Two bags: `hard` is stone, wood and brass (its light goes into a picture), `soft` is flowers, leaves and rope (light per corner)."""
import numpy as np
from shapely.geometry import Polygon, box, Point
from shapely.ops import unary_union
from shapes import *

R = np.random.default_rng(22000)
TAU = 2 * np.pi

# what nobody ever sees from close by (the back, the sides, the little towers) gets simpler edges
ROUGH = [False]
_slab, _lathe, _cusped, _tube = slab, lathe, cusped, tube


def slab(*a, **k):
    if ROUGH[0]: k["bevel"] = 0.0
    return _slab(*a, **k)


def lathe(profile, mat, seg=20, **k): return _lathe(profile, mat, seg=max(6, int(seg * .62)) if ROUGH[0] and not k.get("lobes") else seg, **k)
def cusped(a, spring, apex, foils=4, seg=6, **k): return _cusped(a, spring, apex, foils=foils, seg=min(seg, 3) if ROUGH[0] else seg, **k)
def tube(path, r, mat, seg=8, **k): return _tube(path, r, mat, seg=max(4, seg - 3) if ROUGH[0] else seg, **k)


def opening(a, spring, apex, floor=0.0, **k): return Polygon(np.concatenate([[(a, floor)], cusped(a, spring, apex, **k), [(-a, floor)]]))


class rough:
    """with rough(): everything in here is far away"""
    def __enter__(s): s.was = ROUGH[0]; ROUGH[0] = True
    def __exit__(s, *a): ROUGH[0] = s.was


def ngon(profile, n, mat, start=None, cover=None, sharp=30, uv=1.0):
    """a profile (radius to the flat side, height), led around n flat sides. cover: which sides"""
    p = np.asarray(profile, float); d = np.diff(p, axis=0); L = np.linalg.norm(d, axis=1); k = L > 1e-7; p = np.r_[p[:1], p[1:][k]]; d = np.diff(p, axis=0); L = np.linalg.norm(d, axis=1); nn = np.stack([d[:, 1], -d[:, 0]], 1) / L[:, None]; run = np.r_[0, np.cumsum(L)]
    out = Mesh(); t = np.tan(np.pi / n)
    for s in (range(n) if cover is None else cover):
        a = (0 if start is None else start) + s * TAU / n; f = np.array([np.sin(a), 0, np.cos(a)]); r = np.array([np.cos(a), 0, -np.sin(a)])
        for i in range(len(d)):
            na = nn[i] if i == 0 or nn[i] @ nn[i - 1] < np.cos(np.radians(sharp)) else unit(nn[i] + nn[i - 1]); nb = nn[i] if i == len(d) - 1 or nn[i] @ nn[i + 1] < np.cos(np.radians(sharp)) else unit(nn[i] + nn[i + 1])
            P, N, U = [], [], []
            for q, m, v in ((p[i], na, run[i]), (p[i + 1], nb, run[i + 1])):
                for e in (-1, 1): P.append(f * q[0] + r * q[0] * t * e + [0, q[1], 0]); N.append(f * m[0] + [0, m[1], 0]); U.append([q[0] * t * e * uv, v * uv])
            out.add(P, N, U, [[0, 1, 3], [0, 3, 2]], mat)
    return fix(out).one()


def rounded(w, h, r=.05, x=0, y=0): return box(x - w / 2 + r, y + r, x + w / 2 - r, y + h - r).buffer(r, quad_segs=4)


def rim(g, w, outside=True): return g.buffer(w, join_style="mitre", mitre_limit=3).difference(g) if outside else g.difference(g.buffer(-w, join_style="mitre", mitre_limit=3))


def at(m, x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1): return Mesh().join(m, move(x, y, z) @ turn(ry) @ turn(rx, "x") @ turn(rz, "z") @ scale(s))


def spin(m, times, offset=0):
    o = Mesh()
    for i in range(times): o.join(m, turn(offset + 360 * i / times))
    return o


# ── small things that come back everywhere ──────────────────────

def finial(h=.6, mat="brass"):
    """the brass vase on top of every dome"""
    p = [(.0, 0), (.13, .0), (.15, .03), (.10, .07), (.06, .10), (.12, .15), (.20, .23), (.205, .30), (.15, .37), (.07, .42), (.045, .45), (.085, .50), (.11, .55), (.085, .60), (.04, .64), (.03, .68), (.055, .72), (.055, .75), (.025, .80), (.012, .90), (.0, 1.0)]
    return lathe(np.array(p) * h, mat, seg=14, sharp=60)


def petals(r, n, h, mat, flare=.35, y=0, down=False, w=1.0, seg=5):
    """a ring of lotus leaves"""
    o = Mesh(); v = np.linspace(0, 1, seg); half = np.sin(np.pi * np.clip(v * .82 + .18, 0, 1)) ** .7 * np.pi * r / n * w
    for i in range(n):
        a = TAU * i / n; f = np.array([np.sin(a), 0, np.cos(a)]); s = np.array([np.cos(a), 0, -np.sin(a)]); up = -1 if down else 1
        c = [f * (r + flare * h * (t ** 1.6)) + np.array([0, y + up * h * t * (1 - .12 * t), 0]) for t in v]
        P = np.array([[q - s * k, q + f * k * .42, q + s * k] for q, k in zip(c, half)]); g = np.arange((seg - 1) * 3).reshape(seg - 1, 3)[:, :2].ravel(); F = np.concatenate([np.stack([g, g + 1, g + 4], 1), np.stack([g, g + 4, g + 3], 1)])
        T = np.gradient(P, axis=0); S = np.gradient(P, axis=1); N = unit(np.cross(S, T)); N = np.where((N * f).sum(-1, keepdims=True) < 0, -N, N)
        o.add(P.reshape(-1, 3), N.reshape(-1, 3), P.reshape(-1, 3)[:, :2], F, mat)
    return fix(o).one()


def dome(r, mat="dome", lobes=16, lotus=True, tip=.62, seg=48, squash=1.0):
    """an onion, a little wider than its drum, with a lotus and a brass vase on top"""
    p = bezier([(r * .94, 0), (r * 1.17, r * .42), (r * 1.02, r * .98), (r * .10, r * 1.30)], 15); p[:, 1] *= squash; o = lathe(p, mat, seg=seg, sharp=70, lobes=lobes, depth=.035)
    o.join(lathe([(r * .94, -.05 * r), (r * 1.03, -.03 * r), (r * 1.03, .02 * r), (r * .94, .045 * r)], "trim", seg=seg // 2 * 2))
    if lotus: o.join(petals(r * .16, 10, r * .30, "trim", flare=.95, y=r * 1.33 * squash, down=True)); o.join(lathe([(r * .17, r * 1.24 * squash), (r * .13, r * 1.34 * squash), (0, r * 1.38 * squash)], "trim", seg=14, sharp=70))
    return o.join(finial(tip * r + .12), move(0, r * 1.32 * squash, 0)).one()


def column(h, r=.06, mat="trim", seg=12, shaft="wall"):
    k = r; base = [(k * 1.75, 0), (k * 1.75, k * .5), (k * 1.5, k * .8), (k * 1.6, k * 1.1), (k * 1.15, k * 1.7), (k * 1.0, k * 2.2)]
    top = [(k * .84, h - k * 3.4), (k * 1.0, h - k * 3.1), (k * .92, h - k * 2.8), (k * 1.25, h - k * 1.9), (k * 1.7, h - k * 1.1), (k * 1.85, h - k * .7), (k * 1.85, h)]
    return lathe(base, mat, seg=seg).join(lathe([(k * 1.0, k * 2.2), (k * 1.04, h * .3), (k * .84, h - k * 3.4)], shaft, seg=16, sharp=70, lobes=8, depth=.16)).join(lathe(top, mat, seg=seg)).one()


def jali(w, h, mat="trim", cell=.16, bar=.022, th=.03, edge=.05):
    """a stone screen: stars in a net"""
    nx, ny = max(1, round((w - edge) / cell)), max(1, round((h - edge) / cell)); cx, cy = (w - edge) / nx, (h - edge) / ny; holes = []
    for i in range(nx):
        for j in range(ny):
            x, y = -w / 2 + edge / 2 + cx * (i + .5), edge / 2 + cy * (j + .5); a, b = cx / 2 - bar / 2, cy / 2 - bar / 2; q = .52
            holes.append(Polygon([(x - a, y - b * q * .4), (x - a * q, y - b * q), (x - a * q * .4, y - b), (x + a * q * .4, y - b), (x + a * q, y - b * q), (x + a, y - b * q * .4), (x + a, y + b * q * .4), (x + a * q, y + b * q), (x + a * q * .4, y + b), (x - a * q * .4, y + b), (x - a * q, y + b * q), (x - a, y + b * q * .4)]))
    return slab(box(-w / 2, 0, w / 2, h).difference(unary_union(holes)), -th / 2, th / 2, mat, back=True)


def merlon(w, h, mat, th=.07):
    """the leaves that stand on the edge of the roof"""
    c = np.array([(w * .5, 0), (w * .5, h * .34), (w * .40, h * .52), (w * .30, h * .66), (w * .10, h * .80), (0, h)]); g = Polygon(np.r_[c, c[-2::-1] * [-1, 1]]); return slab(g, -th / 2, th / 2, mat, back=True, bevel=.006).join(slab(g.buffer(-.028), th / 2, th / 2 + .006, "trim")).one()


GLASS = ["red", "yellow", "green", "blue", "pink"]


def window(a, spring, apex, floor=0., deep=.16, th=.2, frame=.075, glass=True, foils=3, bars=2, lit="g"):
    """what sits inside an opening: white frame, coloured fan of glass above, two panes below. Looks to +z, wall face at z = 0"""
    g = opening(a, spring, apex, floor, foils=foils, seg=5); o = Mesh()
    if frame > .01: o.join(slab(rim(g, frame), -.01, .030, "trim", bevel=.007)); o.join(slab(rim(g.buffer(frame), .022), -.01, .016, "trim"))
    if not glass: return o
    fr = rim(g.buffer(.01), .05, False); o.join(slab(fr, -deep - .03, -deep + .02, "wood", bevel=.005)); o.join(slab(box(-a, spring - .02, a, spring + .025).intersection(g), -deep - .03, -deep + .02, "wood"))
    for i in range(1, bars): x = -a + 2 * a * i / bars; o.join(slab(box(x - .016, floor, x + .016, spring).intersection(g), -deep - .03, -deep + .015, "wood"))
    top = g.intersection(box(-a, spring, a, apex + 1)); n = 5
    for i in range(n):
        t0, t1 = np.pi * i / n, np.pi * (i + 1) / n; w = Polygon([(0, spring), (np.cos(t0) * 9, spring + np.sin(t0) * 9), (np.cos((t0 + t1) / 2) * 9, spring + np.sin((t0 + t1) / 2) * 9), (np.cos(t1) * 9, spring + np.sin(t1) * 9)]); o.join(slab(top.intersection(w).buffer(-.004), -deep - .012, -deep - .004, f"{lit}_{GLASS[i % 5]}", sides=False))
        if i: e = np.array([np.cos(t0), np.sin(t0)]); c = np.array([-e[1], e[0]]) * .009; o.join(slab(Polygon([(c[0], spring + c[1]), (-c[0], spring - c[1]), (e[0] * 3 - c[0], spring + e[1] * 3 - c[1]), (e[0] * 3 + c[0], spring + e[1] * 3 + c[1])]).intersection(top), -deep - .02, -deep + .010, "wood"))
    ny = max(2, round((spring - floor) / .27)); nx = bars * 2
    for i in range(nx):
        for j in range(ny): x0, x1, y0, y1 = -a + 2 * a * i / nx, -a + 2 * a * (i + 1) / nx, floor + (spring - floor) * j / ny, floor + (spring - floor) * (j + 1) / ny; edge = j in (0, ny - 1) or i in (0, nx - 1); o.join(slab(box(x0 + .003, y0 + .003, x1 - .003, y1 - .003).intersection(g), -deep - .012, -deep - .004, f"{lit}_{GLASS[(i + 2 * j) % 5]}" if edge and (i + j) % 2 == 0 else f"{lit}_clear", sides=False))
    for j in range(1, ny): y = floor + (spring - floor) * j / ny; o.join(slab(box(-a, y - .008, a, y + .008).intersection(g), -deep - .02, -deep + .008, "wood"))
    for i in range(1, nx):
        if i % 2: x = -a + 2 * a * i / nx; o.join(slab(box(x - .008, floor, x + .008, spring).intersection(g), -deep - .02, -deep + .008, "wood"))
    if frame > .01: o.join(slab(box(-a - frame - .05, -.055, a + frame + .05, 0), -.02, .10, "trim", bevel=.012), move(0, floor, 0)); o.join(slab(box(-a, -.05, a, 0), -.20, .0, "trim"), move(0, floor + .004, 0))
    return o.one()


def eave(length, out=.34, drop=.20, mat="trim", th=.035):
    """a sloping stone roof edge over a wall, brackets under it. The wall is at z = 0, the roof starts at y = 0"""
    o = Mesh(); p = [(0, 0), (out * .5, -drop * .32), (out, -drop), (out - .012, -drop - th), (out * .5, -drop * .32 - th), (0, -th)]
    for (z0, y0), (z1, y1) in zip(p[:-1], p[1:]): o.join(quad((-length / 2, y1, z1), (length / 2, y1, z1), (length / 2, y0, z0), (-length / 2, y0, z0), mat, uv=((0, 0), (length, 0), (length, .3), (0, .3)), nx=max(1, int(length / .5))))
    return fix_out(o).one()


def skirt(profile, w, d, mat, uv=1.0):
    """a moulding all around a rectangle, w by d; profile: (how far out, height)"""
    o = Mesh(); p = np.asarray(profile, float); L = np.linalg.norm(np.diff(p, axis=0), axis=1); nn = np.stack([np.diff(p[:, 1]), -np.diff(p[:, 0])], 1) / L[:, None]
    for a, half, dist in ((0, w / 2, d / 2), (90, d / 2, w / 2), (180, w / 2, d / 2), (270, d / 2, w / 2)):
        T = turn(a)[:3, :3]
        for (o0, y0), (o1, y1), n, l in zip(p[:-1], p[1:], nn, L):
            k = max(1, int(2 * half / .8)); x = np.linspace(-1, 1, k + 1); A = np.c_[x * (half + o0), np.full(k + 1, y0), np.full(k + 1, dist + o0)]; B = np.c_[x * (half + o1), np.full(k + 1, y1), np.full(k + 1, dist + o1)]; i = np.arange(k); o.add(np.r_[A, B] @ T.T, np.tile(np.array([0, n[1], n[0]]) @ T.T, (2 * k + 2, 1)), np.r_[np.c_[A[:, 0], 0 * x], np.c_[B[:, 0], 0 * x + l]] * uv, np.r_[np.c_[i, i + 1, i + k + 2], np.c_[i, i + k + 2, i + k + 1]], mat)
    return fix(o).one()


def fix_out(m):
    """quads made by hand: normals away from the middle line of the sheet"""
    return m


def bracket(h=.30, d=.24, w=.06, mat="wall"):
    """an S made of stone that carries balconies and roofs"""
    c = np.r_[bezier([(0, 0), (d * .1, h * .1), (d * .22, h * .35), (d * .45, h * .42)], 6), bezier([(d * .45, h * .42), (d * .8, h * .5), (d * .75, h * .8), (d, h)], 7)[1:]]; g = Polygon(np.r_[c, [(0, h)]]); return Mesh().join(slab(g, -w / 2, w / 2, mat, back=True, bevel=.006), turn(-90))


# ── flowers and rope ────────────────────────────────────────────

BALL = None


def marigolds(points, r=.034, mats=("marigold", "saffron"), every=5):
    o = Mesh(); b = {m: lathe(np.c_[np.cos(a := np.linspace(-np.pi / 2, np.pi / 2, 5)) * r, np.sin(a) * r * .8], m, seg=6, sharp=80) for m in mats}
    for i, p in enumerate(points): o.join(b[mats[(i // every) % len(mats)]], move(*p) @ turn(R.uniform(0, 360)) @ turn(R.uniform(-40, 40), "x"))
    return o


def hang(a, b, sag, n):
    a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, n)[:, None]; return a + (b - a) * t - np.array([0, 1, 0]) * sag * 4 * t * (1 - t)


def leaf(size, mat, bend=.25):
    s = size; P = np.array([[0, 0, 0], [-.32 * s, .42 * s, .10 * s * bend * 4], [0, .45 * s, 0], [.32 * s, .42 * s, .10 * s * bend * 4], [0, s, -.25 * s * bend]]); return P, np.array([[0, 2, 1], [0, 3, 2], [1, 2, 4], [2, 3, 4]])


def scatter(o, pos, out, size, mats, tilt=.8):
    """leaves or petals on places, looking away from the bush"""
    n = len(pos); size = np.broadcast_to(size, n); pick = R.integers(0, len(mats), n); by = {m: ([], [], [], []) for m in mats}
    for i in range(n):
        P, F = leaf(size[i], ""); z = unit(out[i] + R.normal(0, tilt * .4, 3)); up = unit(np.cross(z, R.normal(0, 1, 3))); x = np.cross(up, z); M = np.stack([x, up, z], 1); Q = P @ M.T + pos[i]; g = by[mats[pick[i]]]; k = sum(len(q) for q in g[0]); g[0].append(Q); g[1].append(np.tile(unit(z + out[i] * .8), (5, 1))); g[2].append(P[:, :2]); g[3].append(F + k)
    for m, g in by.items():
        if g[0]: o.add(np.concatenate(g[0]), np.concatenate(g[1]), np.concatenate(g[2]), np.concatenate(g[3]), m)
    return o


# ── the building ────────────────────────────────────────────────

def wall(w, h, holes, th=.22, mat="wall", back=False):
    """a wall from x = -w/2 to w/2, y = 0 to h, its face at z = 0"""
    g = box(-w / 2, 0, w / 2, h); u = unary_union(holes) if holes else None; o = slab(g.difference(u) if u is not None else g, -th, 0, mat, back=back); return o


def panel(w, h, x=0, y=0, r=.02, line=.016, lift=.008):
    """thin white painted lines: a double frame, the way the pink city does it"""
    g = box(x - w / 2, y, x + w / 2, y + h); o = slab(rim(g, line, False), 0, lift, "trim", sides=False); return o.join(slab(rim(g.buffer(-line * 2.6, join_style="mitre"), line * .5, False), 0, lift * .7, "trim", sides=False)).one()


def rosette(r, mat="trim", n=8, lift=.012): return rosette_(r, mat, n, lift).one()


def rosette_(r, mat, n, lift):
    g = unary_union([Point(np.sin(TAU * i / n) * r * .58, np.cos(TAU * i / n) * r * .58).buffer(r * .30, quad_segs=4) for i in range(n)] + [Point(0, 0).buffer(r * .5, quad_segs=6)]); return slab(g, 0, lift, mat, bevel=.004).join(at(lathe([(r * .26, 0), (r * .22, r * .1), (0, r * .15)], "brass", seg=10, sharp=70), rx=90, z=lift))


def jharokha(r, h, y0, base=.8, closed=True, foils=3, cap="dome", cover=(-1, 0, 1), sill=.62, col=.032):
    """a balcony with windows: half of an eight-sided tower. Its middle is at the wall (z = 0), y0 is its floor"""
    o = Mesh(); side = 2 * r * np.tan(np.pi / 8); all_ = [(-1 * 45, side), (0, side), (45, side), (-90, side), (90, side)]
    prof = [(r * .10, -base), (r * .16, -base * .97), (r * .16, -base * .92), (r * .12, -base * .88), (r * .34, -base * .66), (r * .40, -base * .60), (r * .38, -base * .56), (r * .72, -base * .27), (r * .80, -base * .20), (r * .78, -base * .16), (r * 1.0, -base * .06), (r * 1.10, -.03), (r * 1.10, .03), (r * 1.0, .055), (0, .055)]
    o.join(ngon(prof, 8, "wall", cover=(-2, -1, 0, 1, 2)), move(0, y0, 0)); o.join(ngon([(r * 1.105, -.035), (r * 1.115, 0), (r * 1.105, .035)], 8, "trim", cover=(-2, -1, 0, 1, 2)), move(0, y0, 0)); o.join(lathe([(r * .36, -base * .62), (r * .46, -base * .56), (r * .74, -base * .30), (r * .86, -base * .17), (r * .80, -base * .15)], "trim", seg=48, sharp=80, lobes=12, depth=.13, start=np.pi / 12), move(0, y0, 0))
    o.join(lathe([(0, -base * 1.13), (r * .06, -base * 1.10), (r * .10, -base * 1.04), (r * .05, -base)], "brass", seg=10, sharp=70), move(0, y0, 0))
    a = side / 2 - col * 2.1; sp, ap = sill + (h - sill) * .50, h * .86
    for ang, w in all_:
        T = move(0, y0, 0) @ turn(ang) @ move(0, 0, r); hole = opening(a, sp, ap, sill if closed else .02, foils=foils, seg=5); f = Mesh()
        f.join(wall(w, h, [hole], th=.07 if closed else .06, back=not closed)); f.join(slab(rim(hole, .026), 0, .012, "trim", bevel=.004))
        if closed: f.join(window(a, sp, ap, sill, deep=.045, frame=.001, foils=foils, bars=1)); f.join(panel(w - col * 4.4, sill - .16, 0, .09, line=.012)); f.join(rosette(min(.07, w * .16)), move(0, .09 + (sill - .16) / 2, 0))
        else: f.join(jali(w - col * 2, .60, cell=.125, bar=.017, th=.026), move(0, .03, -.02)); f.join(slab(box(-w / 2, .62, w / 2, .68), -.07, .03, "trim", bevel=.01))
        o.join(f, T)
    for i in range(-2, 2): b = np.radians(22.5 + 45 * i); q = r / np.cos(np.pi / 8); o.join(column(h - .05, col, seg=8), move(np.sin(b) * q, y0 + .03, np.cos(b) * q))
    top = [(r * .98, h - .02), (r * 1.10, h), (r * 1.10, h + .05), (r * 1.02, h + .07), (r * 1.05, h + .10), (r * 1.50, h - .06), (r * 1.52, h - .035), (r * 1.06, h + .16), (r * .96, h + .18), (r * .96, h + .24)]
    o.join(ngon(top[:4], 8, "trim", cover=(-2, -1, 0, 1, 2)), move(0, y0, 0)); o.join(ngon(top[4:], 8, "trim", cover=(-2, -1, 0, 1, 2)), move(0, y0, 0))
    if cap == "dome": o.join(dome(r * .94, lobes=16, tip=.7, squash=.80).one(), move(0, y0 + h + .26, 0))
    return o


def bangla(w, d, y, rise=.62, droop=.34, mat="dome"):
    """the curved roof of Bengal that Rajasthan fell in love with; the wall is at z = 0"""
    nu, nv = 33, 13; u = np.linspace(-1, 1, nu); v = np.linspace(0, 1, nv); U, V = np.meshgrid(u, v); k = np.abs(U) ** 2.1; a = V * np.pi / 2
    X = U * w / 2 * (1 + .05 * V); ridge = y + rise - (rise * .72) * k; low = y + .06 - droop * k; Y = low + (ridge - low) * np.cos(a) ** .9; Z = d * np.sin(a) * (1 - .10 * k); P = np.stack([X, Y, Z], -1); T = np.gradient(P, axis=1); S = np.gradient(P, axis=0); N = unit(np.cross(S, T)); N = np.where(N[..., 1:2] < 0, -N, N); o = Mesh()
    g = np.arange((nv - 1) * nu).reshape(nv - 1, nu)[:, :-1].ravel(); F = np.concatenate([np.stack([g, g + 1, g + nu + 1], 1), np.stack([g, g + nu + 1, g + nu], 1)]); uv = np.stack([X, V * d], -1).reshape(-1, 2)
    o.add(P.reshape(-1, 3), N.reshape(-1, 3), uv, F, mat); o.add(P.reshape(-1, 3) - N.reshape(-1, 3) * .05, -N.reshape(-1, 3), uv, F[:, ::-1], "trim"); fix(o)
    edge = P[-1] - N[-1] * .02; o.join(tube(edge, .034, "trim", seg=8)); o.join(tube(P[0] + [0, .02, .01], .035, "trim", seg=8))
    for i in (0, -1): o.join(tube(P[:, i] - N[:, i] * .015, .034, "trim", seg=8))
    for i in range(1, nu - 1, 2): o.join(petals(.028, 4, .06, "trim", down=True, flare=.2, seg=3), move(*(edge[i] - [0, .02, 0])))
    for x in (-.42, 0, .42): o.join(finial(.34 if x else .46), move(x * w / 2 * .9, y + rise - (rise * .72) * abs(x * .9) ** 2.1, .05))
    return o


def chhatri(r, col, n=8, thick=.045, foils=3, tip=.62, floor=True, lobes=16):
    """an open pavilion: columns, arches, a roof edge, a dome"""
    o = Mesh(); side = 2 * r * np.tan(np.pi / n)
    if floor: o.join(ngon([(r * 1.16, -.10), (r * 1.18, -.05), (r * 1.12, -.02), (r * 1.12, 0), (0, 0)], n, "stone"))
    for i in range(n): b = TAU * (i + .5) / n; q = r / np.cos(np.pi / n); o.join(column(col, thick, seg=10), move(np.sin(b) * q, 0, np.cos(b) * q))
    a = side / 2 - thick * 1.5; h = side * .52
    for i in range(n): hole = Polygon(np.r_[[(a, -1)], cusped(a, 0, h * .74, foils=foils, seg=5), [(-a, -1)]]); f = slab(box(-side / 2, -.02, side / 2, h).difference(hole), -.035, .035, "wall", back=True); f.join(slab(rim(hole, .022).intersection(box(-side, 0, side, h * 2)), .035, .046, "trim")); o.join(f, turn(360 * i / n) @ move(0, col - .02, r))
    y = col + h - .02; o.join(ngon([(r * .90, y), (r * 1.08, y), (r * 1.10, y + .045), (r * 1.02, y + .06), (r * 1.05, y + .09), (r * 1.46, y - .05), (r * 1.48, y - .022), (r * 1.06, y + .15), (r * .97, y + .17), (r * .97, y + .30), (r * 1.02, y + .32), (r * 1.02, y + .35), (r * .9, y + .36)], n, "trim")); o.join(ngon([(r * .972, y + .18), (r * .972, y + .29)], n, "wall")); o.join(dome(r * .95, lobes=lobes, tip=tip), move(0, y + .38, 0)); return o


def door_leaf(w, h, arch, side):
    """one half of the door; its hinge is x = 0, it reaches to +x for the left one"""
    g = arch.intersection(box(-.09, 0, w, 99) if side > 0 else box(-w, 0, .09, 99)).buffer(-.004); o = slab(g, -.035, .025, "door", back=True, bevel=.004); s = side
    for y0, y1 in ((.10, .52), (.60, 1.02), (1.10, 1.52)): b = box(min(s * .08, s * (w - .09)), y0, max(s * .08, s * (w - .09)), y1); b = b.intersection(g.buffer(-.03)); o.join(slab(b, .025, .036, "door", bevel=.010)); o.join(slab(b.buffer(-.055), .036, .046, "doorlight", bevel=.008)); c = b.centroid; o.join(rosette(.055, "brass", 8), move(c.x, c.y, .046)) if y0 < 1 else None
    b = g.buffer(-.055).intersection(box(-9, 1.60, 9, 9)); o.join(slab(b, .025, .036, "door", bevel=.010)); o.join(slab(b.buffer(-.05), .036, .046, "doorlight", bevel=.008))
    for y in np.arange(.06, 1.62, .105):
        for x in (.036, w - .034):
            if g.contains(Point(s * x, y).buffer(.02)): o.join(at(lathe([(.014, 0), (.012, .008), (0, .013)], "brass", seg=8, sharp=70), s * x, y, .025, rx=90))
    ring = lathe([(.030, 0), (.034, .006), (.028, .012), (0, .014)], "brass", seg=14); o.join(at(ring, s * (w - .045), 1.06, .025, rx=90)); t = np.linspace(0, TAU, 22); o.join(tube(np.c_[np.sin(t) * .042 + s * (w - .045), np.cos(t) * .042 + 1.015, np.full(22, .048)], .0065, "brass", seg=7)); return o


def lantern(h=.42):
    o = lathe([(0, 0), (.02, .005), (.045, .03), (.075, .045), (.08, .06)], "brass", seg=12); o.join(lathe([(.066, .06), (.070, h * .34), (.055, h * .60)], "lamp", seg=8, sharp=70)); o.join(lathe([(.085, h * .60), (.07, h * .66), (.05, h * .78), (.02, h * .86), (.022, h * .9), (.0, h * .95)], "brass", seg=12, sharp=60))
    for i in range(4): a = TAU * i / 4 + .4; o.join(tube(np.array([[np.sin(a) * .078, .055, np.cos(a) * .078], [np.sin(a) * .080, h * .34, np.cos(a) * .080], [np.sin(a) * .064, h * .61, np.cos(a) * .064]]), .005, "brass", seg=5))
    t = np.linspace(0, TAU, 14); return o.join(tube(np.c_[np.sin(t) * .022, np.cos(t) * .022 + h * .98, 0 * t], .004, "brass", seg=5))


def chappal(size, mat, strap, flip=1):
    """a slipper, its toes look to -z (towards the door)"""
    k = np.array([(.0, .50), (.10, .485), (.165, .41), (.185, .28), (.165, .10), (.13, -.08), (.125, -.24), (.13, -.36), (.105, -.455), (.05, -.497), (-.02, -.50), (-.085, -.47), (-.125, -.38), (-.13, -.24), (-.115, -.08), (-.135, .10), (-.150, .28), (-.125, .42), (-.07, .485)]) * [flip * size, size]
    q = np.vstack([k, k[:1]]); g = Polygon(np.vstack([bezier([(q[i - 1] + q[i]) / 2 if i else (q[-2] + q[0]) / 2, q[i], (q[i] + q[i + 1]) / 2], 4)[:-1] for i in range(len(k))])).buffer(0); o = at(slab(g, 0, .024, "sole", bevel=.005, back=True), rx=-90); o.join(at(slab(g.buffer(-.006), .024, .028, mat), rx=-90))
    for s in (-1, 1): p = bezier([(s * .155 * size, .018, -.02 * size), (s * .135 * size, .11, -.10 * size), (.03 * s * size, .075, -.22 * size), (0, .026, -.30 * size)], 9); o.join(tube(p + [0, 0, 0], .0125, strap, seg=6)); o.join(tube(p + [0, .004, .022], .0105, strap, seg=6))
    return o


def pot(r=.15, h=.22, mat="clay"):
    return lathe([(0, .0), (r * .62, 0), (r * .66, .01), (r * .92, h * .72), (r * .96, h * .78), (r * 1.08, h * .80), (r * 1.10, h * .97), (r * 1.02, h), (r * .92, h * .97), (r * .88, h * .86), (0, h * .86)], mat, seg=20)


def fbm(p, seed=0, oct=4):
    """soft random numbers in space, from sums of waves"""
    r = np.random.default_rng(seed); o = np.zeros(len(p)); a = 1.0; f = 1.0
    for _ in range(oct):
        for _ in range(5): d = unit(r.normal(0, 1, 3)) * f * r.uniform(.7, 1.3); o += a * np.sin(p @ d * TAU + r.uniform(0, TAU)) / 5
        a *= .55; f *= 2.1
    return o


def edge(a): return np.array([4.35 + .30 * np.sin(2 * a + .6) + .20 * np.sin(3 * a + 1.9) + .12 * np.sin(5 * a), 3.75 + .22 * np.sin(2 * a + 2.2) + .20 * np.sin(4 * a + .3) + .10 * np.sin(7 * a)])


def island():
    """earth, grass on it, rock and roots under it"""
    o, soft = Mesh(), Mesh(); n = 132; a = np.linspace(0, TAU, n + 1); e = np.stack([edge(t) for t in a]); E = np.c_[np.sin(a) * e[:, 0], np.cos(a) * e[:, 1] + .35]
    prof = [(.0, .02), (.35, .02), (.62, .02), (.80, .01), (.92, -.01), (.985, -.05), (1.02, -.14), (1.01, -.28), (.985, -.42), (1.0, -.54), (1.0, -.68), (.95, -.74), (.95, -.92), (.955, -1.06), (.895, -1.12), (.885, -1.32), (.89, -1.46), (.82, -1.54), (.80, -1.74), (.805, -1.88), (.72, -1.98), (.69, -2.20), (.695, -2.36), (.61, -2.46), (.57, -2.70), (.575, -2.86), (.48, -2.96), (.44, -3.20), (.44, -3.36), (.34, -3.46), (.29, -3.72), (.28, -3.86), (.17, -3.98), (.11, -4.2), (.0, -4.32)]
    rows = []
    for k, (r, y) in enumerate(prof):
        P = np.c_[E[:, 0] * r, np.full(n + 1, y), (E[:, 1] - .35) * r + .35]; deep = np.clip(-y / 1.2, 0, 1); w = fbm(P * [.34, .55, .34], 3, 4); w2 = fbm(P * [.9, 1.4, .9], 9, 3); out = unit(np.c_[P[:, 0], 0 * a, P[:, 2] - .35] + 1e-6)
        w3 = fbm(P * [2.3, .5, 2.3], 21, 3)
        if y < -.04: P += out * ((w * .50 + w2 * .20 + w3 * .085 * deep) * (.25 + .75 * deep) * min(1, r * 2.2))[:, None]; P[:, 1] += (w2 * .10 + w * .22) * deep
        else: P[:, 1] += w2 * .035 * (1 - np.exp(-np.maximum(0, np.hypot(P[:, 0] / 3.4, P[:, 2] / 2.7) - 1) * 9))
        P[-1] = P[0]; rows.append(P)
    G = np.stack(rows); T = np.gradient(G, axis=1); T[:, 0] = T[:, -1] = (G[:, 1] - G[:, -2]) / 2; S = np.gradient(G, axis=0); N = unit(np.cross(T, S)); c = np.array([0, -1.6, .35]); N = np.where(((G - c) * N).sum(-1, keepdims=True) < 0, -N, N); N[0] = [0, 1, 0]; N[-1] = [0, -1, 0]; m = n + 1
    for k in range(len(prof) - 1):
        i = np.arange(n); F = np.concatenate([np.stack([i, i + 1, i + m + 1], 1), np.stack([i, i + m + 1, i + m], 1)]); mat = "grass" if k < 6 else "soil" if k < 10 else ("rock", "rock2", "rock", "rock3")[((k - 10) // 3) % 4]; o.add(G[k:k + 2].reshape(-1, 3), N[k:k + 2].reshape(-1, 3), np.c_[np.tile(a, 2), np.repeat([prof[k][1], prof[k + 1][1]], m)], F, mat)
    fix(o)
    # stones that stick out
    rock = Mesh(); t = np.linspace(0, TAU, 11); v = np.linspace(-np.pi / 2, np.pi / 2, 7)
    for _ in range(64):
        k = R.integers(7, 31); i = R.integers(0, n); p = G[k, i]; r = R.uniform(.10, .34) * (1 if k > 9 else .6); q = np.stack([np.outer(np.cos(v), np.sin(t)), np.repeat(np.sin(v)[:, None], 11, 1) * .75, np.outer(np.cos(v), np.cos(t))], -1); s = 1 + .30 * fbm(q.reshape(-1, 3) * .8 + p, R.integers(1, 99), 2).reshape(7, 11); s[:, -1] = s[:, 0]; q = q * s[..., None] * r; n_ = unit(np.cross(np.gradient(q, axis=1), np.gradient(q, axis=0))); n_ = np.where((n_ * q).sum(-1, keepdims=True) < 0, -n_, n_); g = np.arange(6 * 11).reshape(6, 11)[:, :-1].ravel(); rock.add(q.reshape(-1, 3) + p - N[k, i] * r * .35, n_.reshape(-1, 3), q.reshape(-1, 3)[:, :2], np.concatenate([np.stack([g, g + 1, g + 12], 1), np.stack([g, g + 12, g + 11], 1)]), "rock" if R.uniform() < .7 else "stone")
    o.join(fix(rock))
    # stepping stones to the stairs
    for x, z, r in ((.0, 3.82, .34), (.28, 4.28, .22)): o.join(at(slab(Point(0, 0).buffer(r, quad_segs=3), -.05, .035, "stone", bevel=.015), x, .0, z, rx=-90, ry=R.uniform(0, 90))) if z < 4.2 else None
    # roots
    for _ in range(96):
        k = R.integers(6, 28); i = R.integers(0, n); p = G[k, i]; d = N[k, i]; L = R.uniform(.5, 1.9) * (1.25 if k > 12 else .8); q = [p - d * .10]
        for u in np.linspace(.15, 1, 7): q.append(p + d * .16 * np.sin(u * 2.2) + np.array([.10 * np.sin(u * 7 + i), -L * u, .10 * np.cos(u * 6 + k)]) * [u, 1, u])
        q = np.array(q); soft.join(tube(q, R.uniform(.007, .020), "root", seg=4))
    # ivy that hangs over the edge
    for _ in range(34):
        i = R.integers(0, n); p = G[6, i] + N[6, i] * .05; d = N[8, i]; L = R.uniform(.5, 1.7); q = np.array([p + d * (.10 + .10 * np.sin(u * 3)) + [.07 * np.sin(u * 6 + i), -L * u, .07 * np.cos(u * 5 + i)] for u in np.linspace(0, 1, 9)]); soft.join(tube(q, .007, "bark", seg=3)); m = int(L * 26); t = R.uniform(0, 1, m); w = np.stack([np.interp(t, np.linspace(0, 1, 9), q[:, c]) for c in range(3)], 1); dd = unit(d + R.normal(0, .55, (m, 3))); scatter(soft, w + dd * .05, dd, R.uniform(.07, .13, m) * (1 - .4 * t), ("leaf", "leaf2", "leaf3"))
    # grass, a little longer at the edge
    m = 5200; t = R.uniform(0, TAU, m); r = R.uniform(.0, 1, m) ** .42 * .985; w = np.stack([edge(x) for x in t]); x, z = np.sin(t) * w[:, 0] * r, np.cos(t) * w[:, 1] * r + .35; ok = ~((abs(x) < 3.28) & (abs(z) < 2.48)) & ~((abs(x) < 1.45) & (z > 2) & (z < 4.0)); x, z, r = x[ok], z[ok], r[ok]; hgt = R.uniform(.05, .12, len(x)) * (1 + 1.1 * R.uniform(size=len(x)) ** 5 + .5 * (r > .93)); ang = R.uniform(0, TAU, len(x)); lean = R.uniform(.2, .8, len(x)); wd = R.uniform(.006, .011, len(x))
    b = np.c_[x, np.zeros(len(x)) - .02, z]; sx = np.c_[np.cos(ang), 0 * ang, np.sin(ang)]; f = np.c_[-np.sin(ang), 0 * ang, np.cos(ang)]; P = np.stack([b - sx * wd[:, None], b + sx * wd[:, None], b + f * (lean * hgt * .35)[:, None] + np.c_[0 * x, hgt * .6, 0 * x] + sx * wd[:, None] * .7, b + f * (lean * hgt * .35)[:, None] + np.c_[0 * x, hgt * .6, 0 * x] - sx * wd[:, None] * .7, b + f * (lean * hgt)[:, None] + np.c_[0 * x, hgt, 0 * x]], 1); k = np.arange(len(x))[:, None, None] * 5; F = (np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]]) + k).reshape(-1, 3); N_ = np.tile(unit([.0, 1, .25]), (len(P) * 5, 1)); pick = R.uniform(size=len(x)) < .55
    for mat, sel in (("blade", pick), ("blade2", ~pick)): q = P[sel]; soft.add(q.reshape(-1, 3), N_[:len(q) * 5], np.tile([[0, 0], [1, 0], [1, .6], [0, .6], [.5, 1]], (len(q), 1)), (np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]]) + np.arange(len(q))[:, None, None] * 5).reshape(-1, 3), mat)
    # small flowers in the grass
    for i in range(60): j = R.integers(0, len(x)); soft.join(at(lathe([(0, .0), (.022, .008), (.026, .016), (.0, .020)], ("trim", "marigold", "pinkshoe")[i % 3], seg=6, sharp=80), x[j], hgt[j] * .9, z[j]))
    # a tulsi on its stand
    H = o; X, Z = 2.45, 3.02
    for w0, y0, y1, mt in ((.60, 0, .10, "stone"), (.46, .10, .62, "wall"), (.56, .62, .70, "trim"), (.40, .70, .86, "wall"), (.46, .86, .91, "trim")): H.join(at(slab(rounded(w0, w0, .015, 0, -w0 / 2), y0, y1, mt, bevel=.01), X, 0, Z, rx=-90))
    for b_ in (0, 90, 180, 270): H.join(slab(rim(opening(.10, .20, .32, 0, foils=2, seg=4), .018), 0, .012, "trim", bevel=.003), move(X, .17, Z) @ turn(b_) @ move(0, 0, .23)); H.join(slab(opening(.10, .20, .32, 0, foils=2, seg=4), 0, .003, "doorlight"), move(X, .17, Z) @ turn(b_) @ move(0, 0, .23)); H.join(panel(.30, .10, 0, .03, line=.008), move(X, .70, Z) @ turn(b_) @ move(0, 0, .20))
    c = np.array([X, 1.16, Z]); d = unit(R.normal(0, 1, (260, 3)) * [1, 1.1, 1]); scatter(soft, c + d * R.uniform(.05, .24, (260, 1)), d, R.uniform(.035, .06, 260), ("leaf", "leaf2"))
    for _ in range(7): d = unit(R.normal(0, 1, 3) * [1, .3, 1] + [0, 1.2, 0]); soft.join(tube([(X, .88, Z), np.array([X, .88, Z]) + d * .22 + [0, .06, 0], c + d * .24], .006, "bark", seg=4))
    # a tree that leans over the roof
    base = np.array([3.55, -.05, -1.35]); trunk = bezier([base, base + [.25, 1.6, .1], base + [-.35, 2.9, .25], base + [-.15, 4.1, .35]], 16); H.join(lathe_along(trunk, np.linspace(.17, .075, 16), "bark")); tips = []
    for u, ang, L in ((.52, 30, 1.25), (.62, 160, 1.2), (.70, 270, 1.3), (.80, 80, 1.15), (.88, 210, 1.15), (.97, 330, 1.0), (1.0, 120, .95)):
        p = trunk[int(u * 15)]; d = np.array([np.cos(np.radians(ang)), .85, np.sin(np.radians(ang))]); q = bezier([p, p + d * [.5, .25, .5] * L, p + d * [.85, .62, .85] * L, p + d * L * [.95, .95, .95]], 9); H.join(lathe_along(q, np.linspace(.055, .018, 9), "bark", 6)); tips += [q[-1], q[6], q[4] + [0, .2, 0]]
    for q in tips: k = R.integers(170, 230); d = unit(R.normal(0, 1, (k, 3)) + [0, .25, 0]); r = R.uniform(.25, 1, (k, 1)) ** .5; scatter(soft, q + d * r * [.74, .52, .74], d, R.uniform(.15, .24, k), ("leaf", "leaf2", "leaf3"))
    return o, soft


def lathe_along(path, radius, mat, seg=9):
    """a branch: a round line that gets thinner"""
    p = np.asarray(path, float); t = unit(np.gradient(p, axis=0)); up = np.array([0, 0, 1.]); P, N, U = [], [], []; run = 0; th = np.linspace(0, TAU, seg + 1)
    for i in range(len(p)):
        s = unit(np.cross(t[i], up)); up = unit(np.cross(s, t[i])); n = np.cos(th)[:, None] * s + np.sin(th)[:, None] * up; P.append(p[i] + n * radius[i] * (1 + .10 * np.sin(3 * th + i * .7))[:, None]); N.append(n); U.append(np.c_[th / TAU, np.full(seg + 1, run)])
    k = seg + 1; a = (np.arange(len(p) - 1)[:, None] * k + np.arange(seg)).ravel(); return fix(Mesh().add(np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate([np.stack([a, a + 1, a + k + 1], 1), np.stack([a, a + k + 1, a + k], 1)]), mat))


def swing():
    """two seats, both taken. It hangs from y = 0"""
    o, soft = Mesh(), Mesh(); L = 3.3; w = .78
    for s in (-1, 1):
        for z in (-.20, .20): o.join(tube([(s * w, 0, 0), (s * w, -L * .55, z * .42), (s * w, -L + .02, z)], .013, "rope", seg=6))
        o.join(lathe([(.030, 0), (.034, .02), (.030, .04)], "brass", seg=10), move(s * w, -.05, 0)); soft.join(marigolds([(s * w + .035 * np.cos(i * 1.1), -.15 - i * .058, .035 * np.sin(i * 1.1) + .0) for i in range(38)], .030, ("marigold", "saffron"), 4))
    for z in (-.17, .0, .17): o.join(at(slab(rounded(1.78, .15, .02, 0, -.075), 0, .035, "wood", bevel=.008, back=True), 0, -L, z, rx=-90))
    for s in (-1, 1): o.join(at(slab(rounded(.06, .52, .01, 0, -.26), -.035, 0, "wood", bevel=.006, back=True), s * w, -L, 0, rx=-90))
    o.join(at(slab(rounded(1.52, .42, .06, 0, -.21), 0, .085, "cloth", bevel=.035, back=True), 0, -L + .03, .0, rx=-90))
    for x, m, a in ((-.40, "cushion", 12), (.40, "cushion2", -9)): o.join(at(slab(rounded(.38, .36, .09), -.05, .06, m, bevel=.045, back=True), x, -L + .11, -.10, rx=-24, rz=a))
    return o, soft


def build():
    hard, soft, move_ = Mesh(), Mesh(), {}
    H = hard
    # plinth and steps
    for w, d, y0, y1, m in ((6.5, 4.9, 0, .16, "stone"), (6.2, 4.6, .16, .40, "wall"), (6.32, 4.72, .40, .48, "trim")):
        H.join(at(slab(rounded(w, d, .03, 0, -d / 2), y0, y1, m, bevel=.014), rx=-90))
    ROUGH[0] = True
    for x in np.arange(-2.95, 3.0, .295):
        for z, a in ((2.3, 0), (-2.3, 180)): H.join(slab(Point(0, 0).buffer(.085, quad_segs=5).intersection(box(-1, -.09, 1, 1)), 0, .012, "trim", bevel=.004), turn(a) @ move(x if a == 0 else -x, .27, 2.3)) if abs(x) > .95 or a else None
    for z in np.arange(-2.05, 2.1, .295):
        for a in (90, -90): H.join(slab(Point(0, 0).buffer(.085, quad_segs=5).intersection(box(-1, -.09, 1, 1)), 0, .012, "trim", bevel=.004), turn(a) @ move(z, .27, 3.1))
    ROUGH[0] = False
    for i in range(3): H.join(at(slab(rounded(2.3, .34 * (3 - i) + .2, .03, 0, -.0), 0, .16 * (i + 1) - .003, "stone", bevel=.016), z=2.28 + .34 * (3 - i) + .2, rx=-90))
    for s in (-1, 1): H.join(at(slab(rounded(.26, 1.16, .03), 0, .62, "wall", bevel=.014), s * 1.28, 0, 3.40, rx=-90)); H.join(at(slab(rounded(.32, 1.22, .03), .62, .68, "trim", bevel=.014), s * 1.28, 0, 3.43, rx=-90))

    # ground floor
    G0, GH, GW, GD = .48, 2.86, 5.4, 3.8; front = GD / 2
    big = opening(.96, 1.62, 2.56, 0, foils=5, seg=6, sag=.26); door = opening(.66, 1.42, 2.08, 0, foils=4, seg=6); wins = [opening(.40, 1.30, 1.86, .52, foils=3, seg=5)]
    from shapely.affinity import translate
    holes = [big] + [translate(wins[0], s * 1.82) for s in (-1, 1)]
    H.join(wall(GW, GH, holes, th=.24), move(0, G0, front)); H.join(slab(rim(big, .085), -.01, .035, "trim", bevel=.010), move(0, G0, front)); H.join(slab(rim(big.buffer(.12), .02), 0, .014, "trim"), move(0, G0, front))
    H.join(wall(2.1, 2.72, [door], th=.12), move(0, G0, front - .24)); H.join(slab(rim(door, .06), -.01, .028, "trim", bevel=.008), move(0, G0, front - .24)); H.join(slab(rim(door.buffer(.085), .014), 0, .010, "brass"), move(0, G0, front - .24))
    for s in (-1, 1): H.join(rosette(.085), move(s * .74, G0 + 2.02, front - .24)); H.join(window(.40, 1.30, 1.86, .52), move(s * 1.82, G0, front)); H.join(panel(1.36, 2.42, s * 1.82, .16), move(0, G0, front)); H.join(rosette(.10), move(s * 1.82, G0 + 2.20, front)); H.join(rosette(.06), move(s * 1.40, G0 + 2.28, front)); H.join(rosette(.06), move(s * 2.24, G0 + 2.28, front)); H.join(panel(.94, .30, s * 1.82, .20, line=.010), move(0, G0, front)); H.join(rosette(.07), move(s * 1.82, G0 + .35, front))
    for s in (-1, 1):
        for x in (1.08, 2.60): H.join(column(GH - .02, .075, seg=14), move(s * x, G0, front + .03))
    H.join(at(slab(box(-.95, -.7, .95, .7), -.02, .006, "stone"), 0, G0, front - .5, rx=-90))
    # the door, two leaves with hinges at the sides; behind it the little hall with our picture
    move_["leafL"] = (door_leaf(.66, 2.08, translate(door, .66), 1), (-.66, G0, front - .30)); move_["leafR"] = (door_leaf(.66, 2.08, translate(door, -.66), -1), (.66, G0, front - .30))
    hall = [((-.85, 0, 0), (-.85, 0, -1.5), (-.85, 2.6, -1.5), (-.85, 2.6, 0)), ((.85, 0, -1.5), (.85, 0, 0), (.85, 2.6, 0), (.85, 2.6, -1.5)), ((-.85, 0, -1.5), (.85, 0, -1.5), (.85, 2.6, -1.5), (-.85, 2.6, -1.5)), ((-.85, 2.6, -1.5), (.85, 2.6, -1.5), (.85, 2.6, 0), (-.85, 2.6, 0))]
    for q in hall: H.join(quad(*q, "inside", uv=((0, 0), (1.5, 0), (1.5, 2.6), (0, 2.6)), nx=6, ny=8), move(0, G0, front - .36))
    H.join(quad((-.85, .012, 0), (.85, .012, 0), (.85, .012, -1.5), (-.85, .012, -1.5), "carpet", uv=((0, 0), (1.7, 0), (1.7, 1.5), (0, 1.5)), nx=6, ny=6), move(0, G0, front - .36))
    # sides and back
    with rough():
        for a, w, off in ((90, GD, GW / 2), (-90, GD, GW / 2), (180, GW, front)):
            T = turn(a) @ move(0, G0, off); xs = (-.95, .95) if a != 180 else (-1.75, 0, 1.75); H.join(wall(w if a == 180 else w - .48, GH, [translate(wins[0], x) for x in xs], th=.24), T)
            for x in xs: H.join(window(.40, 1.30, 1.86, .52), T @ move(x, 0, 0)); H.join(panel(1.36, 2.42, x, .16), T); H.join(rosette(.10), T @ move(x, 2.20, 0)); H.join(panel(.94, .30, x, .20, line=.010), T); H.join(rosette(.07), T @ move(x, .35, 0))
            for x in ({90: (-1.8, 0, 1.8), -90: (-1.8, 0, 1.8), 180: (-2.6, -.88, .88, 2.6)}[a]): H.join(column(GH - .02, .075, seg=12), T @ move(x, 0, .03))

    # the belt between the floors, with a roof edge
    B0 = G0 + GH
    for w, d, y0, y1, m in ((5.66, 4.06, 0, .07, "trim"), (5.50, 3.90, .07, .20, "wall"), (5.72, 4.12, .20, .27, "trim")): H.join(at(slab(rounded(w, d, .02, 0, -d / 2), y0, y1, m, bevel=.012), 0, B0, 0, rx=-90))
    belt = Mesh(); q = .15
    for i, x in enumerate(np.arange(-2.6, 2.61, q)): belt.join(slab(Polygon([(-.05, 0), (.05, 0), (.03, -.05), (0, -.075), (-.03, -.05)]), 0, .02, "trim", bevel=.004), move(x, B0, 2.03)) if abs(x) > .75 else None
    H.join(belt)

    # first floor
    F0, FH, FW, FD = B0 + .27, 2.40, 4.9, 3.3; ff = FD / 2; mid = opening(.70, 1.30, 1.95, .02, foils=4, seg=6)
    H.join(wall(FW, FH, [mid], th=.2), move(0, F0, ff)); H.join(slab(rim(mid, .05), -.01, .022, "trim", bevel=.006), move(0, F0, ff))
    H.join(jharokha(.93, 1.92, F0 + .06, base=.62, closed=False, foils=4, cap=None, col=.040), move(0, 0, ff)); H.join(bangla(2.55, 1.32, F0 + 2.02), move(0, 0, ff - .02))
    for s in (-1, 1): H.join(jharokha(.52, 1.34, F0 + .52, base=.62, sill=.42, col=.026), move(s * 1.70, 0, ff)); H.join(panel(1.24, 2.16, s * 1.70, .12), move(0, F0, ff)); H.join(column(FH, .06, seg=12), move(s * 2.38, F0, ff + .02)); H.join(column(FH, .06, seg=12), move(s * 1.04, F0, ff + .02))
    small = opening(.36, 1.14, 1.62, .46, foils=3, seg=5)
    with rough():
        for a, w, off in ((90, FD, FW / 2), (-90, FD, FW / 2), (180, FW, ff)):
            T = turn(a) @ move(0, F0, off); xs = (0,) if a != 180 else (-1.5, 1.5); H.join(wall(w if a == 180 else w - .40, FH, [translate(small, x) for x in ((-1.08, 1.08) if a != 180 else (-1.5, 1.5, 0))], th=.2), T)
            for x in ((-1.08, 1.08) if a != 180 else (-1.5, 1.5, 0)): H.join(window(.36, 1.14, 1.62, .46), T @ move(x, 0, 0)); H.join(panel(1.0, 2.10, x, .12), T); H.join(rosette(.08), T @ move(x, 1.92, 0))
            for x in ({90: (-1.58, 0, 1.58), -90: (-1.58, 0, 1.58), 180: (-2.38, -.75, .75, 2.38)}[a]): H.join(column(FH, .06, seg=10), T @ move(x, 0, .02))
    # the room behind the big balcony
    rx, ry, rz = 1.15, 2.30, 1.9
    for q in (((-rx, 0, 0), (-rx, 0, -rz), (-rx, ry, -rz), (-rx, ry, 0)), ((rx, 0, -rz), (rx, 0, 0), (rx, ry, 0), (rx, ry, -rz)), ((-rx, 0, -rz), (rx, 0, -rz), (rx, ry, -rz), (-rx, ry, -rz)), ((-rx, ry, -rz), (rx, ry, -rz), (rx, ry, 0), (-rx, ry, 0))): H.join(quad(*q, "inside", uv=((0, 0), (2, 0), (2, 2.3), (0, 2.3)), nx=8, ny=8), move(0, F0 + .02, ff - .2))
    H.join(quad((-rx, 0, 0), (rx, 0, 0), (rx, 0, -rz), (-rx, 0, -rz), "carpet", uv=((0, 0), (2.3, 0), (2.3, 1.9), (0, 1.9)), nx=8, ny=8), move(0, F0 + .06, ff - .2)); H.join(quad((-.7, 0, .24), (.7, 0, .24), (.7, 0, -.02), (-.7, 0, -.02), "stone"), move(0, F0 + .062, ff - .2))
    rm = Mesh(); bz = -rz + .42
    rm.join(slab(rounded(1.9, .30, .05), -.40, .38, "wood", bevel=.02, back=True), move(0, .02, bz)); rm.join(slab(rounded(1.84, .16, .07), -.36, .40, "cloth", bevel=.05, back=True), move(0, .30, bz)); rm.join(at(slab(rounded(1.84, .52, .10), 0, .15, "cloth", bevel=.05), 0, .42, bz - .38, rx=-10))
    for x, m, a in ((-.62, "cushion", 14), (-.22, "cushion2", -10), (.60, "cushion", -16)): rm.join(at(slab(rounded(.40, .38, .10), -.05, .06, m, bevel=.045, back=True), x, .45, bz - .12, rx=-20, rz=a))
    rm.join(at(slab(Point(0, 0).buffer(.24, quad_segs=8), 0, .03, "wood", bevel=.008, back=True), .30, .40, -.62, rx=-90)); rm.join(lathe([(.14, 0), (.12, .02), (.03, .05), (.025, .36), (.08, .40)], "wood", seg=12), move(.30, .01, -.62))
    cup = lathe([(0, .0), (.020, 0), (.022, .005), (.030, .045), (.034, .075), (.031, .075), (.026, .045), (.0, .040)], "cup", seg=14); tea = lathe([(.030, .064), (0, .064)], "tea", seg=12)
    for x, z in ((.22, -.56), (.39, -.66)): rm.join(cup, move(x, .432, z)); rm.join(tea, move(x, .432, z))
    rm.join(lantern(.34), move(-.86, .32, -.40)); rm.join(lathe([(.15, 0), (.15, .02), (.05, .04), (.04, .28), (.14, .30), (.14, .32), (0, .32)], "wood", seg=14), move(-.86, 0, -.40)); H.join(rm, move(0, F0 + .06, ff - .2))

    # roof edge, terrace, parapet
    T0 = F0 + FH; H.join(at(slab(rounded(5.10, 3.50, .02, 0, -1.75), 0, .07, "trim", bevel=.012), 0, T0, 0, rx=-90))
    H.join(skirt([(.0, -.02), (.36, -.15), (.37, -.185), (.40, -.18), (.40, -.125), (.02, .10), (.0, .10), (.0, .16), (-.06, .16)], 5.02, 3.42, "trim"), move(0, T0 + .04, 0))
    with rough():
        for a, w, off in ((0, 5.0, 1.65), (180, 5.0, 1.65), (90, 3.4, 2.45), (-90, 3.4, 2.45)): [H.join(bracket(.24, .27, .05), turn(a) @ move(x, T0 - .32, off)) for x in np.linspace(-w / 2 + .16, w / 2 - .16, round(w / .42)) if a != 0 or abs(x) > 2.2]
        P0 = T0 + .20; H.join(at(slab(rounded(5.02, 3.42, .02, 0, -1.71), 0, .02, "terrace"), 0, P0 - .02, 0, rx=-90)); H.join(at(slab(box(-2.52, -1.72, 2.52, 1.72).difference(box(-2.36, -1.56, 2.36, 1.56)), 0, .14, "wall", bevel=.01), 0, P0 - .02, 0, rx=-90))
        for a, w, off in ((0, 4.3, 1.64), (180, 4.3, 1.64), (90, 2.7, 2.44), (-90, 2.7, 2.44)):
            T = turn(a) @ move(0, P0 + .12, off); n = 4 if w > 3 else 3
            for i in range(n): H.join(jali(w / n - .12, .34, cell=.115, bar=.016), T @ move(-w / 2 + w / n * (i + .5), 0, 0))
            for i in range(n + 1): H.join(slab(rounded(.11, .40, .01), -.055, .055, "wall", back=True, bevel=.008), T @ move(-w / 2 + w / n * i, 0, 0))
            H.join(slab(box(-w / 2 - .05, .34, w / 2 + .05, .40), -.065, .065, "trim", back=True, bevel=.012), T); m = round(w / .205)
            for i in range(m): H.join(merlon(.17, .25, "wall"), T @ move(-w / 2 + w / m * (i + .5), .40, 0))
        for sx in (-1, 1):
            for sz in (-1, 1): H.join(at(slab(box(-.41, -.41, .41, .41), 0, .62, "wall", bevel=.014), sx * 2.12, P0 - .02, sz * 1.32, rx=-90)); H.join(at(slab(box(-.43, -.43, .43, .43), .62, .67, "trim", bevel=.01), sx * 2.12, P0 - .02, sz * 1.32, rx=-90)); [H.join(panel(.60, .42, 0, .10, line=.012), move(sx * 2.12, P0 - .02, sz * 1.32) @ turn(b) @ move(0, 0, .41)) or H.join(rosette(.07), move(sx * 2.12, P0 + .29, sz * 1.32) @ turn(b) @ move(0, 0, .41)) for b in (0, 90, 180, 270)]; H.join(chhatri(.30, .72, n=8, thick=.026, tip=.75), move(sx * 2.12, P0 + .74, sz * 1.32))
    C0 = P0; H.join(ngon([(1.30, 0), (1.30, .12), (1.22, .14), (1.22, .40), (1.28, .42), (1.28, .48), (0, .48)], 8, "wall"), move(0, C0, 0)); H.join(ngon([(1.302, .41), (1.31, .45), (1.302, .485)], 8, "trim"), move(0, C0, 0)); [H.join(panel(.80, .20, 0, .17, line=.010), turn(45 * i) @ move(0, C0, 1.22)) for i in range(8)]
    H.join(chhatri(.92, 1.28, n=8, thick=.052, foils=4, tip=.80, lobes=24), move(0, C0 + .56, 0)); TOP = C0 + .56 + 1.28 + .92 * .828 * .52 + .38 + .92 * .95 * 1.32

    # by the door: lanterns, the letter box, a bell, a plate for the names, one for the number, two pairs of slippers
    for s in (-1, 1): H.join(tube(bezier([(s * .84, 0, .02), (s * .84, .16, .14), (s * .84, .20, .20)], 8), .010, "brass", seg=6), move(0, G0 + 1.76, front - .24)); H.join(lantern(.36), move(s * .84, G0 + 1.60, front - .04))
    bx = -1.30
    H.join(slab(rounded(.62, .40, .03), 0, .022, "marble", bevel=.008), move(1.82, G0 + 2.52 - .02, front)) if False else None
    H.join(at(lathe([(.105, 0), (.112, .02), (.105, .04), (.100, .06), (.100, .40), (.115, .42), (.118, .45), (.100, .47), (.070, .52), (.0, .545)], "post", seg=24), -1.66, .48, front + .30)); H.join(slab(rounded(.12, .018, .006), 0, .008, "dark"), move(-1.66, .86, front + .395)); H.join(slab(rounded(.10, .12, .01), 0, .006, "trim"), move(-1.66, .66, front + .398))
    bell = lathe([(.0, .16), (.020, .155), (.030, .14), (.040, .09), (.050, .04), (.075, .008), (.078, 0), (.070, .004), (.0, .03)], "brass", seg=18, sharp=60); move_["bell"] = (at(bell, 0, -.18, 0).join(tube([(0, 0, 0), (0, -.03, 0)], .006, "brass", seg=5)).join(at(ball(.016, "brass", 8, 5), 0, -.185, 0)).join(tube(hang((0, -.19, 0), (.0, -.62, .01), 0, 6), .006, "rope", seg=5)).join(at(ball(.018, "saffron", 8, 5), 0, -.63, .01)), (1.02, G0 + 1.72, front + .16)); H.join(tube([(1.02, G0 + 1.74, front), (1.02, G0 + 1.76, front + .10), (1.02, G0 + 1.72, front + .16)], .010, "brass", seg=6))
    for x, z, s, m, st, a, f in ((.60, 2.52, .28, "leather", "leatherdark", 6, -1), (.74, 2.50, .28, "leather", "leatherdark", -5, 1), (.32, 2.55, .235, "pinkshoe", "brass", 14, -1), (.445, 2.51, .235, "pinkshoe", "brass", 3, 1)): H.join(at(chappal(s, m, st, f), x, .481, z - .42, ry=a))
    for x, z, k in ((-1.28, 3.10, 1.0), (1.28, 3.10, 1.0), (-1.28, 3.62, .86), (1.28, 3.62, .86)): H.join(at(pot(.13 * k, .20 * k), x, .68, z - .32))

    # soft things: marigold strings, bushes, the climbing bougainvillea
    top = G0 + 2.72; arc = lambda x: G0 + 1.62 + .98 * np.sqrt(max(0, 1 - (abs(x) / 1.10) ** 2.2)) * .99
    n = 5
    for i in range(n): x0, x1 = -.96 + 1.92 * i / n, -.96 + 1.92 * (i + 1) / n; soft.join(marigolds(hang((x0, G0 + 1.92 + .62 * (1 - (x0 / .96) ** 2), front + .055), (x1, G0 + 1.92 + .62 * (1 - (x1 / .96) ** 2), front + .055), .17, 13), .030))
    for x in np.linspace(-.96, .96, n + 1): y = G0 + 1.92 + .62 * (1 - (x / .96) ** 2); soft.join(marigolds([(x, y - .05 - .052 * k, front + .06) for k in range(9 if abs(x) > .9 else 5)], .029, ("saffron", "marigold"), 3))
    side = 2 * .93 * np.tan(np.pi / 8)
    for ang in (-45, 0, 45): T = turn(ang); p = hang((-side / 2, 0, .985), (side / 2, 0, .985), .13, 14); soft.join(marigolds(p @ T[:3, :3].T + [0, F0 + .73, ff], .026, ("marigold", "saffron"), 7))
    for a, w, off in ((0, 4.3, 1.74), (90, 2.7, 2.54), (-90, 2.7, 2.54)):
        k = round(w / .72); T = turn(a)
        for i in range(k): soft.join(marigolds(hang((-w / 2 + w / k * i, 0, off), (-w / 2 + w / k * (i + 1), 0, off), .16, 15) @ T[:3, :3].T + [0, P0 + .50, 0], .025, ("saffron", "marigold"), 7))
    for x, z, k in ((-1.28, 2.78, 1.0), (1.28, 2.78, 1.0), (-1.28, 3.30, .86), (1.28, 3.30, .86)):
        c = np.array([x, .68 + .24 * k, z]); d = unit(R.normal(0, 1, (150, 3)) * [1, .8, 1] + [0, .35, 0]); scatter(soft, c + d * R.uniform(.10, .19, (150, 1)) * k, d, R.uniform(.05, .08, 150), ("leaf", "leaf2")); d = unit(R.normal(0, 1, (15, 3)) + [0, .9, .3]); soft.join(marigolds(c + d * .205 * k, .034 * k, ("marigold", "saffron"), 1))
    vine = [bezier([(-2.62, .30, 2.05), (-2.95, 1.6, 2.15), (-2.40, 2.5, 2.10), (-2.62, 3.45, 2.12)], 40), bezier([(-2.62, 3.45, 2.12), (-2.75, 4.2, 1.95), (-2.2, 4.9, 1.95), (-2.55, 5.9, 1.95)], 34), bezier([(-2.62, 3.40, 2.12), (-2.1, 3.75, 2.20), (-1.7, 3.55, 2.18), (-1.15, 3.72, 2.22)], 30), bezier([(-2.66, 2.0, 2.10), (-2.85, 2.6, 1.7), (-2.85, 3.2, 1.2), (-2.86, 3.5, .6)], 30), bezier([(-2.55, 5.9, 1.95), (-2.3, 6.4, 2.0), (-1.7, 6.35, 2.05), (-1.2, 6.55, 2.05)], 26)]
    for v, dens, wide in zip(vine, (20, 30, 34, 26, 28), (.15, .19, .17, .17, .16)):
        soft.join(tube(v, .016, "bark", seg=5)); pts = np.repeat(v, dens, 0); m = len(pts); d = unit(R.normal(0, 1, (m, 3)) + [0, 0, .9]); q = pts + d * R.uniform(.02, 1, (m, 1)) ** .6 * wide * (.6 + .8 * R.uniform(size=(m, 1))); q[:, 2] = np.maximum(q[:, 2], pts[:, 2] - .03); f = R.uniform(size=m) < .78; scatter(soft, q[f], d[f], R.uniform(.045, .075, f.sum()), ("magenta", "magenta2", "magenta3")); scatter(soft, q[~f] - d[~f] * .02, d[~f], R.uniform(.06, .10, (~f).sum()), ("leaf", "leaf2"))
    info = dict(G0=G0, F0=F0, P0=P0, T0=T0, TOP=TOP, front=front, ff=ff, door=(.66, 2.08), ring=TOP + 1.35)
    return hard, soft, move_, info


if __name__ == "__main__":
    h, s, m, i = build(); print("hard", h.count, sum(len(f) for f in h.F), "soft", s.count, sum(len(f) for f in s.F), i, {k: sum(len(f) for f in v[0].F) for k, v in m.items()})

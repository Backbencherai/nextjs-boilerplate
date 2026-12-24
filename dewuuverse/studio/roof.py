"""Our roof: a cinema for two. x to the right, y up, z towards the one who watches. The floor is at y = 0.
The cloth hangs at z = -5. The house below is ten metres high."""
import json, os
import numpy as np
from kit import *
import things as T
import shapes as S

X0, X1, Z0, Z1 = -5.6, 5.6, -6.6, 6.2
SCREEN = dict(at=(0, 2.52, -5.0), w=4.44, h=2.94)
WHITE = hexc("#e9e2d0"); WOOD = hexc("#7a5232"); BAMBOO = hexc("#b98f4e"); CLAY = hexc("#a8512c"); STEEL = (.42, .43, .45)
M = lambda u, v: (u * 2.56, v * 2.56)


def sag(a, b, d, n=15):
    t = np.linspace(0, 1, n)[:, None]; p = np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t; p[:, 1] -= d * (4 * t * (1 - t))[:, 0]; return p


def soft(g, rows, mat, tint, uv, small=False, flip=False):
    """a skin through a grid of points, smooth"""
    P = np.asarray(rows, float); m, n = P.shape[:2]; du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); N = unit(np.cross(du, dv).reshape(-1, 3)) * (-1 if flip else 1)
    a = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel(); F = np.concatenate([np.stack([a, a + n, a + n + 1], 1), np.stack([a, a + n + 1, a + 1], 1)])
    return g.add(P.reshape(-1, 3), N, np.asarray(uv, float).reshape(-1, 2), F[:, ::-1] if flip else F, mat, tint, small)


def pillow(g, w, d, h, T_, mat="cloth", tint=(1, 1, 1), patch=None, n=8, small=False):
    """a cushion; patch: which piece of the quilt is on it (left, top, size)"""
    t = np.linspace(-1, 1, n + 1); u, v = np.meshgrid(t, t, indexing="ij"); b = (1 - np.abs(u) ** 3.2) * (1 - np.abs(v) ** 3.2); b = np.maximum(b, 0) ** .45; pin = 1 - .10 * (np.abs(u) * np.abs(v)) ** 1.5
    x, z = u * w / 2 * pin * (1 - .05 * np.abs(v) ** 2), v * d / 2 * pin * (1 - .05 * np.abs(u) ** 2)
    for s in (1, -1):
        P = np.stack([x, h / 2 * b * s, z], -1); q = Geo(); a, c, e = patch or (0, 0, 1); uv = np.stack([(a + (u + 1) / 2 * e) * 2.56, (c + (v + 1) / 2 * e) * 2.56], -1) if patch else np.stack([u * w, v * d], -1)
        soft(q, P, mat, tint, uv, small, flip=s > 0); g.join(q, T_)
    return g


def roll(g, l, r, T_, tint, band):
    """a round bolster with tassels"""
    prof = [(0, -l / 2 - .01), (r * .55, -l / 2), (r * .86, -l / 2 + .03), (r, -l / 2 + .10), (r * 1.02, 0), (r, l / 2 - .10), (r * .86, l / 2 - .03), (r * .55, l / 2), (0, l / 2 + .01)]
    A = T_ @ turn(90, "z"); g.mesh(S.lathe(prof, "cloth", seg=14, sharp=70), tint, False, A)
    for y in (-l / 2 + .09, l / 2 - .13): g.mesh(S.lathe([(r * 1.015, y), (r * 1.03, y + .01), (r * 1.03, y + .035), (r * 1.015, y + .045)], "cloth", seg=14), band, True, A)
    return g


def reel():
    """one reel of film, 34 cm, standing upright and looking to +x"""
    from shapely.geometry import Point
    g = Geo(); disc = Point(0, 0).buffer(.17, 20)
    for i in range(5): a = i * 2 * np.pi / 5 + .3; disc = disc.difference(Point(np.cos(a) * .098, np.sin(a) * .098).buffer(.040, 6))
    disc = disc.difference(Point(0, 0).buffer(.012, 5))
    for z in (-.020, .017): g.mesh(S.slab(disc, z, z + .003, "metal", back=True), (.50, .51, .53), True, turn(90))
    g.mesh(S.lathe([(.118, -.016), (.118, .016)], "metal", seg=22), (.020, .013, .010), True, turn(-90, "z")); g.mesh(S.lathe([(.030, -.028), (.030, .028), (0, .028)], "metal", seg=10), (.5, .4, .2), True, turn(-90, "z")); return g


def projector():
    """an old film projector; it looks to -z. The reels turn, so they are not in here"""
    g = Geo(); c = hexc("#26343a"); k = hexc("#c9a25a")
    g.box(-.15, .15, 0, .05, -.26, .28, "metal", (.06, .06, .065), "xXyYzZ"); g.box(-.12, .12, .05, .30, -.20, .24, "metal", c, "xXYzZ"); g.box(-.10, .10, .30, .36, -.12, .16, "metal", c, "xXYzZ")
    for i in range(6): g.box(-.095 + i * .034, -.075 + i * .034, .32, .362, .162, .166, "dark", (.02, .02, .02), "xXYZ", True)
    g.mesh(S.lathe([(.062, 0), (.062, .10), (.054, .10), (.054, .15), (.066, .15), (.066, .20), (.050, .20), (.046, .185), (0, .180)], "metal", seg=16), (.10, .10, .11), False, move(0, .19, -.20) @ turn(-90, "x"))
    g.mesh(S.lathe([(.068, .152), (.070, .160), (.070, .190), (.068, .198)], "metal", seg=16), k, True, move(0, .19, -.20) @ turn(-90, "x"))
    g.bar((.0, .34, -.10), (.0, .60, -.24), .013, tint=(.3, .3, .32), sides=5); g.bar((.0, .34, .10), (.0, .56, .30), .013, tint=(.3, .3, .32), sides=5)
    for y, z in ((.12, .10), (.12, .02), (.20, .10)): g.mesh(S.lathe([(.018, 0), (.018, .02), (0, .022)], "metal", seg=8), k, True, move(.12, y, z) @ turn(-90, "z"))
    g.pipe([(0, .62, -.24), (-.05, .40, -.16), (-.05, .24, -.18)], .004, tint=(.02, .015, .012), sides=3); g.spots["lens"] = np.array([0, .19, -.41]); g.spots["reel1"] = np.array([.045, .62, -.25]); g.spots["reel2"] = np.array([.045, .58, .31]); return g


def crate(w, h, d, tint=WOOD):
    g = Geo(); n = max(2, round(h / .11))
    for i in range(n):
        y = h * i / n; y1 = y + h / n - .015
        g.box(-w / 2, w / 2, y, y1, d / 2 - .015, d / 2, "wood", tint, "xXyYZ"); g.box(-w / 2, w / 2, y, y1, -d / 2, -d / 2 + .015, "wood", tint, "xXyYz"); g.box(-w / 2, -w / 2 + .015, y, y1, -d / 2, d / 2, "wood", tint, "xyY"); g.box(w / 2 - .015, w / 2, y, y1, -d / 2, d / 2, "wood", tint, "XyY")
    for i in range(4): a = -w / 2 + w * i / 4; g.box(a + .004, a + w / 4 - .004, h - .018, h, -d / 2, d / 2, "wood", tint, "xXyYzZ")
    return g


def cup(tea=True):
    g = Geo(); g.mesh(S.lathe([(.024, 0), (.036, .075), (.033, .075), (.030, .055)], "plaster", seg=10), CLAY, True)
    if tea: g.mesh(S.lathe([(0, .060), (.031, .060)][::-1], "metal", seg=10), hexc("#b5763c"), True)
    return g


def diya():
    g = Geo(); g.mesh(S.lathe([(0, 0), (.030, .002), (.050, .020), (.054, .030), (.047, .030), (.030, .014), (0, .012)], "plaster", seg=10), CLAY, True); g.spots["flame"] = np.array([0, .052, .0]); return g


def charpai(l=1.95, w=.95):
    """a bed of rope"""
    g = Geo(); h = .46
    for x in (-w / 2, w / 2):
        for z in (-l / 2, l / 2): g.mesh(S.lathe([(.028, 0), (.034, .05), (.026, .12), (.040, .22), (.026, .32), (.042, .42), (.042, .50), (.02, .525), (0, .53)], "wood", seg=8), hexc("#6b2f1c"), True, move(x, 0, z))
    for x in (-w / 2, w / 2): g.bar((x, h, -l / 2), (x, h, l / 2), .028, "wood", hexc("#6b2f1c"), 6, False)
    for z in (-l / 2, l / 2): g.bar((-w / 2, h, z), (w / 2, h, z), .028, "wood", hexc("#6b2f1c"), 6, False)
    n = 9; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, 5), indexing="ij"); P = np.stack([v * (w / 2 - .02), h + .012 - .055 * (1 - u ** 2) * (1 - v ** 2), u * (l / 2 - .02)], -1); soft(g, P, "rug", (1.0, .92, .75), np.stack([(.02 + .20 * (v + 1)) * 2.56, (u + 1) * .5 * 1.5 * 2.56], -1)); return g


def palm(r, s=1.0):
    g = Geo(); g.mesh(S.lathe([(.13, 0), (.19, .30), (.21, .30), (.21, .35), (.17, .35), (.16, .31), (0, .30)], "plaster", seg=12), r.of([CLAY, hexc("#d8d0c0"), hexc("#2f6f8f")]), False, scale(s, s, s)); 
    for i in range(r.i(10, 13)):
        a = i * 2.4 + r.f(-.3, .3); L = r.f(.95, 1.5) * s; up = r.f(.55, 1.15); d = np.array([np.cos(a), 0, np.sin(a)]); q = np.array([-d[2], 0, d[0]]); t = np.linspace(0, 1, 13); C = np.array([d * L * np.sin(up) * k ** 1.25 + np.array([0, .30 * s + L * (np.cos(up) * k * 1.1 - .42 * k ** 2.6), 0]) for k in t]); c = np.array([.05, .15, .03]) * r.f(.75, 1.4)
        for k in range(2, 13):
            ax = unit(C[k] - C[k - 1]); ln = .30 * s * np.sin(np.pi * (.12 + .84 * t[k])) ** .7
            for sg in (-1, 1): e = C[k] + (q * sg * .86 + ax * .62 + np.array([0, -.22, 0])) * ln; b0, b1 = C[k] - ax * .014 * s, C[k] + ax * .020 * s; n = unit(np.cross(b1 - b0, e - b0)); n = n if n[1] > 0 else -n; f = [[0, 1, 2]] if np.cross(b1 - b0, e - b0) @ n > 0 else [[0, 2, 1]]; g.add([b0, b1, e], n, [[0, 0], [.02, 0], [0, .2]], f, "cloth", c, True); g.add(np.array([b0, b1, e]) - n * .0012, -n, [[0, 0], [.02, 0], [0, .2]], [f[0][::-1]], "cloth", c * .8, True)
    return g


def bush(g, r, path, n, thick=.34, pink=(.85, .06, .36)):
    """bougainvillea: thin coloured leaves over green ones, along a line"""
    path = np.asarray(path, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    for i in range(n):
        k = r.f(0, L[-1]); c = np.array([np.interp(k, L, path[:, j]) for j in range(3)]); w = thick * (.55 + .45 * np.sin(k * 3.1 + 1) ** 2); o = unit(np.array([r.f(-1, 1), r.f(-.7, 1), r.f(-1, 1)])) * w * r.f(.35, 1) ** .6; o[1] *= .8; p = c + o
        flower = r.p(.62); s = r.f(.030, .052) if flower else r.f(.035, .065); nn = unit(unit(o) + np.array([r.f(-.7, .7), r.f(-.2, .9), r.f(-.7, .7)])); a = unit(np.cross(nn, [r.f(-1, 1), r.f(-1, 1), r.f(-1, 1)])); b = np.cross(nn, a); tint = np.array(pink) * r.f(.55, 1.35) if flower else np.array([.045, .13, .035]) * r.f(.6, 1.5)
        for sg in (1, -1): g.add(np.array([p - a * s, p + b * s * .62 + nn * .008, p + a * s, p - b * s * .62 + nn * .008]) + nn * sg * .0007, nn * sg, [[0, 0], [.03, 0], [.03, .03], [0, .03]], [[0, 3, 2], [0, 2, 1]] if sg < 0 else [[0, 1, 2], [0, 2, 3]], "cloth", tint if sg > 0 else tint * .75, True)
    # which way round the corners go does not matter: both sides are there


def telescope():
    g = Geo(); top = np.array([0, 1.15, 0]); c = hexc("#c9b27a")
    for i in range(3): a = i * 2.094 + .5; g.bar(top - [0, .05, 0], (np.cos(a) * .42, 0, np.sin(a) * .42), .016, "wood", hexc("#5d3a22"), 5); g.bar((np.cos(a) * .19, .60, np.sin(a) * .19), (np.cos(a + 2.094) * .19, .60, np.sin(a + 2.094) * .19), .006, "metal", STEEL, 4)
    A = move(*top) @ turn(205) @ turn(-52, "x") @ turn(90, "x"); prof = [(.030, -.42), (.030, -.34), (.022, -.34), (.022, -.28), (.045, -.26), (.045, .30), (.058, .30), (.058, .46), (.050, .46), (.050, .40), (0, .39)]
    g.mesh(S.lathe(prof, "metal", seg=16), hexc("#1d3557"), False, A)
    for y in (-.26, -.02, .28, .44): g.mesh(S.lathe([(.047 if y < .27 else .0595, y), (.050 if y < .27 else .0625, y + .004), (.050 if y < .27 else .0625, y + .022), (.047 if y < .27 else .0595, y + .026)], "metal", seg=16), c, True, A)
    g.mesh(S.lathe([(.05, 0), (.05, .06), (0, .06)], "metal", seg=10), (.08, .08, .085), True, move(0, 1.08, 0)); g.spots["eye"] = (A @ [0, -.42, 0, 1])[:3]; return g


def build():
    g = Geo(); r = R(38); put = lambda q, x, y, z, a=0, n="": (g.join(q, move(x, y, z) @ turn(a)), g.spots.update({n: np.array([x, y, z])}) if n else None)
    # floor, in pieces, so that the light has room
    xs, zs = np.linspace(X0, X1, 5), np.linspace(Z0, Z1, 6)
    for a, b in zip(xs[:-1], xs[1:]):
        for c, d in zip(zs[:-1], zs[1:]): g.quad((a, 0, d), (b, 0, d), (b, 0, c), (a, 0, c), "pave", (1.0, .92, .84), uv=np.array([[a, -d], [b, -d], [b, -c], [a, -c]]) + 20.48)
    # walls round the roof. Ours are painted, the front one is a row of little pillars with the city behind it
    wall = hexc("#c9b08c"); t = .17; hp = 1.0
    for x0, x1 in ((X0 - t, X0), (X1, X1 + t)):
        for c, d in zip(zs[:-1], zs[1:]): g.box(x0, x1, 0, hp, c, d, "plaster", wall, "xX")
        g.box(x0 - .04, x1 + .04, hp, hp + .07, Z0 - t, Z1 + t, "concrete", (1.15, 1.1, 1.0), "xXyYzZ")
    g.box(X0 - t, X1 + t, 0, hp, Z1, Z1 + t, "plaster", wall, "zZ"); g.box(X0 - t, X1 + t, hp, hp + .07, Z1 - .04, Z1 + t + .04, "concrete", (1.15, 1.1, 1.0), "xXyYzZ")
    g.box(X0 - t, X1 + t, 0, .16, Z0 - t, Z0, "plaster", wall, "zZY"); g.box(X0 - t, X1 + t, .90, .98, Z0 - t - .04, Z0 + .04, "concrete", (1.15, 1.1, 1.0), "xXyYzZ")
    n = 44; prof = [(.050, 0), (.050, .05), (.032, .08), (.030, .14), (.052, .30), (.056, .38), (.036, .56), (.030, .62), (.048, .66), (.048, .74)]
    for i in range(n + 1):
        x = X0 + (X1 - X0) * i / n
        if i % 11 == 0: g.box(x - .11, x + .11, .16, .90, Z0 - t - .01, Z0 + .01, "plaster", wall, "xXzZ")
        else: g.mesh(S.lathe(prof, "plaster", seg=7), WHITE, True, move(x, .16, Z0 - t / 2))
    # the house below
    H = 10.4; ys = np.linspace(-H, 0, 9)
    for lo, hi in zip(ys[:-1], ys[1:]):
        for c, d in zip(xs[:-1], xs[1:]): g.box(c, d, lo, hi, Z1 + t - .01, Z1 + t, "plaster", wall, "Z", True); g.box(c, d, lo, hi, Z0 - t, Z0 - t + .01, "plaster", wall, "z", True)
        for c, d in zip(zs[:-1], zs[1:]): g.box(X0 - t, X0 - t + .01, lo, hi, c, d, "plaster", wall, "x", True); g.box(X1 + t - .01, X1 + t, lo, hi, c, d, "plaster", wall, "X", True)
    # the little house of the stairs, with the tank on it
    a, b, c, d, h = 2.75, X1, 3.2, Z1, 2.65; blue = hexc("#5f97a3")
    g.box(a, b, 0, h, c, d, "plaster", blue, "xz"); g.box(a - .22, b + .12, h, h + .13, c - .55, d + .12, "concrete", (1.1, 1.05, 1.0), "xXyYzZ")
    for q in ((a + .55, a + .61, 0, 2.05), (a + 1.41, a + 1.47, 0, 2.05), (a + .55, a + 1.47, 2.05, 2.11)): g.box(*q, c - .03, c + .02, "wood", hexc("#d8c08a"), "xXyYz")
    g.box(a + .61, a + 1.41, 0, 2.05, c - .012, c, "wood", hexc("#1f6b63"), "z")
    for y in (.15, .78, 1.41): g.box(a + .70, a + 1.32, y, y + .52, c - .024, c - .012, "wood", hexc("#2a8278"), "xXyYz")
    g.box(a + .50, a + 1.52, 0, .05, c - .35, c, "concrete", (1, 1, 1), "xXYz"); g.bulbs.append(dict(at=np.array([a + 1.95, 2.16, c - .16]), col=(1, .74, .42), size=.055, power=2.6, id="door")); g.bar((a + 1.95, 2.24, c), (a + 1.95, 2.24, c - .16), .012); g.mesh(S.lathe([(.02, .06), (.10, 0), (.105, 0), (.03, .075), (0, .08)], "metal", seg=12), hexc("#2f6b4f"), True, move(a + 1.95, 2.19, c - .16))
    tank(g, r, a + .95, h + .13, d - 1.2, 1.15); dish(g, r, a + 2.2, h + .13, c + .4); g.bar((a + .35, h, c + .2), (a + .35, h + 2.5, c + .2), .016); [g.bar((a + .35 - w, h + 2.5 - i * .16, c + .2), (a + .35 + w, h + 2.5 - i * .16, c + .2), .007) for i, w in enumerate((.32, .40, .46, .52, .58))]
    for z in (d - .60, d - .98): g.bar((a - .16, 0, z), (a - .16, h + .9, z), .018, tint=hexc("#8a4b32"), sides=5)
    for i in range(10): g.bar((a - .16, .25 + i * .29, d - .60), (a - .16, .25 + i * .29, d - .98), .012, tint=hexc("#8a4b32"), sides=4)
    # the cloth hangs between two bamboo poles
    sx, sy, sz = SCREEN["at"]; w, hh = SCREEN["w"] / 2, SCREEN["h"] / 2
    for s in (-1, 1): x = s * (w + .26); g.bar((x, 0, sz - .04), (x, 4.75, sz - .04), .042, "wood", BAMBOO, 8, False); [g.mesh(S.lathe([(.044, y), (.049, y + .012), (.044, y + .024)], "wood", seg=8), np.array(BAMBOO) * .7, True, move(x, 0, sz - .04)) for y in np.arange(.35, 4.7, .42)]; g.box(x - .16, x + .16, 0, .26, sz - .20, sz + .12, "brick", (1, 1, 1), "xXYzZ")
    for y, q in ((sy + hh + .13, .034), (sy - hh - .10, .028)): g.bar((-w - .42, y, sz - .03), (w + .42, y, sz - .03), q, "wood", BAMBOO, 8, False)
    for i in range(15): x = -w + .08 + (2 * w - .16) * i / 14; g.bar((x, sy + hh - .01, sz + .012), (x + .02, sy + hh + .16, sz + .01), .005, "cloth", WHITE, 3); g.bar((x, sy - hh + .01, sz + .012), (x - .02, sy - hh - .12, sz + .01), .005, "cloth", WHITE, 3)
    # rug, mattress under the quilt, cushions
    n = 13; zz = np.linspace(-3.55, .75, n); g.quad((-1.62, .012, .75), (1.62, .012, .75), (1.62, .012, -3.55), (-1.62, .012, -3.55), "rug", (1, 1, 1), uv=np.array([[.002, 0], [.498, 0], [.498, 1.33], [.002, 1.33]]) * 2.56)
    for s in (1, -1): [g.bar((x, .012, .75 if s > 0 else -3.55), (x + r.f(-.02, .02), .006, (.75 if s > 0 else -3.55) + s * r.f(.07, .11)), .005, "cloth", WHITE, 3) for x in np.arange(-1.60, 1.61, .062)]
    nu, nv = 21, 17; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv), indexing="ij"); f = lambda q: np.clip((1 - np.abs(q)) / .10, 0, 1) ** .5; rr = np.random.default_rng(4); bump = .012 * np.sin(u * 5 + v * 3) + .010 * np.sin(v * 7 - u * 4 + 1) + .008 * np.sin(u * 11 + 2)
    P = np.stack([v * 1.20, .02 + (.165 + bump) * np.minimum(f(u), f(v)), -1.55 + u * .98], -1); soft(g, P, "rug", (1.05, 1.05, 1.05), np.stack([(.502 + .248 * (v + 1)) * 2.56, (.5 + .41 * -u) * 2.56], -1))
    C = CLOTH; roll(g, .78, .115, move(-.60, .30, -.66) @ turn(6), C[0], C[1]); roll(g, .78, .115, move(.58, .30, -.70) @ turn(-9), C[7], C[1])
    pillow(g, .46, .46, .17, move(-.78, .40, -.88) @ turn(18) @ turn(-58, "x"), "rug", (1.1, 1.1, 1.1), (.502, .252, .122)); pillow(g, .44, .44, .17, move(-.30, .39, -.92) @ turn(-12) @ turn(-54, "x"), "cloth", C[9]); pillow(g, .46, .46, .17, move(.40, .40, -.90) @ turn(10) @ turn(-60, "x"), "rug", (1.1, 1.1, 1.1), (.627, .377, .122)); pillow(g, .42, .42, .16, move(.86, .38, -.93) @ turn(-20) @ turn(-52, "x"), "cloth", C[8])
    # what one needs for a film: tea for two, popcorn, a blanket
    put(crate(.62, .26, .40), 1.55, .02, -1.65, 78); T0 = lambda x, z: (1.55 + x, .28, -1.65 + z); q = cup(); g.join(q, move(*T0(-.06, .16))); g.join(cup(), move(*T0(.05, .06))); g.mesh(S.lathe([(.05, 0), (.13, .09), (.138, .09), (.12, .06), (0, .05)], "metal", seg=16), (.6, .61, .63), True, move(*T0(-.01, -.16)))
    for i in range(46): a_, q_ = r.f(0, 6.28), r.f(0, .10); y = .085 + .045 * (1 - (q_ / .10) ** 2) + r.f(-.006, .010); g.mesh(S.ball(r.f(.011, .016), "cloth", seg=5, rings=3), r.of([hexc("#fff3d0"), hexc("#ffe8b0"), hexc("#fff8e8")]), True, move(1.54 + np.cos(a_) * q_, .28 + y, -1.81 + np.sin(a_) * q_))
    g.spots["tea1"], g.spots["tea2"] = np.array(T0(-.06, .16)) + [0, .06, 0], np.array(T0(.05, .06)) + [0, .06, 0]
    # the projector on its boxes
    put(crate(.66, .34, .56), 0, 0, 1.75, 4); put(crate(.52, .36, .62, hexc("#8a6038")), .02, .34, 1.75, -3); p = projector(); g.join(p, move(0, .70, 1.72)); g.spots["projector"] = np.array([0, .70, 1.72])
    # a bed of rope with a blanket and two cushions, the telescope, pots
    q = charpai(); pillow(q, .62, .38, .15, move(0, .54, -.70) @ turn(3), "cloth", C[6]); pillow(q, .42, .42, .16, move(.04, .66, -.52) @ turn(25) @ turn(-35, "x"), "rug", (1.1, 1.1, 1.1), (.752, .127, .122)); put(q, -4.35, 0, -1.15, 9)
    put(telescope(), -4.45, 0, 2.15, 0, "telescope"); g.spots["eye"] = np.array([-4.45, 0, 2.15]) + (turn(0) @ [*telescope().spots["eye"], 1])[:3]
    for x, z, s in ((-4.95, -5.6, 1.15), (4.9, -5.55, 1.2), (4.95, -2.2, .95), (-5.0, 3.6, 1.0)): put(palm(R(int(x * 31 + z * 7) % 997), s), x, 0, z, r.f(0, 360))
    for x, z, s in ((-3.75, -5.95, 1.3), (-3.2, -6.05, 1.1), (3.55, -5.95, 1.25), (3.0, -6.05, 1.0), (4.2, -5.9, 1.1), (5.15, -3.4, 1.2), (5.1, -1.1, 1.3), (5.15, -.55, 1.0), (5.1, .55, 1.2), (5.15, 1.7, 1.1), (-5.2, .75, 1.2), (-5.15, 1.25, 1.0), (-5.2, -3.6, 1.3), (-5.1, -4.2, 1.1), (2.35, 2.95, 1.2), (2.35, 3.45, 1.0)): pot(g, r, x, 0, z, s * 1.35)
    bush(g, R(5), [(X0 - .02, 1.12, -4.9), (X0 + .05, 1.22, -3.7), (X0 - .05, 1.16, -2.5), (X0 + .08, .85, -2.0)], 620, .36); bush(g, R(6), [(a - .05, 2.86, c - .45), (a + .9, 2.92, c - .52), (a + 2.3, 2.86, c - .5)], 380, .27); bush(g, R(7), [(a - .1, 2.8, c - .42), (a - .16, 2.2, c - .30), (a - .10, 1.65, c - .16)], 210, .19); bush(g, R(8), [(X1 + .05, 1.15, -4.7), (X1 - .05, 1.24, -3.9), (X1 + .04, 1.14, -3.0)], 330, .30, (.95, .30, .05))
    # clothes that nobody took in, on the side
    q = Geo(); clothes(q, R(12), 0, 2.7, 2.02, 0); g.join(q, move(4.55, 0, 2.75) @ turn(90)); g.bar((4.55, 0, .05), (4.55, 2.10, .05), .024, "wood", BAMBOO, 6); g.bar((4.55, 0, 2.75), (4.55, 2.10, 2.75), .024, "wood", BAMBOO, 6)
    # oil lamps: a path to the cloth, and a row on the wall
    g.flames = []
    lamp = lambda x, y, z: (g.join(diya(), move(x, y, z)), g.flames.append(np.array([x, y + .052, z])))
    for i in range(6): [lamp(s * 1.98 + r.f(-.03, .03), 0, 1.05 - i * .86 + r.f(-.03, .03)) for s in (-1, 1)]
    for i in range(12): lamp(X0 + .55 + i * (X1 - X0 - 1.1) / 11, .98, Z0 - t / 2)
    # strings of light from pole to pole
    g.strings, g.kandils = [], []; top = 4.72; P0 = (-w - .26, top, sz - .04); P1 = (w + .26, top, sz - .04); roof = [(a + .1, h + 1.25, c - .1), (b, h + 1.2, c + .3)]; g.bar((a + .1, h, c - .1), (a + .1, h + 1.3, c - .1), .02, "wood", BAMBOO, 6)
    mast = [(X0 + .06, 3.95, 5.2), (X0 + .06, 4.0, -.4), (X1 - .06, 4.0, -1.2)]; [g.bar((x, 0, z), (x, y + .05, z), .03, "wood", BAMBOO, 7) for x, y, z in mast]
    for a_, b_, d_ in ((P0, P1, .16), (P0, mast[1], .42), (mast[1], mast[0], .40), (P1, mast[2], .40), (mast[2], roof[0], .38), (P0, mast[2], .75), (mast[1], roof[0], .70), (mast[1], P1, .78), (mast[0], roof[0], .55)):
        p = sag(a_, b_, d_, 21); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); m = int(L[-1] / .36); at = np.stack([np.interp((np.arange(m) + .5) * L[-1] / m, L, p[:, i]) for i in range(3)], 1); at[:, 1] -= .06; g.wires.append(dict(p=p, r=.006)); g.strings.append(dict(p=p, col=np.array([1, .66, .30]))); [g.bulbs.append(dict(at=q, col=(1, .66, .30), size=.032, power=.55, id="string")) for q in at]
    for i, (x, y, z) in enumerate(((-3.55, 2.95, -3.4), (3.45, 2.95, -3.6), (-4.35, 3.05, 1.3), (3.85, 3.05, .55), (-2.9, 3.35, 2.9))): g.kandils.append(dict(at=np.array([x, y, z]), c=[1, 0, 5, 3, 2][i], s=1.15)); g.wires.append(dict(p=np.array([(x, y + .2, z), (x, y + .75, z)], float), r=.003))
    return g


if __name__ == "__main__":
    import time; t = time.time(); g = build(); a = g.arrays(); small = a[5][a[6][:, 0]]
    print("triangles", len(a[6]), "small", int(small.sum()), "corners", len(a[0]), "bulbs", len(g.bulbs), "flames", len(g.flames), "wires", len(g.wires), "spots", {k: np.round(v, 2).tolist() for k, v in g.spots.items()}, round(time.time() - t, 1), "s")

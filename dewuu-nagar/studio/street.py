"""Dewuu Gali: 104 metres of street, from the roof with the switch (z = 0) to the crossing (z = -104)."""
import json, os
import numpy as np
from kit import *
import things as T

HERE = os.path.dirname(os.path.abspath(__file__))
FACE, ROAD, LEN = 5.5, 4.2, 104.0
LAMPS = [(-1 if i % 2 == 0 else 1, -6.0 - 10 * i) for i in range(10)]

# width, floors above the shops, kind of house, then what is on it. Signs: name, x along the wall, height, size
W = WALLS
LEFT_ = [
    (7.8, 2, "flat", dict(front="two", wall=W[0], shopkind=[0, 1], awn=[None, "cloth"], boards=[("adarsh", 2.15, 3.36, .95), ("medical", 5.75, 3.36)])),
    (5.0, 3, "flat", dict(wall=W[5], shopkind=2, awn="tin", boards=[("chai", 2.5, 3.40)], blades=[("chainame", 4.65, 5.2)])),
    (6.0, 2, "old", dict(wall=W[7], trim=hexc("#6b3a22"), shopkind=3, boards=[("sweets", 3.0, 3.28)])),
    (7.6, 3, "flat", dict(front="two", wall=W[3], shopkind=[4, 5], awn=["tarp", None], boards=[("mobile", 2.05, 3.36), ("lawyer", 5.6, 3.36)], blades=[("dewuuv", 7.2, 8.0)])),
    (6.2, 3, "flat", dict(front="gate", wall=W[9], blades=[("hotel", 5.7, 6.9)], boards=[("gali", 1.0, 2.75)])),
    (5.6, 2, "flat", dict(wall=W[2], shopkind=6, boards=[("studio", 2.8, 3.42)], posters=0)),
    (7.8, 2, "tiled", dict(front="two", wall=W[4], shopkind=[7, 8], awn=[None, "tin"], good=[None, "crates"], boards=[("garba", 2.1, 3.36), ("bank", 5.75, 3.36)])),
    (6.0, 3, "old", dict(wall=W[10], trim=hexc("#1f5a55"), shopkind=9, good="flowers", boards=[("flowers", 3.0, 3.42)])),
    (5.4, 2, "flat", dict(front="wall", wall=W[1], posters=3, boards=[("ilove", 2.7, 5.55, 1.15)])),
    (7.6, 3, "flat", dict(front="two", wall=W[8], shopkind=[1, 10], awn=[None, "cloth"], boards=[("clinic", 2.1, 3.36), ("travels", 5.6, 3.36)])),
    (5.4, 3, "flat", dict(wall=W[6], shopkind=11, boards=[("music", 2.7, 3.48)], blades=[("chainame", .5, 6.4)])),
    (7.4, 2, "tiled", dict(front="two", wall=W[0], shopkind=[5, 4], awn=["tin", None], boards=[("books", 2.05, 3.36), ("optic", 5.5, 3.36)])),
    (6.2, 3, "flat", dict(front="gate", wall=W[11], posters=2, boards=[("astro", 3.1, 5.3)])),
    (7.4, 3, "flat", dict(front="two", wall=W[3], shopkind=[3, 2], awn=["cloth", "tarp"], boards=[("bakery", 2.05, 3.36), ("ledrow", 5.45, 3.30, .85)])),
    (6.0, 2, "old", dict(wall=W[4], trim=hexc("#5a2f1c"), shopkind=9, good="flowers", boards=[("tailor", 3.0, 3.42)])),
    (7.0, 3, "flat", dict(front="two", wall=W[9], shopkind=[8, 0], boards=[("mobile", 1.95, 3.36), ("medical", 5.1, 3.36)], blades=[("hotel", 6.5, 7.0)])),
]
RIGHT_ = [
    (6.2, 3, "flat", dict(wall=W[7], shopkind=7, awn="cloth", boards=[("tailor", 3.1, 3.42)])),
    (7.6, 2, "tiled", dict(front="two", wall=W[2], shopkind=[3, 5], awn=[None, "tin"], boards=[("bakery", 2.05, 3.36), ("books", 5.6, 3.36)], good=[None, "chairs"])),
    (5.4, 3, "flat", dict(wall=W[4], shopkind=1, boards=[("clinic", 2.7, 3.42)], blades=[("ilove", 4.9, 6.0, .7)])),
    (6.4, 2, "old", dict(front="gate", wall=W[0], trim=hexc("#7a2c22"), posters=2, boards=[("tuition", 1.2, 2.1)])),
    (7.6, 3, "flat", dict(front="two", wall=W[10], shopkind=[10, 4], awn=["cloth", None], boards=[("travels", 2.05, 3.36), ("optic", 5.6, 3.36)], blades=[("dewuuv", .5, 7.6)])),
    (5.6, 2, "tiled", dict(front="gate", wall=hexc("#b5403a"), boards=[("post", 2.8, 3.42)])),
    (6.0, 3, "flat", dict(wall=W[6], shopkind=2, awn="tarp", boards=[("ledrow2", 3.0, 3.34)], blades=[("chainame", 5.5, 5.6)])),
    (7.6, 2, "flat", dict(front="two", wall=W[5], shopkind=[8, 6], good=["crates", None], awn=["tin", None], boards=[("bank", 2.05, 3.36), ("astro", 5.6, 3.42, .9)])),
    (6.0, 3, "old", dict(wall=W[8], trim=hexc("#7b4a2a"), shopkind=3, boards=[("sweets", 3.0, 3.30, .92)])),
    (5.4, 3, "flat", dict(front="wall", wall=W[1], posters=3, boards=[("nopark", .75, 2.2), ("music", 2.9, 5.7, 1.1)])),
    (7.8, 2, "flat", dict(front="two", wall=W[3], shopkind=[0, 9], good=[None, "flowers"], boards=[("adarsh", 2.15, 3.36, .92), ("garba", 5.8, 3.36)])),
    (5.8, 3, "flat", dict(wall=W[11], shopkind=5, awn="tin", boards=[("books", 2.9, 3.40)], blades=[("hotel", .5, 7.0)])),
    (7.4, 2, "tiled", dict(front="two", wall=W[0], shopkind=[1, 7], awn=["cloth", None], boards=[("medical", 2.0, 3.36), ("lawyer", 5.4, 3.36)])),
    (6.0, 3, "flat", dict(front="gate", wall=W[2], posters=2, boards=[("tuition", 4.9, 2.1)], blades=[("dewuuv", 5.5, 7.8)])),
    (7.4, 3, "flat", dict(front="two", wall=W[7], shopkind=[4, 10], awn=[None, "tarp"], boards=[("mobile", 2.0, 3.36), ("clinic", 5.4, 3.36)])),
    (5.8, 2, "old", dict(wall=W[5], trim=hexc("#28456e"), shopkind=9, good="flowers", boards=[("flowers", 2.9, 3.42, .95)])),
]


def sag(a, b, d, n=9):
    t = np.linspace(0, 1, n)[:, None]; p = np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t; p[:, 1] -= d * (4 * t * (1 - t))[:, 0]; return p


def build(table):
    g = Geo(); r = R(2210); houses = []
    for side, plan in ((-1, LEFT_), (1, RIGHT_)):
        z = -.6
        for i, (w, fl, style, k) in enumerate(plan):
            h = house(R(100 + i * 7 + (side > 0) * 501), w, fl, table, style=style, **k); back = R(i + side * 40)
            jut = back.f(-.12, .10)
            g.join(h, LEFT(-FACE + jut, z) if side < 0 else RIGHT(FACE - jut, z - w)); houses.append((side, z, w, h.H)); z -= w + .06
        print("side", side, "ends at", round(z, 1))
    # road, kerb, footpath
    n = 13; zs = np.linspace(.5, -LEN - 2, n * 2 + 1)
    for a, b in zip(zs[:-1], zs[1:]):
        g.quad((-ROAD, 0, a), (ROAD, 0, a), (ROAD, 0, b), (-ROAD, 0, b), "road", uv=np.array([[-ROAD, -a], [ROAD, -a], [ROAD, -b], [-ROAD, -b]]))
        for s in (-1, 1):
            x0, x1 = sorted((s * ROAD, s * (ROAD + .16))); y0, y1 = sorted((s * (ROAD + .16), s * (FACE + .3)))
            g.quad((x0, .14, a), (x1, .14, a), (x1, .14, b), (x0, .14, b), "concrete"); g.quad((y0, .14, a), (y1, .14, a), (y1, .14, b), (y0, .14, b), "pave", uv=np.array([[y0, -a], [y1, -a], [y1, -b], [y0, -b]]))
            q = (s * ROAD, 0, b), (s * ROAD, 0, a), (s * ROAD, .14, a), (s * ROAD, .14, b)
            g.quad(*(q if s < 0 else (q[1], q[0], q[3], q[2])), "concrete", (.9, .9, .9))
    # lamps, and the poles with the cables
    for s, z in LAMPS:
        T_ = move(s * (ROAD + .25), .14, z) @ turn(-90 * s); q = T.lamp(); g.join(q, T_); g.spots[f"lamp{LAMPS.index((s, z))}"] = g.spots.pop("lamp")
    P = {-1: [-11.5, -31.5, -52, -72, -93], 1: [-9.5, -30.5, -51, -71, -91.5]}
    for s in (-1, 1):
        for i, z in enumerate(P[s]): g.join(T.pole(R(i + s), box=(s, i) in ((1, 1), (-1, 3))), move(s * (ROAD + .55), .14, z))
        ends = [(s * (ROAD + .9), 9.4, 1.0)] + [(s * (ROAD + .55), 7.6, z) for z in P[s]] + [(s * (ROAD + .4), 7.8, -LEN - 3)]
        for a, b in zip(ends[:-1], ends[1:]):
            for k, (dx, dy) in enumerate(((-.52, -.20), (-.2, -.20), (.2, -.20), (.52, -.20), (-.35, -.80), (.1, -.80), (.45, -.80))):
                g.wires.append(dict(p=sag((a[0] + dx, a[1] + dy, a[2]), (b[0] + dx, b[1] + dy, b[2]), r.f(.35, .95)), r=.010 if k < 4 else .016))
        for i, z in enumerate(P[s]):       # to the houses
            for _ in range(5): g.wires.append(dict(p=sag((s * (ROAD + .55), 7.4 - r.f(0, .8), z), (s * (FACE - .03), r.f(3.9, 8.5), z + r.f(-6, 6)), r.f(.1, .5), 7), r=.008))
            for _ in range(2): g.wires.append(dict(p=sag((s * (ROAD + .55), 7.3, z), (-s * (FACE - .1), r.f(6.0, 8.6), z + r.f(-5, 5)), r.f(.3, .8), 11), r=.011))
    # strings of light from roof to roof, with paper lanterns in the first half and umbrellas in the second
    g.strings, g.kandils, g.umbrellas = [], [], []
    warm, party = [(1, .66, .30)], [(1, .16, .10), (1, .62, .10), (.15, 1, .35), (.18, .42, 1), (1, .18, .70)]
    z = -4.5; k = 0
    while z > -LEN + 2:
        y0, y1 = r.f(6.9, 8.0), r.f(6.9, 8.0); dz = r.f(-2.2, 2.2); p = sag((-FACE + .05, y0, z), (FACE - .05, y1, z + dz), r.f(.55, 1.0), 15); L = np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
        cols = party if k % 3 == 2 else warm; g.wires.append(dict(p=p, r=.007)); m = int(L / .33); run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        b = np.stack([np.interp(np.arange(m) * .33 + .16, run, p[:, i]) for i in range(3)], 1); b[:, 1] -= .055
        g.strings.append(dict(p=p, col=np.mean(cols, 0), z=z)); [g.bulbs.append(dict(at=q, col=cols[i % len(cols)], size=.030, power=.55, id="string")) for i, q in enumerate(b)]
        if -56 < z < -12 and k % 2 == 1:
            for u in (r.f(.22, .30), r.f(.46, .54), r.f(.70, .78)):
                i = u * run[-1]; q = np.array([np.interp(i, run, p[:, j]) for j in range(3)]); g.kandils.append(dict(at=q - [0, .45, 0], c=r.i(0, 5), s=r.f(.85, 1.2)))
        z -= r.f(3.2, 4.2); k += 1
    for i in range(10):
        for j in range(5):
            z = -61.5 - i * 2.35 + r.f(-.3, .3); x = -3.6 + j * 1.8 + (.9 if i % 2 else 0) - .45 + r.f(-.15, .15); g.umbrellas.append(dict(at=np.array([x, 5.95 + r.f(-.35, .35) + .25 * np.cos((x) * .6), z]), c=(i * 3 + j * 2) % 7, s=r.f(.95, 1.1), tilt=r.f(-.16, .16)))
    # the things of the two of them
    foot = .14; put = lambda q, x, z, a, y=foot, n="": (g.join(q, move(x, y, z) @ turn(a)), g.spots.update({n + "at": np.array([x, y, z])}) if n else None)
    put(T.tea(R(3)), -4.72, -10.9, 90, n="tea-"); put(T.bench(), -3.55, -12.9, 88, 0); put(T.bench(1.3, hexc("#8a2f2a")), -3.35, -9.0, 97, 0)
    put(T.booth(), -4.78, -29.6, 90, n="booth-"); put(T.letterbox(), 4.75, -39.6, -90, n="box-"); put(T.newsstand(), 4.72, -66.5, -90, n="news-")
    g.cars = []
    for kind, x, z, a in (("rick", 3.15, -20.5, 6), ("rick", -3.1, -44.5, 183), ("rick2", 3.2, -57.5, 176), ("rick", -3.2, -83, 4)):
        q = T.rickshaw() if kind == "rick" else T.rickshaw(hexc("#f5b301"), hexc("#1b5e20"), hexc("#c99700")); put(q, x, z, a, 0, n=f"rick{len(g.cars)}-"); g.cars.append((x, z, a))
    for x, z, a, c in ((3.35, -13.2, 74, "#0f8a8a"), (3.4, -14.3, 78, "#b3202c"), (-3.35, -22.6, -70, "#e6e2d6"), (-3.4, -36.2, -74, "#1c1c22"), (3.4, -34.3, 72, "#d9a400"), (3.35, -46.7, 80, "#1c4f8a"), (-3.4, -61.0, -72, "#b3202c"), (3.35, -78.5, 74, "#0f8a8a"), (-3.35, -76.0, -76, "#d6d2c6"), (3.35, -89.6, 70, "#8a1f5a")):
        put(T.scooter(hexc(c)), x, z, a, 0)
    g.houses = houses
    return g


if __name__ == "__main__":
    import time; t = time.time(); table = json.load(open(f"{HERE}/art/signs.json")); g = build(table); a = g.arrays(); small = a[5][a[6][:, 0]]
    print("triangles", len(a[6]), "of them small", int(small.sum()), "corners", len(a[0]), "windows", len(g.windows), "lit", sum(w["lit"] > 0 for w in g.windows), "signs", len(g.signs), "bulbs", len(g.bulbs), "tubes", len(g.tubes), "wires", len(g.wires), "shops", len(g.shops), "lanterns", len(g.kandils), "umbrellas", len(g.umbrellas), round(time.time() - t, 1), "s")

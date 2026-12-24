"""The domed room with eight sides: one side is modelled, the room is that side eight times.
Local: the wall stands in the plane z = 0 and looks to +z, the middle of the room is at (0, 0, A)."""
from shapes import *
from gallery import grow, inlay, boss, column

A = 4.30                                  # middle of the room to a wall
H = A * np.tan(np.pi / 8)                 # half the width of a side
TOP = 4.86                                # where the dome starts
DOME = 3.70                               # its height
EYE = 0.17                                # how much of it stays open at the top
DOOR = dict(a=1.12, spring=2.76, apex=3.74, foils=4, tip=.17)
SILL = 1.06                               # the glowing stone starts here


def arch(floor=0.0, **k):
    return opening(DOOR["a"], DOOR["spring"], DOOR["apex"], floor=floor, foils=DOOR["foils"], tip=DOOR["tip"], **k)


def dome_curve(n=18):
    p = np.linspace(0, np.pi / 2 - np.arcsin(EYE), n + 1)
    return np.cos(p), TOP + DOME * np.sin(p), p


def gore():
    """one eighth of the dome: cos shrinks it towards the open eye"""
    n = 18
    c, y, p = dome_curve(n)
    run = np.concatenate([[0], np.cumsum(np.hypot(np.diff(A * c), np.diff(y)))])
    m = Mesh()
    for k in range(3):                    # three rings of painted fields
        i = np.arange(k * 6, k * 6 + 7)
        P, N, U = [], [], []
        for s in (-1, 0, 1):
            P.append(np.stack([s * H * c[i], y[i], A * (1 - c[i])], 1))
            N.append(unit(np.stack([np.zeros(7), -np.sin(p[i]) * A, np.cos(p[i]) * DOME], 1)))
            U.append(np.stack([.5 + s * .5 * H * c[i] / 1.75, run[i] / 3.5 * 1.0 + .0], 1))
        P, N, U = np.concatenate(P), np.concatenate(N), np.concatenate(U)
        F = []
        for s in range(2):
            a = np.arange(6) + s * 7
            F += [np.stack([a, a + 7, a + 8], 1), np.stack([a, a + 8, a + 1], 1)]
        m.join(fix(Mesh().add(P, N, U, np.concatenate(F), "vault")))
    # golden ribs where two parts meet, and thin rings between the fields
    rib = [(-H * c[i], y[i] - .01, A * (1 - c[i])) for i in range(0, n + 1)]
    m.join(tube(rib, .036, "gold", seg=6))
    for k in (6, 12, 18):
        r = .022 if k < 18 else .05
        m.join(tube([(s * H * c[k], y[k] - .01, A * (1 - c[k])) for s in (-1, -.5, 0, .5, 1)], r, "gold", seg=6))
    return m


def cornice():
    p = [(0, 4.42), (.030, 4.432), (.036, 4.47), (.012, 4.49), (.012, 4.53), (.060, 4.56), (.115, 4.62), (.140, 4.68), (.150, 4.685), (.150, 4.715),
         (.215, 4.76), (.232, 4.795), (.232, TOP), (.200, TOP), (.02, TOP), (0, TOP)]
    m = Mesh()
    m.join(sweep(p, -H - .02, H + .02, "marble", sharp=30, uv=.36), turn(-90))
    m.join(sweep([(.150, 4.690), (.158, 4.700), (.150, 4.710)], -H, H, "gold", sharp=80), turn(-90))
    m.join(sweep([(.012, 4.495), (.022, 4.510), (.012, 4.525)], -H, H, "gold", sharp=80), turn(-90))
    return m.one()


def side():
    """a wall with a tall open arch, a column in its left corner and its part of dome and floor"""
    m = Mesh()
    door = arch()
    m.join(slab(box(-H - .05, 0, H + .05, 4.55).difference(door), -.36, 0, "marble", bevel=.016, uv=.36))
    m.join(slab(grow(door, .095).difference(grow(door, .012)).intersection(box(-H, .165, H, 9)), 0, .020, "marble", bevel=.008, uv=.36))
    m.join(slab(grow(door, .135).difference(grow(door, .115)).intersection(box(-H, .165, H, 9)), .008, .008, "gold", sides=False))
    field = box(-H + .24, 2.66, H - .24, 4.26).difference(grow(door, .19))
    m.join(inlay(field, .0025, uv=.55))
    for sx in (-1, 1):
        a, b = sorted((sx * 1.315, sx * (H - .20)))
        m.join(inlay(box(a, .34, b, 2.52), .0025, uv=.55, uvo=(.3, .1)))
        a, b = sorted((sx * DOOR["a"], sx * H))
        m.join(slab(box(a, 0, b, .165), 0, .045, "onyx", bevel=.014))
        m.join(boss(.15), move(sx * 1.24, 3.93, .004))
    m.join(column(4.42 - .165, r=.086), move(-H, .165, .055))
    m.join(slab(box(-.17, -.17, .17, .17), 0, .165, "onyx", bevel=.012), move(-H, 0, .055) @ turn(-90, "x"))
    m.join(cornice())
    m.join(gore())
    m.join(Mesh().add([(0, 0, A), (-H, 0, 0), (H, 0, 0)], [(0, 1, 0)] * 3, [(0, A), (-H, 0), (H, 0)], [(0, 1, 2)], "floor"))
    m.join(quad((-DOOR["a"], 0, -.36), (DOOR["a"], 0, -.36), (DOOR["a"], 0, 0), (-DOOR["a"], 0, 0), "floor", uv=((-1.12, -.36), (1.12, -.36), (1.12, 0), (-1.12, 0))))
    return fix(m)


def fill():
    """what closes the arch below the glowing stone"""
    m = Mesh()
    a = DOOR["a"]
    m.join(slab(box(-a, 0, a, SILL - .02), -.30, -.13, "marble", bevel=.012, uv=.36))
    for sx in (-1, 1):
        x0, x1 = sorted((sx * .06, sx * .98))
        g = box(x0, .17, x1, .93)
        p = quad((x0, .17, -.1275), (x1, .17, -.1275), (x1, .93, -.1275), (x0, .93, -.1275), "dado", uv=((0, 0), (1, 0), (1, 1), (0, 1)) if sx > 0 else ((1, 0), (0, 0), (0, 1), (1, 1)))
        p.join(slab(g.buffer(.030, join_style=2).difference(g.buffer(.012, join_style=2)), -.1275, -.1275, "onyx", sides=False))
        m.join(p.one())
    p = [(0, SILL - .12), (.03, SILL - .10), (.04, SILL - .06), (.075, SILL - .03), (.075, SILL), (-.06, SILL), (-.06, SILL - .01)]
    m.join(sweep(p, -a, a, "marble", sharp=30, uv=.36), move(0, 0, -.13) @ turn(-90))
    return m


def panel():
    """the thin slab of marble that lets the light through"""
    g = arch(floor=SILL - .02)
    x0, y0, x1, y1 = g.bounds
    m = Mesh()
    for p in polys(g):
        r = np.array(orient(p, 1.0).exterior.coords)[:-1]
        tri = earcut.triangulate_float64(r, np.array([len(r)], np.uint32)).reshape(-1, 3)
        m.add(np.c_[r, np.full(len(r), -.15)], np.tile([0, 0, 1], (len(r), 1)), (r - [x0, y0]) / [x1 - x0, y1 - y0], tri, "glow")
    return fix(m)


def at(j):
    """side j: 0 is straight ahead, 4 is where we come in"""
    return turn(-45 * j) @ move(0, 0, -A)


if __name__ == "__main__":
    for f in (side, fill, panel):
        m = f(); P, N, U, F, M = m.arrays()
        from collections import Counter
        print(f.__name__, "vertices", len(P), "triangles", len(F), "pieces", m.pieces, Counter(M).most_common(), P.min(0).round(2), P.max(0).round(2))
    b = arch(floor=SILL - .02).bounds
    print("half width of a side", round(H, 3), "panel", [round(v, 3) for v in b], "ratio", round((b[2] - b[0]) / (b[3] - b[1]), 3))

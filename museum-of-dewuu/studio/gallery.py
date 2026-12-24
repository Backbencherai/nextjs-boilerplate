"""The long gallery: one module of two bays, repeated along the hall.
Bay A has a picture on the left and a window on the right, bay B the other way round."""
from shapes import *

B = 5.6        # length of one bay
W = 3.4        # middle of the hall to the wall
T = 0.60       # thickness of an arch screen
SPRING = 4.78  # where the vault starts
RISE = 2.35
HALF = B / 2 - T / 2


def grow(g, d):
    """the shape, a little bigger, with as few corners as the eye allows"""
    return g.buffer(d, join_style=1, quad_segs=2).simplify(.0035)


def vault_curve(n=28, inset=0.0):
    a = np.linspace(0, np.pi, n + 1)
    return np.stack([(W - inset) * np.cos(a), SPRING + (RISE - inset) * np.sin(a)], 1)


def inlay(g, z, mat="spandrel", uv=0.55, line=0.022, uvo=(0, 0)):
    """stone inlay is flat: a field of flowers with a thin dark line around it"""
    m = slab(g, z, z, mat, uv=uv, uvo=uvo, sides=False)
    m.join(slab(g.buffer(line + .014, join_style=2).difference(g.buffer(.014, join_style=2)), z, z, "onyx", sides=False))
    return m.one()


def boss(r=0.24):
    """a golden lotus on the stone"""
    m = Mesh()
    for k, (rad, h, n) in enumerate(((1.0, .034, 12), (.66, .072, 9))):
        p = lathe([(r * rad, 0), (r * rad * .95, h * .62), (r * rad * .62, h), (r * rad * .2, h * .86)], "gold", seg=n * 3, lobes=n, depth=.24, start=k * .3, sharp=70)
        m.join(p)
    m.join(lathe([(r * .20, .05), (r * .18, .095), (0.0005, .118)], "gold", seg=12, sharp=80))
    out = Mesh()
    return out.join(m, turn(90, "x")).one()      # from standing up to looking at us


def column(h, r=0.075, mat="marble"):
    """a slender Mughal column that grows out of a lotus"""
    m = Mesh()
    m.join(lathe([(r * 2.0, 0), (r * 2.0, .05), (r * 1.75, .065), (r * 1.9, .09)], mat, seg=18))
    m.join(lathe([(r * 1.25, .09), (r * 1.90, .17), (r * 1.80, .26), (r * 1.10, .40)], mat, seg=27, lobes=9, depth=.20, sharp=70))
    m.join(lathe([(r * 1.22, .392), (r * 1.30, .41), (r * 1.22, .428)], "gold", seg=12, sharp=80))
    m.join(lathe([(r * 1.10, .42), (r * 1.02, h * .5), (r * .90, h - .50)], mat, seg=24, lobes=12, depth=.10, sharp=70))
    m.join(lathe([(r * 1.02, h - .512), (r * 1.10, h - .49), (r * 1.02, h - .468)], "gold", seg=12, sharp=80))
    m.join(lathe([(r * .92, h - .48), (r * 1.15, h - .38), (r * 1.95, h - .19), (r * 1.75, h - .08)], mat, seg=27, lobes=9, depth=.20, sharp=70))
    m.join(slab(box(-r * 2.1, -r * 2.1, r * 2.1, r * 2.1), 0, .085, mat, bevel=.012), move(0, h - .085, 0) @ turn(-90, "x"))
    return m.one()


def screen():
    """an arch across the hall, the same from both sides"""
    m = Mesh()
    door = opening(2.62, 3.32, 5.62, foils=4, tip=.17)
    # rounded on top like the vault, so it is beautiful on its way up too
    round_ = vault_curve(30, inset=-.05)
    wall = Polygon(np.concatenate([[(W + .05, 0)], round_, [(-W - .05, 0)]])).difference(door)
    m.join(slab(wall, -T / 2, T / 2, "marble", bevel=.022, uv=.36, back=True))
    vault = Polygon(np.concatenate([[(W, 0)], vault_curve(40), [(-W, 0)]]))
    band = grow(door, .15).difference(grow(door, .02)).intersection(box(-W, 3.32, W, 9))
    line = grow(door, .205).difference(grow(door, .18)).intersection(box(-W, 3.32, W, 9))
    field = vault.buffer(-.17).intersection(box(-W, 3.62, W, 9)).difference(grow(door, .29))
    hole = [Polygon(np.stack([sx * 2.02 + .31 * np.cos(a), 5.72 + .31 * np.sin(a)], 1)) for sx in (-1, 1) for a in [np.linspace(0, 2 * np.pi, 33)[:-1]]]
    for h in hole: field = field.difference(h)
    post = box(2.84, .42, 3.20, 3.02)
    face = Mesh()
    face.join(slab(band, T / 2, T / 2 + .026, "marble", bevel=.010, uv=.36))
    face.join(slab(line, T / 2 + .010, T / 2 + .010, "gold", sides=False))
    face.join(inlay(field, T / 2 + .0025, uv=.42))
    for sx in (-1, 1):
        face.join(boss(.25), move(sx * 2.02, 5.72, T / 2))
        p = post if sx > 0 else box(-3.20, .42, -2.84, 3.02)
        face.join(inlay(p, T / 2 + .0025, uv=.55, uvo=(.1, .2)))
        face.join(slab(box(min(sx * 2.60, sx * W), 0, max(sx * 2.60, sx * W), .17), T / 2, T / 2 + .045, "onyx", bevel=.014))
    m.join(face)
    m.join(face, turn(180))
    for sx in (-1, 1):
        # the foot of the pier inside the doorway
        m.join(slab(box(-T / 2 - .045, 0, T / 2 + .045, .17), 0, .045, "onyx", bevel=.014), move(sx * 2.62, 0, 0) @ turn(-90 * sx))
        for sz in (-1, 1):
            m.join(column(3.32 - .17), move(sx * 2.535, .17, sz * .165))
    return m


def rail(y0, y1, deep, mat="marble", a=-HALF, b=HALF):
    """a moulding along a wall (local x is along the wall, z looks into the hall)"""
    h = y1 - y0
    p = [(0, y0), (deep * .45, y0 + h * .10), (deep * .62, y0 + h * .28), (deep * .55, y0 + h * .42), (deep, y0 + h * .62), (deep, y0 + h * .88), (deep * .8, y1), (0, y1)]
    m = sweep(p, a, b, mat, sharp=30, uv=.36)
    out = Mesh()
    return out.join(m, turn(-90))   # +x of the profile becomes +z of the wall


def cornice():
    p = [(0, 4.36), (.030, 4.372), (.036, 4.41), (.012, 4.43), (.012, 4.47), (.060, 4.50), (.115, 4.56), (.140, 4.62), (.150, 4.625), (.150, 4.655),
         (.215, 4.70), (.232, 4.735), (.232, 4.80), (.200, 4.80), (.190, 4.755), (0, 4.755)]
    m = Mesh()
    s = sweep(p, -HALF, HALF, "marble", sharp=30, uv=.36)
    m.join(s, turn(-90))
    g = sweep([(.150, 4.630), (.158, 4.640), (.150, 4.650)], -HALF, HALF, "gold", sharp=80)
    m.join(g, turn(-90))
    g = sweep([(.012, 4.435), (.022, 4.450), (.012, 4.465)], -HALF, HALF, "gold", sharp=80)
    m.join(g, turn(-90))
    return m.one()


def panels(xs, w=.84):
    """flowers of coloured stone, set into the wall under every picture"""
    m = Mesh()
    for i, x in enumerate(xs):
        g = box(x - w / 2, .235, x + w / 2, 1.015)
        u0, u1 = (1, 0) if i % 2 else (0, 1)
        p = quad((x - w / 2, .235, .0025), (x + w / 2, .235, .0025), (x + w / 2, 1.015, .0025), (x - w / 2, 1.015, .0025), "dado", uv=((u0, 0), (u1, 0), (u1, 1), (u0, 1)))
        p.join(slab(g.buffer(.030, join_style=2).difference(g.buffer(.012, join_style=2)), .0025, .0025, "onyx", sides=False))
        m.join(p.one())
    return m


def base(gap=0.0):
    """foot, rail and cornice of a wall; a tall window leaves a gap in the rail"""
    m = Mesh()
    m.join(slab(box(-HALF, 0, HALF, .16), 0, .045, "onyx", bevel=.014))
    for a, b in ([(-HALF, -gap), (gap, HALF)] if gap else [(-HALF, HALF)]):
        m.join(rail(1.075, 1.185, .060, a=a, b=b))
        m.join(slab(box(a, 1.052, b, 1.066), .006, .006, "gold", sides=False))
    m.join(cornice())
    return m


def niche_wall():
    """a wall with a silk niche for a picture"""
    m = Mesh()
    hole = opening(1.86, 2.98, 4.02, floor=1.26, foils=4, tip=.17)
    m.join(slab(box(-HALF - .04, 0, HALF + .04, SPRING + .05).difference(hole), -.10, 0, "marble", bevel=.016, uv=.36))
    m.join(slab(grow(hole, .02), -.09, -.09, "silk", uv=.62, sides=False))
    m.join(slab(grow(hole, .095).difference(grow(hole, .012)), 0, .020, "marble", bevel=.008, uv=.36))
    m.join(slab(grow(hole, .135).difference(grow(hole, .115)), .008, .008, "gold", sides=False))
    field = box(-HALF + .16, 2.62, HALF - .16, 4.26).difference(grow(hole, .20))
    m.join(inlay(field, .0025, uv=.55))
    for sx in (-1, 1):
        g = box(min(sx * 2.12, sx * (HALF - .16)), 1.36, max(sx * 2.12, sx * (HALF - .16)), 2.50)
        m.join(inlay(g, .0025, uv=.55, uvo=(.3, .1)))
    m.join(panels(np.linspace(-1.92, 1.92, 5)))
    m.join(base())
    return m


CELL = .172


def hearts(shape):
    """the stone screen in the windows: moonlight falls through a few hundred little hearts"""
    solid, h = shape, Polygon(heart(CELL * .86, 20))
    small = Polygon(np.stack([np.cos(np.linspace(0, 2 * np.pi, 9)[:-1]) * .014, np.sin(np.linspace(0, 2 * np.pi, 9)[:-1]) * .014], 1))
    from shapely.affinity import translate
    from shapely.ops import unary_union
    inner = shape.buffer(-.045)
    x0, y0, x1, y1 = shape.bounds
    holes, row, y = [], 0, y0 + .13
    while y < y1:
        for i in range(-12, 13):
            x = (i + (row % 2) * .5) * CELL
            q = translate(h, x, y)
            if inner.contains(q): holes.append(q)
            d = translate(small, x + CELL / 2, y + CELL * .34)
            if inner.contains(d.buffer(.01)): holes.append(d)
        y += CELL * .80
        row += 1
    return solid.difference(unary_union(holes)), len(holes)


def window_wall():
    """a wall with a tall window behind a carved stone screen"""
    m = Mesh()
    hole = opening(1.16, 2.98, 4.02, floor=.44, foils=3, tip=.17)
    m.join(slab(box(-HALF - .04, 0, HALF + .04, SPRING + .05).difference(hole), -.40, 0, "marble", bevel=.016, uv=.36))
    lattice, n = hearts(hole.buffer(.01))
    m.join(slab(lattice, -.235, -.190, "jali", side="jali", uv=.36, bevel=0))
    m.join(slab(grow(hole, .095).difference(grow(hole, .012)), 0, .020, "marble", bevel=.008, uv=.36))
    m.join(slab(grow(hole, .135).difference(grow(hole, .115)), .008, .008, "gold", sides=False))
    field = box(-HALF + .16, 2.62, HALF - .16, 4.26).difference(grow(hole, .20))
    m.join(inlay(field, .0025, uv=.55))
    for sx in (-1, 1):
        g = box(min(sx * 1.46, sx * (HALF - .16)), 1.36, max(sx * 1.46, sx * (HALF - .16)), 2.50)
        m.join(inlay(g, .0025, uv=.55, uvo=(.3, .1)))
    m.join(panels([-1.92, 1.92]))
    m.join(base(gap=1.30))
    return m


def ceiling(z0, z1):
    """four painted panels across the vault, two along it"""
    n = 32
    c = vault_curve(n)
    t = np.linspace(0, np.pi, n + 1)
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    nrm = -unit(np.stack([np.cos(t) / W, np.sin(t) / RISE], 1))
    m = Mesh()
    for j in range(2):
        za, zb = z0 + (z1 - z0) * j / 2, z0 + (z1 - z0) * (j + 1) / 2
        for i in range(4):
            k = np.arange(i * 8, i * 8 + 9)
            P = np.concatenate([np.c_[c[k], np.full(9, z)] for z in (za, zb)])
            N = np.concatenate([np.c_[nrm[k], np.zeros(9)]] * 2)
            U = np.concatenate([np.c_[run[k] / run[-1] * 4, np.full(9, v)] for v in (j, j + 1)])
            a = np.arange(8)
            F = np.concatenate([np.stack([a, a + 1, a + 10], 1), np.stack([a, a + 10, a + 9], 1)])
            m.join(fix(Mesh().add(P, N, U, F, "vault")))
    return m


def module():
    m = Mesh()
    left = lambda z: move(-W, 0, z) @ turn(90)
    right = lambda z: move(W, 0, z) @ turn(-90)
    art, win = niche_wall(), window_wall()
    s = screen()
    m.join(s)
    m.join(s, move(0, 0, -B))
    m.join(art, left(-B / 2)).join(win, right(-B / 2))
    m.join(win, left(-1.5 * B)).join(art, right(-1.5 * B))
    m.join(ceiling(-T / 2, -B + T / 2)).join(ceiling(-B - T / 2, -2 * B + T / 2))
    return m


def floor():
    return quad((-W, 0, 0), (W, 0, 0), (W, 0, -2 * B), (-W, 0, -2 * B), "floor", uv=((0, 0), (1, 0), (1, 2), (0, 2)))


def hundi():
    """a hanging lamp: a glass bell in a brass crown"""
    glass = lathe([(.050, .02), (.105, .035), (.150, .09), (.172, .17), (.165, .26), (.140, .34), (.128, .42), (.150, .50), (.186, .555)], "glass", seg=22, sharp=80)
    brass = Mesh()
    brass.join(lathe([(.0005, -.095), (.016, -.085), (.022, -.065), (.012, -.045), (.030, -.02), (.056, 0), (.060, .02), (.048, .035)], "brass", seg=16, sharp=50))
    brass.join(lathe([(.186, .545), (.200, .552), (.203, .575), (.190, .59), (.182, .575)], "brass", seg=24, sharp=50))
    for k in range(3):
        a = k * 2 * np.pi / 3
        brass.join(tube([(np.sin(a) * .192, .58, np.cos(a) * .192), (np.sin(a) * .13, .80, np.cos(a) * .13), (np.sin(a) * .03, 1.02, np.cos(a) * .03)], .006, "brass", seg=5))
    brass.join(lathe([(.0005, 1.0), (.045, 1.01), (.050, 1.035), (.030, 1.06), (.012, 1.075), (.012, 1.10)], "brass", seg=14, sharp=50))
    chain = Mesh()
    top = SPRING + RISE - 4.02
    n = 26
    for i in range(n):
        y0 = 1.10 + (top - 1.10) * i / n
        chain.join(lathe([(.0045, y0), (.0105, y0 + .018), (.0045, y0 + (top - 1.10) / n)], "brass", seg=5, sharp=80))
    chain.join(lathe([(.012, top - .10), (.05, top - .07), (.085, top - .02), (.09, top + .02)], "brass", seg=16, sharp=50))
    return glass, brass.join(chain)


if __name__ == "__main__":
    m = module()
    P, N, U, F, M = m.arrays()
    from collections import Counter
    print("vertices", len(P), "triangles", len(F), "pieces", m.pieces, Counter(M).most_common())
    print(P.min(0), P.max(0), hearts(opening(1.17, 2.98, 4.02, floor=.44, foils=3, tip=.17))[1], "holes per window")
    g, b = hundi()
    print("lamp", len(g.arrays()[3]), len(b.arrays()[3]))

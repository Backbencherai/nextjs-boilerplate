"""Furnishes little rooms and photographs each one from the front: twelve shops and twelve flats.
In the browser the picture is folded back into a real box behind the window, so it has depth from every side.
usage: python rooms.py OUT_DIR shops|flats [first] [last] [samples]"""
from film_set import *
from kit import *
import shapes as S, things as T

CAM = 3.0                                   # the camera stands this far in front of the opening
SHOP, FLAT = (3.9, 2.4, 2.4), (3.3, 2.9, 3.0)     # width, height, depth
CREAM, WHITE = hexc("#e9dcc0"), hexc("#f2f2ec")


def empty(w, h, d, wall, floor=hexc("#8a7a66"), ceil=WHITE):
    g = Geo(); a = w / 2
    g.quad((-a, 0, -d), (a, 0, -d), (a, h, -d), (-a, h, -d), "wall", wall); g.quad((-a, 0, 0), (-a, 0, -d), (-a, h, -d), (-a, h, 0), "wall", np.array(wall) * .95); g.quad((a, 0, -d), (a, 0, 0), (a, h, 0), (a, h, -d), "wall", np.array(wall) * .95)
    g.quad((-a, 0, 0), (a, 0, 0), (a, 0, -d), (-a, 0, -d), "pave" if floor is None else "concrete", (1, 1, 1) if floor is None else np.array(floor) * 1.7); g.quad((-a, h, -d), (a, h, -d), (a, h, 0), (-a, h, 0), "wall", ceil); return g


def shelf(g, r, x0, x1, ys, z, dp, item, gap=.012, wood=(.55, .38, .24)):
    for y in ys:
        g.box(x0, x1, y - .025, y, z, z + dp, "wood", wood, "yYZxX"); x = x0 + .03
        while x < x1 - .05: w = item(g, r, x, y, z, dp, x1 - x); x += w + gap
    for x in (x0, x1): g.box(x - .015, x + .015, 0, max(ys) + .35, z, z + dp, "wood", wood, "xXZ")


def boxes(cols, wr=(.05, .14), hr=(.10, .24)):
    def f(g, r, x, y, z, dp, room):
        w, h = min(r.f(*wr), room), r.f(*hr); c = r.of(cols); g.box(x, x + w, y, y + h, z + .02, z + dp * r.f(.6, .9), "metal", np.array(c) * r.f(.8, 1.15), "xXYZ"); return w
    return f


def jars(cols):
    def f(g, r, x, y, z, dp, room):
        R0 = min(.055, room / 2); h = r.f(.13, .20); m = move(x + R0, y, z + dp * .55); g.mesh(S.lathe([(R0 * .95, 0), (R0, .01), (R0, h), (R0 * .7, h + .015)], "metal", seg=10), r.of(cols), True, m); g.mesh(S.lathe([(R0 * .8, h + .01), (R0 * .8, h + .035), (0, h + .04)], "metal", seg=10), r.of([hexc("#c22"), hexc("#d9b13a"), hexc("#ddd")]), True, m); return R0 * 2
    return f


def bulb(g, x, y, z, c=(1, .72, .38), p=1.0, s=.04, wire=True, top=2.4):
    g.bulbs.append(dict(at=np.array([x, y, z]), col=c, size=s, power=p)); wire and g.bar((x, y + s, z), (x, top, z), .004, tint=BLACK)


def picture(g, id, x, y, z, k, table, side=0):
    s = table[id]; g.signs.append(dict(id=id, at=np.array([x, y, z]), right=X if side == 0 else -Z * side, up=Y, w=s["w"] * k, h=s["h"] * k, kind="paint"))


def shops(i, table):
    r = R(700 + i); w, h, d = SHOP; a = w / 2
    P = [hexc(c) for c in ("#e53935", "#fdd835", "#1e88e5", "#43a047", "#fb8c00", "#f4f4f4", "#8e24aa", "#00acc1", "#ec407a")]
    counter = lambda g, c=(.5, .33, .2), h_=.92, z0=-1.05, z1=-.55, x0=-a + .1, x1=a - .9: (g.box(x0, x1, 0, h_, z0, z1, "wood", c, "xXZz"), g.box(x0 - .03, x1 + .03, h_, h_ + .035, z0 - .03, z1 + .03, "concrete", (1.5, 1.5, 1.5), "xXyYZz"))
    tube = lambda g, y=2.3, z=-1.1, c=(.92, 1, .97), p=1.0, k=.62: g.tubes.append(dict(a=np.array([-k, y, z]), b=np.array([k, y, z]), col=c, power=p))
    if i == 0:       # electricals: bulbs everywhere, fans, switches
        g = empty(w, h, d, hexc("#e8c66a")); shelf(g, r, -a + .1, a - .1, [.55, .95, 1.35, 1.75], -d + .02, .32, boxes(P)); counter(g); tube(g)
        for k in range(17): bulb(g, -a + .22 + k * .215, 1.72 + .20 * np.sin(k * 1.9), -.42 - .22 * (k % 3), r.of([(1, .72, .38), (1, .72, .38), (1, .55, .2), (1, .25, .2), (.4, .7, 1), (.4, 1, .5)]), .5, r.f(.032, .055))
        for x in (-1.0, .9): m = move(x, 2.18, -1.5); g.mesh(S.lathe([(.10, -.05), (.12, 0), (.05, .06), (.015, .2)], "metal", seg=12), hexc("#8a4a2a"), False, m); [g.join(Geo().box(.1, .55, -.012, .0, -.07, .07, "metal", hexc("#8a4a2a"), "xXyYzZ"), m @ turn(q)) for q in (20, 140, 260)]
    elif i == 1:     # chemist
        g = empty(w, h, d, WHITE); shelf(g, r, -a + .1, a - .1, [.5, .8, 1.1, 1.4, 1.7, 2.0], -d + .02, .24, boxes([WHITE, hexc("#cfe8ff"), hexc("#2e9e5b"), hexc("#e05a5a"), hexc("#f0c84a"), hexc("#4a7fd0")], (.04, .09), (.07, .17)), wood=(.8, .8, .78)); counter(g, (.75, .8, .78)); tube(g, p=1.2); picture(g, "clinic", .9, 1.95, -d + .30, .32, table)
    elif i == 2:     # tea room
        g = empty(w, h, d, hexc("#3f8f86")); shelf(g, r, -a + .1, .5, [1.15, 1.5, 1.85], -d + .02, .22, jars([hexc("#d49a4a"), hexc("#a9622a"), hexc("#e8c98a"), hexc("#7b3a1c")]))
        for x, z in ((-.9, -1.1), (.7, -1.2)):
            g.box(x - .42, x + .42, .70, .73, z - .3, z + .3, "wood", (.6, .3, .2), "xXyYzZ"); [g.bar((x + p * .36, 0, z + q * .25), (x + p * .36, .7, z + q * .25), .016, tint=(.1, .1, .1)) for p in (-1, 1) for q in (-1, 1)]; [g.join(T.bench(.8, hexc("#7a3b20")), move(x, 0, z + q * .52)) for q in (-1, 1)]
            [g.mesh(S.lathe([(.026, 0), (.034, .09)], "metal", seg=8), hexc("#a5622c"), True, move(x + q, .73, z)) for q in (-.12, .1)]
        picture(g, "chai", .95, 1.85, -d + .02, .42, table); tube(g, c=(1, .85, .6)); bulb(g, -.9, 1.7, -1.1, p=.9); bulb(g, .7, 1.7, -1.2, p=.9)
    elif i == 3:     # sweets: a glass counter with trays
        g = empty(w, h, d, hexc("#f3b6c6")); shelf(g, r, -a + .1, a - .1, [1.25, 1.6, 1.95], -d + .02, .26, boxes([hexc("#d81b60"), hexc("#fdd835"), hexc("#f4f4f4"), hexc("#ff8f00")], (.14, .24), (.05, .20)))
        for lv, (yy, z) in enumerate(((.32, -.70), (.62, -.80), (.92, -.90))):
            g.box(-a + .15, a - .55, yy - .02, yy, z - .32, z + .2, "metal", (.75, .76, .78), "xXyYZ"); x = -a + .25; k = 0
            while x < a - .85:
                c = [hexc("#f5a81c"), hexc("#f3e9d8"), hexc("#e2571a"), hexc("#b9d36a"), hexc("#7a3b1c"), hexc("#f7c948")][(k + lv * 2) % 6]; g.box(x, x + .30, yy, yy + .025, z - .26, z + .16, "metal", (.8, .8, .82), "xXYZ")
                for p in range(3):
                    for q in range(3): (g.mesh(S.ball(.042, "cloth", 7, 4), np.array(c), True, move(x + .06 + p * .09, yy + .055, z - .18 + q * .12)) if (k + lv) % 2 == 0 else g.box(x + .025 + p * .09, x + .095 + p * .09, yy + .025, yy + .075, z - .21 + q * .12, z - .13 + q * .12, "cloth", c, "xXYZz"))
                x += .34; k += 1
        g.box(-a + .12, a - .52, 0, .28, -1.1, -.46, "wood", hexc("#a01848"), "xXZY"); tube(g, c=(1, .92, .75), p=1.1); g.tubes.append(dict(a=np.array([-a + .3, 1.12, -.55]), b=np.array([a - .7, 1.12, -.55]), col=(1, .9, .7), power=.6)); g.box(-a + .12, a - .52, 1.14, 1.17, -1.2, -.48, "metal", (.7, .7, .7), "xXyYZ")
        for k in range(22): g.mesh(S.ball(.04, "cloth", 6, 3), hexc("#ff9f1a") if k % 2 else hexc("#ffd21c"), True, move(-a + .15 + k * .172, 2.18 - .10 * abs(np.sin(k * .57)), -.25))
    elif i == 4:     # mobile phones and glasses
        g = empty(w, h, d, hexc("#23304a")); [g.box(x, x + .075, y, y + .15, -d + .01, -d + .03, "metal", r.of(P), "xXyYZ") for y in np.arange(.75, 2.1, .19) for x in np.arange(-a + .2, a - .2, .115)]
        counter(g, (.15, .18, .25)); [g.box(x, x + .07, .957, .966, -.95 + q * .17, -.81 + q * .17, "metal", r.of([BLACK, (.2, .2, .22), hexc("#30507a")]), "xXYZ") for x in np.arange(-a + .2, a - 1.05, .115) for q in range(2)]; tube(g, c=(.8, .92, 1), p=1.2)
        for x in (-1.2, -.3, .7): g.box(x, x + .5, 2.12, 2.3, -d + .02, -d + .06, "metal", BLACK, "xXyYZ"); g.windows.append(dict(at=np.array([x + .25, 2.21, -d + .065]), right=X, up=Y, w=.46, h=.14, lit=1.6, room=0, warm=.95, kind="tv"))
    elif i == 5:     # books
        g = empty(w, h, d, hexc("#c9a878")); bk = boxes([hexc("#8a1c1c"), hexc("#1c4a8a"), hexc("#d9b34a"), hexc("#2f6b45"), hexc("#e9dcc0"), hexc("#5a2d6b"), hexc("#d46a2a")], (.022, .05), (.16, .25)); shelf(g, r, -a + .1, a - .1, [.35, .68, 1.01, 1.34, 1.67, 2.0], -d + .02, .24, bk, .002)
        q = Geo(); shelf(q, r, -1.0, 1.0, [.35, .68, 1.01, 1.34, 1.67], 0, .24, bk, .002); g.join(q, np.array([[0, 0, 1, -a + .02], [0, 1, 0, 0], [-1, 0, 0, -1.25], [0, 0, 0, 1]], float)); counter(g, x0=-.6, x1=a - .5)
        for k in range(6): y = .955; [g.box(-.45 + k * .32, -.27 + k * .32, y + j * .035, y + .033 + j * .035, -.92, -.68, "metal", r.of(P), "xXYZ") for j in range(r.i(1, 6))]
        tube(g, c=(1, .88, .66)); bulb(g, .3, 1.55, -.8, p=1.0, s=.06)
    elif i == 6:     # photo studio: painted sunset, a camera, a stool for two
        g = empty(w, h, d, hexc("#5c3d7a"), hexc("#6b4a3a"))
        for k in range(24): y0, y1 = .25 + k * .085, .335 + k * .085; t = k / 23; c = np.array(hexc("#ff7a3d")) * (1 - t) + np.array(hexc("#3a1f7a")) * t; g.quad((-1.25, y0, -d + .06), (1.25, y0, -d + .06), (1.25, y1, -d + .06), (-1.25, y1, -d + .06), "cloth", c * 1.2)
        q = np.linspace(0, 2 * np.pi, 22)[:-1]; g.add(np.c_[.36 * np.cos(q), .95 + .36 * np.sin(q), np.full(21, -d + .075)], (0, 0, 1), np.zeros((21, 2)), [[0, k, k + 1] for k in range(1, 20)], "cloth", hexc("#ffe08a")); g.box(-1.25, 1.25, .25, .62, -d + .065, -d + .08, "cloth", hexc("#2a1550"), "Z")
        g.box(-.35, .35, .46, .52, -1.75, -1.4, "wood", (.5, .3, .2), "xXyYzZ"); [g.bar((x, 0, z), (x, .46, z), .02, tint=(.2, .12, .08)) for x in (-.3, .3) for z in (-1.7, -1.45)]
        for x, s_ in ((-1.35, 1), (1.4, -1)): g.bar((x, 0, -1.0), (x, 1.75, -1.0), .015, tint=(.05, .05, .05)); g.mesh(S.lathe([(.02, .18), (.20, .12), (.33, 0)], "cloth", seg=12), WHITE, False, move(x, 1.8, -1.0) @ turn(-s_ * 55, "z") @ turn(180, "x")); g.bulbs.append(dict(at=np.array([x + s_ * .13, 1.72, -1.05]), col=(1, .95, .88), size=.09, power=2.2))
        for q in (0, 120, 240): g.bar((.55, 1.15, -.55), (.55 + .28 * np.cos(np.radians(q)), 0, -.55 + .28 * np.sin(np.radians(q))), .014, tint=(.06, .06, .06))
        g.box(.42, .68, 1.15, 1.36, -.62, -.44, "metal", (.03, .03, .03), "xXyYzZ"); g.mesh(S.lathe([(.05, 0), (.055, .10), (.04, .12)], "metal", seg=12), (.05, .05, .06), False, move(.55, 1.26, -.62) @ turn(-90, "x"))
    elif i == 7:     # cloth and dresses
        g = empty(w, h, d, hexc("#e6cfae")); roll = lambda g, r, x, y, z, dp, room: (g.mesh(S.lathe([(0, 0), (.052, 0), (.052, dp * .9), (0, dp * .9)], "cloth", seg=9), r.of(CLOTH), True, move(x + .052, y + .055, z + .02) @ turn(90, "x")), .104)[1]
        shelf(g, r, -a + .1, .55, [.4, .62, .84, 1.06, 1.28, 1.5, 1.72, 1.94], -d + .02, .30, roll, .004)
        for k in range(3):       # chaniya cholis on hangers
            x = .92 + k * .38; c = [hexc("#c2185b"), hexc("#1565c0"), hexc("#f2a516")][k]; g.mesh(S.lathe([(.30, .55), (.10, 1.30), (.09, 1.34)], "cloth", seg=16, lobes=8, depth=.12), c, False, move(x, 0, -1.9)); g.mesh(S.lathe([(.31, .55), (.30, .61)], "cloth", seg=16), hexc("#ffd54f"), True, move(x, 0, -1.9)); g.box(x - .10, x + .10, 1.42, 1.66, -1.95, -1.85, "cloth", np.array(c) * .8, "xXyYzZ")
        counter(g, x0=-a + .2, x1=.3); g.box(-1.1, -.6, .957, 1.0, -.9, -.7, "metal", BLACK, "xXyYzZ"); g.box(-1.08, -1.0, 1.0, 1.24, -.86, -.74, "metal", BLACK, "xXyYzZ"); g.box(-1.08, -.64, 1.18, 1.27, -.85, -.75, "metal", BLACK, "xXyYzZ"); tube(g, c=(1, .93, .8), p=1.1); bulb(g, -.8, 1.75, -.8, p=.8)
    elif i == 8:     # kiss bank: two machines
        g = empty(w, h, d, hexc("#dfe8f7"), hexc("#9aa4b5"))
        for x in (-.95, .55): g.box(x - .36, x + .36, 0, 1.75, -d + .05, -d + .75, "metal", hexc("#0d47a1"), "xXZY"); g.box(x - .27, x + .27, .85, .90, -d + .75, -d + .95, "metal", (.6, .62, .65), "xXyYZ"); g.windows.append(dict(at=np.array([x, 1.32, -d + .765]), right=X, up=Y, w=.42, h=.32, lit=2.2, room=0, warm=.95, kind="tv")); g.box(x - .2, x + .2, 1.60, 1.70, -d + .75, -d + .77, "metal", hexc("#ff4f79"), "Z")
        picture(g, "bank", -.2, 2.08, -d + .02, .55, table); tube(g, p=1.5, c=(.88, .95, 1)); g.tubes.append(dict(a=np.array([-1.2, 2.3, -.5]), b=np.array([1.2, 2.3, -.5]), col=(.88, .95, 1), power=1.0))
    elif i == 9:     # flowers up to the ceiling
        g = empty(w, h, d, hexc("#3f7a55"))
        for lv, (yy, z) in enumerate(((.10, -.6), (.42, -1.05), (.78, -1.5), (1.15, -1.95))):
            g.box(-a + .1, a - .1, yy - .06, yy, z - .24, z + .24, "wood", (.4, .28, .18), "xXYZ")
            for k in range(9):
                x = -a + .3 + k * .41; c = [hexc("#e91e63"), hexc("#ffb300"), hexc("#fafafa"), hexc("#d50000"), hexc("#ff7043"), hexc("#ba68c8"), hexc("#ffee58")][(k * 3 + lv * 2) % 7]; g.mesh(S.lathe([(.10, 0), (.15, .24)], "metal", seg=9), (.5, .52, .55), True, move(x, yy, z)); g.mesh(S.ball(.17, "cloth", 9, 5), hexc("#2f6b2f"), True, move(x, yy + .30, z))
                for j in range(12): t = j * 2.4; q = .17 * np.sqrt((j + .5) / 12); g.mesh(S.ball(.052, "cloth", 6, 4), np.array(c) * r.f(.75, 1.2), True, move(x + q * np.cos(t), yy + .44 - q * .55, z + q * np.sin(t)))
        for k in range(13): x = -a + .15 + k * .3; c = hexc("#ff9f1a") if k % 2 else hexc("#fff3e0"); [g.mesh(S.ball(.038, "cloth", 6, 3), c, True, move(x, 2.35 - j * .07, -.22)) for j in range(6 + k * 5 % 7)]
        tube(g, c=(1, .9, .72)); bulb(g, -.9, 1.75, -.75, p=1.1, s=.05); bulb(g, .9, 1.75, -.75, p=1.1, s=.05)
    elif i == 10:    # travels / clinic: a desk, three chairs, a map of hearts
        g = empty(w, h, d, hexc("#bcd6c9")); counter(g, (.35, .45, .5), .76, -1.6, -1.05, -.2, 1.3); [T_ for T_ in [chair(g, r, -1.5 + k * .55, 0, -1.7, 0, hexc("#1565c0")) for k in range(3)]]; g.box(-1.6, -.1, 1.15, 2.05, -d + .01, -d + .035, "wood", hexc("#f7f3e8"), "xXyYZ"); [g.mesh(S.lathe([(0, .01), (.035, 0)], "metal", seg=8), hexc("#e53935"), True, move(r.f(-1.5, -.2), r.f(1.25, 1.95), -d + .04) @ turn(90, "x")) for _ in range(14)]
        g.box(.35, .85, .795, 1.12, -1.45, -1.40, "metal", BLACK, "xXyYzZ"); g.box(.5, 1.6, 1.4, 1.95, -d + .01, -d + .03, "metal", hexc("#fff"), "xXyYZ"); picture(g, "travels", 1.05, 1.68, -d + .035, .31, table); tube(g, p=1.2)
    else:            # music: guitars, dhols, tablas, a harmonium
        g = empty(w, h, d, hexc("#6b1f3a"), hexc("#5a3a2a"))
        for k in range(5):
            x = -1.55 + k * .55; c = [hexc("#b5651d"), hexc("#7b1e1e"), hexc("#d9a441"), hexc("#222"), hexc("#a0522d")][k]; [g.mesh(S.lathe([(0, .07), (rr, .06), (rr, 0)], "metal", seg=14), c, False, move(x, yy, -d + .05) @ turn(90, "x")) for yy, rr in ((1.15, .19), (1.38, .145))]; g.mesh(S.lathe([(0, .002), (.05, 0)], "metal", seg=10), BLACK, True, move(x, 1.28, -d + .125) @ turn(90, "x")); g.box(x - .025, x + .025, 1.45, 2.05, -d + .06, -d + .10, "wood", (.2, .1, .06), "xXyYZ"); g.box(x - .04, x + .04, 2.05, 2.2, -d + .05, -d + .09, "wood", (.15, .08, .05), "xXyYZ")
        for x, c in ((-1.3, hexc("#c62828")), (-.55, hexc("#ef8f00")), (.9, hexc("#2e7d32"))): m = move(x, .27, -1.3) @ turn(90, "z"); g.mesh(S.lathe([(0, -.36), (.19, -.36), (.26, -.05), (.25, .08), (.19, .36), (0, .36)], "wood", seg=16), c, False, m); g.mesh(S.lathe([(.195, -.365), (.195, -.33)], "metal", seg=16), WHITE, True, m)
        for x in (.1, .4): g.mesh(S.lathe([(.10, 0), (.16, .12), (.13, .26), (.12, .27), (0, .27)], "metal", seg=14), (.6, .45, .25), False, move(x, 0, -.85)); g.mesh(S.lathe([(0, .272), (.045, .272)][::-1], "metal", seg=10), BLACK, True, move(x, .003, -.85))
        g.box(1.05, 1.65, .62, .85, -1.9, -1.55, "wood", (.5, .28, .14), "xXyYzZ"); picture(g, "music", .1, 1.0, -d + .14, .0001, table); g.bulbs.append(dict(at=np.array([-1.2, 2.1, -1.9]), col=(1, .15, .5), size=.08, power=2.4)); g.bulbs.append(dict(at=np.array([1.3, 2.1, -1.9]), col=(.35, .3, 1), size=.08, power=2.4)); bulb(g, 0, 1.9, -1.0, p=1.6, s=.055)
    return g


def flats(i, table):
    r = R(900 + i); w, h, d = FLAT; a = w / 2; walls = [hexc(c) for c in ("#e8c37a", "#c9ddc4", "#e7b7a0", "#bcd0e8", "#f0dfb8", "#d8c0dd", "#f2c9a0", "#b8d8d0")]; g = empty(w, h, d, walls[i % 8], r.of([hexc("#9a6a48"), hexc("#b9a58a"), hexc("#7d6250")]))
    warm = r.of([(1, .70, .36), (1, .70, .36), (1, .80, .55), (.90, 1, .96)])
    # light: a tube on the wall, a bulb, or only a small lamp
    if i % 3 == 0: g.tubes.append(dict(a=np.array([-.6, 2.45, -d + .06]), b=np.array([.6, 2.45, -d + .06]), col=(.90, 1, .96) if i % 2 else (1, .88, .66), power=1.4))
    else: bulb(g, r.f(-.4, .4), 2.2, -1.4, warm, 3.4, .07, True, h)
    # a fan under the ceiling
    m = move(0, 2.62, -1.55); g.mesh(S.lathe([(.09, -.05), (.11, 0), (.05, .06), (.012, .28)], "metal", seg=10), (.45, .3, .2), False, m); [g.join(Geo().box(.1, .58, -.012, 0, -.07, .07, "metal", (.45, .3, .2), "xXyYzZ"), m @ turn(q + i * 31)) for q in (0, 120, 240)]
    k = i % 6
    if k == 0: g.box(-1.5, .3, .22, .5, -d + .1, -d + 1.5, "wood", (.4, .22, .13), "xXZz"); g.box(-1.5, .3, .5, .66, -d + .1, -d + 1.5, "cloth", r.of(CLOTH), "xXYZz"); g.box(-1.45, -.7, .66, .78, -d + .15, -d + .5, "cloth", WHITE, "xXYZz"); g.box(-.6, .2, .66, .78, -d + .15, -d + .5, "cloth", WHITE, "xXYZz"); g.box(.75, 1.55, 0, 1.95, -d + .02, -d + .5, "wood", (.5, .3, .18), "xXZY"); g.box(1.14, 1.16, .05, 1.9, -d + .5, -d + .51, "dark", BLACK, "Z")
    if k == 1: g.box(-1.3, .9, .12, .45, -d + .1, -d + .85, "cloth", hexc("#7b2d3a"), "xXZY"); g.box(-1.3, .9, .45, .92, -d + .05, -d + .28, "cloth", hexc("#8f3745"), "xXZY"); [g.box(x, x + .4, .5, .85, -d + .28, -d + .40, "cloth", r.of(CLOTH), "xXyYZ") for x in (-1.1, .3)]; g.box(-.7, .4, .3, .36, -1.4, -.9, "wood", (.4, .25, .15), "xXyYzZ"); [g.mesh(S.lathe([(.026, 0), (.034, .09)], "metal", seg=8), hexc("#c98a4c"), True, move(x, .36, -1.1)) for x in (-.25, -.10)]
    if k == 2: shelf(g, r, -1.5, 1.4, [1.1, 1.45, 1.8, 2.1], -d + .02, .24, jars([(.7, .71, .74), (.7, .71, .74), hexc("#c9803a"), hexc("#d8b24a")])); g.box(-1.6, 1.6, .82, .87, -d + .02, -d + .65, "concrete", (1.6, 1.6, 1.6), "xXyYZ"); g.box(-1.6, 1.6, 0, .82, -d + .02, -d + .6, "wood", hexc("#8a5a3a"), "xXZ"); g.mesh(S.lathe([(.14, 0), (.17, .16), (.18, .17), (.02, .22)], "metal", seg=12), (.6, .6, .63), False, move(-.3, .9, -d + .35))
    if k == 3: g.box(-.9, .6, .70, .75, -d + .1, -d + .75, "wood", (.5, .3, .18), "xXyYZ"); [g.box(x, x + .06, 0, .7, -d + .15, -d + .7, "wood", (.4, .24, .14), "xXZ") for x in (-.85, .5)]; [g.box(-.8 + q * .045, -.8 + q * .045 + .035, .75, .75 + r.f(.18, .25), -d + .12, -d + .3, "metal", r.of(CLOTH), "xXYZ") for q in range(12)]; g.bar((.2, .75, -d + .4), (.32, 1.15, -d + .4), .012, tint=(.05, .05, .05)); g.bulbs.append(dict(at=np.array([.22, 1.12, -d + .5]), col=(1, .75, .42), size=.05, power=1.6)); chair(g, r, -.1, 0, -d + 1.1, 180, hexc("#6b3a22"))
    if k == 4: g.box(-1.1, .7, .35, .5, -d + .05, -d + .5, "wood", (.25, .15, .1), "xXyYZ"); g.box(-.75, .35, .55, 1.2, -d + .1, -d + .16, "metal", BLACK, "xXyYZ"); g.windows.append(dict(at=np.array([-.2, .88, -d + .17]), right=X, up=Y, w=1.02, h=.58, lit=3.0, room=0, warm=.95, kind="tv")); pot(g, r, 1.1, 0, -d + .4, 2.6)
    if k == 5: g.box(-.55, .55, .75, .8, -d + .02, -d + .5, "wood", (.55, .32, .18), "xXyYZ"); g.quad((-.5, .8, -d + .05), (.5, .8, -d + .05), (.5, 1.75, -d + .05), (-.5, 1.75, -d + .05), "wood", hexc("#a01c2a")); [g.bulbs.append(dict(at=np.array([x, .90, -d + .3]), col=(1, .55, .16), size=.022, power=.9)) for x in (-.35, .35)]; [g.mesh(S.ball(.04, "cloth", 6, 4), hexc("#ff9f1a"), True, move(-.5 + q * .083, 1.75 - .16 * np.sin(np.pi * q / 12), -d + .08)) for q in range(13)]; g.mesh(S.lathe([(.12, 0), (.15, .1), (.08, .3), (.1, .42), (0, .5)], "metal", seg=12), (.8, .55, .2), False, move(0, .8, -d + .25)); g.box(1.0, 1.55, 0, 1.4, -d + .02, -d + .4, "wood", (.5, .3, .2), "xXZY")
    # frames on the wall, a clock, a calendar
    for _ in range(r.i(1, 3)): x, y = r.f(-1.3, 1.2), r.f(1.5, 2.0); (k not in (2, 5)) and (g.box(x - .17, x + .17, y - .13, y + .13, -d + .01, -d + .035, "wood", (.3, .18, .1), "xXyYZ"), g.box(x - .14, x + .14, y - .10, y + .10, -d + .035, -d + .038, "cloth", np.array(r.of(CLOTH)) * .8, "Z"))
    g.mesh(S.lathe([(.15, 0), (.15, .03), (.13, .035), (0, .034)], "metal", seg=16), WHITE, False, move(1.25, 2.15, -d + .02) @ turn(90, "x"))
    # curtains at the window: half open
    c = np.array(r.of(CLOTH)) * .9
    for sx, wd in ((-1, r.f(.35, .8)), (1, r.f(.35, .8))): x0, x1 = (-a, -a + wd) if sx < 0 else (a - wd, a); (i % 4 != 1) and g.quad((x0, .5, -.14), (x1, .5, -.14), (x1, h - .2, -.14), (x0, h - .2, -.14), "cloth", c)
    return g


def shoot_room(path, g, size, px, spp, table):
    w, h, d = size; s = reset(spp, 6); s.view_settings.view_transform = "Raw"; world((1, .86, .74), .022); put_geo("room", g); g.shops = []
    if g.signs: put_signs(g, table, (.9, .55, 4, 3))
    for i, t in enumerate(g.tubes): rods(f"tube{i}", [(t["a"], t["b"])], .017, glow(f"t{i}", t["col"], 42 * t["power"]))
    for i, b in enumerate(g.bulbs):
        q = Geo().mesh(S.ball(b["size"], "metal", 12, 8), (1, 1, 1), False, move(*b["at"])); P, N, U, C, M, K, F = q.arrays(); mesh_object(f"b{i}", P, N, U, F, [glow(f"b{i}", b["col"], 3.2 * b["power"] / (4 * np.pi * b["size"] ** 2) / 2.6)], np.zeros(len(F), int))
    for i, t in enumerate(g.windows): put_quads(f"tv{i}", [(t["at"], t["right"] * t["w"] / 2, t["up"] * t["h"] / 2)], glow(f"tv{i}", (.35, .62, 1.0), t["lit"] * 1.4))
    c = camera((0, h / 2, CAM), (0, h / 2, 0), math.degrees(2 * math.atan(h / 2 / CAM)), px, round(px * h / w)); c.data.clip_start = .01
    s.render.image_settings.file_format = "OPEN_EXR"; s.render.filepath = path; s.cycles.samples = spp; bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    import json
    out, kind, a, b, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]); os.makedirs(out, exist_ok=True); table = json.load(open(f"{ART}/signs.json"))
    for i in range(a, b): shoot_room(f"{out}/{kind}-{i:02d}.exr", (shops if kind == "shops" else flats)(i, table), SHOP if kind == "shops" else FLAT, 512 if kind == "shops" else 400, spp, table); print(kind, i, "done", flush=True)

"""What stands around in the street: an auto rickshaw, scooters, a phone booth, a letter box, the tea stall, lamps."""
import numpy as np
import shapes as S
from kit import *


def loft(rows, mat, tint, close=False, small=False, flip=False, uv=1.0):
    """a skin over a row of ribs (each rib: the same number of points)"""
    P = np.asarray(rows, float); m, n = P.shape[:2]
    if close: P = np.concatenate([P, P[:, :1]], 1); n += 1
    du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1)
    if close: dv[:, 0] = dv[:, -1] = P[:, 1] - P[:, -2]
    N = unit(np.cross(du, dv)) * (-1 if flip else 1)
    U = np.stack([np.concatenate([np.zeros((m, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1), np.repeat(np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, n // 2], axis=0), axis=1))])[:, None], n, 1)], -1) * uv
    a = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel(); F = np.concatenate([np.stack([a, a + n, a + n + 1], 1), np.stack([a, a + n + 1, a + 1], 1)])
    if flip: F = F[:, ::-1]
    return Geo().add(P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), F, mat, tint, small)


def wheel(g, x, y, z, r, w, small=True):
    T = move(x, y, z) @ turn(90, "z")
    g.mesh(S.lathe([(r * .55, -w * .4), (r * .9, -w * .5), (r, -w * .3), (r, w * .3), (r * .9, w * .5), (r * .55, w * .4)], "metal", seg=14), (.012, .012, .013), small, T)
    g.mesh(S.lathe([(0, -w * .30), (r * .56, -w * .38)], "metal", seg=12), (.25, .25, .26), small, T); g.mesh(S.lathe([(r * .56, w * .38), (0, w * .30)], "metal", seg=12), (.25, .25, .26), small, T)


def rickshaw(body=hexc("#ffc107"), low=hexc("#0c3b22"), top=hexc("#111111")):
    """an auto rickshaw, 2.7 m long; it looks to +z"""
    g = Geo()
    # nose: ribs from the front backwards. each rib runs from the left foot over the top to the right foot
    def rib(z, w, y0, y1, k=3.0, n=11, lean=0.0):
        t = np.linspace(-1, 1, n); x = np.sign(t) * np.abs(t) ** .8 * w; y = y0 + (y1 - y0) * (1 - np.abs(t) ** k)
        return np.c_[x, y, z + lean * (y - y0)]
    g.join(loft([rib(1.30, .10, .50, .62), rib(1.28, .22, .40, .80), rib(1.18, .33, .34, .93), rib(1.02, .45, .32, 1.00), rib(.82, .56, .32, 1.02), rib(.66, .63, .32, 1.02)], "metal", body, flip=False))
    # front mudguard and wheel
    g.join(loft([[(x, .20 + .26 * np.sin(a), 1.02 + .27 * np.cos(a)) for x in (-.085, -.05, .05, .085)] for a in np.linspace(-.1, np.pi * .92, 9)], "metal", low, flip=True)); wheel(g, 0, .20, 1.02, .205, .10)
    for x in (-.56, .56): wheel(g, x, .20, -.86, .205, .10)
    # floor and the closed back
    g.box(-.64, .64, .28, .34, -1.25, .80, "metal", low, "xXyYzZ")
    back = lambda z, w, y0, y1, r_: np.array([(-w, y0, z), (-w, y1 - r_, z), (-w + r_ * .3, y1 - r_ * .3, z), (-w + r_, y1, z), (0, y1 + .015, z), (w - r_, y1, z), (w - r_ * .3, y1 - r_ * .3, z), (w, y1 - r_, z), (w, y0, z)])
    g.join(loft([back(-.30, .66, .30, .86, .05), back(-.80, .67, .30, .88, .06), back(-1.15, .65, .34, .86, .08), back(-1.30, .58, .42, .78, .10), back(-1.33, .50, .46, .70, .10)], "metal", low))
    g.quad((.50, .46, -1.33), (-.50, .46, -1.33), (-.50, .68, -1.33), (.50, .68, -1.33), "metal", low)
    # yellow belt
    for sx in (-1, 1): g.box(sx * .655, sx * .69, .56, .70, -1.10, .62, "metal", body, "xXyYzZ")
    # seat for two (that is enough)
    g.box(-.58, .58, .46, .60, -.80, -.25, "cloth", hexc("#7a1020"), "xXyYZ"); g.box(-.58, .58, .60, 1.12, -.98, -.80, "cloth", hexc("#7a1020"), "xXYZ"); g.box(-.24, .24, .58, .66, .02, .34, "cloth", hexc("#1a1a1a"), "xXyYzZ")
    # the roof
    top_ = lambda z, w, y, d: np.array([(-w, y - d, z), (-w, y - .10, z), (-w + .05, y - .035, z), (-w + .16, y, z), (0, y + .02, z), (w - .16, y, z), (w - .05, y - .035, z), (w, y - .10, z), (w, y - d, z)])
    g.join(loft([top_(.64, .60, 1.66, .13), top_(.50, .64, 1.71, .16), top_(.0, .67, 1.74, .19), top_(-.60, .67, 1.73, .20), top_(-1.02, .66, 1.68, .22), top_(-1.20, .62, 1.58, .16)], "cloth", top, uv=.4))
    g.join(loft([[(x, y - .02, z) for x in (-.6, 0, .6)] for z, y in ((-1.18, 1.56), (-.6, 1.70), (0, 1.72), (.5, 1.69), (.62, 1.64))], "cloth", (.10, .09, .08), flip=False, uv=.4))
    # back of the hood with a little window
    for a, b, c, d in ((-.62, .62, 1.38, 1.44), (-.62, .62, .84, 1.06), (-.62, -.30, 1.06, 1.38), (.30, .62, 1.06, 1.38)): g.quad((b, c, -1.20), (a, c, -1.20), (a, d, -1.20), (b, d, -1.20), "cloth", top)
    g.quad((.30, 1.06, -1.19), (-.30, 1.06, -1.19), (-.30, 1.38, -1.19), (.30, 1.38, -1.19), "dark", (.05, .06, .07))
    # posts and windscreen
    for sx in (-1, 1):
        g.bar((sx * .62, .98, .70), (sx * .58, 1.60, .56), .022, tint=body, sides=5); g.bar((sx * .64, .60, .02), (sx * .65, 1.62, -.02), .018, tint=(.06, .06, .06), sides=4); g.bar((sx * .64, .85, -.95), (sx * .64, 1.5, -1.0), .02, tint=(.06, .06, .06), sides=4)
        g.box(sx * .60, sx * .72, 1.06, 1.17, .60, .63, "metal", (.02, .02, .02), "xXyYzZ", True)
    g.quad((-.58, 1.0, .70), (.58, 1.0, .70), (.54, 1.44, .605), (-.54, 1.44, .605), "dark", (.03, .035, .04)); g.quad((-.54, 1.44, .606), (.54, 1.44, .606), (.52, 1.60, .57), (-.52, 1.60, .57), "metal", hexc("#c2185b"))
    # lamps, number plate, handlebar
    g.mesh(S.lathe([(.10, 0), (.115, .03), (.10, .05), (.085, .045)], "metal", seg=14), (.6, .6, .6), True, move(0, .74, 1.255) @ turn(90, "x")); g.bulbs.append(dict(at=np.array([0, .74, 1.31]), col=(1, .90, .70), size=.082, power=2.2, id="head"))
    for sx in (-1, 1): g.bulbs.append(dict(at=np.array([sx * .52, .60, -1.345]), col=(1, .05, .03), size=.045, power=.8, id="tail")); g.bulbs.append(dict(at=np.array([sx * .27, .84, 1.17]), col=(1, .45, .05), size=.030, power=.5, id="blink"))
    g.box(-.20, .20, .40, .50, -1.36, -1.335, "metal", hexc("#ffd21c"), "xXyYz", True); g.bar((-.34, 1.02, .50), (.34, 1.02, .50), .016, tint=(.05, .05, .05)); g.bar((0, 1.02, .5), (0, .5, .85), .02, tint=(.05, .05, .05))
    g.spots["plate"] = np.array([0, .72, -1.345]); g.spots["seat"] = np.array([0, 1.15, -.5]); g.spots["screen"] = np.array([0, 1.52, .60])
    return g


def scooter(c=hexc("#0f8a8a")):
    """a parked scooter, looks to +z, leaning on its stand"""
    g = Geo(); d = np.array(c)
    wheel(g, 0, .22, .62, .22, .09); wheel(g, 0, .22, -.58, .22, .10)
    sec = lambda z, y0, y1, w, k=.35: np.array([(-w * k, y0, z), (-w, y0 + (y1 - y0) * .25, z), (-w, y1 - (y1 - y0) * .25, z), (-w * .6, y1, z), (w * .6, y1, z), (w, y1 - (y1 - y0) * .25, z), (w, y0 + (y1 - y0) * .25, z), (w * k, y0, z)])
    g.join(loft([sec(-.88, .52, .60, .06), sec(-.80, .42, .72, .13), sec(-.55, .34, .74, .18), sec(-.25, .30, .72, .17), sec(-.08, .28, .66, .13), sec(-.02, .28, .40, .13)], "metal", d, flip=True))
    g.join(loft([[(-.17, .27, z), (-.17, .31, z), (0, .32, z), (.17, .31, z), (.17, .27, z)] for z in (-.08, .1, .34)], "metal", (.05, .05, .05), flip=True))
    g.join(loft([[(-w, y, z), (-w * .55, y, z + .06), (0, y, z + .085), (w * .55, y, z + .06), (w, y, z)] for y, z, w in ((.28, .42, .16), (.45, .44, .20), (.65, .40, .21), (.82, .34, .17), (.93, .30, .10))], "metal", d, flip=True)); g.join(loft([[(-w, y, z - .01), (0, y, z + .04), (w, y, z - .01)] for y, z, w in ((.28, .42, .16), (.45, .44, .20), (.65, .40, .21), (.82, .34, .17), (.93, .30, .10))], "metal", d * .6))
    g.join(loft([[(x, .22 + .27 * np.sin(a), .62 + .27 * np.cos(a)) for x in (-.07, -.04, .04, .07)] for a in np.linspace(.2, np.pi * .85, 7)], "metal", d, flip=True))
    g.join(loft([[(-w, y, z), (-w * .8, y + .05, z), (0, y + .065, z), (w * .8, y + .05, z), (w, y, z)] for z, y, w in ((-.84, .74, .08), (-.70, .75, .14), (-.40, .73, .15), (-.10, .71, .12), (-.04, .69, .07))], "cloth", (.03, .025, .025), flip=True, uv=.3))
    g.bar((0, .30, .62), (0, .98, .32), .03, tint=(.2, .2, .2), sides=5); g.box(-.10, .10, .90, 1.04, .26, .38, "metal", d, "xXyYzZ"); g.bar((-.33, 1.03, .26), (.33, 1.03, .26), .017, tint=(.04, .04, .04), sides=4)
    for sx in (-1, 1): g.bar((sx * .20, 1.03, .27), (sx * .27, 1.24, .25), .007, tint=(.05, .05, .05)); g.mesh(S.lathe([(0, 0), (.055, .005), (.055, .015), (0, .02)], "metal", seg=9), (.3, .32, .35), True, move(sx * .28, 1.26, .25) @ turn(90, "x"))
    g.mesh(S.lathe([(.075, 0), (.07, .03), (0, .045)], "metal", seg=10), (.75, .78, .8), True, move(0, .97, .375) @ turn(90, "x")); g.box(-.05, .05, .50, .56, -.90, -.87, "metal", (.5, .02, .02), "xXyYzZ", True)
    q = Geo(); q.join(g, turn(-7, "z")); return q


def booth():
    """STD ISD PCO: the yellow phone booth, lit from inside; it looks to +z"""
    g = Geo(); y = hexc("#ffc107"); w, d, h = .56, .52, 2.25
    g.box(-w, w, 0, .10, -d, d, "concrete", (1, 1, 1), "xXzZY")
    for x in (-w, w - .07):
        for z in (-d, d - .07): g.box(x, x + .07, .10, h, z, z + .07, "metal", y, "xXzZ")
    for x0, x1, z0, z1 in ((-w + .07, w - .07, -d, -d + .04), (-w, -w + .04, -d + .07, d - .07), (w - .04, w, -d + .07, d - .07)):
        g.box(x0, x1, .10, .85, z0, z1, "metal", y, "xXzZY"); g.box(x0, x1, 1.98, h, z0, z1, "metal", y, "xXzZy")
    g.box(-w - .05, w + .05, h, h + .09, -d - .05, d + .05, "metal", np.array(y) * .9, "xXyYzZ"); g.box(-w + .07, w - .07, 1.98, h, d - .05, d, "metal", y, "zZy")
    g.box(-.40, .40, .92, .97, -d + .04, -d + .34, "wood", (.35, .2, .12), "xXyYzZ")
    # the telephone: red, with a dial
    red = hexc("#c4101c"); g.join(loft([[(-a, yy, z), (-a, yy, z + b), (a, yy, z + b), (a, yy, z)] for yy, a, b, z in ((.97, .13, .20, -.38), (1.03, .12, .17, -.37), (1.10, .08, .09, -.35))], "metal", red, close=True, flip=True)); g.quad((-.08, 1.10, -.26), (.08, 1.10, -.26), (.08, 1.10, -.35), (-.08, 1.10, -.35), "metal", red)
    g.mesh(S.lathe([(0, .012), (.055, .012), (.058, 0)], "metal", seg=14), (.75, .72, .65), True, move(0, 1.055, -.245) @ turn(48, "x")); g.pipe([(-.13, 1.13, -.30), (-.09, 1.165, -.30), (.09, 1.165, -.30), (.13, 1.13, -.30)], .020, tint=red, sides=6)
    for sx in (-1, 1): g.mesh(S.ball(.034, "metal", 8, 5), red, True, move(sx * .135, 1.125, -.30))
    g.pipe([(-.13, 1.10, -.30), (-.20, 1.0, -.22), (-.22, .85, -.18), (-.15, .80, -.2), (-.08, .92, -.30)], .008, tint=(.02, .02, .02), sides=4)
    g.tubes.append(dict(a=np.array([-.34, 2.16, 0.]), b=np.array([.34, 2.16, 0.]), col=(1, .93, .72), power=.9, r=.018)); g.spots["phone"] = np.array([0, 1.12, -.28]); return g


def letterbox():
    """the round red letter box of the Indian post"""
    g = Geo(); red = hexc("#c20f18")
    g.mesh(S.lathe([(.27, 0), (.27, .30), (.25, .32)], "metal", seg=20), BLACK, False); g.mesh(S.lathe([(.25, .32), (.25, 1.28), (.29, 1.31), (.29, 1.36), (.26, 1.40), (.17, 1.50), (.05, 1.56), (.05, 1.60), (0, 1.62)], "metal", seg=20), red, False)
    g.box(-.12, .12, 1.12, 1.155, .235, .262, "dark", (.01, .01, .01), "xXyYZ"); g.box(-.14, .14, 1.155, 1.185, .22, .30, "metal", red, "xXyYZ"); g.box(-.10, .10, .80, 1.0, .235, .255, "metal", (.85, .85, .8), "xXyYZ", True); return g


def lamp(h=6.6, arm=1.55):
    """a street lamp; its light hangs over the road at z = arm"""
    g = Geo(); g.mesh(S.lathe([(.13, 0), (.13, .5), (.075, .62), (.055, h - .5)], "metal", seg=8), (.16, .17, .17), True)
    g.pipe([(0, h - .5, 0), (0, h - .1, .10), (0, h + .10, .45), (0, h + .12, arm - .2)], .035, tint=(.16, .17, .17)); g.box(-.10, .10, h + .05, h + .17, arm - .28, arm + .32, "metal", (.13, .14, .14), "xXYzZ")
    g.spots["lamp"] = np.array([0, h + .045, arm + .02]); return g


def pole(r, h=7.6, box=False):
    """a concrete pole with far too many cables"""
    g = Geo(); g.box(-.10, .10, 0, h, -.08, .08, "concrete", (.9, .9, .9), "xXzZY")
    for y in (h - .35, h - .95): g.box(-.62, .62, y, y + .07, -.12, -.06, "metal", (.14, .12, .11), "xXyYzZ")
    for y in (h - .28, h - .88):
        for x in (-.52, -.2, .2, .52): g.mesh(S.lathe([(.02, 0), (.035, .04), (.03, .07), (.035, .10), (0, .12)], "metal", seg=6), (.5, .47, .42), True, move(x, y, -.09))
    if box: g.box(-.42, .42, h - 2.7, h - 1.75, .10, .62, "metal", (.20, .24, .23), "xXyYzZ"); [g.bar((x, h - 1.75, .3), (x, h - 1.5, .3), .03, tint=(.45, .25, .15)) for x in (-.25, 0, .25)]
    for k in range(3): a = r.f(0, 6.28); g.pipe([(.13 * np.cos(q + a), h - 1.6 - .1 * k + .05 * np.sin(q * 2), .13 * np.sin(q + a)) for q in np.linspace(0, 6.28, 9)], .012, tint=BLACK, sides=3)
    return g


def tea(r):
    """the tea stall: a cart with a stove, glasses, a tin roof and one bulb"""
    g = Geo(); b = hexc("#1f6fb0"); w, d = .85, .42
    g.box(-w, w, .28, .88, -d, d, "wood", b, "xXzZy"); g.box(-w - .05, w + .05, .88, .93, -d - .05, d + .05, "tin", (.8, .8, .8), "xXyYzZ")
    for x in (-w + .15, w - .15): wheel(g, x, .22, d + .03, .22, .05)
    for x in (-w, w):
        for z in (-d, d): g.bar((x, .9, z), (x, 2.2, z), .018, tint=(.10, .10, .10), sides=4)
    g.quad((-w - .25, 2.12, d + .35), (w + .25, 2.12, d + .35), (w + .25, 2.38, -d - .2), (-w - .25, 2.38, -d - .2), "tin", (.7, .75, .8)); g.quad((-w - .25, 2.36, -d - .2), (w + .25, 2.36, -d - .2), (w + .25, 2.10, d + .35), (-w - .25, 2.10, d + .35), "tin", (.4, .4, .4))
    # stove, pot, kettle
    g.box(-.62, -.22, .93, 1.05, -.18, .20, "metal", (.05, .05, .05), "xXYzZ"); g.mesh(S.lathe([(.15, 0), (.17, .16), (.18, .16), (.18, .18), (.155, .18), (.14, .03), (0, .03)], "metal", seg=14), (.42, .43, .45), True, move(-.42, 1.07, .0))
    g.mesh(S.lathe([(0, .13), (.15, .13)][::-1], "metal", seg=12), hexc("#8a5a30"), True, move(-.42, 1.07, .0)); g.bulbs.append(dict(at=np.array([-.42, 1.06, .02]), col=(.15, .35, 1), size=.05, power=.5, id="flame"))
    k = move(-.02, .93, -.08); g.mesh(S.lathe([(.09, 0), (.12, .05), (.11, .12), (.05, .17), (.05, .19), (0, .21)], "metal", seg=12), (.55, .56, .58), True, k); g.pipe([(-.10, 1.0, -.08), (-.17, 1.05, -.08), (-.19, 1.10, -.08)], .014, tint=(.5, .5, .52), sides=5); g.pipe([(-.07, 1.10, -.08), (-.04, 1.20, -.08), (.03, 1.20, -.08), (.06, 1.10, -.08)], .009, tint=(.05, .05, .05), sides=4)
    # jars of biscuits, a rack of glasses, two glasses of tea in front
    for i, c in enumerate(("#d49a4a", "#b8742e", "#e0b56a", "#8f4a22")): x = .22 + i * .16; g.mesh(S.lathe([(.06, 0), (.065, .02), (.065, .16), (.05, .18)], "metal", seg=9), hexc(c), True, move(x, .93, -.22)); g.mesh(S.lathe([(.055, 0), (.055, .035), (0, .04)], "metal", seg=9), hexc("#c02020"), True, move(x, 1.11, -.22))
    for i in range(12): x, z = .20 + (i % 6) * .085, .02 + (i // 6) * .09; g.mesh(S.lathe([(.024, 0), (.032, .085), (.028, .085), (.02, .01)], "metal", seg=7), (.45, .5, .5), True, move(x, .93, z))
    for i in range(2): x = .10 + i * .14; g.mesh(S.lathe([(.027, 0), (.036, .095)], "metal", seg=9), hexc("#a5622c"), True, move(x, .93, .33)); g.mesh(S.lathe([(0, .09), (.034, .09)][::-1], "metal", seg=9), hexc("#c98a4c"), True, move(x, .93, .33))
    g.pipe([(0, 2.24, 0), (.02, 2.0, .02), (0, 1.86, .02)], .005, tint=BLACK, sides=3); g.bulbs.append(dict(at=np.array([0, 1.81, .02]), col=(1, .74, .40), size=.045, power=1.5)); g.spots["tea"] = np.array([.17, 1.03, .33])
    return g


def bench(l=1.5, c=hexc("#2f6b4f")):
    g = Geo(); g.box(-l / 2, l / 2, .40, .44, -.16, .16, "wood", c, "xXyYzZ")
    for x in (-l / 2 + .12, l / 2 - .16): g.box(x, x + .05, 0, .40, -.14, .14, "wood", c, "xXzZ")
    return g


def newsstand():
    """a green kiosk hung full of papers; it looks to +z"""
    g = Geo(); c = hexc("#12573f"); w, d = 1.05, .55
    g.box(-w, w, 0, .80, -d, d, "wood", c, "xXzZY"); g.box(-w, w, .80, 2.25, -d, -d + .05, "wood", c, "xXzZ"); g.box(-w, -w + .06, .80, 2.25, -d, d, "wood", c, "xXzZ"); g.box(w - .06, w, .80, 2.25, -d, d, "wood", c, "xXzZ")
    g.box(-w - .15, w + .15, 2.25, 2.36, -d - .1, d + .45, "wood", np.array(c) * 1.2, "xXyYzZ")
    g.tubes.append(dict(a=np.array([-.6, 2.20, .15]), b=np.array([.6, 2.20, .15]), col=(1, .90, .70), power=.9, r=.018)); g.spots["papers"] = np.array([0, 1.4, d]); return g


def kandil(c1, c2, s=1.0):
    """a paper lantern for the festival, with tails; lit from inside. Drawn by the light shader"""
    n = 8; P, N, U, F = [], [], [], []
    ring = lambda r, y: [(r * np.cos(a), y, r * np.sin(a)) for a in np.arange(n) / n * 2 * np.pi]
    return dict(c1=c1, c2=c2, s=s)

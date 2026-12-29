"""Everything that grows beside the track, leaf by leaf: grown here, photographed by Blender from the side, and packed into one sheet.
Every plant gives two pictures: its own colours (with the outline), and how light falls on it: red the open sky, green a sun behind it on
the right (the light shines through the leaves), blue a sun in front of it on the left. So the browser can put any hour of the day on them.
    python studio/plants.py OUT name[,name] [samples] [scale]"""
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *

U = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

class Grow:
    """wood as tubes, leaves as small bent sheets. Colours go with every corner"""
    def __init__(s, seed): s.R = np.random.default_rng(seed); s.wood = []; s.leaf = []; s.n = [0, 0]
    def tube(s, pts, r, col, seg=6):
        p = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), len(p)); t = U(np.gradient(p, axis=0)); up = np.where(np.abs(t[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); a = U(np.cross(t, up)); b = np.cross(a, t); th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
        P = (p[:, None] + (a[:, None] * np.cos(th)[None, :, None] + b[:, None] * np.sin(th)[None, :, None]) * r[:, None, None]).reshape(-1, 3); i = np.arange(len(p) - 1)[:, None] * seg; j = np.arange(seg)[None]; k = (j + 1) % seg; F = np.concatenate([np.stack([i + j, i + k, i + seg + k], -1).reshape(-1, 3), np.stack([i + j, i + seg + k, i + seg + j], -1).reshape(-1, 3)])
        s.wood.append((P, F + s.n[0], np.tile(np.asarray(col, float) * s.R.uniform(.8, 1.15), (len(P), 1)))); s.n[0] += len(P)
    def leaves(s, at, along, face, L, W, col, bend=.25, fold=.18, shape="leaf", cut=3):
        """many at once: where they grow, which way they point, which way they look, length, width"""
        n = len(at); at, d, f = (np.asarray(x, float) for x in (at, along, face)); d = U(d); side = U(np.cross(d, f)); f = np.cross(side, d); L = np.broadcast_to(L, n)[:, None]; W = np.broadcast_to(W, n)[:, None]; col = np.broadcast_to(np.asarray(col, float), (n, 3)); bend = np.broadcast_to(bend, n)[:, None]
        q = np.linspace(0, 1, cut + 1); w = dict(leaf=np.sin(np.pi * np.clip(q * .92 + .06, 0, 1)) ** .8, blade=1 - q ** 2.2 * .96, strap=np.minimum(1, 3.2 * (1 - q) + .02) * np.minimum(1, .35 + q * 3), petal=np.sin(np.pi * np.clip(q * .74 + .10, 0, 1)) ** .7)[shape]; P, C = [], []
        for a, b in zip(q, w):
            m = at + d * L * a - f * L * (bend * a * a); up = f * (W * b * fold); P += [m - side * W * b * .5 + up, m, m + side * W * b * .5 + up]; C += [col * (.86 + .18 * a)] * 3
        P = np.stack(P, 1).reshape(-1, 3); C = np.stack(C, 1).reshape(-1, 3); m = 3 * (cut + 1); F = []
        for i in range(cut):
            for k in (0, 1): F += [(3 * i + k, 3 * i + k + 1, 3 * i + 4 + k), (3 * i + k, 3 * i + 4 + k, 3 * i + 3 + k)]
        F = (np.arange(n)[:, None, None] * m + np.array(F)[None]).reshape(-1, 3); s.leaf.append((P, F + s.n[1], C)); s.n[1] += len(P)
    def wind(s, k): return s

def tones(R, n, cols, var=.16): c = np.array([lin(c) for c in cols]); k = R.integers(0, len(c), n); return c[k] * R.uniform(1 - var, 1 + var, (n, 1)) * R.uniform(.95, 1.05, (n, 3))
GREEN = ("#5d7d2b", "#4d6f27", "#6d8c35", "#41602a"); DEEP = ("#465f28", "#53702c", "#3d5427", "#627d33"); BARK = lin("#7d6a55")

def tree(seed, H=9, trunk=.3, crown=(4.2, 3.4), lift=.36, levels=5, cols=GREEN, leaf=(.17, .085), many=120, lean=.05, flat=1.0, twig=.5, flowers=None, droop=0.0, clump=.62):
    """a broad tree: branches look for light inside an egg-shaped crown, leaves stand in bunches around the last twigs"""
    g = Grow(seed); R = g.R; mid = np.array([0, H * lift + (H * (1 - lift)) * .52, 0]); rad = np.array([crown[0], H * (1 - lift) * .52, crown[1]])
    # points that want to be reached: mostly near the skin of the crown, in lumps
    lumps = U(R.normal(size=(int(44 * flat + 20), 3))) * R.uniform(.30, .92, (int(44 * flat + 20), 1)); lumps[:, 1] = np.abs(lumps[:, 1]) * 1.0 - .28 * R.uniform(0, 1.6, len(lumps)); pts = np.concatenate([l + R.normal(0, .15, (46, 3)) for l in lumps]); pts = pts[np.linalg.norm(pts, axis=1) < 1.06] * rad + mid
    if flat < 1: pts[:, 1] = mid[1] + rad[1] * (.25 + .6 * flat) - (np.hypot(pts[:, 0] / rad[0], pts[:, 2] / rad[2]) ** 2) * rad[1] * .35 + R.normal(0, rad[1] * .16 * flat, len(pts))
    # grow: every node pulls towards the points nearest to it
    N = [np.array([0., 0, 0])]; PA = [-1]; step = H * .035; d = U(np.array([R.normal(0, lean), 1, R.normal(0, lean)]))
    while N[-1][1] < H * lift: d = U(d + R.normal(0, .06, 3) * [1, .2, 1]); PA.append(len(N) - 1); N.append(N[-1] + d * step)
    left = pts.copy(); N = np.array(N); PA = list(PA)
    for _ in range(150):
        if len(left) < 30: break
        dist = np.linalg.norm(left[:, None] - N[None], axis=2) if len(N) * len(left) < 6e6 else None
        near = dist.argmin(1); dm = dist[np.arange(len(left)), near]; new = []
        for i in np.unique(near): v = U(left[near == i] - N[i]).sum(0) + R.normal(0, .25, 3) + np.array([0, -.25 * droop, 0]); new.append((i, N[i] + U(v) * step))
        k = len(N); N = np.concatenate([N, [p for _, p in new]]); PA += [i for i, _ in new]; q = np.linalg.norm(left[:, None] - N[None, k:], axis=2).min(1); left = left[q > step * 1.35]
        if len(N) > 5200: break
    PA = np.array(PA); kids = np.zeros(len(N)); w = np.zeros(len(N))
    for i in range(len(N) - 1, 0, -1): w[i] = max(w[i], .0009); w[PA[i]] += w[i] * 1.0; kids[PA[i]] += 1
    r = (w / w[0]) ** .56 * trunk; r = np.maximum(r, .008); r[: 4] *= np.array([1.45, 1.22, 1.1, 1.03])
    order = {}
    for i in range(1, len(N)): order.setdefault(PA[i], []).append(i)
    stack = [0]
    while stack:
        i = stack.pop(); path = [i]
        while path[-1] in order:
            c = sorted(order[path[-1]], key=lambda q: -w[q]); stack += [("x", path[-1], q) for q in c[1:]] if False else []; [stack.append(q) for q in c[1:]]; path.append(c[0])
        p = [N[q] for q in path]
        if i and PA[i] >= 0: p = [N[PA[i]]] + p; rr = [r[i]] + [r[q] for q in path]
        else: rr = [r[q] for q in path]
        if len(p) > 1 and max(rr) > .011: g.tube(p, rr, BARK, 7 if max(rr) > .08 else 4)
    tips = N[(kids == 0) | (w < w[0] * .0016)]; tips = tips[tips[:, 1] > H * lift * .8]; per = many
    c = np.repeat(tips, per, 0); o = R.normal(0, 1, c.shape); o = U(o) * R.uniform(.1, 1, (len(c), 1)) ** .6 * clump * (H / 9) ** .3; at = c + o * [1, .72, 1]; out = U(at - mid + [0, rad[1] * .3, 0]); along = U(out * .8 + U(o) * .7 + R.normal(0, .55, at.shape) + [0, -.35 - droop, 0]); face = U(out * .5 + [0, .9, 0] + R.normal(0, .5, at.shape)); L = R.uniform(.7, 1.25, len(at)) * leaf[0]
    hang = np.clip((at[:, 1] - mid[1]) / rad[1], -1, 1); col = tones(R, len(at), cols) * (1.0 + .10 * hang[:, None]); g.leaves(at, along, face, L, L * leaf[1] / leaf[0], col)
    if flowers:
        fc, share, sz = flowers; t = tips[R.uniform(size=len(tips)) < share]; t = t[t[:, 1] > mid[1] - rad[1] * .45]; c = np.repeat(t, 130, 0); o = U(R.normal(size=c.shape)) * R.uniform(.15, 1, (len(c), 1)); at = c + o * [.62, .30, .62] + [0, .22, 0]; g.leaves(at, U(o + [0, .5, 0]), U(o + R.normal(0, .4, o.shape) + [0, .6, 0]), sz * R.uniform(.7, 1.2, len(at)), sz * .8, tones(R, len(at), fc, .2), shape="petal", bend=.2)
    return g, H

def palm(seed, H=12, fronds=27, L=3.6, lean=.16, curve=.5, cols=("#5f7f2c", "#6f8f34", "#4e6f28", "#7f9a3c"), fan=False, trunk=.15, nuts=True):
    """a coconut palm, or one with leaves like fans"""
    g = Grow(seed); R = g.R; n = 34; t = np.linspace(0, 1, n); side = R.choice([-1, 1]); x = side * H * lean * (t * (1 + curve) - curve * t * t); z = H * lean * .3 * np.sin(t * 2.4 + seed); trunkp = np.stack([x, H * t, z], 1); r = trunk * (1.0 - .38 * t) * (1 + .9 * np.exp(-t * 26)) * (1 + .035 * np.sin(np.arange(n) * 2.1)); g.tube(trunkp, r, lin("#8b7e6d"), 9)
    for i in range(1, n): g.tube([trunkp[i] - [0, .015, 0], trunkp[i] + [0, .015, 0]], [r[i] * 1.07] * 2, lin("#6b5f50"), 9)
    top = trunkp[-1]; a = np.arange(fronds) * 2.39996 + R.uniform(0, 6)
    for i in range(fronds):
        age = (i + .5) / fronds; el = np.radians(np.interp(age, [0, .35, .75, 1], [82, 46, 4, -46]) + R.normal(0, 7)); l = L * R.uniform(.86, 1.08) * (.78 + .3 * math.sin(age * 2.6)); d = np.array([math.cos(a[i]) * math.cos(el), math.sin(el), math.sin(a[i]) * math.cos(el)]); p = [top + [0, .1, 0]]; m = 26 if not fan else 9; v = d.copy()
        for k in range(m): v = U(v + np.array([0, -.075 * (.4 + 1.1 * k / m) * (1.2 if not fan else .5), 0]) + R.normal(0, .008, 3)); p.append(p[-1] + v * (l if not fan else l * .55) / m)
        p = np.array(p); dead = age > .93; base = lin("#8a7440") if dead else None; g.tube(p, np.linspace(.035, .008, len(p)), lin("#8d9a4a") if not dead else base, 4); T = U(np.gradient(p, axis=0)); s_ = U(np.cross(T, [0, 1., 0])); u = np.cross(s_, T)
        if fan:
            c = p[-1]; k = 46; b = np.linspace(-2.15, 2.15, k); dirs = T[-1] * np.cos(b)[:, None] + s_[-1] * np.sin(b)[:, None] + u[-1] * .10; g.leaves(np.tile(c, (k, 1)), dirs, np.tile(u[-1], (k, 1)) + R.normal(0, .1, (k, 3)), l * .36 * (1 - .10 * np.abs(b)), .085, tones(R, k, cols if not dead else ("#8a7440", "#9c8550")), bend=.16, shape="strap", cut=4); continue
        k = np.repeat(np.linspace(2, len(p) - 1.02, 74), 2); i0 = k.astype(int); f = (k - i0)[:, None]; at = p[i0] * (1 - f) + p[np.minimum(i0 + 1, len(p) - 1)] * f; q = k / len(p); sd = np.tile([-1, 1], 74)[:, None]; tw = .30 + .5 * R.uniform(size=(len(k), 1)); along = s_[i0] * sd * 1.0 + T[i0] * (.55 + .5 * q[:, None]) - [0, .30, 0] * tw + u[i0] * .22; ln = l * .235 * np.sin(np.pi * np.clip(q * .93 + .05, 0, 1)) ** .62 + .1
        g.leaves(at, along + R.normal(0, .07, along.shape), u[i0] + s_[i0] * sd * .3 + R.normal(0, .15, along.shape), ln * R.uniform(.88, 1.1, len(k)), .062, tones(R, len(k), cols if not dead else ("#8a7440", "#9c8550"), .12), bend=.42 + .4 * age, shape="strap", cut=4)
    if nuts and not fan:
        for _ in range(9): q = R.uniform(0, 6.28); c = top + [math.cos(q) * .24, -.12 - R.uniform(0, .25), math.sin(q) * .24]; th = np.linspace(0, np.pi, 6); g.tube(c + np.stack([0 * th, np.cos(th) * .15, 0 * th], 1), np.sin(th) * .115 + .002, lin("#8c9a3e") if R.uniform() < .6 else lin("#a88a3c"), 7)
    return g, H + L * .8

def banana(seed, n=5, H=3.0):
    g = Grow(seed); R = g.R
    for j in range(n):
        o = np.array([R.normal(0, .55), 0, R.normal(0, .35)]) if j else np.zeros(3); h = H * R.uniform(.55, 1.0) * .62; g.tube([o, o + [R.normal(0, .06), h * .5, 0], o + [R.normal(0, .1), h, 0]], [.13, .11, .07], lin("#7f8c4a"), 8); a0 = R.uniform(0, 6)
        for i in range(9):
            a = a0 + i * 2.4; el = np.radians(np.interp(i, [0, 3, 8], [84, 62, 14]) + R.normal(0, 6)); v = np.array([math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el)]); l = H * R.uniform(.52, .68); p = [o + [0, h, 0]]
            for k in range(18): v = U(v + [0, -.10 * (k / 18) ** .8 * 1.35, 0]); p.append(p[-1] + v * l / 18)
            p = np.array(p); g.tube(p, np.linspace(.03, .006, len(p)), lin("#a9b865"), 5); T = U(np.gradient(p, axis=0)); s_ = U(np.cross(T, [0, 1., 0])); u = np.cross(s_, T); k = np.repeat(np.linspace(3, 18, 46), 2); i0 = np.minimum(k.astype(int), 17); f = (k - i0)[:, None]; at = p[i0] * (1 - f) + p[i0 + 1] * f; q = (k - 3) / 15; sd = np.tile([-1, 1], 46)[:, None]; wd = .34 * np.sin(np.pi * np.clip(q * .9 + .08, 0, 1)) ** .5 * (H / 3)
            tear = np.repeat(np.cumsum(R.normal(0, .10, 46)), 2)[:, None] * .4; g.leaves(at, s_[i0] * sd + T[i0] * .30 + [0, -.10, 0] - u[i0] * (.25 + tear), u[i0] + R.normal(0, .05, at.shape), wd, .125, tones(R, len(k), ("#6f9a36", "#7ea83e", "#5f8a30"), .08), bend=.35, shape="strap", cut=4)
    return g, H * 1.25

def bamboo(seed, H=9, n=34):
    g = Grow(seed); R = g.R
    for _ in range(n):
        o = np.array([R.normal(0, .5), 0, R.normal(0, .4)]); h = H * R.uniform(.7, 1.05); a = R.uniform(0, 6.28); out = np.array([math.cos(a), 0, math.sin(a) * .7]) * R.uniform(.12, .5); t = np.linspace(0, 1, 26)[:, None]; p = o + np.array([0, h, 0]) * (t - .13 * t ** 4) + out * h * t ** 2.6; g.tube(p, .032 * (1 - .75 * t[:, 0]) + .004, lin("#8b9a45") if R.uniform() < .7 else lin("#a39a55"), 5); k = R.integers(7, 26, 60); b = np.repeat(p[k], 14, 0); d = U(R.normal(size=(60, 3)) * [1, .3, 1] + [0, -.15, 0]); d = np.repeat(d, 14, 0); f = np.tile(np.linspace(.2, 1, 14), 60)[:, None]; at = b + d * f * .62 + [0, -.18, 0] * f ** 2
        g.leaves(at, d * .6 + R.normal(0, .5, at.shape) + [0, -.7, 0], R.normal(0, .5, at.shape) + [0, 1, 0], .19 * R.uniform(.7, 1.2, len(at)), .022, tones(R, len(at), ("#7f9a3a", "#8fa845", "#6b8932")), shape="strap", bend=.5)
    return g, H * 1.02

def bush(seed, H=1.5, W=1.3, cols=GREEN, leaf=(.075, .038), n=11000, flowers=None):
    g = Grow(seed); R = g.R; heaps = [(R.uniform(-.6, .6) * W, R.uniform(.35, .75) * H, R.uniform(-.3, .3) * W, R.uniform(.38, .62)) for _ in range(9)]
    for x, y, z, r in heaps: g.tube([[x * .3, 0, z * .3], [x * .7, y * .5, z * .7], [x, y, z]], [.03, .02, .008], BARK, 5)
    i = R.integers(0, len(heaps), n); c = np.array(heaps)[i]; o = U(R.normal(size=(n, 3))) * (R.uniform(0, 1, (n, 1)) ** .4); at = c[:, :3] + o * c[:, 3:] * [W * .9, H * .62, W * .7] * (1 + .25 * R.normal(size=(n, 1)) * .5); k = at[:, 1] > .02; at, o = at[k], o[k]; g.leaves(at, U(o + R.normal(0, .5, at.shape) + [0, .25, 0]), U(o + [0, .8, 0] + R.normal(0, .5, at.shape)), leaf[0] * R.uniform(.7, 1.3, len(at)), leaf[1], tones(R, len(at), cols))
    for x, y, z, r in heaps * 3: p = np.array([x, y, z]); d = U(R.normal(size=3) + [0, .9, 0]); q = p + d * r * W * R.uniform(.8, 1.5) * [1, H / W * .8, 1]; g.tube([p, (p + q) / 2 + [0, .04, 0], q], [.008, .006, .003], lin("#74803e"), 4); t = np.linspace(.3, 1, 16)[:, None]; g.leaves(p + (q - p) * t, U(R.normal(size=(16, 3)) + d), R.normal(size=(16, 3)) * .5 + [0, 1, 0], leaf[0] * 1.1, leaf[1], tones(R, 16, cols))
    if flowers:
        fc, share, sz = flowers; m = int(n * share); j = R.integers(0, len(at), m); p = at[j] + o[j] * .06 * H; g.leaves(np.repeat(p, 4, 0) + R.normal(0, sz * .35, (m * 4, 3)), U(R.normal(size=(m * 4, 3)) + [0, .5, 0]), U(np.repeat(o[j], 4, 0) + R.normal(0, .5, (m * 4, 3)) + [0, .4, 0]), sz, sz * .85, tones(R, m * 4, fc, .16), shape="petal")
    return g, H * 1.3

def grass(seed, H=1.0, W=.7, n=900, cols=("#7d8f3a", "#91a146", "#667d30", "#a4a558"), wide=.012, plume=0, bend=.55, stalk="#c3b77a", pc=("#f0e6d2", "#e4d7c0", "#fbf4e6")):
    """a tuft; with plumes it is the white kaash grass that stands along every railway after the rains"""
    g = Grow(seed); R = g.R; at = np.stack([R.normal(0, W * .35, n), np.zeros(n), R.normal(0, W * .22, n)], 1); d = U(np.stack([at[:, 0] / W * 1.0 + R.normal(0, .22, n), np.ones(n), at[:, 2] / W + R.normal(0, .2, n)], 1)); L = H * R.uniform(.45, 1.0, n) * (.8 if plume else 1.0); g.leaves(at, d, R.normal(size=(n, 3)) * [1, .2, 1], L, wide * R.uniform(.7, 1.3, n), tones(R, n, cols), bend=bend * R.uniform(.2, 1.2, n), shape="blade", cut=6)
    for _ in range(plume):
        o = np.array([R.normal(0, W * .3), 0, R.normal(0, W * .2)]); h = H * R.uniform(.9, 1.35); s = R.normal(0, .10) + .10; t = np.linspace(0, 1, 14)[:, None]; p = o + np.array([0, h, 0]) * (t - .10 * t ** 5) + np.array([(s * 1.4 + .10) * h, 0, R.normal(0, .06) * h]) * t ** 3; g.tube(p, np.linspace(.0045, .002, 14), lin(stalk), 4); m = 1100; k = R.uniform(.60, 1.0, m); i0 = np.minimum((k * 13).astype(int), 12); f = (k * 13 - i0)[:, None]; b = p[i0] * (1 - f) + p[i0 + 1] * f; T = U(p[-1] - p[-3]); o2 = U(R.normal(size=(m, 3))); fl = np.sin(np.pi * np.clip((k - .58) / .44, 0, 1)) ** .6
        g.leaves(b, U(T * .9 + o2 * .60 + [.45, -.25, 0]), o2, .17 * fl * R.uniform(.6, 1.2, m) + .02, .0052, tones(R, m, pc, .08), bend=.9, shape="blade", cut=4)
    return g, H * (1.45 if plume else 1.05)

PLANTS = {
    "round": lambda: tree(3, 9.5, .22, (4.4, 3.4), .22, cols=DEEP, many=130), "wide": lambda: tree(8, 11, .34, (6.6, 4.4), .22, cols=GREEN, many=130, clump=.72), "tall": lambda: tree(14, 13, .19, (3.2, 2.8), .30, cols=("#5b7432", "#6b833c", "#4c652d"), many=110, droop=.6, leaf=(.24, .05), clump=.60), "small": lambda: tree(27, 6, .12, (2.9, 2.4), .24, cols=("#6d8434", "#7c9240", "#586f2b"), many=110, clump=.52),
    "flame": lambda: tree(11, 8.2, .24, (5.4, 4.0), .15, cols=("#6f8c37", "#5e7b30", "#7d9a40"), many=60, flat=.8, flowers=(("#e23a1c", "#f0561f", "#d02a18", "#f47a2a"), .86, .13)), "babul": lambda: tree(33, 6.2, .16, (4.2, 3.2), .17, cols=("#8a9150", "#9aa05c", "#747c43"), many=150, flat=.5, leaf=(.10, .03), clump=.62),
    "coco1": lambda: palm(4, 13.5, lean=.20), "coco2": lambda: palm(9, 11, lean=.10, curve=.8), "coco3": lambda: palm(16, 15, lean=.13, curve=-.3, fronds=30), "tadi": lambda: palm(21, 12, fronds=36, L=2.3, lean=.03, fan=True, trunk=.19), "banana": lambda: banana(6), "bamboo": lambda: bamboo(12),
    "bush1": lambda: bush(2), "bush2": lambda: bush(7, 1.1, 1.6, ("#7d9240", "#8da24c", "#677c33")), "bush3": lambda: bush(19, 1.9, 1.5, DEEP), "bougain": lambda: bush(23, 2.3, 2.0, ("#4f6b2c", "#5f7c33"), n=9000, flowers=(("#d81b7a", "#e8358f", "#c01068", "#f25aa6"), .55, .07)), "lantana": lambda: bush(29, .9, 1.2, ("#5a7a30", "#6b8a3a"), n=8000, flowers=(("#f3a51d", "#ef7a26", "#f6c63a"), .10, .05)),
    "kaash1": lambda: grass(1, 1.7, .9, 900, plume=22, bend=.7), "kaash2": lambda: grass(2, 1.9, 1.2, 1100, plume=34, bend=.6), "tuft1": lambda: grass(3, .8, .6, 800), "tuft2": lambda: grass(4, .55, .8, 900, cols=("#8a9a3f", "#a3ab52", "#6f8534")),
}

def make(name, grown=None):
    g, H = grown or PLANTS[name](); obs = []
    for kind, parts in (("wood", g.wood), ("leaf", g.leaf)):
        if not parts: continue
        P = np.concatenate([p for p, _, _ in parts]); F = np.concatenate([f for _, f, _ in parts]); C = np.concatenate([c for _, _, c in parts]); me = bpy.data.meshes.new(kind); me.vertices.add(len(P)); me.vertices.foreach_set("co", to_b(P).astype(np.float32).ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set("vertex_index", F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, len(F) * 3, 3, dtype=np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.update()
        a = me.color_attributes.new("col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[C, np.ones(len(C))].astype(np.float32).ravel()); me.materials.append(stuff(kind)); o = bpy.data.objects.new(name + kind, me); bpy.context.scene.collection.objects.link(o); obs.append(o)
    return g, H, obs
def stuff(kind):
    m = bpy.data.materials.get(kind)
    if m: return m
    m = bpy.data.materials.new(kind); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); out = n.new("ShaderNodeOutputMaterial"); a = n.new("ShaderNodeAttribute"); a.attribute_name = "col"; d = n.new("ShaderNodeBsdfDiffuse"); t.links.new(a.outputs["Color"], d.inputs["Color"])
    if kind == "wood": t.links.new(d.outputs[0], out.inputs[0]); return m
    tr = n.new("ShaderNodeBsdfTranslucent"); mul = n.new("ShaderNodeMixRGB"); mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1; mul.inputs[2].default_value = (1.25, 1.12, .42, 1); t.links.new(a.outputs["Color"], mul.inputs[1]); t.links.new(mul.outputs[0], tr.inputs["Color"]); mx = n.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .42; t.links.new(d.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); gl = n.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .42; mg = n.new("ShaderNodeMixShader"); mg.inputs[0].default_value = .05; t.links.new(mx.outputs[0], mg.inputs[1]); t.links.new(gl.outputs[0], mg.inputs[2]); t.links.new(mg.outputs[0], out.inputs[0]); return m

# how many dots high its picture becomes
DOTS = dict(round=520, wide=520, tall=600, small=400, flame=520, babul=400, coco1=640, coco2=560, coco3=680, tadi=560, banana=360, bamboo=520, bush1=250, bush2=210, bush3=280, bougain=330, lantana=190, kaash1=400, kaash2=430, tuft1=230, tuft2=180)
GREY = .30
def scene():
    s = reset(48, 5); s.render.film_transparent = True; s.view_settings.view_transform = "Raw"; s.cycles.use_denoising = False; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"; s.cycles.pixel_filter_type = "GAUSSIAN"; s.cycles.filter_width = 1.2
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; me = bpy.data.meshes.new("floor"); me.from_pydata([(-90, -90, 0), (90, -90, 0), (90, 90, 0), (-90, 90, 0)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new("floor", me); m = bpy.data.materials.new("floor"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.10, .12, .07, 1); me.materials.append(m); s.collection.objects.link(o); o.visible_camera = False
    L = bpy.data.lights.new("sun", "SUN"); L.angle = math.radians(1.2); o = bpy.data.objects.new("sun", L); s.collection.objects.link(o); return s
def sunto(v):
    from mathutils import Vector
    o = bpy.data.objects["sun"]; o.rotation_euler = Vector(to_b(np.array(v, float)).tolist()).to_track_quat("Z", "Y").to_euler()
def shot(path, spp):
    s = bpy.context.scene; s.cycles.samples = spp; s.render.filepath = path; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(path); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im); os.remove(path); return a
def photograph(name, tmp, spp=48, k=1.0, grown=None, frame=None):
    """colours, outline, and the three lights of one plant. Gives a picture of 7 layers and its size in metres (left, right, height)"""
    s = scene(); g, H, obs = make(name, grown); P = np.concatenate([p for p, _, _ in g.wood + g.leaf]); lo, hi = np.percentile(P, .02, axis=0), np.percentile(P, 99.98, axis=0); x0, x1, y1 = lo[0] - .02 * H, hi[0] + .02 * H, hi[1] + .02 * H; h = int(DOTS.get(name, 0) * k)
    if frame: x0, x1, y1, w, h = frame
    else: w = int(round(h * (x1 - x0) / y1))
    c = bpy.data.cameras.new("cam"); c.type = "ORTHO"; c.sensor_fit = "VERTICAL"; c.ortho_scale = y1; c.clip_end = 500; o = bpy.data.objects.new("cam", c); o.location = to_b(np.array([(x0 + x1) / 2, y1 / 2, 100.])); aim(o, [(x0 + x1) / 2, y1 / 2, 100.], [(x0 + x1) / 2, y1 / 2, 0]); s.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    bg = s.world.node_tree.nodes["Background"]; sun = bpy.data.objects["sun"].data; own = [(m, m.node_tree.nodes["Attribute"].outputs["Color"]) for m in (bpy.data.materials.get("wood"), bpy.data.materials.get("leaf")) if m]
    # the colours alone
    for m, a in own: t = m.node_tree; e = t.nodes.new("ShaderNodeEmission"); e.name = "flat"; t.links.new(a, e.inputs[0]); q = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL"); keep = q.inputs[0].links[0].from_socket; m["k"] = 1; t.links.new(e.outputs[0], q.inputs[0]); own[own.index((m, a))] = (m, a, q, keep, e)
    bg.inputs[1].default_value = 0; sun.energy = 0; col = shot(tmp + name + "c.exr", 24)
    # grey leaves show the light alone
    for m, a, q, keep, e in own:
        t = m.node_tree; t.links.new(keep, q.inputs[0])
        for n in t.nodes:
            for i in n.inputs:
                if i.is_linked and i.links[0].from_socket == a: t.links.remove(i.links[0]); i.default_value = (GREY, GREY, GREY, 1)
            if n.type == "MIX_RGB": n.inputs[2].default_value = (1.05, 1.05, 1.05, 1)
    from denoise import denoise
    out = [col]
    for kind in ("sky", "back", "front"):
        bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1 if kind == "sky" else 0; sun.energy = 0 if kind == "sky" else math.pi
        if kind != "sky": a, e = ((40, 24) if kind == "back" else (-140, 40)); a, e = math.radians(a), math.radians(e); sunto([math.sin(a) * math.cos(e), math.sin(e), -math.cos(a) * math.cos(e)])
        q = shot(tmp + name + kind + ".exr", spp); al = np.maximum(q[..., 3:], 1e-3); l = np.where(q[..., 3:] > .02, q[..., :3] / al, 0); l = denoise(np.repeat(l.mean(-1, keepdims=True), 3, -1).astype(np.float32)); out.append(l[..., :1] / GREY)
    a = col[..., 3:]; rgb = np.where(a > .004, col[..., :3] / np.maximum(a, 1e-3), 0); return np.concatenate([rgb, a, *out[1:]], -1).astype(np.float32), (float(x0), float(x1), float(y1))
def look(f, sky=(.55, .68, .95), back=(3.0, 2.3, 1.35), front=(0, 0, 0)):
    """how it looks at one hour, for judging"""
    from film import film
    c, a, l = f[..., :3], f[..., 3:4], f[..., 4:7]; x = c * (l[..., :1] * np.array(sky) + l[..., 1:2] * np.array(back) * np.array([1.12, 1.05, .6]) + l[..., 2:3] * np.array(front)); bgc = np.array([.62, .68, .72]); return film(x, .35, 1.25, 1.12) * a + bgc * (1 - a)
if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2].split(",") if sys.argv[2] != "all" else list(PLANTS); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 48; k = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
    for n in names: t = time.time(); f, size = photograph(n, out, spp, k); np.savez_compressed(out + n + ".npz", f=f.astype(np.float16), size=size); print(n, f.shape, [round(q, 2) for q in size], "light", f[..., 4][f[..., 3] > .5].mean().round(3), f[..., 5][f[..., 3] > .5].mean().round(3), f[..., 6][f[..., 3] > .5].mean().round(3), round(time.time() - t), "s", flush=True)

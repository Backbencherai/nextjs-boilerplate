"""A lotus: round leaves with waves in their edge, flowers petal by petal, buds, and the stalks they stand on. Sizes in metres, y is up."""
import numpy as np
U = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def grid(nu, nv, wrap=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv if wrap else nv - 1), indexing="ij"); k = (j + 1) % nv; a, b, c, d = i * nv + j, i * nv + k, (i + 1) * nv + k, (i + 1) * nv + j; return np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])
def pad(rng, R=.26, cup=.22, wave=.05, nr=26, na=120):
    """one leaf: a shallow bowl, its rim goes up and down. Colour a little lighter along the veins that run out from the middle"""
    r = np.linspace(0, 1, nr)[:, None]; a = np.linspace(0, 2 * np.pi, na, endpoint=False)[None]; p = rng.uniform(0, 6.28, 5); w = np.sin(3 * a + p[0]) * .5 + np.sin(5 * a + p[1]) * .3 + np.sin(8 * a + p[2]) * .2; rr = r * (1 + .03 * np.sin(4 * a + p[3]) + .02 * np.sin(9 * a + p[4])); y = cup * (r ** 1.8) - .10 * np.exp(-(r / .10) ** 2) * cup + wave * w * r ** 3.2 - .22 * cup * np.clip((r - .86) / .14, 0, 1) ** 2
    P = np.stack([rr * np.cos(a) * R, y * R, rr * np.sin(a) * R], -1).reshape(-1, 3); n = 21; vein = np.abs(((a / (2 * np.pi) * n) % 1) - .5) * 2; v = np.clip((vein - (1 - .07 / np.maximum(r, .12))) / .05, 0, 1); C = (lin("#4f7f53") * (1 - v[..., None] * .5) + lin("#9dbb7c") * v[..., None] * .5) * (.9 + .15 * r[..., None]); return P, grid(nr, na, True), C.reshape(-1, 3)
def petal(L, W, cupx, bend, tip, nu=14, nv=9):
    """from its foot at zero, along y, looking towards +z (the inside)"""
    s = np.linspace(0, 1, nu)[:, None]; t = np.linspace(-1, 1, nv)[None]; w = W * np.sin(np.pi * np.clip(s * .80 + .11, 0, 1)) ** .85 * np.sqrt(np.clip(1 - np.clip((s - .62) / .39, 0, 1) ** 2.2, 0, 1)); w = np.maximum(w, .02 * W); x = t * w * .5; ang = bend * s; y = L * np.where(np.abs(bend) < 1e-3, s, np.sin(ang) / max(bend, 1e-3)); z = -L * (1 - np.cos(ang)) / max(bend, 1e-3) + cupx * (t ** 2) * w * .55 + tip * L * np.clip((s - .8) / .2, 0, 1) ** 2 * .10; return np.stack([x, y + 0 * t, z], -1).reshape(-1, 3), grid(nu, nv), np.broadcast_to(s, (nu, nv)).reshape(-1)
def flower(rng, size=.11, open_=.75, cols=("#fbe3ea", "#f2a3bd", "#d9507f")):
    """petals in rings: the outer ones lie flat, the inner ones still stand. open_: 0 a bud, 1 wide open"""
    P, F, C, n = [], [], [], 0; rings = [(5, 1.0, .62), (7, 1.06, .56), (8, 1.0, .54), (8, .90, .50), (6, .74, .44)]; lo, hi, tipc = (lin(c) for c in cols)
    for k, (m, L, W) in enumerate(rings):
        q = 1 - k / (len(rings) - .3)
        for i in range(m):
            a = 2 * np.pi * (i + .5 * (k % 2)) / m + rng.normal(0, .06); tilt = np.radians((14 + 66 * q) * open_ + 5 + rng.normal(0, 3)); p, f, s = petal(size * L * rng.uniform(.94, 1.05), size * W, .72, .75 * (1 - .4 * open_), 1.0); p = p * [1, 1, -1]        # its inside looks to the middle of the flower
            y = p[:, 1] * np.cos(tilt) + p[:, 2] * -np.sin(tilt); z = p[:, 1] * np.sin(tilt) + p[:, 2] * np.cos(tilt); p = np.stack([p[:, 0], y, z + size * .10], 1); p = np.stack([p[:, 0] * np.cos(a) + p[:, 2] * np.sin(a), p[:, 1], -p[:, 0] * np.sin(a) + p[:, 2] * np.cos(a)], 1); c = lo * (1 - s[:, None]) + hi * s[:, None]; e = np.clip((s - .72) / .28, 0, 1)[:, None] ** 1.5; c = c * (1 - e) + tipc * e
            P.append(p); F.append(f + n); C.append(c * rng.uniform(.93, 1.05)); n += len(p)
    # the yellow heart with its threads
    a = np.linspace(0, 2 * np.pi, 20, endpoint=False)[None]; h = np.linspace(0, 1, 5)[:, None]; r = size * (.10 + .10 * h); p = np.stack([r * np.cos(a), size * (.12 + .26 * h) + 0 * a, r * np.sin(a)], -1).reshape(-1, 3); P.append(p); F.append(grid(5, 20, True) + n); C.append(np.tile(lin("#c9cf4a"), (len(p), 1))); n += len(p); g = np.linspace(0, 2 * np.pi, 20, endpoint=False); top = np.concatenate([np.stack([size * .2 * np.cos(g), 0 * g + size * .38, size * .2 * np.sin(g)], 1), [[0, size * .375, 0]]]); P.append(top); F.append(np.stack([np.arange(20), (np.arange(20) + 1) % 20, np.full(20, 20)], 1) + n); C.append(np.tile(lin("#e6d64e"), (21, 1))); n += 21
    m = 110; a = rng.uniform(0, 6.283, m); r0 = size * .17; tilt = rng.uniform(.25, .9, m); L = size * rng.uniform(.24, .34, m); d = np.stack([np.cos(a) * np.sin(tilt), np.cos(tilt), np.sin(a) * np.sin(tilt)], 1); b = np.stack([r0 * np.cos(a), 0 * a + size * .14, r0 * np.sin(a)], 1); sd = np.stack([-np.sin(a), 0 * a, np.cos(a)], 1) * size * .012; p = np.stack([b - sd * .6, b + sd * .6, b + d * L[:, None] + sd, b + d * L[:, None] - sd], 1).reshape(-1, 3); i = np.arange(m)[:, None] * 4; P.append(p); F.append(np.concatenate([i + [[0, 1, 2]], i + [[0, 2, 3]]]) + n); C.append(np.tile(np.array([lin("#f3e08a"), lin("#f3e08a"), lin("#f6c12e"), lin("#f6c12e")]), (m, 1)))
    return np.concatenate(P), np.concatenate(F), np.concatenate(C)
def stalk(a, b, r, col="#7f9a55", seg=7, bow=.04):
    t = np.linspace(0, 1, 9)[:, None]; a, b = np.asarray(a, float), np.asarray(b, float); p = a + (b - a) * t + np.array([1, 0, .4]) * bow * np.sin(np.pi * t); th = np.linspace(0, 2 * np.pi, seg, endpoint=False); P = (p[:, None] + np.stack([np.cos(th), 0 * th, np.sin(th)], 1)[None] * r).reshape(-1, 3); return P, grid(9, seg, True), np.tile(lin(col), (len(P), 1))

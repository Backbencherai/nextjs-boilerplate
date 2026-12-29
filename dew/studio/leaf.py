"""The leaf of the peepal tree: a heart with a long thin tip, made for letting water run off. Its veins grow here in five sizes, each inside the
meshes of the one before, as they do in the real one. One leaf is 1 long (13 cm in the film), x runs across, y from the stalk to the tip.
    python studio/leaf.py OUT [width]  ->  leaf.webp (red, green: how the skin is tilted; blue: vein), leaf-c.webp (colours that change slowly), leaf.json (its outline)"""
import sys, os, json, time, numpy as np, cv2
from scipy.spatial import cKDTree
from PIL import Image
X0, X1, Y0, Y1 = -.49, .49, -.085, 1.015                       # the piece of the plane the pictures show
KEY = np.array([(0, 0), (.035, -.026), (.10, -.052), (.19, -.066), (.285, -.052), (.37, -.004), (.428, .072), (.452, .165), (.445, .262), (.405, .362), (.340, .452), (.258, .530), (.178, .592), (.116, .646), (.074, .702), (.049, .765), (.034, .835), (.022, .905), (.011, .965), (.0032, .995), (0, 1.0)])
def spline(P, n):
    """a smooth line through the points, evenly spaced"""
    P = np.asarray(P, float); Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; ta = np.linalg.norm(b - a) ** .5; tb = np.linalg.norm(c - b) ** .5; tc = np.linalg.norm(d - c) ** .5; m1 = (b - a) / ta - (c - a) / (ta + tb) + (c - b) / tb; m2 = (c - b) / tb - (d - b) / (tb + tc) + (d - c) / tc; t = np.linspace(0, 1, 40, endpoint=False)[:, None]; m1, m2 = m1 * tb, m2 * tb; out.append((2 * t ** 3 - 3 * t ** 2 + 1) * b + (t ** 3 - 2 * t ** 2 + t) * m1 + (-2 * t ** 3 + 3 * t ** 2) * c + (t ** 3 - t ** 2) * m2)
    L = np.concatenate(out + [P[-1:]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]); u = np.linspace(0, s[-1], n); return np.stack([np.interp(u, s, L[:, 0]), np.interp(u, s, L[:, 1])], 1)
R = np.random.default_rng(4)
right = spline(KEY, 420); left = spline(KEY * [1.0, 1] + np.array([(0, 0)] + [(0, 0)] * 3 + [(R.normal(0, .004), R.normal(0, .005)) for _ in range(len(KEY) - 10)] + [(0, 0)] * 6), 420) * [-1, 1]
RIM = np.concatenate([right, left[::-1][1:-1]])
def ramp(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smoothnoise(rng, X, Y, f, oct=4, gain=.5):
    out = 0; a = 1
    for k in range(oct): n = int(f * 2 ** k) + 3; g = rng.normal(size=(n, n)).astype(np.float32); out = out + a * cv2.remap(g, ((X - X0) * f * 2 ** k + 1).astype(np.float32), ((Y - Y0) * f * 2 ** k + 1).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); a *= gain
    return out
def main(out, W):
    t0 = time.time(); px = W / (X1 - X0); H = int(round(px * (Y1 - Y0))); X, Y = np.meshgrid(X0 + (np.arange(W) + .5) / px, Y0 + (np.arange(H) + .5) / px); X, Y = X.astype(np.float32), Y.astype(np.float32)
    mask = np.zeros((H * 2, W * 2), np.uint8); cv2.fillPoly(mask, [np.round((RIM - [X0, Y0]) * px * 2 * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); cover = cv2.resize(mask, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; rim = cKDTree(spline(np.concatenate([RIM, RIM[:1]]), 9000)); inside = cv2.dilate((cover > 0).astype(np.uint8), np.ones((25, 25))) > 0; I = np.flatnonzero(inside.ravel()); x, y = X.ravel()[I], Y.ravel()[I]; edge = rim.query(np.stack([x, y], 1), workers=2)[0] * np.where(cover.ravel()[I] > .5, 1, -1)
    # the side veins: from the middle outwards, bending towards the tip
    ys = np.array([-.004, .070, .150, .232, .314, .392, .464, .528, .584, .632, .674]); a1 = np.array([.10, .40, .56, .66, .74, .82, .90, 1.0, 1.1, 1.25, 1.4]); a2 = np.array([.55, .62, .66, .74, .86, 1.0, 1.3, 1.7, 2.3, 3.2, 4.4]); side = (x > 0).astype(int); ax = np.abs(x); lines = []
    for s in (0, 1):
        j = R.normal(0, .006, len(ys)) + (.012 if s else 0) * (np.arange(len(ys)) > 0); q = R.normal(0, .04, len(ys)); lines.append([lambda v, k=k, j=j, q=q: ys[k] + j[k] + (a1[k] + q[k]) * v + a2[k] * v * v + .004 * np.sin(v * 38 + k) for k in range(len(ys))])
    reg = np.zeros(len(x), int); e2 = np.full(len(x), 9.0); w2 = np.zeros(len(x))
    for s in (0, 1):
        m = side == s; v = ax[m]; yy = y[m]
        for k, f in enumerate(lines[s]): d = yy - f(v); g = (f(v + 1e-3) - f(v)) / 1e-3; dist = np.abs(d) / np.sqrt(1 + g * g); reg[m] += (d > 0); b = dist < e2[m]; t = e2[m]; t[b] = dist[b]; e2[m] = t; t = w2[m]; t[b] = (np.clip(1 - v / .46, .25, 1) * (1.15 if k < 5 else .8))[b]; w2[m] = t
    reg = reg * 2 + side; near = np.abs(edge - .0135); loop = near < e2; e2 = np.minimum(e2, near); w2 = np.where(loop, .42, w2); reg = reg * 2 + (edge < .0135); e1 = ax
    # the net between them: every mesh is split again, three times
    def net(cell, size, away):
        """points far enough from each other, each mesh of the coarser net has its own; the line half way between two of them is a vein"""
        n = int(1.35 / size) ; g = np.stack(np.meshgrid(np.arange(int((X1 - X0) / size) + 1), np.arange(int((Y1 - Y0) / size) + 1)), -1).reshape(-1, 2).astype(float); g[:, 0] += .5 * (g[:, 1] % 2); p = (g + R.uniform(-.31, .31, g.shape)) * size + [X0, Y0]; ix = np.clip(((p[:, 0] - X0) * px).astype(int), 0, W - 1); iy = np.clip(((p[:, 1] - Y0) * px).astype(int), 0, H - 1); look = np.full(H * W, -1); look[I] = cell; c = look[iy * W + ix]; far = np.zeros(H * W, np.float32); far[I] = away; ok = (c >= 0) & (far[iy * W + ix] > .24 * size); p, c = p[ok], c[ok]
        # meshes that got no point of their own take their middle
        have = np.zeros(cell.max() + 1, bool); have[c] = True; miss = np.flatnonzero(~have[cell]); 
        if len(miss): u, first = np.unique(cell[miss], return_index=True); cnt = np.bincount(cell, minlength=cell.max() + 1); mx, my = np.bincount(cell, x, cell.max() + 1), np.bincount(cell, y, cell.max() + 1); p = np.concatenate([p, np.stack([mx[u] / cnt[u], my[u] / cnt[u]], 1)]); c = np.concatenate([c, u])
        T = cKDTree(np.c_[p, c * 4.0]); d, i = T.query(np.stack([x, y, cell * 4.0], 1), k=6, workers=2); e = np.full(len(x), 9.0)
        for j in range(1, 6): i2 = np.minimum(i[:, j], len(p) - 1); same = (c[i2] == cell) & (i[:, j] < len(p)); gap = np.linalg.norm(p[i2] - p[i[:, 0]], axis=1); e = np.where(same, np.minimum(e, (np.minimum(d[:, j], 1e3) ** 2 - d[:, 0] ** 2) / np.maximum(2 * gap, 1e-6)), e)
        return i[:, 0], e
    reg = np.unique(reg, return_inverse=True)[1]; clear = np.minimum(e2, np.maximum(e1 - .005, 0)); c3, e3 = net(reg, .040, clear); a3 = np.minimum(clear, e3); c4, e4 = net(c3, .0158, a3); c5, e5 = net(c4, .0062, np.minimum(a3, e4)); print("net", c3.max(), c4.max(), c5.max(), round(time.time() - t0, 1), "s", flush=True)
    # a vein keeps clear of the one it grows from only by its own width
    e3 = np.where(c3 >= 0, e3, 9); w1 = np.interp(y, [-.02, 0, .3, .7, .9, 1], [.0085, .0078, .0055, .0030, .0016, .0008]); line = lambda e, w: np.exp(-(e / w) ** 2 * .9)
    v1, v2, v3, v4, v5 = line(e1, w1 * .62), line(e2, .0024 * w2 + .0003), line(e3, .00115), line(e4, .00072), line(e5, .00042); dome = lambda e, s: 1 - np.exp(-np.minimum(e, 1) / s)
    all2 = np.minimum(e2, np.maximum(e1 - w1, 0)); a3 = np.minimum(all2, e3); a4 = np.minimum(a3, e4); a5 = np.minimum(a4, e5)
    h = .0052 * dome(all2, .020) + .0030 * dome(a3, .0072) + .00125 * dome(a4, .0030) + .00033 * dome(a5, .0011) + .0016 * v1 * np.exp(-(e1 / w1) ** 2) + .0004 * v2; rest = np.zeros(H * W, np.float32)
    flat = lambda q, fill=0.0: (lambda z: (z.__setitem__(I, q), z)[1])(np.full(H * W, fill, np.float32)).reshape(H, W)
    hh = flat(h, float(np.median(h))); hh = cv2.GaussianBlur(hh, (0, 0), .7) + .00016 * smoothnoise(R, X, Y, 90, 3, .7) + .0011 * smoothnoise(R, X, Y, 9, 3); gy, gx = np.gradient(hh * px); vein = flat(np.clip(np.maximum.reduce([v1, v2 * .95, v3 * .62, v4 * .40, v5 * .25]), 0, 1)); vein = np.maximum(vein, flat(np.exp(-(np.maximum(edge, 0) / .0016) ** 2) * .55))
    n = np.stack([-gx, -gy], -1); n = np.tanh(n * 1.0); q = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, vein]); q = np.clip(q * 255 + .5, 0, 255).astype(np.uint8); Image.fromarray(q).save(out + "leaf.webp", quality=84, method=6)
    # slow colours: red how yellow a place is, green how dark, blue how thick
    w = 384; k = w / W; small = lambda a: cv2.resize(a, (w, int(round(H * k))), interpolation=cv2.INTER_AREA); e = flat(edge); yel = .30 + .16 * smoothnoise(R, X, Y, 4, 4) + .30 * np.exp(-np.maximum(e, 0) / .03) + .22 * ramp(.62, .95, Y); dark = .5 + .15 * smoothnoise(R, X, Y, 7, 4) - .12 * np.exp(-flat(e2, 9) / .02); thick = .5 + .12 * smoothnoise(R, X, Y, 6, 3) + .3 * np.exp(-np.abs(X) / .02)
    Image.fromarray((np.clip(np.dstack([small(yel.astype(np.float32)), small(dark.astype(np.float32)), small(thick.astype(np.float32))]), 0, 1) * 255).astype(np.uint8)).save(out + "leaf-c.webp", quality=88, method=6)
    json.dump(dict(box=[X0, X1, Y0, Y1], right=[[round(float(a), 5) for a in p] for p in spline(KEY, 96)], left=[[round(float(a), 5) for a in p] for p in left[np.linspace(0, len(left) - 1, 96).astype(int)]]), open(out + "leaf.json", "w")); np.savez_compressed(out + "leaf.npz", cover=cover, h=hh.astype(np.float32), vein=vein.astype(np.float32))
    print("leaf", W, H, os.path.getsize(out + "leaf.webp") // 1024, "KB", os.path.getsize(out + "leaf-c.webp") // 1024, "KB", round(time.time() - t0, 1), "s"); L = np.array([-.5, -.55, .67]); N = np.dstack([-gx, -gy, np.ones_like(gx)]); N /= np.linalg.norm(N, axis=-1, keepdims=True); sh = np.clip((N * L).sum(-1), 0, 1); al = np.array([.10, .22, .045]) * (1 - vein[..., None]) + np.array([.36, .46, .18]) * vein[..., None]; im = al * (sh[..., None] * 1.6 + .3) + .22 * np.clip((N * np.array([-.27, -.30, .915])).sum(-1), 0, 1)[..., None] ** 90; im = np.clip(im, 0, 1) ** .4545 * cover[..., None] + .9 * (1 - cover[..., None]); cv2.imwrite(out + "leaf-look.jpg", (im[..., ::-1] * 255).astype(np.uint8), [1, 92])
if __name__ == "__main__": main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2048)

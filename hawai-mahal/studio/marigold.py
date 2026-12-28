"""Four marigolds for the garlands, modelled petal by petal and photographed from four sides.
One picture, four fields side by side: red and green the direction a petal looks to, blue how light it is, alpha its outline.
    python studio/marigold.py public/art/marigold.webp"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

N, SS = 176, 3
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

def flower(seed, tilt, spin):
    """all petals as clouds of points: where, which way they look, how light"""
    R = np.random.default_rng(seed); P, Q, T = [], [], []; a = np.radians(tilt); axis = np.array([np.sin(a) * np.cos(spin), np.sin(a) * np.sin(spin), np.cos(a)]); e1 = unit(np.cross(axis, [.3, .9, .1])); e2 = np.cross(axis, e1)
    s, w = np.meshgrid(np.linspace(0, 1, 74), np.linspace(-1, 1, 62), indexing="ij")
    rings = [(2, 3, .15), (10, 5, .17), (20, 8, .20), (33, 12, .24), (47, 15, .27), (62, 18, .29), (78, 20, .30), (95, 21, .30), (113, 20, .29), (132, 16, .27)]
    for k, (polar, many, wide) in enumerate(rings):
        for i in range(many):
            th = np.radians(polar + R.normal(0, 3.2)); ph = 2 * np.pi * (i + .5 * (k % 2)) / many + R.normal(0, .07); out = e1 * np.cos(ph) + e2 * np.sin(ph); c = axis * np.cos(th) + out * np.sin(th); t = -axis * np.sin(th) + out * np.cos(th); b = np.cross(c, t)
            W = wide * R.uniform(.86, 1.16); lean = np.radians(np.interp(polar, [0, 60, 130], [16, 34, 46]) + R.normal(0, 7)); L = np.interp(polar, [0, 40, 132], [.40, .50, .52]) * R.uniform(.9, 1.1); f = R.uniform(0, 6.3, 4)
            # broad and wavy at the tip, narrow where it grows
            half = W * (.30 + .70 * np.sin(np.clip(s * 1.18, 0, 1) * np.pi / 2)) * np.sqrt(np.clip(1 - np.clip((s - .80) / .235, 0, 1) ** 2.4, 0, 1)); wave = .055 * s ** 1.6 * (np.sin(w * 6.5 + f[0]) + .6 * np.sin(w * 12 + f[1])); tip = 1 + .055 * np.cos(w * 9 + f[2]) * s ** 4
            along, up = np.sin(lean) * s * L * tip, np.cos(lean) * s * L * tip; curl = .10 * s ** 3
            p = c * (.50 + up - curl * .5 + wave * .55 + .10 * w[..., None][..., 0] ** 2 * s)[..., None] + t * (along + curl)[..., None] + b * (w * half)[..., None]
            n = unit(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0))); n *= np.where((n * c).sum(-1, keepdims=True) < 0, -1, 1)
            rim = np.clip((s - .72) / .28, 0, 1) ** 1.5; vein = .5 + .5 * np.sin(w * 21 + f[3]); tone = .30 + .56 * s ** 1.25 + .20 * rim - .07 * vein * (1 - rim); P.append(p.reshape(-1, 3)); Q.append(n.reshape(-1, 3)); T.append((tone * R.uniform(.90, 1.08)).ravel())
    # the green heart they all grow from, nearly dark
    g = np.arange(60000) + .5; z = 1 - 2 * g / len(g); f = np.pi * (1 + 5 ** .5) * g; ball = np.stack([np.sqrt(1 - z * z) * np.cos(f), np.sqrt(1 - z * z) * np.sin(f), z], 1); P.append(ball * .60); Q.append(ball); T.append(np.full(len(ball), .16))
    return np.concatenate(P), np.concatenate(Q), np.concatenate(T)

def photo(seed, tilt, spin):
    p, n, t = flower(seed, tilt, spin); S = N * SS; zoom = S / 2 * .955 / np.quantile(np.hypot(p[:, 0], p[:, 1]), .9995); x = np.round(S / 2 + p[:, 0] * zoom).astype(int); y = np.round(S / 2 - p[:, 1] * zoom).astype(int); z = p[:, 2]
    # every point is a small stroke of two by two dots, so nothing shines through a petal
    x = np.concatenate([x, x + 1, x, x + 1]); y = np.concatenate([y, y, y + 1, y + 1]); z = np.tile(z, 4); n = np.tile(n, (4, 1)); t = np.tile(t, 4); ok = (x >= 0) & (x < S) & (y >= 0) & (y < S); x, y, z, n, t = x[ok], y[ok], z[ok], n[ok], t[ok]
    o = np.argsort(z, kind="stable"); depth = np.full((S, S), -2.); nn = np.zeros((S, S, 3)); tt = np.zeros((S, S)); depth[y[o], x[o]] = z[o]; nn[y[o], x[o]] = n[o]; tt[y[o], x[o]] = t[o]
    # small holes between the points take what lies around them
    full = depth > -1.9
    for _ in range(3):
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            d = np.roll(depth, (dy, dx), (0, 1)); near = sum(np.roll(full, q, (0, 1)).astype(int) for q in ((0, 1), (1, 0), (0, -1), (-1, 0))); m = ~full & (d > -1.9) & (near >= 2); depth[m] = d[m]; nn[m] = np.roll(nn, (dy, dx), (0, 1))[m]; tt[m] = np.roll(tt, (dy, dx), (0, 1))[m]; full = depth > -1.9
    a = full.astype(float); d = np.where(full, depth, -.35); dark = 1.0
    for r, k in ((1.6, 4.2), (4.5, 2.5), (13, 1.0)): m = gaussian_filter(a, r * SS / 2) + 1e-6; dark = dark * np.exp(-k * np.clip(gaussian_filter(d * a, r * SS / 2) / m - d, 0, .5))
    tone = np.clip(tt * (.30 + .70 * dark) * 1.12, 0, 1); q = np.dstack([nn[..., 0], nn[..., 1], tone]) * a[..., None]; q = q.reshape(N, SS, N, SS, 3).mean((1, 3)); a = a.reshape(N, SS, N, SS).mean((1, 3)); return q / np.maximum(a, 1e-3)[..., None], a

out = np.zeros((N, N * 4, 4), np.uint8)
for i, (seed, tilt, spin) in enumerate(((3, 14, .6), (8, 48, 2.2), (21, 72, 4.0), (34, 34, 5.3))):
    q, a = photo(seed, tilt, spin); f = out[:, i * N:(i + 1) * N]; f[..., 0] = np.clip(q[..., 0] * 127 + 128, 0, 255); f[..., 1] = np.clip(q[..., 1] * 127 + 128, 0, 255); f[..., 2] = np.clip(q[..., 2] * 255, 0, 255); f[..., 3] = np.clip(a * 255, 0, 255)
    # outside the flower its own colours go on, so that no dark line appears around it when it is small
    for _ in range(10):
        e = f[..., 3] == 0; hole = e & (f[..., 2] == 0)
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)): r = np.roll(f, s, ax); m = hole & (r[..., 2] > 0) & (f[..., 2] == 0); f[m, :3] = r[m, :3]
Image.fromarray(out).save(sys.argv[1], quality=88, method=6, exact=True, alpha_quality=92)

"""What a drop does to the sunlight that falls on it: a shadow with a bright spot in it, under the drop and beside it. Millions of rays are bent
through half an egg of water, for six heights of the sun. Written down is how bright the leaf is there compared to a leaf without a drop.
    python studio/caustic.py public/art/caustic.webp
One row for every height of the sun (12, 22, 34, 48, 64, 88 degrees); from left to right -1.6 to 3.2 radii (the light comes from the left), from top to bottom -1.2 to 1.2."""
import sys, numpy as np, cv2
from PIL import Image
UP = (12, 22, 34, 48, 64, 88); W, H = 192, 96; X0, X1, Y1 = -1.6, 3.2, 1.2; TALL = .80; N = 1.333; MOST = 9.0
def fresnel(c, n):
    s2 = n * n * (1 - c * c); t = np.sqrt(np.clip(1 - s2, 0, 1)); a = (n * c - t) / (n * c + t); b = (c - n * t) / (c + n * t); return np.where(s2 >= 1, 1, (a * a + b * b) / 2)          # n: from, divided by to
def bend(d, m, n):
    c = -(d * m).sum(1); s2 = n * n * (1 - c * c); ok = s2 < 1; return n * d + (n * c - np.sqrt(np.clip(1 - s2, 0, None)))[:, None] * m, ok, c
def one(deg, rng, rays=9_000_000):
    e = np.radians(deg); d = np.array([np.cos(e), 0, -np.sin(e)]); out = np.zeros((H, W)); wide = 5.6; q = np.array([1, 1, 1 / TALL ** 2])
    for _ in range(3):
        m = rays // 3; P = np.stack([rng.uniform(-2.0, 3.6, m), rng.uniform(-1.6, 1.6, m), np.zeros(m)], 1); each = (5.6 * 3.2) / (rays) / ((X1 - X0) / W * (2 * Y1) / H)
        a = (d * d * q).sum(); b = (P * d * q).sum(1); c = (P * P * q).sum(1) - 1; D = b * b - a * c; t = (-b - np.sqrt(np.clip(D, 0, None))) / a; hit = P + d * t[:, None]; into = (D > 0) & (hit[:, 2] > 0)
        def put(p, w): h, _, _ = np.histogram2d(p[:, 1], p[:, 0], bins=(H, W), range=((-Y1, Y1), (X0, X1)), weights=w); return h * each
        free = ~into & ((P[:, :2] ** 2).sum(1) > 1); out += put(P[free], np.ones(free.sum()))
        p = hit[into]; m1 = p * q; m1 /= np.linalg.norm(m1, axis=1, keepdims=True); c1 = -(d * m1).sum(1); w = 1 - fresnel(c1, 1 / N); v, _, _ = bend(np.broadcast_to(d, p.shape), m1, 1 / N)
        for k in range(3):
            v /= np.linalg.norm(v, axis=1, keepdims=True); tz = np.where(v[:, 2] < -1e-6, -p[:, 2] / np.minimum(v[:, 2], -1e-6), 1e9); a = (v * v * q).sum(1); b = (p * v * q).sum(1); te = -2 * b / a; te = np.where(te < 1e-5, 1e9, te); foot = p + v * tz[:, None]; down = (tz < te) & ((foot[:, :2] ** 2).sum(1) < 1.0001); out += put(foot[down], w[down] * .97)
            p, v, w, te = p[~down], v[~down], w[~down], te[~down]
            if not len(p): break
            p = p + v * te[:, None]; m2 = p * q; m2 /= np.linalg.norm(m2, axis=1, keepdims=True); c2 = (v * m2).sum(1); R = fresnel(c2, N); o, ok, _ = bend(v, -m2, N); ok &= p[:, 2] > 0; f = p + o * np.where(o[:, 2] < -1e-3, -p[:, 2] / np.minimum(o[:, 2], -1e-3), 1e9)[:, None]; g = ok & (np.abs(f) < 50).all(1); out += put(f[g], (w * (1 - R))[g]); v = v - 2 * c2[:, None] * m2; w = w * R; k_ = (w > .02) & (p[:, 2] > 0); p, v, w = p[k_], v[k_], w[k_]
    s = cv2.GaussianBlur(out, (0, 0), .8); s = (s + s[::-1]) / 2; return s
if __name__ == "__main__":
    rng = np.random.default_rng(1); rows = [one(d, rng) for d in UP]; a = np.concatenate(rows, 0); print("most", a.max().round(1), "under it", [r[H // 2 - 14:H // 2 + 14, 48:80].mean().round(2) for r in rows]); y = np.sqrt(np.clip(a / MOST, 0, 1)); Image.fromarray((y * 255 + .5).astype(np.uint8)).save(sys.argv[1], quality=92, method=6); v = np.concatenate([np.clip(r / 2.2, 0, 1) ** .4545 for r in rows], 0); cv2.imwrite("caustic-look.png", cv2.resize((v * 255).astype(np.uint8), None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC))

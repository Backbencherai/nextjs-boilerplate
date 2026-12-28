"""Tufts of grass for the meadow and the island: four of them, drawn blade by blade, back to front.
   red: how light a blade is, green: from fresh to dry, blue: petals (bright) and their yellow middles (half), alpha: where it is"""
import cv2, numpy as np
from PIL import Image
R = np.random.default_rng(5); W, H = 2048, 1024; S = 16
def pts(p): return np.round(np.asarray(p) * S).astype(np.int32)
def blade(im, al, x, h, lean, wide, light, dry, bend):
    n = 14; t = np.linspace(0, 1, n); px = x + lean * t + bend * t * t; py = H - 4 - h * (t - .12 * t * t * (abs(lean + bend) / h)); w = wide * (1 - t) ** .75 * (.55 + .45 * np.minimum(1, t * 6)); d = np.stack([np.gradient(px), np.gradient(py)], 1); d /= np.linalg.norm(d, axis=1, keepdims=True); nx, ny = -d[:, 1], d[:, 0]
    for i in range(n - 1):
        q = np.stack([[px[i] - nx[i] * w[i], py[i] - ny[i] * w[i]], [px[i] + nx[i] * w[i], py[i] + ny[i] * w[i]], [px[i + 1] + nx[i + 1] * w[i + 1], py[i + 1] + ny[i + 1] * w[i + 1]], [px[i + 1] - nx[i + 1] * w[i + 1], py[i + 1] - ny[i + 1] * w[i + 1]]])
        k = (t[i] + t[i + 1]) / 2; v = light * (.20 + .80 * k ** .8); c = (float(np.clip(v, 0, 1)), float(np.clip(dry + .25 * max(0, k - .7), 0, 1)), 0.)
        cv2.fillConvexPoly(im, pts(q), c, cv2.LINE_AA, 4); cv2.fillConvexPoly(al, pts(q), 1., cv2.LINE_AA, 4)
        # one half of a blade is turned away from the light
        if w[i] > 2.2: h2 = np.stack([[px[i], py[i]], q[1], q[2], [px[i + 1], py[i + 1]]]); cv2.fillConvexPoly(im, pts(h2), (c[0] * .80, c[1], 0.), cv2.LINE_AA, 4)
    return px[-1], py[-1]
def ear(im, al, x, h, lean):
    a, b = blade(im, al, x, h, lean, 2.2, .72, .75, lean * .4)
    for i in range(26): t = i / 26; s = (-1) ** i; q = (a - lean * .10 * t + s * (7 - 4 * t), b + 95 * (1 - t) - 60); cv2.ellipse(im, tuple(int(v) for v in q), (4, 11), 20 * s, 0, 360, (.80, .85, 0.), -1, cv2.LINE_AA); cv2.ellipse(al, tuple(int(v) for v in q), (4, 11), 20 * s, 0, 360, 1., -1, cv2.LINE_AA)
def flower(im, al, x, h, lean, r):
    a, b = blade(im, al, x, h, lean, 2.4, .62, .15, lean * .3)
    for i in range(11): w = i / 11 * 2 * np.pi + R.uniform(0, .3); c = (int(a + np.cos(w) * r * .62), int(b + np.sin(w) * r * .40)); cv2.ellipse(im, c, (int(r * .46), int(r * .17)), np.degrees(np.arctan2(np.sin(w) * .65, np.cos(w))), 0, 360, (.90 + R.uniform(-.12, .1), 0., 1.), -1, cv2.LINE_AA); cv2.ellipse(al, c, (int(r * .46), int(r * .17)), np.degrees(np.arctan2(np.sin(w) * .65, np.cos(w))), 0, 360, 1., -1, cv2.LINE_AA)
    cv2.ellipse(im, (int(a), int(b)), (int(r * .27), int(r * .20)), 0, 0, 360, (.95, 0., .5), -1, cv2.LINE_AA)
cells = []
for kind in range(4):
    im = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W), np.float32); n = (150, 170, 135, 120)[kind]
    for i in range(n):
        k = i / n; x = W / 2 + np.clip(R.normal(0, .17), -.40, .40) * W; edge = np.clip(1 - (abs(x - W / 2) / (W * .47)) ** 2, .12, 1); hh = R.uniform(.38, .95) * H * edge ** .5 * (1. - .42 * k) * (1.0, .86, .92, .72)[kind]; lean = R.normal(0, .20) * hh + (x - W / 2) * .16
        blade(im, al, x, hh, lean, R.uniform(4.5, 9.5), R.uniform(.50, 1.0) * (.62 + .38 * k), np.clip(R.beta(1.4, 4.2) + (.12 if kind == 2 else 0), 0, 1), R.normal(0, .16) * hh)
        if kind == 1 and i in (70, 104, 130): ear(im, al, W / 2 + R.uniform(-.26, .26) * W, R.uniform(.66, .84) * H, R.uniform(-90, 90))
        if kind == 3 and i in (44, 66, 82, 95, 108): flower(im, al, W / 2 + R.uniform(-.34, .34) * W, R.uniform(.44, .74) * H, R.uniform(-70, 70), R.uniform(34, 50))
    a = cv2.resize(al, (512, 256), interpolation=cv2.INTER_AREA); c = cv2.resize(im * al[..., None], (512, 256), interpolation=cv2.INTER_AREA) / np.maximum(a, 1e-3)[..., None]
    # colour runs on under the edges, so that no dark rims appear when it gets small
    m = (a > .04).astype(np.uint8)
    for _ in range(40):
        b = cv2.blur(c * m[..., None].astype(np.float32), (5, 5)); w = cv2.blur(m.astype(np.float32), (5, 5)); new = (w > 0) & (m == 0); c[new] = (b / np.maximum(w, 1e-6)[..., None])[new]; m[new] = 1
    cells.append(np.dstack([c, a]))
o = np.concatenate(cells, 1); Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype(np.uint8), "RGBA").save("../public/art/grass.webp", quality=86, method=6, alpha_quality=92, exact=True)
import os; print(o.shape, os.path.getsize("../public/art/grass.webp") // 1024, "KB")
# a look at it, on a dark green ground
g = o[..., :1]; col = (np.array([.20, .34, .07]) * (1 - o[..., 1:2]) + np.array([.52, .47, .20]) * o[..., 1:2]) * g * 1.5; f = np.clip(o[..., 2:3] * 2 - 1, 0, 1); y = 1 - np.abs(o[..., 2:3] * 2 - 1); col = col * (1 - np.clip(o[..., 2:3] * 3, 0, 1)) + (f * np.array([1, 1, 1.]) + y * np.array([1, .75, .1])) * g * np.clip(o[..., 2:3] * 3, 0, 1); bg = np.array([.80, .84, .80]); v = col * o[..., 3:4] + bg * (1 - o[..., 3:4])
import sys
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], (np.clip(v[..., ::-1], 0, 1) ** (1 / 1.6) * 255).astype(np.uint8))

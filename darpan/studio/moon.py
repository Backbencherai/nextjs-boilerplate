"""The full moon, painted from what everybody knows of it: where the dark seas lie, and the young craters with their rays.
   Run: python studio/moon.py  ->  public/art/moon.webp"""
import numpy as np
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter

N = 1536; R = np.random.default_rng(12); y, x = np.mgrid[0:N, 0:N]; X = (x - N / 2 + .5) / (N / 2) * 1.03; Y = -(y - N / 2 + .5) / (N / 2) * 1.03; r = np.hypot(X, Y)
def noise(s, o=5, g=.55):
    a = np.zeros((N, N)); k = 1.
    for i in range(o): n = R.standard_normal((N, N)); n = gaussian_filter(n, s / 2 ** i, mode="wrap"); a += k * n / n.std(); k *= g
    return a / a.std()
wx, wy = noise(60) * .038, noise(60) * .038
# x, y, half width, half height, how dark
SEAS = [(-.25, .53, .33, .31, 1), (.27, .46, .20, .19, 1), (.47, .15, .24, .20, 1.05), (.80, .29, .085, .115, 1.1), (.76, -.10, .12, .20, .85), (.55, -.27, .10, .10, .8), (-.24, -.36, .22, .19, .85), (-.58, -.40, .12, .12, 1), (-.74, .34, .20, .36, .95), (-.62, .00, .22, .24, .9), (-.40, .12, .22, .15, .7), (.02, .85, .52, .045, .6), (.06, .24, .09, .08, .7), (-.40, -.18, .14, .12, .8)]
sea = np.zeros((N, N))
for a, b, w, h, k in SEAS: d = np.hypot((X + wx - a) / w, (Y + wy - b) / h); sea = np.maximum(sea, k * np.clip((1.12 - d) / .30, 0, 1) ** .8)
sea = gaussian_filter(sea, 11); land = .86 + .045 * noise(22, 6) + .030 * noise(5, 3); c = land * (1 - sea) + (.615 + .030 * noise(40, 5) + .012 * noise(4, 3)) * sea
# craters: a bright rim towards one side, a shaded one on the other
for i in range(620):
    a = R.uniform(0, 2 * np.pi); q = np.sqrt(R.uniform(0, .97)); cx, cy = q * np.cos(a), q * np.sin(a); s = .006 + .030 * R.random() ** 5; south = .35 + .65 * (cy < .15) * (1 - np.clip(sea[int((1 - (cy / 1.03 + 1) / 2) * (N - 1)), int((cx / 1.03 + 1) / 2 * (N - 1))], 0, 1))
    f = np.sqrt(max(.05, 1 - q * q)); u = (X - cx) * np.cos(a) + (Y - cy) * np.sin(a); v = -(X - cx) * np.sin(a) + (Y - cy) * np.cos(a); d = np.hypot(u / (s * f), v / s); near = d < 3
    c[near] += south * (.075 * np.exp(-((d[near] - 1) / .22) ** 2) - .055 * np.exp(-(d[near] / .7) ** 4) + .05 * np.exp(-((d[near] - .95) / .3) ** 2) * ((X - cx)[near] / s))
# young ones, with rays
for cx, cy, s, k, L in [(-.14, -.68, .030, .30, 1.05), (-.33, .17, .028, .20, .34), (-.60, .14, .015, .18, .22), (-.67, .40, .014, .24, .16), (.50, -.52, .012, .10, .14), (.90, .27, .010, .12, .12)]:
    d = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx); ray = sum(np.clip(np.cos(m * a + p), 0, 1) ** e * q for m, p, e, q in [(5, .4, 26, .7), (7, 2.1, 40, .8), (11, 1.0, 60, .7), (3, 5.0, 30, .5)]); c += k * (np.exp(-(d / (s * 2.4)) ** 2) * .9 + ray * np.exp(-d / (L * .42)) * .55 * (d > s) * (.7 + .3 * np.clip(noise(12, 3), -1, 1)))
    c -= .10 * np.exp(-(d / (s * .75)) ** 4)
c = np.clip(c, 0, 1.12); c *= 1 - .10 * np.clip(r, 0, 1) ** 6; c = gaussian_filter(c, .8); edge = np.clip((1.0 - r) * N / 2 / 1.6 + .5, 0, 1)
o = np.stack([c * 1.0, c * .985, c * .945], -1) * edge[..., None]; im = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)).resize((768, 768), Image.LANCZOS)
p = Path(__file__).parent.parent / "public/art/moon.webp"; im.save(p, quality=86, method=6); print(p.name, p.stat().st_size // 1024, "KB")

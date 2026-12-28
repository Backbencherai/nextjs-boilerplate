"""Brightens the tiles the way the sun does, writes them small, and says which colour the wall has right above and below them. Also the plaster."""
import sys, json, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; got = {}
for k in "pink sky sand blue teal gold white".split():
    a = np.asarray(Image.open(f"{src}/arcade-{k}.png").convert("RGBA")).astype(float) / 255; c, m = a[..., :3], a[..., 3:]; lin = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) * np.array([1.62, 1.60, 1.56])
    lin = np.where(lin < .62, lin, .62 + (1 - np.exp(-(lin - .62) / .36)) * .36); s = np.where(lin <= .0031308, lin * 12.92, 1.055 * lin.clip(1e-6) ** (1 / 2.4) - .055).clip(0, 1); g = (s * np.array([.3, .59, .11])).sum(-1, keepdims=True); s = (g + (s - g) * 1.10).clip(0, 1)
    o = (np.concatenate([s, m], -1) * 255 + .5).astype(np.uint8); Image.fromarray(o).save(f"{out}/arcade-{k}.webp", quality=84, alpha_quality=92, method=6)
    h = o.shape[0]; top = o[2:10, :, :3].reshape(-1, 3).mean(0); w = o[int(h * .86):int(h * .90), 262:314, :3].reshape(-1, 3).mean(0); got[k] = ["#%02x%02x%02x" % tuple(int(v + .5) for v in q) for q in (w, top)]
print(json.dumps(got))
# plaster: soft waves of a trowel and fine grain, without a seam
n = 256; R = np.random.default_rng(4); f = np.fft.fftfreq(n) * n; fx, fy = np.meshgrid(f, f); r = np.hypot(fx, fy); q = np.zeros((n, n))
for lo, hi, a, sx in ((1, 7, 1.0, .55), (7, 26, .42, .75), (40, 128, .20, 1)): z = np.fft.ifft2(np.fft.fft2(R.normal(size=(n, n))) * ((np.hypot(fx * sx, fy) > lo) & (np.hypot(fx * sx, fy) < hi))).real; q += a * z / z.std()
q = (q / q.std() * 9 + 128).clip(0, 255).astype(np.uint8); Image.fromarray(q).save(f"{out}/plaster.webp", quality=58, method=6)

"""Brightens the photo window like the arcade and writes it small, with the mask of its wall. Prints where the opening and the plate are."""
import sys, json, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; got = {}
for k in ("tall", "wide"):
    a = np.asarray(Image.open(f"{src}/frame-{k}.png").convert("RGBA")).astype(float) / 255; c, m = a[..., :3], a[..., 3:]; lin = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) * np.array([1.62, 1.60, 1.56])
    lin = np.where(lin < .62, lin, .62 + (1 - np.exp(-(lin - .62) / .36)) * .36); s = np.where(lin <= .0031308, lin * 12.92, 1.055 * lin.clip(1e-6) ** (1 / 2.4) - .055).clip(0, 1); g = (s * np.array([.3, .59, .11])).sum(-1, keepdims=True); s = (g + (s - g) * 1.10).clip(0, 1)
    o = (np.concatenate([s, m], -1) * 255 + .5).astype(np.uint8); Image.fromarray(o).save(f"{out}/frame-{k}.webp", quality=82, alpha_quality=94, method=6); w = Image.open(f"{src}/frame-{k}-m.png").convert("L"); w.save(f"{out}/frame-{k}-m.webp", quality=60, method=6)
    h, W = o.shape[:2]; clear = o[..., 3] < 8; ys, xs = np.where(clear); blue = (o[..., 2] > o[..., 0] * 1.6) & (o[..., 2] > 90); by, bx = np.where(blue); wall = s[(np.asarray(w.resize((W, h))) > 250) & (o[..., 3] > 250)]; wall = np.median(wall, 0)
    got[k] = dict(size=[W, h], hole=[round(float(v), 4) for v in (xs.min() / W, ys.min() / h, (xs.max() + 1) / W, (ys.max() + 1) / h)], plate=[round(float(v), 4) for v in (bx.min() / W, by.min() / h, (bx.max() + 1) / W, (by.max() + 1) / h)], wall="#%02x%02x%02x" % tuple(int(v * 255 + .5) for v in wall))
print(json.dumps(got))

"""The floor of the rooms: our own salt, photographed from straight above (lab.html?act=salt&mood=day&w=3), made calmer and
   without an edge, so that it can go on for ever.
   Run: python studio/floor.py photo.png  ->  public/art/salt.webp"""
import sys
import numpy as np
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter

a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float) / 255; n = a.shape[0]
low = np.stack([gaussian_filter(a[..., c], 90, mode="wrap") for c in range(3)], -1); d = a - low  # no large differences, or one sees the pattern repeat
# the edges are crossfaded with the same picture moved by a half
m = n // 6; e = np.minimum(np.arange(n), n - 1 - np.arange(n)); w = np.clip(e / m, 0, 1); w = w * w * (3 - 2 * w); W = np.minimum.outer(w, w); W = gaussian_filter(W, 6, mode="nearest")[..., None]; s = np.roll(d, (n // 2, n // 2), (0, 1)); out = d * W + s * (1 - W); out /= np.sqrt(W ** 2 + (1 - W) ** 2) ** .6
c = np.array([236, 234, 233]) / 255 + out * np.array([.80, .78, .74]); im = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((800, 800), Image.LANCZOS)
p = Path(__file__).parent.parent / "public/art/salt.webp"; im.save(p, quality=80, method=6); print(p.name, p.stat().st_size // 1024, "KB")

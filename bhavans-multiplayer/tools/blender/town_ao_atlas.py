# Pack the per-variant AO bakes into the 4x4 atlas the generator's UV1 points at: python3 atlas.py <out_dir> <dest.webp>
import sys, json
import numpy as np
from PIL import Image
src, dest = sys.argv[1], sys.argv[2]
meta = json.load(open(f"{src}/town.json"))
C = 512
A = np.zeros((4 * C, 4 * C), np.float32)
K = np.zeros((4 * C, 4 * C), bool)
for name, m in meta.items():
    i = m["cell"]
    cx, cy = i % 4, i // 4
    im = Image.open(f"{src}/{name}_ao.png").convert("L")
    s = round(0.96 * C)
    a = np.asarray(im.resize((s, s), Image.LANCZOS)).astype(np.float32) / 255
    raw = np.asarray(im).astype(np.float32) / 255
    k = np.asarray(Image.fromarray(((raw > 0.004) * 255).astype(np.uint8)).resize((s, s), Image.BOX)) > 250
    x0 = cx * C + round(0.02 * C)
    y0 = (3 - cy) * C + round(0.02 * C)
    A[y0 : y0 + s, x0 : x0 + s] = a
    K[y0 : y0 + s, x0 : x0 + s] = k
# grow the baked texels outwards so mip-maps and filtering never pull in black
for _ in range(16):
    acc = np.zeros_like(A)
    cnt = np.zeros_like(A)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            kk = np.roll(np.roll(K, dy, 0), dx, 1)
            acc += np.roll(np.roll(A, dy, 0), dx, 1) * kk
            cnt += kk
    grow = (~K) & (cnt > 0)
    A[grow] = acc[grow] / cnt[grow]
    K |= grow
A[~K] = 1.0
print("ao mean (baked texels)", float(A.mean()))
Image.fromarray(np.clip(A * 255 + 0.5, 0, 255).astype(np.uint8), "L").convert("RGB").save(dest, quality=88, method=6)

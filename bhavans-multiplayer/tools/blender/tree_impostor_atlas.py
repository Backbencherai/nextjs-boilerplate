# Pack baked impostor frames into atlases: python3 assemble.py <frames_dir> <out_dir> <name> [cell]
# Columns = azimuth (0..7), rows = elevation with row 0 at the BOTTOM of the image (so v grows with elevation).
# Colour is premultiplied while downsampling, then dilated into the transparent area to avoid dark fringes in mips.
import sys, json
import numpy as np
from PIL import Image

src, out, name = sys.argv[1], sys.argv[2], sys.argv[3]
cell = int(sys.argv[4]) if len(sys.argv) > 4 else 128
GAIN = float(__import__("os").environ.get("GAIN", 1.0))  # brighten the colour atlas (the oak's albedo is dark)
meta = json.load(open(f"{src}/{name}.json"))
AZ, NE = meta["az"], len(meta["els"])


def down(path):
    a = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32) / 255.0
    f = a.shape[0] // cell
    pm = a.copy()
    pm[..., :3] *= pm[..., 3:4]
    pm = pm.reshape(cell, f, cell, f, 4).mean(axis=(1, 3))  # box filter in premultiplied space
    rgb = np.where(pm[..., 3:4] > 1e-4, pm[..., :3] / np.maximum(pm[..., 3:4], 1e-4), 0.0)
    return np.concatenate([rgb, pm[..., 3:4]], axis=-1)


def dilate(img, steps=12):
    rgb = img[..., :3].copy()
    known = img[..., 3] > 0.03
    for _ in range(steps):
        acc = np.zeros_like(rgb)
        cnt = np.zeros(known.shape, np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                k = np.roll(np.roll(known, dy, 0), dx, 1)
                c = np.roll(np.roll(rgb, dy, 0), dx, 1)
                acc += c * k[..., None]
                cnt += k
        grow = (~known) & (cnt > 0)
        rgb[grow] = acc[grow] / cnt[grow][:, None]
        known = known | grow
    # whatever is still unknown gets the average colour
    if (~known).any():
        rgb[~known] = rgb[known].mean(axis=0)
    return np.concatenate([rgb, img[..., 3:4]], axis=-1)


for kind in ("c", "n"):
    atlas = np.zeros((cell * NE, cell * AZ, 4), np.float32)
    for e in range(NE):
        for a in range(AZ):
            y = (NE - 1 - e) * cell
            atlas[y : y + cell, a * cell : (a + 1) * cell] = down(f"{src}/{name}_{kind}_{e}_{a}.png")
    atlas = dilate(atlas)
    if kind == "c":
        atlas[..., :3] = np.clip(atlas[..., :3] * GAIN, 0, 1)
    else:
        # renormalise; where opposing leaves averaged a normal away, lean it toward the viewer instead of collapsing
        v = atlas[..., :3] * 2 - 1
        L = np.linalg.norm(v, axis=-1, keepdims=True)
        fb = np.array([0, 0.35, 0.94]) / np.linalg.norm([0, 0.35, 0.94])
        w = np.clip((L - 0.1) / 0.4, 0, 1)
        v = (v / np.maximum(L, 1e-6)) * w + fb * (1 - w)
        v /= np.linalg.norm(v, axis=-1, keepdims=True)
        atlas[..., :3] = v * 0.5 + 0.5
    im = Image.fromarray(np.clip(atlas * 255 + 0.5, 0, 255).astype(np.uint8), "RGBA")
    if kind == "c":
        im.save(f"{out}/{name}_imp_c.webp", quality=90, method=6)
    else:
        im.convert("RGB").save(f"{out}/{name}_imp_n.webp", quality=92, method=6)
print(name, "atlas", im.size, "R", round(meta["R"], 4), "cy", meta["cy"])

"""python studio/pack_letters.py IN_FOLDER public/art/      dyes the paper, develops the pictures and puts a soft shadow under the hand mirror"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from PIL import Image
from film import film
IN, OUT = sys.argv[1:3]; ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else None
lin = lambda h: np.array([(lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)], np.float32)
DYE = ["#8c1526", "#232c66", "#bd5119", "#15554e", "#a82758", "#f1e4c6"]; GOLDEN = {0, 3}      # crimson, night blue, saffron, peacock, queen's pink, ivory. Two of them are closed with golden wax
def load(n): z = np.load(f"{IN}/{n}.npz"); return {k: z[k].astype(np.float32) for k in z.files}
def give(rgb, al, name, q=80):
    x = np.clip(film(rgb / np.maximum(al[..., None], 1e-3), .10, 1.18, 1.0), 0, 1); a = np.concatenate([x, al[..., None]], -1); p = f"{OUT}/{name}.webp"; Image.fromarray((a * 255 + .5).astype(np.uint8), "RGBA").save(p, quality=q, method=6, alpha_quality=88); print(name, a.shape[1::-1], os.path.getsize(p) // 1024, "KB")
def want(n): return (ONLY is None or n in ONLY) and True
for part in ("closed", "back", "pocket", "flap", "inside"):
    if not want(part): continue
    for i, d in enumerate(DYE):
        src = f"{part}-gold" if i in GOLDEN and part in ("closed", "flap") else part
        if not os.path.exists(f"{IN}/{src}.npz"): continue
        z = load(src); m = z["mask"][..., None] / np.maximum(z["al"][..., None], 1e-3); m = np.clip(m, 0, 1) * (z["al"][..., None] > 0); al = z["al"]; rim = cv2.dilate((al < .985).astype(np.uint8), np.ones((5, 5), np.uint8))[..., None] > 0; m = np.where(rim, cv2.dilate(m[..., 0], np.ones((5, 5), np.uint8))[..., None], m); give(z["rgb"] * (1 - m) + z["rgb"] * m * lin(d) * 1.18, z["al"], f"letter-{part}-{i}" if part != "closed" else f"letter-{i}")
if want("hand") and os.path.exists(f"{IN}/hand.npz"):
    z = load("hand"); al = z["al"]; h, w = al.shape; u = w / 1.30; pad = int(.10 * u); A = np.pad(al, pad); full = A.copy(); cy = pad + (.5 + .255) * u; cx = w / 2 + pad; yy, xx = np.mgrid[0:A.shape[0], 0:A.shape[1]]; full[np.hypot(xx - cx, yy - cy) < .5 * u] = 1
    dark = np.zeros_like(A)
    for s, dx, dy, k in ((.010, .006, .012, .55), (.040, .022, .045, .50)): dark = 1 - (1 - dark) * (1 - k * cv2.GaussianBlur(cv2.warpAffine(full, np.float32([[1, 0, dx * u], [0, 1, dy * u]]), A.shape[::-1]), (0, 0), s * u))
    glass = np.clip((.5 * u - np.hypot(xx - cx, yy - cy)) / 1.5, 0, 1); rim = cv2.GaussianBlur(cv2.warpAffine(A, np.float32([[1, 0, .010 * u], [0, 1, .018 * u]]), A.shape[::-1]), (0, 0), .012 * u); shade = np.where(glass > 0, np.clip(rim * .62, 0, 1), dark); rgb = np.pad(z["rgb"], ((pad, pad), (pad, pad), (0, 0))); x = np.clip(film(rgb / np.maximum(A[..., None], 1e-3), .10, 1.10, 1.0), 0, 1); a = A + shade * (1 - A); c = (x * A[..., None] + np.array([.10, .035, .02]) * (shade * (1 - A))[..., None]) / np.maximum(a[..., None], 1e-3); p = f"{OUT}/hand.webp"; Image.fromarray((np.concatenate([np.clip(c, 0, 1), a[..., None]], -1) * 255 + .5).astype(np.uint8), "RGBA").save(p, quality=84, method=6, alpha_quality=92); print("hand", a.shape[::-1], os.path.getsize(p) // 1024, "KB   glass: middle", round(cx / a.shape[1], 4), round(cy / a.shape[0], 4), "radius by width", round(.5 * u / a.shape[1], 4))

"""The lake at night and the frame with the two peacocks, cut out and made ready.
usage: python art2.py PAINT_DIR"""
import os, sys
import numpy as np, cv2
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "art")


def have(n): return os.path.exists(f"{SRC}/m8_{n}.png")
def load(n): return np.asarray(Image.open(f"{SRC}/m8_{n}.png").convert("RGB")).astype(np.float32) / 255


def save(name, a, q=78, **k):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{OUT}/{name}.webp", quality=q, method=6, **k)
    print(name, a.shape[1], a.shape[0], os.path.getsize(f"{OUT}/{name}.webp") // 1024, "KB")


def crisp(a, k):
    """larger, and the edges stay edges"""
    b = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
    fine = b - cv2.GaussianBlur(b, (0, 0), 1.3); broad = b - cv2.GaussianBlur(b, (0, 0), 3.2)
    return np.clip(b + fine * .75 + broad * .28, 0, 1)


# only what is above the water; the water itself is real in the browser
for name, row, k in (("lake", 420, 2), ("laketall", 681, 2)):
    if not have(name): continue
    a = crisp(load(name)[:row], k)
    # a dark sky shows every step between two blues: a little grain hides it
    a += (np.random.default_rng(1).random(a.shape[:2])[..., None] - .5) * .010
    save(name, a, 76)

if have("frame"):
    a = load("frame"); g = a.max(-1)
    dark = (cv2.GaussianBlur(g, (0, 0), 1.0) < .125).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(dark, connectivity=4)
    big = [i for i in range(1, n) if st[i, 4] > 20000]
    # the opening is a clean rectangle, a little inside the painted edge
    inner = min(big, key=lambda i: st[i, 4]); x, y, w, h = st[inner, :4]
    # the gaps between the birds and the frame are open too
    gaps = [i for i in range(1, n) if 300 < st[i, 4] <= 20000]
    out = np.isin(lab, big + gaps).astype(np.float32)
    alpha = 1 - cv2.GaussianBlur(cv2.dilate(out, np.ones((3, 3))), (0, 0), .8)
    alpha[y + 3:y + h - 3, x + 3:x + w - 3] = 0
    x0, y0, x1, y1 = 40, 32, 600, 856
    # how far it stands out from the wall: a round moulding plus the carving
    solid = (alpha > .5).astype(np.uint8)
    d = cv2.distanceTransform(solid, cv2.DIST_L2, 5)
    bulge = np.sqrt(np.clip(1 - (1 - np.clip(d / 46, 0, 1)) ** 2, 0, 1))
    lum = cv2.GaussianBlur(g, (0, 0), 2.2); lum = (lum - cv2.GaussianBlur(lum, (0, 0), 14)) * 1.6
    H = np.clip(bulge * .72 + lum * .55 + .06, 0, 1) * solid
    rgb = crisp(a, 1.6); al = cv2.resize(alpha, None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC)
    k = 1.6; c = lambda m, s: m[int(y0 * s):int(y1 * s), int(x0 * s):int(x1 * s)]
    # the gold must not turn dark at its own edge
    fat = cv2.dilate(rgb * (al[..., None] > .6), np.ones((7, 7))); rgb = np.where(al[..., None] > .6, rgb, fat)
    save("frame", np.dstack([c(rgb, k), np.clip(c(al, k), 0, 1)]), 80)
    save("frame-h", cv2.resize(c(H, 1), (280, 412), interpolation=cv2.INTER_AREA), 88)
    print("opening", [round(v, 4) for v in ((x + 1 - x0) / (x1 - x0), (y + 1 - y0) / (y1 - y0), (w - 2) / (x1 - x0), (h - 2) / (y1 - y0))], "ratio", round((w - 2) / (h - 2), 4), "whole", (x1 - x0) / (y1 - y0))

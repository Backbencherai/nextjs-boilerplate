"""Pictures for the pages: the engraving as pure ink, the feather and the flowers cut out, the marble relief, the palace at night.
usage: python art3.py PAINT_DIR"""
import os, sys
import numpy as np, cv2
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "art")
have = lambda n: os.path.exists(f"{SRC}/m8_{n}.png")
load = lambda n: np.asarray(Image.open(f"{SRC}/m8_{n}.png").convert("RGB")).astype(np.float32) / 255


def save(name, a, q, wh=None, aq=100):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    if wh: im = im.resize(wh, Image.LANCZOS)
    im.save(f"{OUT}/{name}.webp", quality=q, method=6, exact=False, alpha_quality=aq)
    print(name, im.size, os.path.getsize(f"{OUT}/{name}.webp") // 1024, "KB")


if have("engraving"):
    a = load("engraving"); h, w = a.shape[:2]
    l = a.mean(2)
    paper = cv2.GaussianBlur(cv2.morphologyEx(l, cv2.MORPH_CLOSE, np.ones((25, 25))), (0, 0), 12)
    ink = np.clip((1 - l / paper) * 1.32 - .035, 0, 1)
    ink[int(h * .875):, int(w * .885):] = 0            # the painter signed it; the museum is ours
    ink = ink[int(h * .085):int(h * .905), int(w * .035):int(w * .965)]
    n = len(ink); ink *= np.clip((n * .965 - np.arange(n)) / (n * .012), 0, 1)[:, None]      # and the ground ends in one clean line
    ink[ink < .06] = 0
    rgba = np.zeros(ink.shape + (4,), np.float32); rgba[..., 3] = ink
    save("engraving", rgba, 62, aq=38)
if have("relief"):
    a = load("relief"); save("relief", a, 80, (640, 832))
if have("spandrel"):
    a = load("spandrel"); m = round(len(a) * .064); a = a[m:-m, m:-m]
    a = np.clip(a / np.percentile(a.reshape(-1, 3), 70, axis=0) * np.array([.985, .955, .895]), 0, 1)
    save("inlay", a, 78, (560, 560))
if have("feather"):
    a = load("feather"); l = a.max(2)
    al = np.clip((l - .055) / .20, 0, 1); al = al ** .85
    c = np.where(al[..., None] > .02, a / np.maximum(al[..., None], .25), a)
    k = np.where(al.max(1) > .3)[0]; j = np.where(al.max(0) > .3)[0]
    y0, y1, x0, x1 = max(0, k[0] - 6), min(len(a), k[-1] + 6), max(0, j[0] - 6), min(a.shape[1], j[-1] + 6)
    save("feather", np.dstack([np.clip(c, 0, 1), al])[y0:y1, x0:x1], 80, (round((x1 - x0) / (y1 - y0) * 560), 560), aq=70)
if have("marigold"):
    a = load("marigold"); l = a.max(2)
    k = np.where((l > .25).max(1))[0]; j = np.where((l > .25).max(0))[0]
    solid = cv2.morphologyEx((l > .10).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid); solid = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    cnt, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); solid = cv2.drawContours(np.zeros_like(solid), cnt, -1, 1, -1)
    al = np.clip(cv2.GaussianBlur(cv2.erode(solid, np.ones((3, 3))).astype(np.float32), (0, 0), 1.1), 0, 1)
    save("marigold", np.dstack([a, al])[k[0]:k[-1] + 1, j[0]:j[-1] + 1], 78, (220, 220), aq=80)
if have("facade"):
    a = load("facade"); save("facade", a, 76)
if have("frame"):
    a = load("frame"); h, w = a.shape[:2]; l = a.max(2)
    solid = cv2.morphologyEx((l > .115).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7)))
    # the dark around the frame and the dark inside it, reached from a corner and from the middle
    out = np.zeros((h + 2, w + 2), np.uint8); m = solid.copy()
    for seed in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3), (w // 2, h // 2)): cv2.floodFill(m, out, seed, 2)
    dark = ((cv2.GaussianBlur(l, (0, 0), 1.2) < .10) & (np.arange(h)[:, None] < h * .172)).astype(np.uint8); nn, ll, ss, _ = cv2.connectedComponentsWithStats(dark)
    for i in range(1, nn):
        if ss[i, 4] > 45: m[cv2.dilate((ll == i).astype(np.uint8), np.ones((3, 3))) > 0] = 2      # between the birds and the lotus
    al = (m != 2).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(al); al = (lab == 1 + np.argmax(st[1:, 4])).astype(np.float32)
    al = np.clip(cv2.GaussianBlur(cv2.erode(al, np.ones((3, 3))), (0, 0), .9), 0, 1)
    ys, xs = np.where(al > .5); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    mid = (m[:, :] == 2); cx = mid[h // 2, :]; L = w // 2 - np.argmax(~cx[:w // 2][::-1]); R = w // 2 + np.argmax(~cx[w // 2:]); cy = mid[:, w // 2]; T = h // 2 - np.argmax(~cy[:h // 2][::-1]); B = h // 2 + np.argmax(~cy[h // 2:])
    print("opening", [(L - x0) / (x1 - x0), (T - y0) / (y1 - y0), (R - x0) / (x1 - x0), (B - y0) / (y1 - y0)], "shape", (x1 - x0) / (y1 - y0))
    c = np.clip(a * np.array([1.10, 1.06, .98]), 0, 1)
    save("frame-cut", np.dstack([c, al])[y0:y1, x0:x1], 76, aq=80)

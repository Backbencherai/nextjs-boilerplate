"""The carved ground between the mirrors: scrolls with leaves that fill a square without a seam.
   relief.py OUT.webp [size]   R, G: which way the surface leans. B: how high it stands."""
import sys, math, os, numpy as np, cv2
OUT, N = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024
S = N * 2; rnd = np.random.default_rng(8); mask = np.zeros((S, S), np.uint8); high = np.zeros((S, S), np.float32)

def poly(img, pts, v=255):
    p = np.asarray(pts, np.float32)
    lo, hi = p.min(0), p.max(0)
    for ox in (-S, 0, S):
        for oy in (-S, 0, S):
            if hi[0] + ox < 0 or lo[0] + ox > S or hi[1] + oy < 0 or lo[1] + oy > S: continue
            cv2.fillPoly(img, [np.round((p + (ox, oy)) * 16).astype(np.int32)], v, cv2.LINE_AA, 4)

def leaf(x, y, a, L, w, bend):
    """a leaf that grows from x, y in the direction a and curls to one side"""
    n = 12; mid = []; px, py, d = x, y, a
    for i in range(n + 1): mid.append((px, py, d)); px += math.cos(d) * L / n; py += math.sin(d) * L / n; d += bend / n
    l, r = [], []
    for i, (u, v, d) in enumerate(mid):
        t = i / n; k = w * (math.sin(math.pi * t ** .62) ** .9) * (1 - .25 * t); l.append((u - math.sin(d) * k, v + math.cos(d) * k)); r.append((u + math.sin(d) * k, v - math.cos(d) * k))
    return l + r[::-1]

def free():
    """the emptiest place, and how much room there is"""
    m = cv2.resize(taken, (S // 8, S // 8), interpolation=cv2.INTER_AREA); m = np.tile(m, (3, 3)); d = cv2.distanceTransform((m < 20).astype(np.uint8), cv2.DIST_L2, 5); k = S // 8; c = d[k:2 * k, k:2 * k]; j = np.unravel_index(np.argmax(c), c.shape); return int(j[1]) * 8 + 4, int(j[0]) * 8 + 4, float(c[j]) * 8

taken = np.zeros((S, S), np.uint8); big = S * .135; k = 0
while k < 240:
    x, y, r = free()
    if r < S * .009: break
    R = min(r * 1.02, big * (1 - .25 * rnd.random())); circle = [(x + math.cos(t) * R, y + math.sin(t) * R) for t in np.linspace(0, 2 * math.pi, 48)]; poly(taken, circle)
    way = 1 if k % 2 else -1; a0 = rnd.random() * 6.28; k += 1
    if R < S * .045: # a small bud
        n = 5 if R > S * .024 else 4
        for i in range(n): a = a0 + i * 2 * math.pi / n; poly(mask, leaf(x + math.cos(a) * R * .10, y + math.sin(a) * R * .10, a, R * 1.12, R * .36, .55 * way))
        continue
    turns = 1.45; pts = []; l, q = [], []
    for i in range(90):
        t = i / 89; rr = R * (1.0 - .70 * t ** .85); a = a0 + way * t * turns * 2 * math.pi; pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr, a, t, rr))
    for (u, v, a, t, rr) in pts:
        w = R * .050 * (1 - .45 * t); l.append((u + math.cos(a) * w, v + math.sin(a) * w)); q.append((u - math.cos(a) * w, v - math.sin(a) * w))
    poly(mask, l + q[::-1])
    for j, i in enumerate(range(3, 88, 6)): # leaves on both sides of the stem
        u, v, a, t, rr = pts[i]; d = a + way * math.pi / 2; L = R * (.52 - .24 * t)
        if t < .80: poly(mask, leaf(u, v, d - way * .50, L, L * .235, way * .55)) # to the outside
        poly(mask, leaf(u, v, d + way * .55, L * (.88 if t < .7 else .55), L * .215, way * 1.35))
    fr = R * .255
    for i in range(6): a = a0 + i * math.pi / 3; poly(mask, leaf(x + math.cos(a) * fr * .16, y + math.sin(a) * fr * .16, a, fr * .90, fr * .30, .0))
m = np.tile(mask, (3, 3))[S - 200:2 * S + 200, S - 200:2 * S + 200]; d = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5); w = S * .0105
h = np.sqrt(np.clip(1 - (1 - np.clip(d / w, 0, 1)) ** 2, 0, 1)) # round, like a rope
h = h * .80 + .20 * np.clip(d / (w * 2.2), 0, 1); f = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
rough = f(rnd.random(h.shape).astype(np.float32), 2.0); rough = (rough - rough.mean()) / rough.std(); h = f(h.astype(np.float32), 1.3) + rough * .005
gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8; K = S * .0125; nx, ny = -gx * K, -gy * K; l = np.sqrt(nx * nx + ny * ny + 1); near = np.clip(h * .72 + .28 * (1 - np.clip((f(h, w * 1.6) - h) * 1.7 + .25, 0, 1)), 0, 1)
crop = lambda a: cv2.resize(a[200:200 + S, 200:200 + S], (N, N), interpolation=cv2.INTER_AREA)
R_, G_, B_ = crop(nx / l) * .5 + .5, crop(ny / l) * .5 + .5, crop(near); out = (np.stack([B_, G_, R_], -1).clip(0, 1) * 255 + .5).astype(np.uint8)
from PIL import Image; im = Image.fromarray(out[..., ::-1]); im.save(OUT, quality=88, method=6, exact=True); print(k, "scrolls", os.path.getsize(OUT) // 1024, "KB"); im.save("/tmp/claude-0/s/583698761883/scratchpad/dp/pic/relief.png")

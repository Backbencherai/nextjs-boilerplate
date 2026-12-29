"""The back of the old hand mirror, chased in silver: petals, pearls, a rope and a vine that runs around it. The middle stays
   empty, that is where a name goes.   mirror.py OUT.webp [size]   R, G: which way the surface leans. B: how high it stands."""
import sys, math, os, numpy as np, cv2
OUT, N = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024
S = N * 2; E = 1.02; rnd = np.random.default_rng(5); K = S / (2 * E)                       # dots per unit; the disc has the radius 1
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); X = (xx + .5) / K - E; Y = E - (yy + .5) / K; R = np.hypot(X, Y); A = np.arctan2(Y, X)
H = np.zeros((S, S), np.float32) + .10
def up(h, m=None):                                                                         # whatever stands higher is seen
    global H; H = np.maximum(H, h if m is None else np.where(m, h, -9))
def ring(r, w, h, base=0.0): up(base + h * np.sqrt(np.clip(1 - ((R - r) / w) ** 2, 0, 1)), np.abs(R - r) < w)
def pearls(r, n, s, h, turn=0.0):
    a = (A + turn) / (2 * math.pi) * n; a = (a - np.floor(a) - .5) / n * 2 * math.pi * r; d2 = ((R - r) ** 2 + a * a) / (s * s); up(.06 + h * np.sqrt(np.clip(1 - d2, 0, 1)), d2 < 1)
def shapes(polys, soft, h, base=.10):                                                      # flat outlines that become round, like beaten metal
    m = np.zeros((S, S), np.uint8)
    for p in polys: cv2.fillPoly(m, [np.round(np.stack([(np.asarray(p)[:, 0] + E) * K, (E - np.asarray(p)[:, 1]) * K], -1) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    d = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5) / K; t = np.clip(d / soft, 0, 1); up(base + h * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)), m > 127); return m
def leaf(x, y, a, L, w, bend, n=14):
    mid = []; px, py, d = x, y, a
    for i in range(n + 1): mid.append((px, py, d)); px += math.cos(d) * L / n; py += math.sin(d) * L / n; d += bend / n
    l, r = [], []
    for i, (u, v, d) in enumerate(mid): t = i / n; k = w * (math.sin(math.pi * t ** .62) ** .9) * (1 - .25 * t); l.append((u - math.sin(d) * k, v + math.cos(d) * k)); r.append((u + math.sin(d) * k, v - math.cos(d) * k))
    return l + r[::-1]
band = lambda p, r0: [((r0 + v) * math.sin(u / r0), (r0 + v) * math.cos(u / r0)) for u, v in p]   # a straight drawing, bent into a ring

# the middle: a quiet field, two thin rings around it
ring(.478, .012, .34, .10); ring(.507, .007, .20, .10); pearls(.540, 64, .0185, .42)
# lotus petals, two rows of them
n = 24
def curve(P, k=8):
    out = []; m = len(P)
    for i in range(m - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(m - 1, i + 2)]
        for j in range(k): t = j / k; out.append(tuple(.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t ** 3) for c in (0, 1)))
    out.append(P[-1]); return out
def petals(n, r0, r1, w, turn, h, base):
    global H
    ps = []
    for i in range(n):
        a = (i + turn) / n * 2 * math.pi; c, s = math.cos(a), math.sin(a); L = r1 - r0; side = curve([(r0, w * .62), (r0 + L * .26, w * 1.0), (r0 + L * .55, w * .93), (r0 + L * .78, w * .48), (r0 + L * .90, w * .15), (r1, 0)], 12); P = side + [(u, -v) for u, v in side[::-1]]; ps.append([(u * c - v * s, u * s + v * c) for u, v in P])
    m = np.zeros((S, S), np.uint8)
    for p in ps: cv2.fillPoly(m, [np.round(np.stack([(np.asarray(p)[:, 0] + E) * K, (E - np.asarray(p)[:, 1]) * K], -1) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    # every petal has a raised hem, falls into a hollow and rises again to a ridge along its middle
    d = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5) / K; a = A / (2 * math.pi) * n - turn; f = np.abs(a - np.round(a)) / n * 2 * math.pi * R; along = np.clip((R - r0) / (r1 - r0), 0, 1); hem = np.exp(-((d - .0052) / .0034) ** 2); body = np.clip((d - .010) / .016, 0, 1); ridge = np.exp(-(f / .0075) ** 2) * np.clip((d - .008) / .008, 0, 1); q = base + h * (.55 + .45 * hem + .28 * body * (3 - 2 * body) * body + .22 * ridge) * np.clip(d / .003, 0, 1) * (.72 + .28 * along); H = np.where(m > 127, np.maximum(q, 0), H)
petals(n, .574, .722, .0680, .5, .20, .06); petals(n, .566, .702, .0610, 0, .30, .10)
# a rope
t = (R - .742) / .0145; tw = .5 + .5 * np.sin(A * 118 + t * 1.5); up(.12 + .34 * np.sqrt(np.clip(1 - t * t, 0, 1)) * (.62 + .38 * tw), np.abs(t) < 1)
# the vine: one stem that runs in waves, and a scroll with leaves in every wave
r0 = .846; hi = .076; m = 24; U = 2 * math.pi * r0 / m; polys = []; stem = []
for i in range(m * 24 + 1): u = i / 24 * U; stem.append((u, hi * .95 * math.sin(math.pi * i / 24)))
W = .0070; l = [(u, v + W) for u, v in stem]; q = [(u, v - W) for u, v in stem]; polys.append(band(l + q[::-1], r0))
for i in range(m):
    way = 1 if i % 2 == 0 else -1; cx, cy = (i + .5) * U, -way * hi * .16; T = []
    for j in range(60): t = j / 59; rr = hi * (1.06 - .74 * t ** .9); a = way * (math.pi * .52) - way * t * 2 * math.pi * 1.28 + (0 if way > 0 else 0); T.append((cx + math.cos(a) * rr * 1.02, cy + math.sin(a) * rr, a, t))
    l, q = [], []
    for (u, v, a, t) in T: w = .0068 * (1 - .4 * t); l.append((u + math.cos(a) * w, v + math.sin(a) * w)); q.append((u - math.cos(a) * w, v - math.sin(a) * w))
    polys.append(band(l + q[::-1], r0))
    for j in range(4, 56, 8):
        u, v, a, t = T[j]; d = a - way * math.pi / 2; L = hi * (.62 - .30 * t)
        if t < .72 and abs(v) < hi * .80: polys.append(band(leaf(u, v, d + way * .55, L * .95, L * .25, -way * .6), r0))
        polys.append(band(leaf(u, v, d - way * .60, L * .86, L * .25, -way * 1.2), r0))
    for j in range(6): a = j * math.pi / 3; polys.append(band(leaf(cx + math.cos(a) * hi * .04, cy + math.sin(a) * hi * .04, a, hi * .30, hi * .105, 0), r0))
shapes([p for p in polys], .0105, .34, .10)
t = (R - .934) / .0085; up(.14 + .26 * np.sqrt(np.clip(1 - t * t, 0, 1)), np.abs(t) < 1); pearls(.962, 118, .0205, .40); up(np.clip((R - .985) / .02, 0, 1) * .45, R > .985)
# hammered ground, small dents from a hundred years of being picked up
g = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); no = lambda s: (lambda q: (q - q.mean()) / q.std())(g(rnd.random((S, S)).astype(np.float32), s)); low = H < .13; H += np.where(low, .0045 * no(S * .0022), .0016 * no(S * .0016)) + .012 * no(S * .014)
for _ in range(70): a, r = rnd.random() * 6.283, rnd.random() ** .5 * .98; u, v = r * math.cos(a), r * math.sin(a); d = rnd.random() * math.pi; L = .01 + .05 * rnd.random() ** 3; q = (X - u) * math.cos(d) + (Y - v) * math.sin(d); w = -(X - u) * math.sin(d) + (Y - v) * math.cos(d); H -= .030 * np.exp(-(w / .0013) ** 2) * (np.abs(q) < L)
H = g(H, S * .00062); f_ = K * .040; gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3) / 8 * f_, cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3) / 8 * f_
nx, ny = -gx, gy; l = np.sqrt(nx * nx + ny * ny + 1); hollow = np.clip((g(H, S * .006) - H) * 3.2, 0, 1); near = np.clip(H * 1.35 + .12 - hollow * .30, 0, 1)
crop = lambda a: cv2.resize(a.astype(np.float32), (N, N), interpolation=cv2.INTER_AREA); out = (np.stack([crop(nx / l) * .5 + .5, crop(ny / l) * .5 + .5, crop(near)], -1).clip(0, 1) * 255 + .5).astype(np.uint8)
from PIL import Image; im = Image.fromarray(out); im.save(OUT, quality=87, method=6, exact=True); print(os.path.getsize(OUT) // 1024, "KB")
if len(sys.argv) > 3:                                                                      # a look at it, in the light of a lamp at the upper left
    nz = np.sqrt(np.clip(1 - (crop(nx / l)) ** 2 - crop(ny / l) ** 2, 0, 1)); L = np.array([-.5, .6, .62]); L /= np.linalg.norm(L); d = np.clip(crop(nx / l) * L[0] + crop(ny / l) * L[1] + nz * L[2], 0, 1); s = np.clip(crop(nx / l) * -.28 + crop(ny / l) * .33 + nz * .9, 0, 1) ** 40; c = (d * .5 * crop(near) + s * .7 + .05) * (crop(R.astype(np.float32)) < 1.0); Image.fromarray((np.clip(c, 0, 1) ** .6 * 255).astype(np.uint8)).save(sys.argv[3])

"""Two people drawn with golden wires. The lines are traced by hand (studio/art/lines.txt, not in the repository).
python wires.py lines.txt heart_x heart_y wire.webp when.webp [check.png photo.jpg]
wire.webp: how high the wire is. when.webp: left half when it grows out of the heart, right half when the colour arrives."""
import sys, heapq, math, numpy as np, cv2
from PIL import Image
src, hx, hy, out_wire, out_when = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5]
W, H, S = 720, 1022, 1.5; w, h = int(W * S), int(H * S); Q = 3
def curve(p, closed, step=1.2):
    p = [np.array(a, float) for a in p]; n = len(p); out = []
    if n == 2 and not closed: k = max(2, int(np.hypot(*(p[1] - p[0])) / step)); return [p[0] + (p[1] - p[0]) * i / k for i in range(k + 1)]
    for i in range(n if closed else n - 1):
        b, c = p[i], p[(i + 1) % n]; a = p[(i - 1) % n] if closed or i else 2 * b - c; d = p[(i + 2) % n] if closed or i < n - 2 else 2 * c - b
        # centripetal: no loops where the points lie close together
        t = [0]; [t.append(t[-1] + max(1e-3, np.hypot(*(v - u))) ** .5) for u, v in ((a, b), (b, c), (c, d))]; k = max(2, int(np.hypot(*(c - b)) / step))
        for j in range(k):
            q = t[1] + (t[2] - t[1]) * j / k; A = lambda u, v, x, y: (y - q) / (y - x) * u + (q - x) / (y - x) * v; e, f, g = A(a, b, t[0], t[1]), A(b, c, t[1], t[2]), A(c, d, t[2], t[3]); out.append(A(A(e, f, t[0], t[2]), A(f, g, t[1], t[3]), t[1], t[2]))
    out.append(p[0] if closed else p[-1]); return out
lines = []
for row in open(src):
    row = row.split("#")[0].split()
    if not row: continue
    kind = row.pop(0) if row[0] in "ocel" else ""; wide = float(row.pop(0)); pts = [tuple(map(float, r.split(","))) for r in row if "," in r]
    if kind in ("c", "e"): (x, y), r = pts[0], (pts[1] if kind == "e" else (float(row[1]),) * 2); lines.append((wide, [np.array([x + r[0] * math.cos(t), y + r[1] * math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 49)]))
    elif kind == "l":
        (x, y), L, a = pts[0], float(row[1]), math.radians(float(row[2])); d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); o = np.array([x, y]) - d * L / 2
        for s in (1, -1): lines.append((wide, curve([o, o + d * L * .3 + n * s * L * .15, o + d * L * .65 + n * s * L * .11, o + d * L], False)))
        lines.append((wide * .72, curve([o - d * L * .14, o + d * L * .4 + n * L * .012, o + d * L * .84], False)))
    else: lines.append((wide, curve(pts, kind == "o")))
# height: a round wire, thinner at its ends
height = np.zeros((h * Q // 2, w * Q // 2), np.float32); k = S * Q / 2; mid = np.zeros((H, W), np.uint8)
for wide, p in lines:
    P = np.array(p); m = np.zeros(height.shape, np.uint8); cv2.polylines(m, [np.round(P * k * 16).astype(np.int32)], False, 255, 1, cv2.LINE_AA, 4); x0, y0 = np.maximum(0, (P.min(0) * k - 24).astype(int)); x1, y1 = (P.max(0) * k + 24).astype(int); part = m[y0:y1, x0:x1]
    if not part.size: continue
    d = cv2.distanceTransform(255 - (part > 90).astype(np.uint8) * 255, cv2.DIST_L2, 5); r = wide * k * .62; v = np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)); height[y0:y1, x0:x1] = np.maximum(height[y0:y1, x0:x1], v); cv2.polylines(mid, [np.round(P * 16).astype(np.int32)], False, 255, 1, cv2.LINE_8, 4)
wire = cv2.resize(height, (w, h), interpolation=cv2.INTER_AREA); Image.fromarray((wire * 255).clip(0, 255).astype(np.uint8)).save(out_wire, quality=88, method=6)
# when: fast along a wire, slow through the air
gw, gh = W // 2, H // 2; on = cv2.resize(mid, (gw, gh), interpolation=cv2.INTER_AREA) > 30; cost = np.where(on, 1., 3.4).ravel(); T = np.full(gw * gh, 1e9); s = int(hy * gh) * gw + int(hx * gw); T[s] = 0; heap = [(0., s)]; nb = [(dx, dy, math.hypot(dx, dy)) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy]
while heap:
    t, i = heapq.heappop(heap)
    if t > T[i]: continue
    x, y = i % gw, i // gw
    for dx, dy, l in nb:
        a, b = x + dx, y + dy
        if 0 <= a < gw and 0 <= b < gh:
            j = b * gw + a; q = t + l * (cost[i] + cost[j]) * .5
            if q < T[j]: T[j] = q; heapq.heappush(heap, (q, j))
T = T.reshape(gh, gw); T = np.minimum(1, T / np.percentile(T[on], 99.6)); T = cv2.GaussianBlur(T.astype(np.float32), (0, 0), .8)
yy, xx = np.mgrid[0:gh, 0:gw]; far = np.hypot((xx - hx * gw), (yy - hy * gh)); far /= far.max(); rng = np.random.default_rng(4); noise = sum(cv2.resize(rng.random((gh // a + 2, gw // a + 2)).astype(np.float32), (gw, gh), interpolation=cv2.INTER_CUBIC) * b for a, b in ((60, .5), (28, .3), (12, .2)))
# the colour stops for a moment at every wire, like enamel that is filled in cell by cell
fill = np.clip(far * .74 + noise * .26, 0, 1); fill = (fill - fill.min()) / (fill.max() - fill.min())
Image.fromarray(np.hstack([T * 255, fill * 255]).clip(0, 255).astype(np.uint8)).save(out_when, quality=90, method=6); print(len(lines), "wires", wire.shape)
if len(sys.argv) > 7:
    p = cv2.resize(cv2.imread(sys.argv[7]), (w, h)); g = np.zeros((h, w, 3)); g[:] = (18, 10, 26); a = wire[..., None]; g = g * (1 - a) + np.array([90, 175, 240]) * a * (.5 + .5 * a); o = p * (1 - a * .9) + np.array([90, 215, 255]) * a * .9; cv2.imwrite(sys.argv[6], cv2.resize(np.hstack([g, o]).astype(np.uint8), None, fx=.62, fy=.62, interpolation=cv2.INTER_AREA))

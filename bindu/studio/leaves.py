"""Sun through a tree: two sheets of leaf shadows that move against each other (public/art/leaves.webp, red and green). Tiles on every side."""
import sys, math, random, numpy as np, cv2
out = sys.argv[1]; N = 2048; random.seed(11)
def leaf(im, x, y, a, l, w):
    p = []; n = 14
    for i in range(n + 1): t = i / n; p.append((t * l, w * math.sin(math.pi * t ** .8) * (1 - .25 * t)))
    for i in range(n, -1, -1): t = i / n; p.append((t * l, -w * .92 * math.sin(math.pi * t ** .8) * (1 - .25 * t)))
    bend = random.uniform(-.25, .25); q = [(px, py + bend * px * px / l) for px, py in p]; c, s = math.cos(a), math.sin(a); pts = np.array([[x + px * c - py * s, y + px * s + py * c] for px, py in q])
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            r = pts + (ox, oy)
            if r[:, 0].max() < 0 or r[:, 0].min() > N or r[:, 1].max() < 0 or r[:, 1].min() > N: continue
            cv2.fillPoly(im, [np.round(r * 16).astype(np.int32)], 0, cv2.LINE_AA, 4)
def twig(im, x, y, a, size, n):
    px, py = x, y
    for i in range(n):
        a += random.uniform(-.16, .16); nx, ny = px + math.cos(a) * size * .55, py + math.sin(a) * size * .55
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): cv2.line(im, (int(px + ox), int(py + oy)), (int(nx + ox), int(ny + oy)), 0, max(2, int(size * .05 * (1 - i / n) + 2)), cv2.LINE_AA)
        side = 1 if i % 2 else -1; leaf(im, nx, ny, a + side * random.uniform(.6, 1.15), size * random.uniform(.8, 1.15), size * random.uniform(.17, .25)); px, py = nx, ny
    leaf(im, px, py, a + random.uniform(-.2, .2), size, size * .2)
def blur(im, s): k = int(s * 6) | 1; b = cv2.copyMakeBorder(im, 200, 200, 200, 200, cv2.BORDER_WRAP); return cv2.GaussianBlur(b, (k, k), s)[200:-200, 200:-200]
def sheet(groups, size, soft):
    acc = np.ones((N, N), np.float32)
    for _ in range(groups): im = np.full((N, N), 255, np.uint8); [twig(im, random.uniform(0, N), random.uniform(0, N), random.uniform(0, 6.28), size * random.uniform(.85, 1.2), random.randint(5, 8)) for _ in range(5)]; acc *= blur(im, random.uniform(*soft)).astype(np.float32) / 255
    return acc
a, b = sheet(3, 210, (16, 26)), sheet(3, 290, (34, 52)); im = np.stack([np.zeros_like(a), b, a], -1); im[..., 0] = cv2.GaussianBlur(np.minimum(a, b), (0, 0), 40)
cv2.imwrite(out, (cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); print("leaves", [round(float(x.mean()), 3) for x in (a, b)])

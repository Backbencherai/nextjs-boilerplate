"""Handmade paper, lit by nothing yet: its slope in red and green, its colour in blue, its height in alpha. Tiles."""
import sys, math, random, numpy as np, cv2
out = sys.argv[1]; N = 1024; rng = np.random.default_rng(3); random.seed(3)
def cloud(s, seed): f = np.fft.fftfreq(N); k = np.hypot(*np.meshgrid(f, f)); r = np.random.default_rng(seed).standard_normal((N, N)); q = np.fft.ifft2(np.fft.fft2(r) * np.exp(-(k * s) ** 2)).real; return q / q.std()
h = cloud(46, 1) * .55 + cloud(17, 2) * .55 + cloud(7.5, 3) * .42 + cloud(3.2, 4) * .20; fib = np.zeros((N, N), np.float32); tone = np.zeros((N, N), np.float32)
for i in range(5200):
    x, y, a, l = random.uniform(0, N), random.uniform(0, N), random.uniform(0, 6.28), random.uniform(18, 90); bend = random.uniform(-.05, .05); pts = []
    for _ in range(int(l / 5)): pts.append((x, y)); a += bend + random.uniform(-.09, .09); x += math.cos(a) * 5; y += math.sin(a) * 5
    p = np.array(pts); v = random.uniform(.25, 1); dark = random.random() < .035
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            r = p + (ox, oy)
            if r[:, 0].max() < 0 or r[:, 0].min() > N or r[:, 1].max() < 0 or r[:, 1].min() > N: continue
            t = np.zeros((N, N), np.uint8) if False else None; cv2.polylines(fib, [np.round(r * 16).astype(np.int32)], False, v, 1 if random.random() < .8 else 2, cv2.LINE_AA, 4)
            if dark: cv2.polylines(tone, [np.round(r[: max(3, len(r) // 3)] * 16).astype(np.int32)], False, random.uniform(.4, 1), 1, cv2.LINE_AA, 4)
wrap = lambda im, s: cv2.GaussianBlur(cv2.copyMakeBorder(im, 32, 32, 32, 32, cv2.BORDER_WRAP), (0, 0), s)[32:-32, 32:-32]
h = h * .9 + wrap(fib, 1.1) * 1.5; dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5; s = 1 / (3.2 * np.hypot(dx, dy).std()); alb = .80 + cloud(60, 9) * .020 + cloud(5, 8) * .014 - wrap(tone, .8) * .32 + wrap(fib, .9) * .03
im = np.stack([np.clip(alb, 0, 1), np.clip(.5 - dy * s * .5, 0, 1), np.clip(.5 - dx * s * .5, 0, 1)], -1); im = cv2.resize(im.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA); cv2.imwrite(out, (im * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); print("paper", im.mean((0, 1)).round(3), im.std((0, 1)).round(3))

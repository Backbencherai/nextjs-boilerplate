"""four old trees as shapes in the mist: white on black, 4 x 512 x 512 -> public/art/trees.webp"""
import numpy as np, cv2, os; from PIL import Image
R = np.random.default_rng(12); S = 2048
def tree(kind):
    im = np.zeros((1100, S), np.float32); tips = []
    def branch(p, a, L, w, d):
        n = 7; q = [np.array(p, float)]
        for i in range(n): a += R.normal(0, .10); q.append(q[-1] + np.array([np.sin(a), -np.cos(a)]) * L / n)
        for i in range(n): cv2.line(im, tuple(int(v) for v in q[i]), tuple(int(v) for v in q[i + 1]), 1., max(1, int(w * (1 - .35 * i / n))), cv2.LINE_AA)
        if d == 0 or L < 26: tips.append(q[-1]); return
        for k in range(R.integers(2, 4)): s = R.choice([-1, 1]) if k > 1 else (-1, 1)[k]; branch(q[-1] if k < 2 else q[4], a + s * R.uniform(.30, .75) * (1.15 if kind == 0 else .8), L * R.uniform(.66, .82), w * .62, d - 1)
        if d < 4: tips.append(q[-1])
    if kind == 3:                                                            # a palm that leans
        q = [np.array([970., 1090.])]; a = .10
        for i in range(26): a += .008 * np.sin(i * .3); q.append(q[-1] + np.array([np.sin(a), -np.cos(a)]) * 27)
        for i in range(26): cv2.line(im, tuple(int(v) for v in q[i]), tuple(int(v) for v in q[i + 1]), 1., int(20 - 8 * i / 26), cv2.LINE_AA)
        for k in range(17):
            b = np.radians(-150 + 300 * k / 16 + R.uniform(-7, 7)); L = R.uniform(190, 250); p = q[-1].copy(); g = 0.
            for i in range(22):
                b2 = b * (1 + i * .030); d = np.array([np.sin(b2), -np.cos(b2) + i * .038]); n = p + d * L / 22; cv2.line(im, tuple(int(v) for v in p), tuple(int(v) for v in n), 1., 3, cv2.LINE_AA); l = 60 * np.sin(np.pi * min(1, (i + 2) / 23)) + 6
                for s in (-1, 1): e = np.array([-d[1], d[0]]) * s; e = e / np.hypot(*e) * l * .55 + d / np.hypot(*d) * l * .5 + np.array([0, l * .42]); cv2.line(im, tuple(int(v) for v in n), tuple(int(v) for v in n + e), 1., 3, cv2.LINE_AA)
                p = n
    else:
        branch((1024, 1096), 0, (215, 250, 235)[kind], (58, 40, 46)[kind], 6); m = (44, 40, 30)[kind]
        for t in tips:
            r = (56, 40, 60)[kind]
            for _ in range(m): d = R.normal(0, r * .5, 2) * [1.25, .8]; c = t + d; s = R.uniform(5, 13); cv2.ellipse(im, (int(c[0]), int(c[1])), (int(s), int(s * .45)), R.uniform(0, 180), 0, 360, 1., -1, cv2.LINE_AA)
    y, x = np.nonzero(im > .3); x0, x1, y0 = x.min() - 12, x.max() + 12, y.min() - 12; side = max(x1 - x0, 1100 - y0); q = np.zeros((side, side), np.float32); c = np.clip(im[y0:1100, max(0, x0):x1], 0, 1); o = (side - c.shape[1]) // 2; q[side - c.shape[0]:, o:o + c.shape[1]] = c
    return cv2.resize(q, (512, 512), interpolation=cv2.INTER_AREA)
sheet = np.concatenate([tree(k) for k in range(4)], 1); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/art/trees.webp"); Image.fromarray((sheet * 255).astype(np.uint8)).save(f, quality=60, method=6); print(sheet.shape, os.path.getsize(f) // 1024, "KB"); cv2.imwrite("/tmp/claude-0/s/583698761883/scratchpad/hm/trees.png", 255 - (sheet * 255).astype(np.uint8)[::2, ::2])

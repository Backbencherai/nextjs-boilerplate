"""four clouds that fly by, each lit from six sides: one grey sheet, 7 rows (right, left, top, bottom, front, back, cover) of 4 clouds"""
import sys, os, subprocess, numpy as np, cv2; os.environ.setdefault("OMP_NUM_THREADS", "2")
sys.path[:0] = ["/home/user/nextjs-boilerplate/hawai-mahal/studio"]; from heaps import *; from PIL import Image
D = "/tmp/claude-0/s/583698761883/scratchpad/hm/sky/"; S = 512; rng = np.random.default_rng(3)
def fit(B, k=.86):
    """puts a heap into the middle of a cube of 2 x 2 x 2 km"""
    lo, hi = (B[:, :3] - B[:, 3:]).min(0), (B[:, :3] + B[:, 3:]).max(0); s = 2000 * k / max(hi[0] - lo[0], hi[1] - lo[1]); B = B.copy(); B[:, :3] = (B[:, :3] - (lo + hi) / 2) * s; B[:, 3] *= s; return B
a = fit(cumulus(rng, 0, 0, 0, 800, 900, 34, many=(9, 7, 5), full=.5), .80)
b = fit(np.concatenate([cumulus(rng, x, 0, rng.uniform(-150, 150), r, h, 34, many=(8, 6, 5), full=.5) for x, r, h in ((-800, 420, 380), (-300, 560, 620), (330, 500, 480), (850, 380, 300))]), .88)
c = fit(np.concatenate([cumulus(rng, x, 0, 0, r, h, 34, many=(9, 7, 5), full=.45) for x, r, h in ((-350, 480, 700), (250, 560, 1100), (700, 330, 420))]), .82)
u = rng.uniform(0, 2 * np.pi, 40); r = rng.uniform(0, 1, 40) ** .6; d = np.stack([np.cos(u) * r * 760, np.sin(u) * r * 260 + 40 * np.sin(u * 3), rng.normal(0, 160, 40), rng.uniform(90, 230, 40)], 1); d = fit(grow(rng, d, 50, (4, 3)), .80)
par = dict(mode="six", lo=(-1000, -1000, -1000), size=(2000, 2000, 2000), vox=10, w=S, h=S, l1=620, l2=230, l3=80, warp=26, base=-1e9, flat=1, step=7)
look = [dict(sigma=.017, soft=26, a1=110, a2=46, a3=17), dict(sigma=.015, soft=30, a1=110, a2=50, a3=18), dict(sigma=.019, soft=24, a1=110, a2=44, a3=16), dict(sigma=.0052, soft=70, a1=210, a2=90, a3=30)]
rows = []
for i, (B, l) in enumerate(zip((a, b, c, d), look)):
    f = D + f"P{i}"; save(B, f + ".bin"); params(f + ".txt", **par, **l); print(i, subprocess.run([D + "sky", f + ".bin", f + ".txt", f + ".raw"], capture_output=True, text=True).stderr.strip().split("\n")[-1]); r = raw(f + ".raw"); A = np.clip(r[..., 6:7], 1e-4, 1); L = r[..., :6] / A; g = np.linspace(-1, 1, S); X, Y = np.meshgrid(g, g); edge = np.clip((1 - np.maximum(abs(X), abs(Y))) / .07, 0, 1); al = np.clip(A[..., 0] * 1.02 - .01, 0, 1) * edge
    # light is only known where there is cloud: spread it outwards a little
    m = (A[..., 0] > .02).astype(np.float32); w = cv2.GaussianBlur(m, (0, 0), 6) + 1e-4; L = np.where(m[..., None] > 0, L, np.stack([cv2.GaussianBlur(L[..., k] * m, (0, 0), 6) / w for k in range(6)], -1)); rows.append((L, al)); print([round(float(np.percentile(L[..., k][al > .3], 98)), 2) for k in range(6)])
top = max(np.percentile(L[al > .3], 99.5) for L, al in rows); print("white is", top)
sheet = np.concatenate([np.concatenate([np.sqrt(np.clip(L[..., k] / top, 0, 1)) for L, _ in rows], 1) for k in range(6)] + [np.concatenate([al for _, al in rows], 1)], 0); q = (sheet * 255 + .5).astype(np.uint8); Image.fromarray(q).save("/home/user/nextjs-boilerplate/hawai-mahal/public/sky/puffs.webp", quality=82, method=6); print(q.shape, os.path.getsize("/home/user/nextjs-boilerplate/hawai-mahal/public/sky/puffs.webp") // 1024, "KB")
show = []
for w, cc in (((.9, .1, .35, .1, .35, .05), "day"), ((0, .1, .1, .05, .05, 1.0), "back"), ((.1, .1, .8, .1, .2, .1), "top")):
    v = np.concatenate([np.concatenate([(sum(L[..., k] * w[k] for k in range(6)) / top * 1.25)[..., None] * [1, 1, 1] * al[..., None] + (1 - al[..., None]) * [.62, .36, .16]], 1) for L, al in rows], 1); show.append(v)
cv2.imwrite(D + "puffs.jpg", (np.clip(np.concatenate(show, 0), 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[::2, ::2], [1, 90])

"""Out of 38 photographs of every niche four small pictures: what it looks like in all the light together (a), and how the light changes when
her flame moves (b, c: the six ways in which it changes most), and how much comes from the sky, the sun and its own lamp (d).
    pack_niches.py FOLDER OUT_FOLDER data.json [test.png]"""
import sys, os, json, io, numpy as np
from PIL import Image
from niches import GX, GZ, FRONT, W, H, X0, X1, Z0, Z1, A, SPRING, TIP, HALF, DEEP, DOME, WALL, TILT
F, OUT, DATA = sys.argv[1:4]; NAMES = ["letters", "paper", "mirror", "prints", "scope", "lantern", "real", "gift"]; K, M = 6, len(GX) * len(GZ); lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
across, down = 4, 2; sheets = [np.zeros((down * H, across * W, 3), np.float32) for _ in range(4)]; info = dict(names=NAMES, gx=GX, gz=GZ, front=FRONT, box=[X0, X1, Z0, Z1], arch=[A, SPRING, TIP], back=[HALF, DEEP, DOME, WALL, TILT], list=[]); tests = []
for n, name in enumerate(NAMES):
    g = lambda l: np.load(f"{F}/{name}_{l}.npy").astype(np.float32).clip(0, 60)
    I = np.stack([g(f"f{j}") for j in range(M)]); lamp, sky, sun = g("lamp"), g("sky"), g("sun")
    S = I.mean(0) + .30 * lamp + .22 * sky + .22 * sun + 2e-4; s = lum(S); top = float(np.percentile(S.max(-1), 99.7)); R = lum(I) / s; w = s ** .55
    U, D, V = np.linalg.svd((R * w).reshape(M, -1), full_matrices=False); c = U[:, :K] * D[:K]; B = (V[:K] / w.reshape(1, -1)).reshape(K, H, W); left = 1 - (D[:K] ** 2).sum() / (D ** 2).sum()
    lo, hi = np.percentile(B.reshape(K, -1), .15, axis=1), np.percentile(B.reshape(K, -1), 99.85, axis=1); q = ((B - lo[:, None, None]) / (hi - lo)[:, None, None]).clip(0, 1); y, x = (n // across) * H, (n % across) * W
    sheets[0][y:y + H, x:x + W] = (S / top).clip(0, 1) ** (1 / 2.2); sheets[1][y:y + H, x:x + W] = q[:3].transpose(1, 2, 0); sheets[2][y:y + H, x:x + W] = q[3:].transpose(1, 2, 0); mx = []
    for k, a in enumerate((sky, sun, lamp)): r = lum(a) / s; m = float(np.percentile(r, 99.9)); mx.append(m); sheets[3][y:y + H, x:x + W, k] = np.sqrt((r / m).clip(0, 1))
    o = json.load(open(f"{F}/{name}.json")); r3 = lambda a: [round(float(v), 4) for v in np.ravel(a)]
    # for every place of the flame: a number to begin with, and how much of each of the six
    info["list"].append(dict(top=round(top, 4), most=r3(mx), ways=r3(np.concatenate([(c @ lo)[:, None], c * (hi - lo)], 1)), flame=r3(o["flame"]), spots=[dict(kind=q_["kind"], at=[r3(p) for p in q_["at"]]) for q_ in o["spots"]])); tests.append((name, I, S, s, c, lo, hi, q)); print(name, "left out", round(float(left) * 100, 2), "%", "top", round(top, 2), "most", r3(mx))
os.makedirs(OUT, exist_ok=True); total = 0
for a, l in zip(sheets, "abcd"):
    im = Image.fromarray((a * 255 + .5).astype(np.uint8)); p = os.path.join(OUT, f"niche-{l}." + ("webp" if l == "a" else "jpg")); im.save(p, **(dict(quality=88, method=6) if l == "a" else dict(quality=84, subsampling=0, optimize=True))); total += os.path.getsize(p); print(p, os.path.getsize(p) // 1024, "KB")
json.dump(info, open(DATA, "w"), separators=(",", ":")); print("all", total // 1024, "KB, numbers", os.path.getsize(DATA) // 1024, "KB")
if len(sys.argv) > 4:                                                                      # the real photograph above, what is left of it below
    tone = lambda x: np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2); sh = [np.asarray(Image.open(os.path.join(OUT, f"niche-{l}." + ("webp" if l == "a" else "jpg"))).convert("RGB")).astype(np.float32) / 255 for l in "abcd"]; rows = []
    for n, (name, I, S, s, c, lo, hi, q) in enumerate(tests):
        y, x = (n // across) * H, (n % across) * W; S2 = sh[0][y:y + H, x:x + W] ** 2.2 * info["list"][n]["top"]; b = np.concatenate([sh[1][y:y + H, x:x + W], sh[2][y:y + H, x:x + W]], -1); w_ = np.array(info["list"][n]["ways"]).reshape(M, K + 1)
        for j in (15, 19): f = np.maximum(w_[j, 0] + b @ w_[j, 1:], 0)[..., None]; rows.append(np.concatenate([tone(I[j] * [1.6, .96, .45]), tone(S2 * f * [1.6, .96, .45])], 0))
    Image.fromarray((np.concatenate(rows[:8], 1) * 255).astype(np.uint8)).save(sys.argv[4]); Image.fromarray((np.concatenate(rows[8:], 1) * 255).astype(np.uint8)).save(sys.argv[4].replace(".png", "2.png"))

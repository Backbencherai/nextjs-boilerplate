"""Skies seen from the ground, for the light over the garden: heaps of cloud with flat feet, all computed (sky.c), nothing is a photograph.
   mkdir -p studio/out && gcc -O3 -march=native -fopenmp studio/sky.c -o studio/out/sky -lm && python studio/skies.py [small] [names]
   Every panorama covers 200 degrees from left to right and from 3 degrees under the horizon to 47 above it."""
import sys, os, subprocess, time, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); from heaps import *; from film import film
D = os.environ.get("OUT", os.path.join(HERE, "out", "")); EL = (-3, 47)

def bank(rng, yaw, dist, wide, R, H, n, foot, peak=0.0):
    """many heaps that have grown into one another: a long bank with a few towers. wide: degrees; peak: where the highest one stands, -1 to 1"""
    out = []; t = np.sort(rng.uniform(-1, 1, n)); t[0], t[-1] = -1, 1
    for u in t:
        a = np.radians(yaw + u * wide / 2); d = dist * rng.uniform(.90, 1.16); h = (.20 + .80 * np.exp(-((u - peak) / .34) ** 2)) * rng.uniform(.62, 1.10); r = R * (.62 + .55 * h) * rng.uniform(.8, 1.2)
        out.append(cumulus(rng, np.sin(a) * d, foot + rng.uniform(-70, 60), -np.cos(a) * d, r, max(H * h, r * .55), 44 + dist / 300, many=(9, 7, 6), full=.45))
    return np.concatenate(out)

def fair(seed, banks, small=210, foot=1150, near=5200, size=(260, 760), flat=(.30, .72)):
    """good weather: flat feet at one height, long banks far away, small ones all over the sky"""
    rng = np.random.default_rng(seed); out = [bank(rng, *q, foot=foot, peak=p) for *q, p in banks]
    for _ in range(small):
        a = rng.uniform(-np.pi, np.pi); dist = near + 36000 * rng.uniform() ** .62; R = rng.uniform(*size) * (1 + dist / 30000); out.append(cumulus(rng, np.sin(a) * dist, foot + rng.uniform(-60, 90), -np.cos(a) * dist, R, R * rng.uniform(*flat), 52 + dist / 190, many=(8, 6)))
    return np.concatenate(out)

def monsoon(seed=5):
    """heavy bellies from one side to the other, torn open here and there, towers behind them"""
    rng = np.random.default_rng(seed); w = waves(rng, 30, (2600, 12000)); out = []
    b = bed(rng, 0, 30000, 760, 640, .42, keep=lambda X, Z: (w(X, Z) > -.55) & (np.hypot(X, Z) > 1200)); q = grow(rng, b, 118, (5, 4)); q[:, 1] = 2050 - q[:, 1] + 260 * w(q[:, 0] * .8, q[:, 2] * .8); out.append(q)
    for yaw, dist, R, H in ((-46, 15000, 3000, 3600), (-15, 19000, 3600, 4300), (12, 16000, 2700, 3300), (38, 14000, 3100, 4000), (66, 15000, 3000, 3700), (-80, 15000, 3000, 3700)): a = np.radians(yaw); out.append(cumulus(rng, np.sin(a) * dist, 1200, -np.cos(a) * dist, R, H, 50 + dist / 280, full=.35))
    for _ in range(70): a = rng.uniform(-np.pi, np.pi); dist = 5000 + 20000 * rng.uniform(); R = rng.uniform(300, 800); out.append(cumulus(rng, np.sin(a) * dist, rng.uniform(700, 1000), -np.cos(a) * dist, R, R * rng.uniform(.3, .6), 62 + dist / 170, many=(8, 6), full=.4))
    return np.concatenate(out)

WORLDS = {
    # yaw, distance, width in degrees, radius, height, how many, where the highest one stands
    "a": lambda: fair(21, [(-36, 15000, 46, 1900, 4300, 13, .15), (4, 26000, 44, 2700, 3600, 13, -.4), (46, 16500, 42, 2000, 4700, 12, -.25), (92, 15000, 50, 2000, 4000, 12, .2), (-90, 15000, 54, 2000, 3900, 12, .1), (150, 15000, 50, 2000, 4000, 8, 0), (-150, 15000, 50, 2000, 4000, 8, 0)]),
    "b": lambda: fair(34, [(-34, 29000, 40, 2300, 2500, 13, .3), (30, 30000, 36, 2300, 2300, 12, -.2), (-82, 26000, 50, 2300, 2700, 12, 0), (84, 26000, 50, 2300, 2700, 12, 0)], small=150, foot=1300, near=9000, size=(260, 700), flat=(.18, .42)),
    "m": monsoon,
}
BASE = dict(mode="pano", lo=(-32000, 0, -32000), size=(64000, 7200, 64000), vox=64, eye=(0, 55, 0), sigma=.045, soft=20, a1=250, a2=75, a3=22, l1=1700, l2=430, l3=120, warp=50, step=14, grow=.005, bounce=1, amb=1, blur=2, yaw0=-100, yaw1=100, el0=EL[0], el1=EL[1], ground=.12)
SKIES = {
    "morning": ("a", dict(sunaz=64, sunel=17, haze=2.6, ice=.05)), "golden": ("a", dict(sunaz=30, sunel=5.0, haze=2.2, ice=.03)), "dusk": ("a", dict(sunaz=22, sunel=-1.6, haze=1.6, ice=.05)),
    "night": ("a", dict(sunaz=-16, sunel=27, haze=.8, ice=.012)), "sea": ("b", dict(sunaz=0, sunel=2.6, haze=2.0, ice=.10)), "rain": ("m", dict(sunaz=-50, sunel=48, haze=1.6, ice=0)),
}
def go(name, src, **k):
    params(D + name + ".txt", **{**BASE, **k}); t = time.time(); e = subprocess.run([D + "sky", D + src, D + name + ".txt", D + name + ".raw"], capture_output=True, text=True).stderr.strip().split("\n"); print(name, round(time.time() - t), "s", e[-1][:160], flush=True)
def ramp(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def overcast(h, w, seed=3):
    """the bright grey behind heavy clouds: light at the horizon, slow waves above"""
    rng = np.random.default_rng(seed); e = (EL[1] - (np.arange(h) + .5) / h * (EL[1] - EL[0]))[:, None]; y = np.tan(np.radians(np.maximum(e, 1.2))); a = np.radians((np.arange(w) + .5) / w * 200 - 100)[None]; X, Z = np.sin(a) / y, -np.cos(a) / y; n = np.zeros((h, w))
    for k in range(6):
        f = 1.1 * 1.9 ** k; g = cv2.resize(rng.normal(size=(64, 64)).astype(np.float32), (512, 512), interpolation=cv2.INTER_CUBIC); m = lambda q: ((q * f * 40 + 256) % 512).astype(np.float32); n += cv2.remap(np.tile(g, (2, 2)), m(X), m(Z * .55), cv2.INTER_LINEAR) * .55 ** k
    return (np.maximum(.55 + .25 * np.exp(-np.maximum(e, 0) / 9) + .10 * n * np.clip(y * 3, 0, 1), 0))[..., None] * np.array([.90, 1.0, 1.10])
def develop(r, ev, sat, power, tint=None, low=(1, 1, 1), high=(1, 1, 1), warm=None, white=0.0, deep=2.4, grey=0.0):
    """from light to the picture. tint: colours by height, as (degrees, r, g, b); low, high: colour of shadows and lights; warm, white, deep: the haze over the land; grey: how much of the blue becomes bright grey"""
    x = r[..., :3].copy(); h, w = x.shape[:2]; e = EL[1] - (np.arange(h) + .5) / h * (EL[1] - EL[0])
    if grey: c = np.clip(r[..., 3:4], 0, 1); x = x * c + (1 - c) * (overcast(h, w) * grey + x * (1 - grey) * .5); l = (x * [.2126, .7152, .0722]).sum(-1, keepdims=True); x = l * np.array([.93, 1.0, 1.09]) * .75 + x * .25
    x = x * 2 ** ev
    if tint is not None: t = np.array(tint, np.float32); x = x * np.stack([np.interp(e, t[:, 0], t[:, i]) for i in (1, 2, 3)], 1)[:, None]
    l = (x * [.2126, .7152, .0722]).sum(-1, keepdims=True); k = ramp(.03, .9, l ** .5 * 1.1); y = film(x * (np.array(low) * (1 - k) + np.array(high) * k), 0, sat, power)
    if white: m = (white * np.exp(-np.maximum(e, 0) / deep))[:, None, None]; y = y * (1 - m) + np.array(warm) * m
    # nobody sees the ground of this sky: below the horizon the haze goes on
    i = int((EL[1] - .5) / (EL[1] - EL[0]) * h); y[i:] = y[i:i + 1]; return y.astype(np.float32)
def moonlit(r): l = (r[..., :3] * [.2126, .7152, .0722]).sum(-1, keepdims=True); return np.concatenate([l * np.array([.60, .82, 1.32]) * .8 + r[..., :3] * .2, r[..., 3:]], -1)
DEV = {
    "morning": dict(ev=2.6, sat=1.22, power=1.12, tint=[(0, 1.04, .98, .92), (10, 1.03, .98, .95), (47, .94, 1.0, 1.03)], low=(.98, 1.0, 1.05), high=(1.04, 1.0, .95), warm=(.95, .92, .85), white=.80, deep=5.0),
    "golden": dict(ev=3.7, sat=1.42, power=1.16, tint=[(0, 1.12, .92, .80), (8, 1.08, .94, .86), (24, 1.0, .98, 1.0), (47, .94, .98, 1.05)], low=(1.0, .96, 1.08), high=(1.06, .97, .92), warm=(.98, .78, .52), white=.55, deep=3.4),
    "dusk": dict(ev=6.0, sat=1.32, power=1.12, tint=[(0, 1.05, .9, .95), (14, 1.0, .9, 1.08), (47, .95, .92, 1.12)], low=(1.0, .94, 1.12), high=(1.05, .95, 1.0), warm=(.95, .52, .40), white=.34, deep=3.4),
    "sea": dict(ev=3.95, sat=1.30, power=1.10, tint=[(0, 1.12, .94, .90), (8, 1.08, .93, .94), (24, 1.0, .95, 1.03), (47, .96, .97, 1.05)], low=(1.02, .95, 1.08), high=(1.05, .97, .96), warm=(.99, .80, .66), white=.50, deep=2.6),
    "night": dict(ev=-.35, sat=1.12, power=1.24, warm=(.17, .23, .37), white=.42, deep=4.0),
    "rain": dict(ev=.85, sat=1.05, power=1.42, tint=[(0, 1, 1, 1), (47, .80, .86, .94)], low=(.90, .98, 1.08), high=(1.0, 1.0, 1.0), warm=(.70, .75, .78), white=.72, deep=5.5, grey=.95),
}
if __name__ == "__main__":
    from PIL import Image
    small = "small" in sys.argv; only = [a for a in sys.argv[1:] if a in SKIES] or list(SKIES); W, H = (1600, 400) if small else (4096, 1024); P = os.path.join(HERE, "../public/sky/")
    for n in only:
        w, sky = SKIES[n]; f = f"{D}world-{w}.bin"; q = f"{D}S{W}-{n}.raw"
        if not os.path.exists(f) or "new" in sys.argv: print("world", w, save(WORLDS[w](), f), "balls", flush=True)
        if not os.path.exists(q) or "again" in sys.argv or "new" in sys.argv: go(f"S{W}-{n}", f"world-{w}.bin", w=W, h=H, **sky)
        r = raw(q)
        if not small: from denoise import denoise; r = r.copy(); r[..., :3] = denoise(r[..., :3])
        a = develop(moonlit(r) if n == "night" else r, **DEV[n])
        if not small: a = np.clip(a + (a - cv2.GaussianBlur(a, (0, 0), 1.4)) * .3, 0, 1)
        b = (a * 255 + np.random.default_rng(1).uniform(0, 1, a.shape)).clip(0, 255).astype(np.uint8); cv2.imwrite(f"{D}P{W}-{n}.jpg", b[..., ::-1], [1, 90])
        if not small: Image.fromarray(b).save(P + n + ".webp", quality=86, method=6); print(n, os.path.getsize(P + n + ".webp") // 1024, "KB", flush=True)

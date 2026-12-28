"""The sky over a white desert, seen from the ground. Air and clouds are computed (sky.c), nothing is a photograph.
   Run: mkdir -p studio/out && gcc -O3 -march=native -fopenmp studio/sky.c -o studio/out/sky -lm && python studio/skies.py  ->  public/sky"""
import sys, os, subprocess, time, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from heaps import *; from film import film
D = os.environ.get("OUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", ""))

def field(rng, n, far):
    """a slow random height between about -1 and 1, for where clouds are and where not"""
    return waves(rng, n, far)

def mackerel(rng, y, half, step, r, cover, far=(5000, 26000), lines=(1700, .55), edge=.5):
    """a high, thin sheet of small heaps in rows, with holes: what makes a sunset"""
    n = int(2 * half / step); g = (np.arange(n) + .5) / n * 2 * half - half; X, Z = np.meshgrid(g, g); X = X.ravel() + rng.uniform(-.5, .5, n * n) * step; Z = Z.ravel() + rng.uniform(-.5, .5, n * n) * step
    w = field(rng, 26, far); a = rng.uniform(-.4, .4); u = X * np.cos(a) + Z * np.sin(a); bend = field(rng, 14, (6000, 20000)); rows = np.sin(2 * np.pi * (u + 900 * bend(X, Z)) / lines[0]); v = w(X, Z) * .9 + rows * lines[1] + cover; keep = v > 0; X, Z, v = X[keep], Z[keep], v[keep]
    q = r * np.clip(v / edge, .30, 1) * rng.uniform(.75, 1.2, len(X)); return grow(rng, np.stack([X, y + rng.normal(0, r * .12, len(X)), Z, q], 1), 70, (4,), up=-.5, size=(.4, .62))

def fair(rng, n, y, near, far, R, H, full=.5):
    """a few small heaps far away over the horizon"""
    out = []
    for _ in range(n):
        a = rng.uniform(-np.pi, np.pi); d = near + (far - near) * rng.uniform() ** .8; s = rng.uniform(*R) * (1 + d / 60000); out.append(cumulus(rng, np.sin(a) * d, y + rng.uniform(-120, 120), -np.cos(a) * d, s, s * rng.uniform(*H), 55 + d / 260, many=(8, 6), full=full))
    return np.concatenate(out)

def go(name, src, **k):
    params(D + name + ".txt", **k); t = time.time(); e = subprocess.run([D + "sky", D + src, D + name + ".txt", D + name + ".raw"], capture_output=True, text=True).stderr.strip().split("\n"); print(name, round(time.time() - t), "s", e[-1][:160], flush=True)

def ramp(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def develop(r, ev, sat, power, tint=None, low=(1, 1, 1), high=(1, 1, 1), warm=None, white=0.0, el=(-3, 62)):
    """from light to the picture. tint: colours by height, as (degrees, r, g, b); low, high: colour of shadows and lights; white: haze over the salt"""
    x = r[..., :3] * 2 ** ev; h, w = x.shape[:2]; e = el[1] - (np.arange(h) + .5) / h * (el[1] - el[0])
    if tint is not None: t = np.array(tint, np.float32); x = x * np.stack([np.interp(e, t[:, 0], t[:, i]) for i in (1, 2, 3)], 1)[:, None]
    l = (x * [.2126, .7152, .0722]).sum(-1, keepdims=True); k = ramp(.03, .9, l ** .5 * 1.1); y = film(x * (np.array(low) * (1 - k) + np.array(high) * k), 0, sat, power)
    if warm is not None or white: m = (white * np.exp(-np.maximum(e, 0) / 2.4))[:, None, None]; y = y * (1 - m) + np.array(warm if warm is not None else (1, 1, 1)) * m
    # under the horizon there is only salt: whatever is asked for there gets the colour right above it
    i = int((el[1] - .35) / (el[1] - el[0]) * h); y[i:] = y[i:i + 1]; return y.astype(np.float32)

EYE = dict(yaw0=-100, yaw1=100, el0=-3, el1=62, eye=(0, 60, 0), mode="pano", lo=(-9000, 20000, -9000), size=(3000, 600, 3000), vox=100, sigma=.02, soft=40, a1=1, a2=1, a3=0, ground=.85, far=10)
SKIES = {
    "dawn": (dict(sunaz=0, sunel=.9, haze=1.5, ice=.85, iceo=-.35, icex=14000, icez=70000, iced=.02), dict(ev=5.25, sat=1.24, power=1.06, tint=[(0, 1.12, .92, .98), (6, 1.05, .92, 1.0), (20, 1.0, .96, 1.02), (62, .98, .98, 1.0)], low=(1.06, .96, 1.02), high=(1.02, .95, 1.0), warm=(1.0, .80, .66), white=.35)),
    "day": (dict(sunaz=-115, sunel=40, haze=1.5, ice=.8, iceo=-.7, icex=8000, icez=64000, iced=-.1), dict(ev=2.0, sat=1.28, power=1.16, low=(.96, 1.0, 1.06), warm=(.93, .95, .97), white=.62)),
    "sunset": (dict(sunaz=0, sunel=2.2, haze=1.2, ice=.8, iceo=.3, icex=10000, icez=48000, iced=.06), dict(ev=4.2, sat=1.42, power=1.16, tint=[(0, 1.15, .86, .80), (8, 1.08, .88, .92), (24, 1.02, .94, 1.0), (62, 1, .97, 1.02)], low=(1.0, .92, 1.10), high=(1.06, .95, .90), warm=(1.0, .70, .42), white=.25)),
    "dusk": (dict(sunaz=0, sunel=-2.3, haze=1.0, ice=.7, iceo=-.5, icex=13000, icez=60000, iced=.03), dict(ev=6.4, sat=1.36, power=1.2, low=(1.0, .95, 1.06), warm=(.86, .42, .34), white=.35)),
    "night": (dict(sunaz=-14, sunel=30, haze=.8, ice=.42, iceo=.1, icex=10000, icez=56000, iced=-.12), dict(ev=-.45, sat=1.15, power=1.25, warm=(.20, .27, .42), white=.45)),
}
def moonlit(r): l = (r[..., :3] * [.2126, .7152, .0722]).sum(-1, keepdims=True); return l * np.array([.60, .82, 1.32]) * .8 + r[..., :3] * .2
if __name__ == "__main__":
    from PIL import Image
    save(np.array([[-8000, 20100, -8000, 60.]]), D + "none.bin"); P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/sky/"); W, H = (4096, 1331) if "small" not in sys.argv else (1600, 520); rows = []; only = [a for a in sys.argv[1:] if a in SKIES]
    for n, (sky, dev) in SKIES.items():
        if "raw" in sys.argv and n not in only: continue
        f = f"{D}F{W}-{n}"
        if not os.path.exists(f + ".raw") or n in only: go(f"F{W}-{n}", "none.bin", w=W, h=H, spp=4, **{**EYE, **sky})
        if "raw" in sys.argv: continue
        r = raw(f + ".raw"); a = develop(moonlit(r) if n == "night" else r, **dev); Image.fromarray((a * 255 + np.random.default_rng(1).uniform(0, 1, a.shape)).clip(0, 255).astype(np.uint8)).save(P + n + ".webp", quality=88, method=6)
        h, w = a.shape[:2]; top = np.repeat(a[:1].mean(1, keepdims=True).repeat(w, 1) * .92, round(h * 28 / 65), 0); e = np.concatenate([top, a[:round(h * 62 / 65)]], 0)[:, round(w * .05):round(w * .95)]; rows.append(cv2.resize(cv2.GaussianBlur(e, (0, 0), w / 130), (256, 64), interpolation=cv2.INTER_AREA)); print(n, "horizon", a[round(h * 61 / 65)].mean(0).round(3), os.path.getsize(P + n + ".webp") // 1024, "KB")
    if rows: Image.fromarray((np.concatenate(rows[::-1], 0).clip(0, 1) * 255).astype(np.uint8)).save(P + "env.webp", quality=92, method=6)

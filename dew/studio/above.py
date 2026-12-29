"""The clouds from above, early in the morning, with the sun behind whoever looks: the place where a rainbow is a whole circle.
   OUT=folder/ python studio/above.py [width]        (needs studio/sky.c, see skies.py)
   The picture covers yaw -75 to 75 and height -72 to 28 degrees."""
import sys, os, subprocess, time, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); from heaps import *; from film import film
D = os.environ.get("OUT", os.path.join(HERE, "out", "")); W = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; H = W * 2 // 3
def world(seed=8):
    """a soft sea with valleys in it, heaps that stand out of it, and far away a few towers in the haze"""
    rng = np.random.default_rng(seed); w = waves(rng, 34, (2600, 11000)); w2 = waves(rng, 20, (9000, 24000)); b = bed(rng, 1050, 29000, 760, 560, .40, keep=lambda X, Z: w(X, Z) * .8 + w2(X, Z) * .5 > -.62); b[:, 1] += 300 * w(b[:, 0], b[:, 2]); out = [grow(rng, b, 92, (5, 4))]
    for yaw, dist, R, h in ((-31, 9800, 1500, 2300), (24, 13500, 1900, 2900), (-8, 20500, 2300, 2600), (47, 9000, 1500, 2100), (-58, 12500, 2100, 3000), (68, 15000, 2300, 3300), (8, 6600, 900, 1150)): a = np.radians(yaw); out.append(cumulus(rng, np.sin(a) * dist, 850, -np.cos(a) * dist, R, h, 40 + dist / 260))
    for _ in range(190): a = rng.uniform(-np.pi, np.pi); dist = 900 + 25000 * rng.uniform() ** .75; R = rng.uniform(260, 820) * (1 + dist / 30000); out.append(cumulus(rng, np.sin(a) * dist, 1050 + rng.uniform(-240, 160), -np.cos(a) * dist, R, R * rng.uniform(.5, 1.05), 44 + dist / 170, many=(8, 6)))
    return np.concatenate(out)
if __name__ == "__main__":
    t = time.time(); print(save(world(), D + "above.bin"), "balls", flush=True)
    params(D + "above.txt", mode="pano", lo=(-30000, 0, -30000), size=(60000, 6400, 60000), vox=60, eye=(0, 3500, 0), sigma=.045, soft=20, a1=250, a2=75, a3=22, l1=1700, l2=430, l3=120, warp=50, step=14, grow=.005, bounce=1, amb=1, blur=2, w=W, h=H, yaw0=-75, yaw1=75, el0=-72, el1=28, ground=.10, sunaz=150, sunel=6.5, haze=1.8, ice=.10)
    e = subprocess.run([D + "sky", D + "above.bin", D + "above.txt", D + f"above-{W}.raw"], capture_output=True, text=True).stderr.strip().split("\n"); print(round(time.time() - t), "s", e[-1][:200], flush=True)
    r = raw(D + f"above-{W}.raw"); y = film(r, 2.7, 1.25, 1.15); cv2.imwrite(D + f"above-{W}.jpg", (y[..., ::-1] * 255).astype(np.uint8), [1, 90])

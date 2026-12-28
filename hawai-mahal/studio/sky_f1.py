import sys, os, subprocess, numpy as np, cv2, time
os.environ["OMP_NUM_THREADS"] = "2"
sys.path.insert(0, "/home/user/nextjs-boilerplate/hawai-mahal/studio"); from heaps import *; from film import film
D = "/tmp/claude-0/s/583698761883/scratchpad/hm/sky/"
def world(seed, towers, sea=1150, r=620):
    """a sea of clouds with a valley in the middle and towers left and right. towers: yaw in degrees, distance, radius, height"""
    rng = np.random.default_rng(seed); w = waves(rng, 30, (3500, 15000)); P = [bed(rng, sea, 29000, 880, r, .42)]; P[0][:, 1] += 330 * w(P[0][:, 0], P[0][:, 2]); k = P[0][:, 3] > 330; P[0] = P[0][k]
    B = grow(rng, P[0], 105, (5, 4)); out = [B]
    for yaw, dist, R, H in towers:
        a = np.radians(yaw); out.append(cumulus(rng, np.sin(a) * dist, sea - 250, -np.cos(a) * dist, R, H, 42 + dist / 260, many=(9, 7, 6)))
    # small ones scattered around, further out more of them
    for _ in range(150):
        a = rng.uniform(-np.pi, np.pi); dist = 3500 + 24000 * rng.uniform() ** .8; R = rng.uniform(380, 1050) * (1 + dist / 30000); out.append(cumulus(rng, np.sin(a) * dist, sea + rng.uniform(-250, 120), -np.cos(a) * dist, R, R * rng.uniform(.7, 1.35), 60 + dist / 160, many=(8, 6)))
    return np.concatenate(out)
base = dict(mode="pano", lo=(-30000, 0, -30000), size=(60000, 7000, 60000), vox=60, eye=(0, 2700, 0), sigma=.045, soft=20, a1=250, a2=75, a3=22, l1=1700, l2=430, l3=120, warp=50, step=14, grow=.005, bounce=1, amb=1, blur=2)
def go(name, src, **k): params(D + name + ".txt", **{**base, **k}); t = time.time(); e = subprocess.run([D + "sky", D + src, D + name + ".txt", D + name + ".raw"], capture_output=True, text=True).stderr.strip().split("\n"); print(name, round(time.time() - t), "s", e[-1][:200])
def show(name, ev, sat, power, **k): return (film(raw(D + name + ".raw"), ev, sat, power, **k)[..., ::-1] * 255).astype(np.uint8)
if __name__ == "__main__":
    T = {"w1": (11, [(-34, 9500, 2300, 3900), (-62, 7000, 1800, 2900), (-17, 15000, 2600, 3500), (27, 11500, 2500, 4300), (44, 16000, 2600, 3400), (70, 8000, 2100, 3300), (6, 21000, 2300, 2700), (-88, 11000, 2400, 3600), (95, 12000, 2400, 3300), (150, 9000, 2400, 3500), (-140, 9500, 2300, 3300)])}
    for n, (seed, t) in T.items(): print(n, save(world(seed, t), D + n + ".bin"), "balls")
    v = dict(w=1600, h=680, yaw0=-100, yaw1=100, el0=-40, el1=45)
    go("e1", "w1.bin", **v, sunaz=-128, sunel=42, ice=.12); go("e2", "w1.bin", **v, sunaz=56, sunel=3.2, haze=1.3, ice=.35); go("e3", "w1.bin", **v, sunaz=-24, sunel=6, haze=1.0, ice=.2)
    cv2.imwrite(D + "e.jpg", np.concatenate([show("e1", 2.45, 1.35, 1.25), show("e2", 4.0, 1.35, 1.2), show("e3", 3.0, 1.35, 1.2)], 0), [1, 90])

import sys; from f1 import *
def world(seed, towers, sea=1150, r=640):
    rng = np.random.default_rng(seed); w = waves(rng, 30, (3500, 15000)); b = bed(rng, sea, 29000, 800, r, .34); b[:, 1] += 340 * w(b[:, 0], b[:, 2]); out = [grow(rng, b, 105, (5, 4))]
    for yaw, dist, R, H, full in towers: a = np.radians(yaw); out.append(cumulus(rng, np.sin(a) * dist, sea - 250, -np.cos(a) * dist, R, H, 42 + dist / 260, many=(9, 7, 6), full=full))
    for _ in range(170):
        a = rng.uniform(-np.pi, np.pi); dist = 3300 + 24000 * rng.uniform() ** .8; R = rng.uniform(380, 1150) * (1 + dist / 26000); out.append(cumulus(rng, np.sin(a) * dist, sea + rng.uniform(-250, 150), -np.cos(a) * dist, R, R * rng.uniform(.6, 1.3), 60 + dist / 160, many=(8, 6), full=rng.uniform(.35, .7)))
    return np.concatenate(out)
W2 = (23, [(-31, 9000, 3000, 3700, .42), (-39, 11500, 2600, 4700, .45), (-66, 7200, 2300, 2900, .5), (-15, 17000, 3300, 3300, .40), (25, 12500, 3300, 3700, .38), (34, 14500, 3400, 5000, .42), (52, 19000, 3600, 3500, .45), (72, 8400, 2700, 3300, .45), (4, 23000, 3000, 2500, .5), (-92, 11000, 2900, 3800, .45), (97, 12000, 2900, 3400, .45), (150, 9000, 2700, 3500, .5), (-140, 9500, 2700, 3300, .5)])
def mix(a, b, t): return a + (b - a) * t
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grade(r, ev, sat, power, sky=1.0, low=(1, 1, 1), high=(1, 1, 1), warm=None, el=(-40, 45)):
    """sky: brighter or darker air behind the clouds; low, high: colour of shadows and lights; warm: colour of the air near the horizon"""
    x = r[..., :3] * 2 ** ev; cover = r[..., 3:4]; h, w = x.shape[:2]; e = (el[1] - (np.arange(h) + .5) / h * (el[1] - el[0]))[:, None, None]; air = 1 - np.clip(cover, 0, 1)
    x = x * mix(1, sky, air); 
    if warm is not None: x = x * mix(np.ones(3), np.array(warm), air * np.exp(-np.maximum(e - 1, 0) / 9))
    l = (x * [.2126, .7152, .0722]).sum(-1, keepdims=True); t = step(.03, .9, l ** .5 * 1.1); x = x * mix(np.array(low), np.array(high), t); return film(x, 0, sat, power)
def save_jpg(name, im, q=90): cv2.imwrite(D + name, (im[..., ::-1] * 255).astype(np.uint8), [1, q])
if __name__ == "__main__":
    print(save(world(*W2), D + "w2.bin"), "balls"); v = dict(w=1600, h=680, yaw0=-100, yaw1=100, el0=-40, el1=45)
    go("g1", "w2.bin", **v, sunaz=-104, sunel=36, ice=.04); go("g2", "w2.bin", **v, sunaz=56, sunel=2.6, haze=1.3, ice=.14); go("g3", "w2.bin", **v, sunaz=-24, sunel=6, haze=1.0, ice=.09)
    save_jpg("g.jpg", np.concatenate([grade(raw(D + "g1.raw"), 2.15, 1.42, 1.38, sky=1.9, low=(.86, .96, 1.14)), grade(raw(D + "g2.raw"), 4.0, 1.5, 1.22, sky=1.35, low=(.98, .90, 1.12), high=(1.06, .95, .93), warm=(1.75, .92, .82)), grade(raw(D + "g3.raw"), 3.2, 1.42, 1.2, sky=1.35, low=(1.0, .92, 1.08), high=(1.05, .96, .96), warm=(1.5, .98, .95))], 0))

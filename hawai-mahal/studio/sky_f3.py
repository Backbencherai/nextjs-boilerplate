from f2 import *
def storm(seed=5):
    rng = np.random.default_rng(seed); w = waves(rng, 30, (3000, 12000)); out = []
    b = bed(rng, 1000, 29000, 820, 660, .36); b[:, 1] += 420 * w(b[:, 0], b[:, 2]); out.append(grow(rng, b, 110, (5, 4)))
    # a ceiling with its bumps hanging down
    w2 = waves(rng, 30, (3500, 14000)); d = lambda x, z: np.hypot(x, z); c = bed(rng, 0, 29500, 900, 760, .36); far = d(c[:, 0], c[:, 2]); c[:, 1] += 360 * w2(c[:, 0], c[:, 2]); c = grow(rng, c, 120, (5, 4)); c[:, 1] = 4750 - c[:, 1]; out.append(c)
    for yaw, dist, R, H, full in ((-27, 8200, 2700, 5200, .1), (-52, 6500, 2300, 4300, .3), (-9, 15500, 2600, 3300, .4), (27, 12500, 2500, 4600, .15), (47, 8600, 2800, 5200, .1), (80, 7600, 2500, 4400, .2), (-85, 8200, 2500, 4500, .2), (10, 22000, 2600, 2600, .4), (110, 9000, 2700, 4600, .2), (160, 8000, 2700, 4600, .2), (-130, 8000, 2700, 4600, .2)):
        a = np.radians(yaw); out.append(cumulus(rng, np.sin(a) * dist, 700, -np.cos(a) * dist, R, H, 46 + dist / 260, full=full))
    for _ in range(90): a = rng.uniform(-np.pi, np.pi); dist = 3000 + 20000 * rng.uniform() ** .8; R = rng.uniform(380, 1000); out.append(cumulus(rng, np.sin(a) * dist, rng.uniform(1000, 1900), -np.cos(a) * dist, R, R * rng.uniform(.5, 1.0), 60 + dist / 160, many=(8, 6), full=.3))
    return np.concatenate(out)
if __name__ == "__main__":
    print(save(storm(), D + "s.bin"), "balls"); v = dict(w=1600, h=680, yaw0=-100, yaw1=100, el0=-40, el1=45)
    go("i1", "s.bin", **v, sunaz=8, sunel=3.5, haze=1.2, ice=0); go("i2", "w2.bin", **v, sunaz=-20, sunel=25, ice=.02)
    n = raw(D + "i2.raw"); l = (n[..., :3] * [.2126, .7152, .0722]).sum(-1, keepdims=True); m = np.concatenate([l * np.array([.62, .82, 1.32]) * .8 + n[..., :3] * .2, n[..., 3:4]], -1)
    save_jpg("i.jpg", np.concatenate([grade(raw(D + "i1.raw"), 3.7, 1.05, 1.42, sky=1.0, low=(.80, .98, 1.16), high=(1.06, .97, .86), warm=(1.4, .95, .75)), grade(m, .35, 1.1, 1.35, sky=.55, low=(.78, .90, 1.25), high=(.92, .98, 1.08))], 0))

from f2 import *
def storm(seed=8):
    rng = np.random.default_rng(seed); w = waves(rng, 30, (3000, 11000)); out = []
    b = bed(rng, 1050, 29000, 800, 680, .36); b[:, 1] += 520 * w(b[:, 0], b[:, 2]) * np.clip((np.hypot(b[:, 0], b[:, 2]) - 1500) / 5000, .15, 1) - 420 * np.exp(-(np.hypot(b[:, 0], b[:, 2]) / 3600) ** 2); out.append(grow(rng, b, 105, (5, 4)))
    for yaw, dist, R, H, full in ((-25, 7600, 2700, 6300, .05), (-44, 6200, 2300, 4300, .3), (-62, 8800, 3100, 6300, .05), (-10, 14500, 3000, 4300, .35), (23, 10200, 2900, 6300, .0), (38, 7200, 2400, 4600, .25), (56, 9600, 3300, 6300, .05), (80, 7000, 2600, 5000, .2), (-88, 7600, 2700, 5600, .1), (7, 21000, 3200, 3400, .4), (110, 9000, 2700, 5600, .1), (160, 8000, 2700, 5600, .1), (-130, 8000, 2700, 5600, .1)):
        a = np.radians(yaw); out.append(cumulus(rng, np.sin(a) * dist, 700, -np.cos(a) * dist, R, H, 44 + dist / 260, full=full))
    # the flat dark bellies that hang between the towers, high up
    for yaw, dist, R in ((-14, 9000, 3000), (10, 12500, 3300), (-37, 9500, 3200), (33, 11500, 3000), (0, 19000, 5000), (62, 14000, 4200), (-68, 14000, 4200), (-60, 24000, 6500), (45, 25000, 6500), (170, 4000, 3200)):
        a = np.radians(yaw); q = bed(rng, 0, R, 620, 560, .4, keep=lambda X, Z: np.hypot(X, Z) < R * .95); q = grow(rng, q, 110, (5, 4)); q[:, 1] = 5600 - q[:, 1]; q[:, 0] += np.sin(a) * dist; q[:, 2] -= np.cos(a) * dist; out.append(q)
    for _ in range(90): a = rng.uniform(-np.pi, np.pi); dist = 5600 + 18000 * rng.uniform() ** .8; R = rng.uniform(380, 1000); out.append(cumulus(rng, np.sin(a) * dist, rng.uniform(900, 1250), -np.cos(a) * dist, R, R * rng.uniform(.5, 1.1), 60 + dist / 160, many=(8, 6), full=.4))
    return np.concatenate(out)
def overcast(h, w, seed=3):
    """the grey behind everything: brighter at the horizon, slow dark waves above"""
    rng = np.random.default_rng(seed); e = (45 - (np.arange(h) + .5) / h * 85)[:, None]; y = np.tan(np.radians(np.maximum(e, 1.2))); a = np.radians((np.arange(w) + .5) / w * 200 - 100)[None]; X, Z = np.sin(a) / y, -np.cos(a) / y; n = np.zeros((h, w))
    for k in range(6):
        f = 1.1 * 1.9 ** k; g = cv2.resize(rng.normal(size=(64, 64)).astype(np.float32), (512, 512), interpolation=cv2.INTER_CUBIC); m = lambda q: ((q * f * 40 + 256) % 512).astype(np.float32); n += cv2.remap(np.tile(g, (2, 2)), m(X), m(Z * .55), cv2.INTER_LINEAR) * .55 ** k * np.exp(-(f * .10 / np.maximum(y, 1e-3)) ** 2 * .02)
    l = .020 + .075 * np.exp(-np.maximum(e, 0) / 5.5) + .012 * np.exp(-np.maximum(e, 0) / 26); return np.maximum(l * (1 + .20 * n * np.clip(y * 3, 0, 1)), 0)[..., None] * np.array([.80, .95, 1.12])
def dark(r, ev, sat, power, low, high, top=.5, warm=(1.5, .95, .7)):
    x = r.copy(); h = x.shape[0]; e = 45 - (np.arange(h) + .5) / h * 85; c = np.clip(x[..., 3:4], 0, 1); x[..., :3] += (1 - c) * (overcast(h, x.shape[1]) * 2.6 / 2 ** ev - x[..., :3]); x[..., :3] *= (1 - top * step(6, 42, e))[:, None, None]; l = (x[..., :3] * [.2126, .7152, .0722]).sum(-1, keepdims=True); x[..., :3] = mix(l, x[..., :3], .35); return grade(x, ev, sat, power, sky=1, low=low, high=high, warm=warm)
if __name__ == "__main__":
    print(save(storm(), D + "s.bin"), "balls"); v = dict(w=1600, h=680, yaw0=-100, yaw1=100, el0=-40, el1=45, hi=1)
    go("i1", "s.bin", **v, sunaz=-52, sunel=34, haze=1.6, ice=0); go("i3", "s.bin", **v, sunaz=70, sunel=16, haze=1.6, ice=0)
    save_jpg("i.jpg", np.concatenate([dark(raw(D + "i1.raw"), 1.15, 1.0, 1.55, (.72, .96, 1.2), (.93, 1.0, 1.04)), dark(raw(D + "i3.raw"), 1.9, 1.0, 1.55, (.72, .96, 1.2), (.97, 1.0, 1.0))], 0))

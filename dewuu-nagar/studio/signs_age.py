"""Gives the painted signs some years: tubes that shine through the plastic, dust, rain marks. usage: python signs_age.py ART_DIR"""
import json, sys
import numpy as np, cv2
from PIL import Image

d = sys.argv[1]
im = np.asarray(Image.open(f"{d}/signs.png").convert("RGBA")).astype(np.float32) / 255
S = json.load(open(f"{d}/signs.json"))
rng = np.random.default_rng(22)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)


def cloud(h, w, cells, seed):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); a = 1.0
    for k in range(4):
        n = max(2, int(cells * 2 ** k)); g = r.random((max(2, int(n * h / w) + 2), n + 2)).astype(np.float32)
        out += a * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); a *= .5
    return (out - out.min()) / (np.ptp(out) + 1e-6)


info = {}
for i, (id, s) in enumerate(S.items()):
    x, y, w, h = s["at"]; q = im[y:y + h, x:x + w].copy(); c = lin(q[..., :3]); a = q[..., 3:]
    v, u = np.mgrid[0:h, 0:w].astype(np.float32); v /= h; u /= w
    dirt = cloud(h, w, 5, i); streak = cv2.GaussianBlur(cv2.resize(np.random.default_rng(i + 90).random((1, max(4, w // 5))).astype(np.float32), (w, h)), (0, 0), 1.6)
    edge = np.minimum(np.minimum(u * s["w"], (1 - u) * s["w"]), np.minimum(v * s["h"], (1 - v) * s["h"]))
    if s["kind"] == "box":
        rows = max(1, round(s["h"] / .42)); band = .80 + .34 * np.exp(-((v * rows % 1 - .5) / .30) ** 2)     # the tubes behind
        cols = max(1, round(s["w"] / 1.25)); gap = 1 - .30 * np.exp(-((np.abs(u * cols % 1 - 0) - 0) / .035) ** 2) - .30 * np.exp(-((1 - u * cols % 1) / .035) ** 2)
        k = band * (1 - .16 * (1 - gap)) * (.86 + .20 * dirt) * (1 - .55 * np.exp(-edge / .035)) * (1 - .20 * np.clip(streak * 1.6 - .9, 0, 1) * v)
        dead = np.exp(-(((u - rng.uniform(.1, .9)) / .10) ** 2 + ((v - rng.uniform(.2, .8)) / .5) ** 2)) * rng.choice([0, 0, .35])
        c = c * (k * (1 - dead))[..., None]
        c = c * .97 + c.mean(-1, keepdims=True) * .03
    elif s["kind"] == "paint":
        wear = np.clip((cloud(h, w, 26, i + 7) - .70) * 5, 0, 1) * (.35 + .65 * np.exp(-edge / .08))
        rust = np.array([.16, .065, .03])
        top = .50 + .62 * np.exp(-v / .55)                                                    # one lamp above the board
        c = (c * (1 - wear[..., None] * .75) + rust * wear[..., None] * .75) * ((.80 + .28 * dirt) * (1 - .30 * np.clip(streak * 1.7 - .8, 0, 1) * v) * top)[..., None]
    q[..., :3] = np.clip(srgb(c), 0, 1); im[y:y + h, x:x + w] = q
    m = (c * a).reshape(-1, 3).mean(0); s["light"] = [round(float(t), 4) for t in m]
Image.fromarray((im * 255 + .5).astype(np.uint8), "RGBA").save(f"{d}/signs-old.png")
json.dump(S, open(f"{d}/signs.json", "w"))
print("aged", len(S), "signs; brightest", max((max(s["light"]), k) for k, s in S.items()))

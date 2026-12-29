"""From the light of the garden to files for the page: mist by distance, the sun, then two pictures of every hour: a sharp one that the drops turn
upside down, and one that is far out of focus, where every bright point has become a disc, the way a macro lens draws it.
Stored is sqrt(x / (1 + x)), so that a few bytes hold deep shadows and the sun. Also: the light from all sides as nine numbers per colour.
    python studio/pack_garden.py FROM TO name[,name]"""
import sys, os, json, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
W, H = 2048, 1024
#            how bright, mist: colour, how thick, how high it lies (metres) | the sun or moon: where, colour, how wide its glow is | colour of the whole
SETS = {
    "leaf-rise": dict(ev=1.75, mist=((1.10, .74, .42), .020, 7.0), sun=((10, 6.5), (60, 40, 20), 7), sat=1.08), "leaf-dawn": dict(ev=3.1, mist=((.62, .42, .48), .026, 5.0), sun=((10, 1.2), (3, 1.4, .9), 12), sat=1.0),
    "leaf-night": dict(ev=2.3, mist=((.050, .085, .150), .020, 4.0), sun=((-16, 27), (9, 11, 14), 3), sat=.72), "leaf-day": dict(ev=1.2, mist=((.80, .92, 1.0), .0045, 9.0), sun=((24, 34), (40, 36, 28), 6), sat=1.05),
    "leaf-gold": dict(ev=1.8, mist=((1.05, .58, .26), .017, 8.0), sun=((-22, 8), (60, 34, 14), 8), sat=1.10), "leaf-lights": dict(ev=2.3, mist=((.10, .075, .085), .010, 5.0), sun=((-16, 27), (4, 5, 6.5), 3), sat=.95),
    "pond-rise": dict(ev=1.95, mist=((1.10, .74, .42), .018, 5.0), sun=((10, 6.5), (60, 40, 20), 7), sat=1.08), "pond-day": dict(ev=1.25, mist=((.80, .92, 1.0), .0045, 7.0), sun=((24, 34), (40, 36, 28), 6), sat=1.05),
}
EYE = {"leaf": 1.5, "pond": .17}
def enc(x): return np.sqrt(np.clip(x / (1 + x), 0, 1))
def disc(r):
    n = int(np.ceil(r)) + 1; y, x = np.mgrid[-n:n + 1, -n:n + 1]; k = np.clip(r + .5 - np.hypot(x, y), 0, 1) * (1 + .35 * np.clip(np.hypot(x, y) / r, 0, 1) ** 4); return (k / k.sum()).astype(np.float32)
def wrap(a, f, n): b = np.concatenate([a[:, -n:], a, a[:, :n]], 1); return f(b)[:, n:-n]
def sh(a):
    """light that falls on a surface, for every direction it can look to (nine numbers for each colour). x right, y up, z towards the eye"""
    h, w = a.shape[:2]; el = np.pi / 2 - (np.arange(h) + .5) / h * np.pi; az = ((np.arange(w) + .5) / w - .5) * 2 * np.pi; E, A = np.meshgrid(el, az, indexing="ij"); x, y, z = np.sin(A) * np.cos(E), np.sin(E), -np.cos(A) * np.cos(E); d = np.cos(E) * (np.pi / h) * (2 * np.pi / w)
    B = [np.full_like(x, .282095), .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; k = [np.pi] + [2 * np.pi / 3] * 3 + [np.pi / 4] * 5; return [[round(float((a[..., c] * b * d).sum() * q / np.pi), 4) for c in range(3)] for b, q in zip(B, k)]
def air(a, far, o, eye, el, az, soft):
    """puts mist and the glow of the sun into a picture. el, az: which way every row and every column looks. Gives the picture and where the sun is"""
    E, A = np.meshgrid(el, az, indexing="ij"); d = np.stack([np.sin(A) * np.cos(E), np.sin(E), -np.cos(A) * np.cos(E)], -1); (sa, se), sc, wide = o["sun"]; sa, se = np.radians(sa), np.radians(se); S = np.array([np.sin(sa) * np.cos(se), np.sin(se), -np.cos(sa) * np.cos(se)]); c = np.degrees(np.arccos(np.clip(d @ S, -1, 1)))
    # mist lies on the ground: how much of it is between the eye and a point far away, up there or down here
    mc, thick, tall = o["mist"]; y1 = EYE[eye] + d[..., 1] * np.minimum(far, 900); y0 = EYE[eye]; level = np.abs(y1 - y0) < .05; dy = np.where(level, .05, y1 - y0); mean = np.where(level, np.exp(-y0 / tall), np.clip((np.exp(-np.maximum(np.minimum(y0, y1), 0) / tall) - np.exp(-np.maximum(np.maximum(y0, y1), 0) / tall)) * tall / np.abs(dy), 0, 1)); f = 1 - np.exp(-thick * np.minimum(far, 900) * mean); f = np.where(far > 1000, np.minimum(f, .55), f)[..., None]
    glow = 1 + 2.4 * np.exp(-(c / 16) ** 1.2)[..., None] + .8 * np.exp(-(c / 45) ** 2)[..., None]; a = a * (1 - f) + np.array(mc) * glow * f * .62
    # the glow around the sun, only where the sky is; the disc itself is drawn later
    open_ = (far > 1000).astype(np.float32); halo = (np.array(sc) * .020 * np.exp(-(c / wide) ** 1.1)[..., None] + np.array(sc) * .004 * np.exp(-(c / (wide * 4)) ** 1.0)[..., None]); a = a + halo * (.35 + .65 * cv2.GaussianBlur(open_, (0, 0), soft)[..., None]); a = a.astype(np.float32)
    return a, S
def main(src, dst, names):
    path = os.path.join(dst, "light.json"); light = json.load(open(path)) if os.path.exists(path) else {}
    for n in names:
        o = SETS[n]; eye = n.split("-")[0]; a = np.load(src + n + ".npy").astype(np.float32) * 2 ** o["ev"]; h, w = a.shape[:2]; far = np.load(src + eye + "-far.npy"); far = cv2.resize(far, (w, h), interpolation=cv2.INTER_LINEAR); l = (a @ np.array([.2126, .7152, .0722]))[..., None]; a = np.maximum(l + (a - l) * o["sat"], 0)
        el = np.pi / 2 - (np.arange(h) + .5) / h * np.pi; az = ((np.arange(w) + .5) / w - .5) * 2 * np.pi; a, S = air(a, far, o, eye, el, az, w / 700)
        s = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA if w >= W else cv2.INTER_CUBIC); s = np.maximum(s + (s - cv2.GaussianBlur(s, (0, 0), 1.2)) * .35, 0) if w >= W else np.maximum(s, 0); q = enc(s); Image.fromarray((q * 255 + .5).astype(np.uint8)).save(dst + n + ".webp", quality=82, method=6)
        # out of focus. Bright things become brighter discs: sparks of dew and gaps between leaves
        # the small lamps are drawn one by one later (src/world/lamps.ts): here only the light they throw on everything stays
        if n == "leaf-lights":
            L = np.load(src + "bulbs.npy")[:, :3] - np.array([0, EYE["leaf"], 0]); L = L / np.linalg.norm(L, axis=1, keepdims=True); keep = np.ones((h, w), np.float32)
            for d in L: cv2.circle(keep, (int((np.arctan2(d[0], -d[2]) / (2 * np.pi) + .5) * w), int((.5 - np.arcsin(d[1]) / np.pi) * h)), max(3, w // 420), 0, -1)
            g = lambda v: cv2.GaussianBlur(v, (0, 0), w / 380); f = g(a * keep[..., None]) / np.maximum(g(keep), .02)[..., None]; soft_ = a * keep[..., None] + f * (1 - keep[..., None]); lum = soft_.max(-1, keepdims=True); soft_ = soft_ * np.minimum(1, 1.1 / np.maximum(lum, 1e-4)) ** .75
        else: soft_ = a
        b = cv2.resize(soft_, (1536, 768), interpolation=cv2.INTER_AREA if w > 1536 else cv2.INTER_LINEAR); lum = b.max(-1, keepdims=True); b = b * (1 + 1.5 * np.clip(lum - .8, 0, 4)); k = disc(7.2); b = wrap(b, lambda v: cv2.filter2D(v, -1, k, borderType=cv2.BORDER_REPLICATE), 40); b = np.minimum(b, 14); k2 = disc(2.0); b = wrap(b, lambda v: cv2.filter2D(v, -1, k2, borderType=cv2.BORDER_REPLICATE), 40); b = cv2.resize(b, (1024, 512), interpolation=cv2.INTER_AREA); Image.fromarray((enc(np.maximum(b, 0)) * 255 + np.random.default_rng(1).uniform(0, 1, b.shape)).clip(0, 255).astype(np.uint8)).save(dst + n + "-b.webp", quality=84, method=6)
        low = cv2.resize(a, (256, 128), interpolation=cv2.INTER_AREA); light[n] = dict(sh=sh(np.minimum(low, 12)), sun=[round(float(v), 4) for v in S]); print(n, os.path.getsize(dst + n + ".webp") // 1024, "+", os.path.getsize(dst + n + "-b.webp") // 1024, "KB", "mean", a.mean((0, 1)).round(3), flush=True)
        np.save(src + n + "-done.npy", a.astype(np.float16))
    json.dump(light, open(path, "w"), separators=(",", ":"))
if __name__ == "__main__": main(sys.argv[1], sys.argv[2], sys.argv[3].split(","))

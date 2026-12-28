"""All skies in full size: python final.py day|sunset|sunrise|night|storm"""
import sys; from f4 import *; sys.path.insert(0, "/home/user/nextjs-boilerplate/hawai-mahal/studio"); from denoise import denoise
from PIL import Image
OUT = "/home/user/nextjs-boilerplate/hawai-mahal/public/sky/"; os.makedirs(OUT, exist_ok=True)
W = int(os.environ.get("W", 4096)); v = dict(w=W, h=round(W * 85 / 200), yaw0=-100, yaw1=100, el0=-40, el1=45, step=12)
def clean(n): r = raw(D + n + ".raw"); x = r.copy(); x[..., :3] = denoise(r[..., :3]); return x
def crisp(im, k=.35): return np.clip(im + (im - cv2.GaussianBlur(im, (0, 0), 1.4)) * k, 0, 1)
def out(name, im, q=80, k=.35):
    im = crisp(im, k); a = (im[..., :3] * 255 + np.random.default_rng(1).uniform(-.5, .5, im.shape) + .5).clip(0, 255).astype(np.uint8); Image.fromarray(a).save(OUT + name + ".webp", quality=q, method=6); s = cv2.resize(a, (1600, 680), interpolation=cv2.INTER_AREA); cv2.imwrite(D + "F-" + name + ".jpg", s[..., ::-1], [1, 90]); print(name, os.path.getsize(OUT + name + ".webp") // 1024, "KB", flush=True)
def day(): go("F1", "w3.bin", **v, sunaz=-98, sunel=36, ice=.012); out("day", grade(clean("F1"), 2.32, 1.42, 1.42, sky=2.1, low=(.84, .96, 1.16)))
def sunset(): go("F2", "w3.bin", **v, sunaz=56, sunel=2.6, haze=1.3, ice=.028); out("sunset", grade(clean("F2"), 4.0, 1.5, 1.24, sky=1.35, low=(1.0, .88, 1.13), high=(1.07, .94, .95), warm=(1.8, .90, .84)))
def sunrise(): go("F3", "w3.bin", **v, sunaz=-24, sunel=6, haze=1.0, ice=.016); out("sunrise", grade(clean("F3"), 3.3, 1.46, 1.2, sky=1.5, low=(1.04, .92, 1.08), high=(1.07, .955, .965), warm=(1.6, .96, .95)))
def night():
    go("F4", "w3.bin", **v, sunaz=-20, sunel=25, ice=.012); n = clean("F4"); l = (n[..., :3] * [.2126, .7152, .0722]).sum(-1, keepdims=True); m = np.concatenate([l * np.array([.60, .80, 1.34]) * .82 + n[..., :3] * .18, n[..., 3:4]], -1); out("night", grade(m, .02, 1.12, 1.42, sky=.75, low=(.76, .90, 1.28), high=(.90, .98, 1.10)), 82)
def storm_():
    go("F5", "s.bin", **v, sunaz=-52, sunel=34, haze=1.6, ice=0); go("F6", "s.bin", **v, sunaz=78, sunel=14, haze=1.6, ice=0); a, b = clean("F5"), clean("F6"); g = lambda x: (x[..., :3] * [.2126, .7152, .0722]).sum(-1, keepdims=True)
    x = np.concatenate([g(a) * np.array([.80, .97, 1.14]) * .62 + g(b) * np.array([1.16, .97, .84]) * .30, a[..., 3:4]], -1); out("storm", dark(x, .95, 1.25, 1.5, (.72, .95, 1.20), (.95, 1.0, 1.04), top=.45), k=.15)
def flash():
    f = {}
    for i, (yaw, dist, y) in enumerate(((-24, 7300, 3300), (24, 9800, 3100), (6, 17500, 2300))): a = np.radians(yaw); f[f"f{i}"] = (round(np.sin(a) * dist), y, round(-np.cos(a) * dist))
    go("F7", "s.bin", **{**v, "w": 2048, "h": 870, "step": 14}, mode="flash", **f); r = raw(D + "F7.raw")[..., :3]; r = denoise(r); print("flash", [np.percentile(r[..., k], [50, 90, 99, 99.9]).round(6) for k in range(3)])
    q = np.concatenate([np.clip(r[..., k] / np.percentile(r[..., k], 99.6), 0, 1) ** (1 / 2.2) for k in range(3)], 0); Image.fromarray((q * 255).astype(np.uint8)).resize((1024, 1305), Image.LANCZOS).save(OUT + "flash.webp", quality=78, method=6); cv2.imwrite(D + "F-flash.jpg", (q * 255).astype(np.uint8)); print("flash", os.path.getsize(OUT + "flash.webp") // 1024, "KB")
if __name__ == "__main__":
    if not os.path.exists(D + "w3.bin"):
        q = world(*W2); a = np.radians(-97); rng = np.random.default_rng(4); more = [cumulus(rng, np.sin(np.radians(y)) * d_, 500, -np.cos(np.radians(y)) * d_, 1300, 1000, 60, many=(8, 6)) for y, d_ in ((-97, 2700), (-104, 3600), (-90, 3300))]; print(save(np.concatenate([q, *more]), D + "w3.bin"))
    for n in sys.argv[1:]: dict(day=day, sunset=sunset, sunrise=sunrise, night=night, storm=storm_, flash=flash)[n]()

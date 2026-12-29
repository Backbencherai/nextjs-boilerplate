"""A part of the garden, very sharp, for the one moment when the eye looks at the whole pond.
    python studio/pack_view.py FROM name left,right,down,up OUT.webp"""
import sys, os, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack_garden import SETS, air, enc
src, name, view, out = sys.argv[1:5]; o = SETS[name]; eye = name.split("-")[0]; l, r, d, u = (np.radians(float(v)) for v in view.split(",")); a = np.load(src + name + ".npy").astype(np.float32) * 2 ** o["ev"]; far = np.load(src + eye + "-far.npy"); h, w = a.shape[:2]
g = (a @ np.array([.2126, .7152, .0722]))[..., None]; a = np.maximum(g + (a - g) * o["sat"], 0); a, _ = air(a, far, o, eye, u - (np.arange(h) + .5) / h * (u - d), l + (np.arange(w) + .5) / w * (r - l), w / 700)
a = np.maximum(a + (a - cv2.GaussianBlur(a, (0, 0), 1.1)) * .40, 0); Image.fromarray((enc(a) * 255 + np.random.default_rng(1).uniform(0, 1, a.shape)).clip(0, 255).astype(np.uint8)).save(out, quality=int(sys.argv[5]) if len(sys.argv) > 5 else 84, method=6); print(out, w, h, os.path.getsize(out) // 1024, "KB")

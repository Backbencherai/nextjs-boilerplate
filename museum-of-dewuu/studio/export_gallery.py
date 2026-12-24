"""usage: python export_gallery.py BAKE_DIR OUT_DIR [light sizes]"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from pack3d import binary, light
from shapes import *
import gallery as G

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
LAYER = {"marble": 0, "spandrel": 1, "silk": 2, "dado": 3, "vault": 4, "onyx": 5, "gold": 6, "brass": 6, "glass": 7}
d = np.load(f"{src}/module.npz")
names = [str(n) for n in d["names"]]
vm = np.zeros(len(d["P"]), int)
vm[d["F"].ravel()] = np.repeat([LAYER[names[i]] for i in d["mid"]], 3)
meshes = {"module": dict(P=d["P"], N=d["N"], U=d["U"], L=d["uv"], M=vm, G=d["G"], F=d["F"])}
g, b = G.hundi()
lamp = G.Mesh().join(g).join(b)
P, N, U, F, M = lamp.arrays()
vm = np.zeros(len(P), int); vm[F.ravel()] = np.repeat([LAYER[m] for m in M], 3)
meshes["hundi"] = dict(P=P, N=N, U=U, M=vm, F=F)
binary(f"{out}/gallery.bin", meshes)
info = {"B": G.B, "W": G.W, "T": G.T}
for k in ("moon", "lamps", "pict"):
    a, f = np.load(f"{src}/{k}.npy"), np.load(f"{src}/{k}_floor.npy")
    n = a.shape[0]
    side = n if k == "lamps" else n // 2
    info[k] = light(f"{out}/{k}.webp", a, (side, side))
    info[k + "Floor"] = light(f"{out}/{k}-floor.webp", f, None if k == "moon" else (f.shape[1] // 4, f.shape[0] // 4))
json.dump(info, open(f"{out}/gallery.json", "w"))

# the stone screen of the windows: white is stone, black is sky
hole = G.opening(1.16, 2.98, 4.02, floor=.44, foils=3, tip=.17)
lat, n = G.hearts(hole.buffer(.01))
x0, y0, x1, y1 = -1.3, .44, 1.3, 4.24
w, h = 512, round(512 * (y1 - y0) / (x1 - x0))
k = 4
im = Image.new("L", (w * k, h * k), 255); dr = ImageDraw.Draw(im)
at = lambda r: [((x - x0) / (x1 - x0) * w * k, (y1 - y) / (y1 - y0) * h * k) for x, y in r]
for p in polys(lat):
    for i in p.interiors: dr.polygon(at(i.coords), fill=0)
im.resize((w, h), Image.LANCZOS).save(f"{out}/jali.webp", quality=70, method=6)
print("window screen", w, h, os.path.getsize(f"{out}/jali.webp") // 1024, "KB", n, "holes")
print(info)

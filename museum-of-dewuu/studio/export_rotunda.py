"""usage: python export_rotunda.py BAKE_DIR OUT_DIR [tile size]"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from pack3d import binary, light
from shapes import *
import rotunda as R

src, out = sys.argv[1], sys.argv[2]
LAYER = {"marble": 0, "spandrel": 1, "silk": 2, "dado": 3, "vault": 4, "onyx": 5, "gold": 6, "brass": 6, "floor": 8}
d = np.load(f"{src}/side.npz")
names = [str(n) for n in d["names"]]
vm = np.zeros(len(d["P"]), int)
vm[d["F"].ravel()] = np.repeat([LAYER[names[i]] for i in d["mid"]], 3)
k = d["fill"]
meshes = {}
for name, keep in (("side", ~k), ("fill", k)):
    F = d["F"][keep]; use = np.unique(F); at = np.zeros(len(d["P"]), int); at[use] = np.arange(len(use))
    meshes[name] = dict(P=d["P"][use], N=d["N"][use], U=d["U"][use], L=d["uv"][use], M=vm[use], F=at[F])
P, N, U, F, M = R.panel().arrays()
meshes["panel"] = dict(P=P, N=N, U=U, F=F)
binary(f"{out}/rotunda.bin", meshes)
info = {"A": R.A, "H": round(float(R.H), 4), "top": R.TOP, "dome": R.DOME, "eye": R.EYE}
tiles = []
for g in ("panel", "candle", "sky"):
    a = np.load(f"{src}/{g}.npy").astype(np.float32)
    # behind the glowing stone it is far too bright, but nobody ever sees that
    top = .55 if g == "panel" else float(np.percentile(a.max(-1), 99.6)); info[g] = round(top, 4)
    tiles += [np.clip(t / top, 0, 1) for t in a]
n = int(sys.argv[3]) if len(sys.argv) > 3 else tiles[0].shape[0]
tiles = [cv2.resize(t, (n, n), interpolation=cv2.INTER_AREA) for t in tiles]
sheet = np.zeros((n * 2, n * 5, 3), np.float32)
for i, t in enumerate(tiles): sheet[(i // 5) * n:(i // 5 + 1) * n, (i % 5) * n:(i % 5 + 1) * n] = t
light(f"{out}/rotunda.webp", sheet, q=84, top=1.0)
info["tile"] = n
json.dump(info, open(f"{out}/rotunda.json", "w"))
print(info)

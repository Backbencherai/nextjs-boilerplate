"""Everything the browser needs of the palace: python pack.py   ->  public/art/palace.bin and light-*.webp
(the triangles are put in a good order and squeezed by squeeze.mjs)"""
import json, os, pickle, subprocess, sys, numpy as np, cv2
from PIL import Image
from light import HARD, SOFT, joined
from look import PAINT
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("HM_OUT", "/tmp/claude-0/s/583698761883/scratchpad/hm/out/"); ART = os.path.join(HERE, "..", "public", "art"); os.makedirs(ART, exist_ok=True)
KINDS = ["sky", "day", "set", "rise", "lamp"]; TOP = dict(sky=1.15, day=1.6, set=1.6, rise=1.6, lamp=3.2); MOVES = ["leafL", "leafR", "bell", "swing", "garland"]
SIDE = dict(sky=2048, day=2048, set=1536, rise=1536, lamp=1536); Q = dict(sky=74, day=72, set=70, rise=70, lamp=70)
code = lambda a, k: np.sqrt(np.clip(a / TOP[k], 0, 1))

def main():
    d = pickle.load(open(OUT + "parts.pkl", "rb")); plan = pickle.load(open(OUT + "plan.pkl", "rb")); mats = []; blobs = {}; head = dict(top=TOP, at=d["at"], info=d["info"], parts=["still", *MOVES])
    first = 0
    for what, names in (("hard", HARD), ("soft", SOFT)):
        P, N, U, F, V, ms, own = joined(d, names)
        # places are kept without the shift of the moving parts, so that they turn around their own hinge
        for k in names: P[own == k] -= np.array(d["at"].get(k, (0, 0, 0)), float)
        G = np.concatenate([d["parts"][k]["G"].astype(int) + 100000 * i for i, k in enumerate(names)]); _, g = np.unique(G, return_inverse=True); part = np.array([MOVES.index(k) + 1 if k in MOVES else 0 for k in own])
        for m in ms:
            if m not in mats: mats.append(m)
        V = np.array([mats.index(m) for m in ms])[V]
        if what == "hard": vm, F, uv = plan["vmap"], plan["F"], plan["uv"]; P, N, V, g, part = P[vm], N[vm], V[vm], g[vm], part[vm]
        n = len(P); pieces = int(g.max()) + 1; pp = np.zeros(pieces, int); pp[g] = part; head[what] = dict(count=n, tris=len(F), pieces=pieces, first=first); first += pieces
        lo, hi = P.min(0), P.max(0); head[what].update(lo=lo.round(5).tolist(), span=(hi - lo).round(5).tolist())
        rec = [("p", "<u2", 3), ("g", "<u2"), ("n", "i1", 3), ("m", "u1")] + ([("l", "<u2", 2)] if what == "hard" else [("l", "u1", 4), ("k", "u1", 4)]); a = np.zeros(n, np.dtype(rec))
        a["p"] = np.round((P - lo) / (hi - lo) * 65535); a["g"] = g; a["n"] = np.round(np.clip(N, -1, 1) * 127); a["m"] = V
        if what == "hard": a["l"] = np.round(uv * 65535)
        else:
            for i, k in enumerate(KINDS[:4]): a["l"][:, i] = np.round(code(np.load(OUT + f"soft-{k}.npy"), k) * 255) if os.path.exists(OUT + f"soft-{k}.npy") else 128
            if os.path.exists(OUT + "soft-lamp.npy"): a["k"][:, 0] = np.round(code(np.load(OUT + "soft-lamp.npy"), "lamp") * 255)
        a.tofile(OUT + what + ".vb"); F.astype(np.uint32).tofile(OUT + what + ".ib"); head[what]["stride"] = a.dtype.itemsize; pp.astype(np.uint8).tofile(OUT + what + ".pp"); print(what, n, "corners", len(F), "triangles", pieces, "pieces", a.dtype.itemsize, "bytes each")
    head["paint"] = {m: PAINT[m][0] for m in mats}; head["mats"] = mats; json.dump(head, open(OUT + "head.json", "w")); print(mats)
    r = subprocess.run(["node", os.path.join(HERE, "squeeze.mjs"), OUT, os.path.join(ART, "palace.bin")], capture_output=True, text=True, cwd=os.path.join(HERE, "..")); print(r.stdout, r.stderr[-1500:])
    for k in KINDS:
        f = OUT + f"hard-{k}.npy"
        if not os.path.exists(f): print("not baked yet:", k); continue
        a = np.load(f); s = SIDE[k]; a = cv2.resize(a, (s, s), interpolation=cv2.INTER_AREA) if a.shape[0] > s else a; b = np.clip(code(a, k) * 255 + np.random.default_rng(1).uniform(-.4, .4, a.shape) + .5, 0, 255).astype(np.uint8); Image.fromarray(b[::-1]).save(os.path.join(ART, f"light-{k}.webp"), quality=Q[k], method=6); print("light", k, a.shape, os.path.getsize(os.path.join(ART, f"light-{k}.webp")) // 1024, "KB", "brightest", round(float(np.percentile(a, 99.9)), 2))
if __name__ == "__main__": main()

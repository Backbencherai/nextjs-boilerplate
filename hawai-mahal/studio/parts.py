"""Collects everything that is built, drops double corners and useless triangles, keeps it in one file for baking and packing."""
import json, os, pickle, subprocess, sys, numpy as np
from shapes import *
import palace
from bake import weld

OUT = os.environ.get("HM_OUT", "/tmp/claude-0/s/583698761883/scratchpad/hm/out/"); os.makedirs(OUT, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__))

def flat(m):
    P, N, U, F, M = m.arrays(); return weld(P, N, U, F, M, m.parts())

def split(m, take):
    """the triangles whose material is in `take`, and the others"""
    out = []
    for want in (True, False):
        o = Mesh()
        for k in range(len(m.F)): pass
        P, N, U, F, M = m.arrays(); G = m.parts(); sel = np.array([(x in take) == want for x in M]); f = F[sel]; used, inv = np.unique(f.ravel(), return_inverse=True); o.P, o.N, o.U, o.F, o.M, o.G = [P[used]], [N[used]], [U[used]], [inv.reshape(-1, 3)], [x for x, s in zip(M, sel) if s], [G[used]]; o.count = len(used); o.pieces = m.pieces; out.append(o)
    return out

def collect():
    H, S, M, I = palace.build(); A, B = palace.island(); C, D = palace.swing(); grass, under = split(A, ("grass",)); stand, under = split(under, ("wall", "trim", "stone", "doorlight"))
    ground = Mesh().join(grass).join(stand); hard = dict(palace=H, ground=ground, leafL=M["leafL"][0], leafR=M["leafR"][0], bell=M["bell"][0], swing=C); soft = dict(flowers=S, green=B, rock=under, garland=D)
    raw = {}; todo = []
    for name, m in {**hard, **soft}.items():
        P, N, U, F, mid, names, G = flat(m); raw[name] = dict(P=P, N=N, U=U, F=F, mid=mid, names=names, G=G, hard=name in hard); P.astype(np.float32).tofile(OUT + name + ".P"); N.astype(np.float32).tofile(OUT + name + ".N"); F.astype(np.uint32).tofile(OUT + name + ".F"); todo.append(dict(name=name, **({"err": .0} if name in ("flowers", "green") else {"err": .014} if name == "rock" else {"err": .0045} if name == "palace" else {})))
    json.dump([t for t in todo if t.get("err") != 0.0], open(OUT + "in.json", "w")); print(subprocess.run(["node", os.path.join(HERE, "thin.mjs"), OUT + "in.json", OUT + "out.json", "0.0022"], capture_output=True, text=True, cwd=os.path.join(HERE, "..")))
    for t in todo:
        r = raw[t["name"]]; F = np.fromfile(OUT + t["name"] + ".T", np.uint32).reshape(-1, 3).astype(int) if t.get("err") != 0.0 else r["F"]
        # which material a triangle has is known by its corners: every corner belongs to one
        vm = np.zeros(len(r["P"]), int); vm[r["F"].ravel()] = np.repeat(r["mid"], 3); used, inv = np.unique(F.ravel(), return_inverse=True)
        r.update(P=r["P"][used], N=r["N"][used], U=r["U"][used], G=r["G"][used], V=vm[used], F=inv.reshape(-1, 3), mid=vm[F[:, 0]])
    pos = {k: list(v[1]) for k, v in M.items()}; pos["swing"] = pos["garland"] = [0, -3.35, 1.5]; data = dict(parts=raw, at=pos, info=I); pickle.dump(data, open(OUT + "parts.pkl", "wb")); return data

if __name__ == "__main__":
    d = collect(); print({k: (len(v["P"]), len(v["F"]), int(v["G"].max()) + 1) for k, v in d["parts"].items()}); print(d["at"], d["info"])

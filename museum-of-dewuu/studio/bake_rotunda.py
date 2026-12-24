"""usage: python bake_rotunda.py OUT_DIR SIZE SAMPLES [panel,candle,sky]
Light of the domed room. The light of one glowing stone is caught on all eight sides at once;
in the browser the same eight pictures, moved round, serve every other stone."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bake import *
import gallery as G, gallery_set as S, rotunda as R
from shapes import *

out, size, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
want = sys.argv[4].split(",") if len(sys.argv) > 4 else ["panel", "candle", "sky"]
os.makedirs(out, exist_ok=True)
S.LOOK["glow"] = ((.78, .72, .64), .3, 0, None)
S.LOOK["mirrors"] = ((.42, .38, .33), .4, 0, None)
mesh = f"{out}/side.npz"
if not os.path.exists(mesh):
    a, b = R.side(), R.fill()
    n = len(a.arrays()[3])
    m = Mesh().join(a).join(b)
    P, N, U, F, M = m.arrays()
    P2, N2, U2, F2, mid, names, G2 = weld(P, N, U, F, M, m.parts())
    vm, idx, uv = unwrap(P2, N2, F2, size)
    # triangles that belong to the filling (left out where we walk in)
    c = P2[vm][idx].mean(1)
    fillt = (np.abs(c[:, 0]) < R.DOOR["a"] + .001) & (c[:, 1] < R.SILL + .001) & (c[:, 2] < -.05) & (c[:, 2] > -.31) & (c[:, 1] > .0005)
    np.savez(mesh, P=P2[vm], N=N2[vm], U=U2[vm], F=idx, uv=uv, mid=mid, names=names, G=np.unique(G2[vm], return_inverse=True)[1], fill=fillt)
    print("side", len(vm), "vertices", len(idx), "triangles", int(fillt.sum()), "in the filling", n, flush=True)
d = np.load(mesh)
names = [str(n) for n in d["names"]]


def place(M4, P, N): return P @ M4[:3, :3].T + M4[:3, 3], N @ M4[:3, :3].T


for g in want:
    s = reset(samples, 7)
    wd = bpy.data.worlds.new("w"); s.world = wd
    wd.node_tree.nodes["Background"].inputs[1].default_value = 0
    mats = S.mats(names)
    ps, ns, us, fs, ms, ls = [], [], [], [], [], []
    if g == "panel":
        for j in range(8):
            p, n = place(R.at(j), d["P"], d["N"])
            ps.append(p); ns.append(n); us.append(d["U"]); fs.append(d["F"] + j * len(p)); ms.append(d["mid"])
            ls.append((d["uv"] + [j % 4, j // 4]) / [4, 2])
        o = mesh_object("room", np.concatenate(ps), np.concatenate(ns), np.concatenate(us), np.concatenate(fs), mats, np.concatenate(ms), np.concatenate(ls))
        dims = (size * 4, size * 2)
    else:
        p, n = place(R.at(0), d["P"], d["N"])
        o = mesh_object("room", p, n, d["U"], d["F"], mats, d["mid"], d["uv"])
        for j in range(1, 8):
            p, n = place(R.at(j), d["P"], d["N"])
            mesh_object(f"side{j}", p, n, d["U"], d["F"], mats, d["mid"])
        dims = (size, size)
    for j in range(8):
        w = Mesh().join(R.panel(), R.at(j))
        P, N, U, F, M = w.arrays()
        lit = g == "panel" and j == 0
        mesh_object(f"glow{j}", P, N, U, F, [material("lit", (.7, .65, .6), .3, emit=(1, .80, .58), power=6.0)] if lit else S.mats(["glow"]), np.zeros(len(F), int))
    if g == "candle":
        light("POINT", "candle", (0, 1.34, 0), (1.0, .60, .28), 60, size=.035)
    if g == "sky":
        light("AREA", "sky", (0, R.TOP + R.DOME + .3, 0), (.42, .60, 1.0), 260, size=1.5, size_y=1.5, to=(0, 0, 0.001))
    a = bake(o, dims, samples, margin=4)
    if g == "panel":
        tiles = [a[(j // 4) * size:(j // 4 + 1) * size, (j % 4) * size:(j % 4 + 1) * size] for j in range(8)]
    else: tiles = [a]
    cov = coverage(d["uv"], d["F"], (size, size))
    a = np.stack([finish(t, cov) for t in tiles])
    np.save(f"{out}/{g}.npy", a.astype(np.float16))
    print(g, a.shape, "max", a.max(), "median", [round(float(np.median(t)), 4) for t in a], flush=True)

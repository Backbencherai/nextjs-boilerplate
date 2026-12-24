"""usage: python bake_gallery.py OUT_DIR SIZE FLOOR_W SAMPLES [groups]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bake import *
import gallery as G, gallery_set as S

out, size, fw, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
groups = {"moon": ["moon"], "lamps": ["lamps", "cove"], "pict": ["pict"]}
want = sys.argv[5].split(",") if len(sys.argv) > 5 else list(groups)
os.makedirs(out, exist_ok=True)

# the plan of the module is made once and kept: light and shape must always fit together
mesh = f"{out}/module.npz"
if not os.path.exists(mesh):
    m = G.module()
    P, N, U, F, M = m.arrays()
    keep = np.array([q != "jali" for q in M])
    P2, N2, U2, F2, mid, names, G2 = weld(P, N, U, F[keep], [q for q in M if q != "jali"], m.parts())
    vm, idx, uv = unwrap(P2, N2, F2, size)
    # xatlas keeps the order of the triangles
    np.savez(mesh, P=P2[vm], N=N2[vm], U=U2[vm], F=idx, uv=uv, mid=mid, names=names, G=np.unique(G2[vm], return_inverse=True)[1])
    print("module", len(vm), "vertices", len(idx), "triangles")
d = np.load(mesh)
fh = round(fw * (2 * G.B) / (2 * G.W) / 32) * 32
for g in want:
    s = reset(samples, 5)
    names = [str(n) for n in d["names"]]
    o = mesh_object("module", d["P"], d["N"], d["U"], d["F"], S.mats(names), d["mid"], d["uv"])
    j = G.window_wall()
    P, N, U, F, M = j.arrays()
    k = np.array([q == "jali" for q in M])
    J = Mesh = G.Mesh()
    J.add(P, N, U, F[k], "jali")
    S.build(2, target=o)
    for side, z in ((-90, -G.B / 2), (90, -1.5 * G.B)):
        w = G.Mesh().join(J, G.move(G.W if side < 0 else -G.W, 0, z) @ G.turn(side))
        jo = S.put("jali", w)
        for r in (-2, -1, 1, 2): copy(jo, z=-r * 2 * G.B)
    S.lamps(groups[g], 2)
    wd = bpy.data.worlds.new("w"); s.world = wd
    wd.node_tree.nodes["Background"].inputs[1].default_value = 0
    a = bake(o, (size, size), samples)
    a = finish(a, coverage(d["uv"], d["F"], (size, size)))
    np.save(f"{out}/{g}.npy", a.astype(np.float16))
    fl = next(x for x in bpy.context.scene.objects if x.name == "floor")
    fl.data.uv_layers.new(name="light")
    me = fl.data
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi)
    uv = np.stack([(co[vi, 0] + G.W) / (2 * G.W), co[vi, 1] / (2 * G.B)], 1).astype(np.float32)
    me.uv_layers["light"].data.foreach_set("uv", uv.ravel())
    a = finish(bake(fl, (fw, fh), samples * 2))
    np.save(f"{out}/{g}_floor.npy", a.astype(np.float16))
    print(g, "max", a.max(), "median", np.median(a), flush=True)

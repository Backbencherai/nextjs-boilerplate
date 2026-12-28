"""Bakes the light. `plan`: a flat plan of every hard surface. `hard NAME` / `soft NAME`: one kind of light on everything.
    sky   light from all around (bright clouds below, the bunch of balloons above)
    day   sun high at the front left      set   sun low at the right      rise   sun low behind, a little left (also the moon)
    lamp  all lamps of the palace at night"""
import os, pickle, sys, time, numpy as np, bpy
from stage import *
from shapes import *
from bake import unwrap, bake, coverage, finish
from look import PAINT, lin
OUT = os.environ.get("HM_OUT", "/tmp/claude-0/s/583698761883/scratchpad/hm/out/"); SIZE = int(os.environ.get("HM_SIZE", "2048")); HARD = ["palace", "ground", "leafL", "leafR", "bell", "swing"]; SOFT = ["flowers", "green", "rock", "garland"]

def sunward(az, el): a, e = np.radians(az), np.radians(el); return np.array([np.sin(a) * np.cos(e), np.sin(e), -np.cos(a) * np.cos(e)])
SUNS = dict(day=sunward(-134, 44), set=sunward(58, 9), rise=sunward(-26, 13))

def joined(d, names):
    P, N, U, F, V, own = [], [], [], [], [], []; n = 0; mats = []
    for k in names:
        p = d["parts"][k]; at = np.array(d["at"].get(k, (0, 0, 0)), float); P.append(p["P"] + at); N.append(p["N"]); U.append(p["U"]); F.append(p["F"] + n); own += [k] * len(p["P"]); n += len(p["P"]); ix = []
        for m in p["names"]:
            if m not in mats: mats.append(m)
            ix.append(mats.index(m))
        V.append(np.array(ix)[p["V"]])
    return np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate(F), np.concatenate(V), mats, np.array(own)

if __name__ == "__main__":
    what = sys.argv[1]; d = pickle.load(open(OUT + "parts.pkl", "rb"))
    if what == "plan":
        P, N, U, F, V, mats, own = joined(d, HARD); t = time.time()
        # the side she sees from close by gets more dots than the back: every piece is made bigger or smaller for the plan only
        G = np.concatenate([d["parts"][k]["G"] + 10000 * i for i, k in enumerate(HARD)]); _, g = np.unique(G, return_inverse=True); n = np.bincount(g); c = np.stack([np.bincount(g, P[:, i]) / n for i in range(3)], 1)
        k = np.where(c[:, 2] > 1.15, 1.30, np.where(c[:, 2] < -1.0, .50, np.where(abs(c[:, 0]) > 2.2, .66, .95))) * np.where(c[:, 1] > 6.1, .80, 1.0); room = np.char.add(own[np.r_[0, np.cumsum(np.bincount(g))[:-1]].clip(0, len(own) - 1)], ""); k = np.where(c[:, 1] < .06, .62, k); inside = np.isin(V, [i for i, m in enumerate(mats) if m in ("inside", "carpet", "cloth", "cushion", "cushion2", "wood")]); k = np.where((np.bincount(g, inside) / n > .5) & (abs(c[:, 0]) < 1.2), 1.15, k); q = c[g] + (P - c[g]) * k[g][:, None]
        vmap, idx, uv = unwrap(q, N, F, SIZE, pad=2); print("plan", round(time.time() - t), "s", len(P), "->", len(vmap), "corners", uv.min(0), uv.max(0)); pickle.dump(dict(vmap=vmap, F=idx.reshape(-1, 3), uv=uv), open(OUT + "plan.pkl", "wb")); sys.exit()
    if what == "seen":
        # triangles no light ever reaches (the inside of walls, undersides that touch something) are thrown away
        import json; a = np.load(OUT + "hard-sky.npy"); q = pickle.load(open(OUT + "plan.pkl", "rb")); vm, F2, uv = q["vmap"], q["F"], q["uv"]; S = a.shape[0]; t = uv[F2]; best = np.zeros(len(F2)); rng = np.random.default_rng(2)
        for w in np.concatenate([np.eye(3) * .8 + .2 / 3, [[1 / 3] * 3], rng.dirichlet((1, 1, 1), 40)]): c = (t * w[None, :, None]).sum(1) * S; best = np.maximum(best, a[c[:, 1].astype(int).clip(0, S - 1), c[:, 0].astype(int).clip(0, S - 1)])
        keep = best > .004; n = 0; tot = 0
        for k in HARD:
            p = d["parts"][k]; m = len(p["F"]); kk = keep[n:n + m]; n += m; tot += kk.sum(); F = p["F"][kk]; used, inv = np.unique(F.ravel(), return_inverse=True); p.update(P=p["P"][used], N=p["N"][used], U=p["U"][used], G=p["G"][used], V=p["V"][used], F=inv.reshape(-1, 3), mid=p["mid"][kk])
        print("seen", tot, "of", len(F2)); pickle.dump(d, open(OUT + "parts.pkl", "wb")); sys.exit()
    kind, samples = sys.argv[2], int(sys.argv[3]); s = reset(samples, 5); s.cycles.sample_clamp_indirect = 4; s.cycles.adaptive_threshold = .02
    P, N, U, F, V, mats, own = joined(d, HARD); plan = pickle.load(open(OUT + "plan.pkl", "rb")); vm, F2, uv = plan["vmap"], plan["F"], plan["uv"]
    glow = kind == "lamp"
    def paint(names): return [bpy.data.materials.get(n) or material(n, lin(PAINT[n][0]), max(PAINT[n][1], .5), 0, **(dict(emit=(1, .72, .38), power=9.0) if glow and n == "lamp" else dict(emit=(1, .70, .36), power=1.6) if glow and n.startswith("g_") else {})) for n in names]
    hard = mesh_object("hard", P[vm], N[vm], U[vm], F2, paint(mats), V[vm][F2[:, 0]], uv2=uv)
    p, n, u, f, v, ms, own2 = joined(d, SOFT); soft = mesh_object("soft", p, n, u, f, paint(ms), v[f[:, 0]])
    # the bunch above takes away some of the sky, and gives a little pink back
    ring = d["info"]["ring"]; b = ball(1, "b", 24, 14).arrays(); bunch = mesh_object("bunch", b[0] * [4.6, 5.2, 4.6] + [0, ring + 2.4 + 6.3, 0], b[1], b[2], b[3], [material("bunch", (.75, .30, .28), .9)], [0] * len(b[3]))
    W = bpy.data.worlds.new("w"); s.world = W; W.use_nodes = True; nt = W.node_tree; bg = nt.nodes["Background"]
    if kind == "sky":
        g, m, r = nt.nodes.new("ShaderNodeNewGeometry") if False else nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeMapRange"); nt.links.new(g.outputs["Generated"], m.inputs[0]); nt.links.new(m.outputs["Z"], r.inputs[0]); r.inputs[1].default_value = -.35; r.inputs[2].default_value = .25; r.inputs[3].default_value = .72; r.inputs[4].default_value = 1.0; nt.links.new(r.outputs[0], bg.inputs[1]); bg.inputs[0].default_value = (1, 1, 1, 1)
    else: bg.inputs[1].default_value = 0
    if kind in SUNS: light("SUN", "sun", SUNS[kind] * 60, (1, 1, 1), np.pi, .018, to=(0, 0, 0))
    if kind == "lamp":
        I = d["info"]; warm = (1, .66, .34)
        for x in (-1, 1): light("POINT", "l", (x * .84, I["G0"] + 1.72, I["front"] - .02), warm, 26, .05)
        light("POINT", "room", (-.86, I["F0"] + .62, I["ff"] - .60), warm, 34, .08); light("AREA", "room2", (0, I["F0"] + 2.2, I["ff"] - 1.0), warm, 55, 1.1, to=(0, I["F0"], I["ff"] - 1.0), size_y=.9); light("AREA", "hall", (0, I["G0"] + 2.5, 1.0), (1, .74, .44), 60, 1.0, to=(0, I["G0"], .9), size_y=.7)
        for x, z in ((-2.35, 2.9), (2.0, 2.9), (-1.35, 2.75), (1.35, 2.75)): light("SPOT", "up", (x, .55, z - .35), warm, 150, .06, to=(x, 5.2, z - 1.35), spot_size=1.25, spot_blend=.8)
        for x in (-3.0, 3.0):
            for z in (-1.0, 1.0): light("SPOT", "up", (x, .6, z), warm, 90, .06, to=(x * .72, 5, z), spot_size=1.2, spot_blend=.8)
        light("POINT", "top", (0, I["P0"] + 1.9, 0), warm, 95, .16)
        for x in (-2.12, 2.12):
            for z in (-1.32, 1.32): light("POINT", "small", (x, I["P0"] + 1.32, z), warm, 9, .05)
        for i in range(9): light("POINT", "string", (-2.0 + .5 * i, I["P0"] + .92, 1.95), warm, 3.2, .04)
        light("SPOT", "below", (0, -4.9, 3.9), warm, 120, .10, to=(0, -1.6, 0), spot_size=1.9, spot_blend=.9); light("POINT", "swing", (0, -5.2, 2.2), warm, 16, .10)
    t = time.time()
    if what == "hard":
        a = bake(hard, (SIZE, SIZE), samples, margin=0); mask = coverage(uv, F2, (SIZE, SIZE)); raw_ = a.mean(-1, keepdims=True).repeat(3, -1); np.save(OUT + f"hard-{kind}.npy", finish(raw_, mask)[..., 0].astype(np.float32))
    else:
        me = soft.data; c = me.color_attributes.new("bake", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = c; s.render.bake.target = "VERTEX_COLORS"; [x.select_set(False) for x in s.objects]; soft.select_set(True); bpy.context.view_layer.objects.active = soft; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True; s.render.bake.use_pass_color = False; bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS"); q = np.empty(len(p) * 4, np.float32); c.data.foreach_get("color", q); np.save(OUT + f"soft-{kind}.npy", q.reshape(-1, 4)[:, :3].mean(-1))
    print("light", what, kind, round(time.time() - t), "s", flush=True)

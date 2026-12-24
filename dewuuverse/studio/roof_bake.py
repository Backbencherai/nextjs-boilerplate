"""Catches the light of the roof twice: once from all lamps, once from the white cloth alone.
python roof_bake.py plan | light A|B big|small samples | pack"""
import sys, os, time
from roof_set import *
from bake import unwrap, bake, coverage, finish
import pack3d as PK
OUT = f"{HERE}/out/roof"; PUB = os.path.join(HERE, "../public"); SIZE = 2048


def split():
    g = RF.build(); P, N, U, C, M_, K, F = g.arrays(); small = K[F[:, 0]]; r = {}
    for n, k in (("big", ~small), ("small", small)):
        f = F[k]; key = np.round(np.c_[P * 4000, N * 100, U * 2000, C * 400, M_]).astype(np.int64); use = np.unique(f); _, first, inv = np.unique(key[use], axis=0, return_index=True, return_inverse=True); at = np.zeros(len(P), int); at[use] = inv.reshape(-1); v = use[first]; f = at[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; r[n] = (P[v], N[v], U[v], C[v], M_[v], f)
    return g, r


def plan():
    os.makedirs(OUT, exist_ok=True); g, r = split(); P, N, U, C, M_, F = r["big"]; vm, F2, uv = unwrap(P, N, F, SIZE, 3); np.savez(f"{OUT}/big.npz", P=P[vm], N=N[vm], U=U[vm], C=C[vm], M=M_[vm], F=F2, L=uv); P, N, U, C, M_, F = r["small"]; np.savez(f"{OUT}/small.npz", P=P, N=N, U=U, C=C, M=M_, F=F); print("big", len(F2), "small", len(F), "corners", len(vm), len(P))


def scene(which):
    """everything as an object, and one kind of light"""
    s = reset(16, 5); g = RF.build(); o = {}
    for n in ("big", "small"): z = np.load(f"{OUT}/{n}.npz"); k = len(z["P"]); o[n] = put_geo(n, None, None, z["L"] if n == "big" else None, (z["P"], z["N"], z["U"], z["C"], z["M"], np.zeros(k, bool), z["F"]))
    if which == "A": lights(g); night(); cloth(None, 0)
    else: cloth(None, 1.0); w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0
    return o


def light_(which, part, spp):
    o = scene(which)[part]
    if part == "big": a = bake(o, (SIZE, SIZE), spp, 4); np.save(f"{OUT}/big-{which}.npy", a.astype(np.float16)); return
    me = o.data; v = me.color_attributes.new("got", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = v; s = bpy.context.scene; s.render.bake.target = "VERTEX_COLORS"; s.cycles.samples = spp; s.cycles.use_denoising = False; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True; s.render.bake.use_pass_color = False
    for x in s.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; t = time.time(); bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}); a = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes["got"].data.foreach_get("color", a); a = a.reshape(-1, 4)[:, :3]; print("small", which, "mean", a.mean(0).round(3), "max", a.max(0).round(2), round(time.time() - t, 1), "s"); np.save(f"{OUT}/small-{which}.npy", a)


def pack():
    import json; os.makedirs(f"{PUB}/roof", exist_ok=True); b = np.load(f"{OUT}/big.npz"); z = np.load(f"{OUT}/small.npz"); mask = coverage(b["L"], b["F"], (SIZE, SIZE)); top = {}; q = lambda a, t: np.round(np.sqrt(np.clip(a / t, 0, 1)) * 255).astype(np.uint8)
    for k, size, qual in (("A", 2048, 82), ("B", 1024, 80)):
        a = finish(np.load(f"{OUT}/big-{k}.npy").astype(np.float32), mask); top[k] = PK.light(f"{PUB}/roof/light-{k.lower()}.webp", a, (size, size), qual)
    s = {k: np.load(f"{OUT}/small-{k}.npy") for k in "AB"}; tops = {k: round(float(np.percentile(s[k].max(-1), 99.7)), 4) for k in "AB"}
    tint = lambda C: np.c_[np.round(np.sqrt(np.clip(C / 2, 0, 1)) * 255), np.zeros(len(C))].astype(np.uint8); four = lambda a: np.c_[a, np.zeros(len(a), np.uint8)]
    P, N, U, C, M_, _, F = RF.reel().arrays()      # the reels turn, so they are a shape of their own
    PK.binary(f"{PUB}/roof/roof.bin", {"reel": dict(P=P, N=N, U=U, M=M_, C=tint(C), F=F), "big": dict(P=b["P"], N=b["N"], U=b["U"], L=b["L"], M=b["M"], C=tint(b["C"]), F=b["F"]), "small": dict(P=z["P"], N=z["N"], U=z["U"], M=z["M"], C=tint(z["C"]), A=four(q(s["A"], tops["A"])), B=four(q(s["B"], tops["B"])), F=z["F"])})
    g = RF.build(); r3 = lambda a: [round(float(x), 3) for x in a]
    json.dump(dict(top=[top["A"], top["B"]], tops=[tops["A"], tops["B"]], screen=dict(at=r3(RF.SCREEN["at"]), w=RF.SCREEN["w"], h=RF.SCREEN["h"]), bulbs=[r3(b_["at"]) for b_ in g.bulbs if b_["id"] == "string"], door=r3(next(b_["at"] for b_ in g.bulbs if b_["id"] == "door")), flames=[r3(f) for f in g.flames], kandils=[dict(at=r3(k_["at"]), c=k_["c"], s=k_["s"]) for k_ in g.kandils], wires=[[r3(p) for p in w["p"]] for w in g.wires], spots={k_: r3(v) for k_, v in g.spots.items()}), open(f"{PUB}/roof/roof.json", "w"), separators=(",", ":")); print("roof.json", os.path.getsize(f"{PUB}/roof/roof.json") // 1024, "KB")
    for f in sorted(os.listdir(f"{HERE}/art")):
        if f.startswith("m-") and f.endswith(".png"): im = Image.open(f"{HERE}/art/{f}").convert("RGB"); im.save(f"{PUB}/roof/{f[:-4]}.webp", quality=78, method=6)
    print("materials", sum(os.path.getsize(f"{PUB}/roof/{f}") for f in os.listdir(f"{PUB}/roof") if f.startswith("m-")) // 1024, "KB")


if __name__ == "__main__":
    a = sys.argv; {"plan": plan, "light": lambda: light_(a[2], a[3], int(a[4])), "pack": pack}[a[1]]()

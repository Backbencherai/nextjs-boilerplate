"""How much light reaches every corner of a machine: once with everything in place, once for every part alone.
python shade.py heart [samples]   ->  public/art/<name>.shade (two bytes per corner)"""
import os, sys, time
import numpy as np
import bpy
import stage as T
from models import load, rest, put, mesh_object, paints

name = sys.argv[1]; spp = int(sys.argv[2]) if len(sys.argv) > 2 else 48; far = float(sys.argv[3]) if len(sys.argv) > 3 else .5
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "public", "art", f"{name}.shade")


def ao(P, N, F, dist):
    """light from an even sky, at every corner"""
    s = T.reset(spp, 1); w = bpy.data.worlds.new("w"); s.world = w; w.light_settings.distance = dist
    o = mesh_object("m", P, N, np.zeros((len(P), 2)), F, [T.material("m", (.8, .8, .8))], np.zeros(len(F), int)); me = o.data
    c = me.color_attributes.new("got", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = c
    s.render.bake.target = "VERTEX_COLORS"; s.cycles.samples = spp; s.cycles.use_denoising = False
    o.select_set(True); bpy.context.view_layer.objects.active = o; t = time.time(); bpy.ops.object.bake(type="AO")
    a = np.empty(len(P) * 4, np.float32); me.color_attributes["got"].data.foreach_get("color", a); print("light", len(P), "corners in", round(time.time() - t, 1), "s", flush=True)
    return a.reshape(-1, 4)[:, 0]


parts, P, N, U, K, G, F = load(name); M = rest(parts); A, B = put(P, N, G, M); tag = np.array([p["tag"] for p in parts])
OUTSIDE = ["petal", "crown", "bail", "tip", "link"]; LOOSE = ["pearl", "stone", "bolt", "cog", "coil"]


def some(which):
    """light for these parts when only they are there"""
    ok = np.isin(tag, which)[G]; re = np.cumsum(ok) - 1; f = F[ok[F[:, 0]]]; r = np.ones(len(P)); r[ok] = ao(A[ok], B[ok], re[f], far); return r, ok


if name == "heart":
    # the shell is dark where it touches; the clockwork is seen without the shell; loose things are always loose
    shell, a_ = some(OUTSIDE); inner, b_ = some([t for t in set(tag) if t not in OUTSIDE + LOOSE]); closed = np.where(a_, shell, inner)
else: closed = ao(A, B, F, far); a_ = b_ = np.ones(len(P), bool)
# far away from each other: every part only sees itself
n = len(parts); side = int(np.ceil(np.sqrt(n))); off = np.stack([(np.arange(n) % side) * 6., np.zeros(n), (np.arange(n) // side) * 6.], 1)
alone = ao(A + off[G], B, F, far)
# single corners get a little noise: smooth it along the surface
def soften(a, times=2):
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); ok = (B[E[:, 0]] * B[E[:, 1]]).sum(1) > .8; E = E[ok]
    for _ in range(times): s = np.bincount(E[:, 0], a[E[:, 1]], len(a)); c = np.bincount(E[:, 0], minlength=len(a)); a = np.where(c > 0, .5 * a + .5 * s / np.maximum(c, 1), a)
    return a
if name == "heart": closed = np.where((a_ | b_) & ~((tag == "petal")[G] & (K == 10)), closed, alone)      # nobody sees the inside of a closed petal
c, a = (np.clip(soften(x), 0, 1) for x in (closed, alone)); print("closed", c.mean().round(3), "alone", a.mean().round(3), "bad", int((~np.isfinite(closed)).sum()))
os.makedirs(os.path.dirname(OUT), exist_ok=True); np.stack([np.round(np.nan_to_num(c) * 255), np.round(np.nan_to_num(a) * 255)], 1).astype(np.uint8).tofile(OUT); print(OUT, os.path.getsize(OUT) // 1024, "KB")

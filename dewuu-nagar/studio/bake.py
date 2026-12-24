"""Catches the light on every surface of a room, so a phone only has to show it."""
import os, time
import numpy as np
import bpy, xatlas
from scipy import ndimage
from stage import *
from denoise import denoise


def weld(P, N, U, F, M, G=None):
    """drop vertices that are exactly the same"""
    names = sorted(set(M))
    mid = np.array([names.index(m) for m in M])
    vm = np.zeros(len(P), int); vm[F.ravel()] = np.repeat(mid, 3)
    G = np.zeros(len(P), int) if G is None else G
    key = np.round(np.c_[P * 5000, N * 120, U * 2000, vm, G]).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    F = inv.reshape(-1)[F]
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    a = np.cross(P[first][F[:, 1]] - P[first][F[:, 0]], P[first][F[:, 2]] - P[first][F[:, 0]])
    ok &= np.linalg.norm(a, axis=1) > 1e-9
    return P[first], N[first], U[first], F[ok], mid[ok], names, G[first]


def unwrap(P, N, F, size, pad=3, density=None):
    """a flat plan of all surfaces (for the light). returns the new vertex order and the plan"""
    at = xatlas.Atlas()
    at.add_mesh(P.astype(np.float32), F.astype(np.uint32), N.astype(np.float32))
    co, po = xatlas.ChartOptions(), xatlas.PackOptions()
    co.max_iterations = 2
    co.normal_deviation_weight = 2.0
    co.max_cost = 4.0
    po.padding = pad
    po.resolution = size
    po.bilinear = True
    po.rotate_charts = True
    if density: po.texels_per_unit = density
    at.generate(co, po)
    vmap, idx, uv = at[0]
    print("plan", at.width, at.height, "pages", at.atlas_count, "charts", at.chart_count, "filled", round(float(at.get_utilization(0)), 2), "texels per metre", round(at.texels_per_unit, 1), flush=True)
    return vmap, idx.astype(int), uv


def bake(o, size, samples, margin=6):
    """light falling on object o, without its own colour, as height x width x 3 (first row = v 0)"""
    w, h = size
    img = bpy.data.images.new("bake", w, h, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    for m in o.data.materials:
        n = m.node_tree.nodes
        t = n.get("bake") or n.new("ShaderNodeTexImage")
        t.name = "bake"; t.image = img
        n.active = t
    for x in bpy.context.scene.objects: x.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    o.data.uv_layers.active = o.data.uv_layers["light"]
    s = bpy.context.scene
    s.cycles.samples = samples
    s.cycles.use_denoising = False
    s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True
    s.render.bake.use_pass_color = False
    t0 = time.time()
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=margin, margin_type="EXTEND", use_clear=True)
    a = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[..., :3].copy()
    for m in o.data.materials: m.node_tree.nodes["bake"].image = None
    bpy.data.images.remove(img)
    print("baked", o.name, size, samples, "samples in", round(time.time() - t0, 1), "s", flush=True)
    return a


def coverage(uv, F, size):
    """which texels belong to a surface"""
    import cv2
    w, h = size
    m = np.zeros((h, w), np.uint8)
    t = np.round(uv[F] * [w, h] * 16 - 8).astype(np.int32)
    for q in t: cv2.fillConvexPoly(m, q, 255, lineType=cv2.LINE_8, shift=4)
    return m > 0


def finish(a, mask=None):
    """fill the gaps between the pieces, take the grain out, fill again"""
    def fill(x):
        if mask is None: return x
        i = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True)
        return x[i[0], i[1]]
    return np.maximum(fill(denoise(fill(a))), 0)

"""Small things made in Blender: materials, boxes, turned wood, paper, ribbons. x to the right, z up, y away from the eye."""
import math, os, time
import numpy as np, bpy
C = bpy.context
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))
def mat(col, rough=.5, metal=0.0, coat=0.0, sss=0.0, glass=0.0, bump=0.0, scale=60.0, emit=None, image=None, thin=0.0):
    m = bpy.data.materials.new("m"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; I = b.inputs; I["Base Color"].default_value = (*(lin(col) if isinstance(col, str) else col), 1); I["Roughness"].default_value = rough; I["Metallic"].default_value = metal; I["Coat Weight"].default_value = coat; I["Coat Roughness"].default_value = .06
    if sss: I["Subsurface Weight"].default_value = sss; I["Subsurface Radius"].default_value = (.10, .03, .02)
    if glass: I["Transmission Weight"].default_value = glass; I["IOR"].default_value = 1.333
    if thin:   # light comes through it: a leaf
        a = t.nodes.new("ShaderNodeBsdfTranslucent"); a.inputs[0].default_value = (*(np.array(lin(col)) * [1.5, 1.35, .6]).clip(0, 1), 1); x = t.nodes.new("ShaderNodeMixShader"); x.inputs[0].default_value = thin; o = t.nodes["Material Output"]; t.links.new(b.outputs[0], x.inputs[1]); t.links.new(a.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0])
    if bump: n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 5; p = t.nodes.new("ShaderNodeBump"); p.inputs["Strength"].default_value = bump; p.inputs["Distance"].default_value = .02; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["Object"], n.inputs["Vector"]); t.links.new(n.outputs[0], p.inputs["Height"]); t.links.new(p.outputs[0], I["Normal"])
    if image is not None:
        h, w = image.shape[:2]; im = bpy.data.images.new("pic", w, h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([image, np.ones((h, w, 1))], -1)[::-1].astype(np.float32).ravel()); im.update(); i = t.nodes.new("ShaderNodeTexImage"); i.image = im; i.extension = "EXTEND"; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["UV"], i.inputs[0]); t.links.new(i.outputs[0], I["Emission Color" if emit else "Base Color"]); I["Emission Strength"].default_value = emit or 0
    elif emit: I["Emission Color"].default_value = I["Base Color"].default_value; I["Emission Strength"].default_value = emit
    return m
def own(o, m, at=(0, 0, 0), turn=(0, 0, 0), up=None):
    o.location = at; o.rotation_euler = turn; o.data.materials.clear(); o.data.materials.append(m)
    if hasattr(o.data, "polygons"):
        for p in o.data.polygons: p.use_smooth = True
    if up: o.parent = up
    return o
def box(w, d, h, m, bevel=.02, **k):
    bpy.ops.mesh.primitive_cube_add(size=1); o = C.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True); b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 5; b.limit_method = "ANGLE"; n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = True; return own(o, m, **k)
def rod(r, h, m, bevel=.01, **k): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=96); o = C.object; b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 4; b.limit_method = "ANGLE"; n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = True; return own(o, m, **k)
def ball(r, m, **k): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24); return own(C.object, m, **k)
def cut(points, depth, m, bevel=.01, **k):
    """a flat shape with this outline, as thick as depth, its edges rounded"""
    c = bpy.data.curves.new("c", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = max(0, depth / 2 - bevel); c.bevel_depth = bevel; c.bevel_resolution = 4; s = c.splines.new("POLY"); s.points.add(len(points) - 1); s.points.foreach_set("co", np.c_[points, np.zeros(len(points)), np.ones(len(points))].astype(np.float32).ravel()); s.use_cyclic_u = True; o = bpy.data.objects.new("c", c); C.scene.collection.objects.link(o); return own(o, m, **k)
def line(points, r, m, **k):
    c = bpy.data.curves.new("l", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; s = c.splines.new("NURBS"); s.points.add(len(points) - 1); s.points.foreach_set("co", np.c_[points, np.ones(len(points))].astype(np.float32).ravel()); s.use_endpoint_u = True; s.order_u = 4; o = bpy.data.objects.new("l", c); C.scene.collection.objects.link(o); return own(o, m, **k)
def sheet(w, h, m, bend=0.0, n=24, **k):
    """paper: stands in x and z, looks towards the eye (-y)"""
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); P = np.stack([(u - .5) * w, bend * ((u - .5) ** 2 * 4 + .6 * (v - .5) ** 2), (v - .5) * h], -1).reshape(-1, 3); i = (np.arange(n - 1)[:, None] * n + np.arange(n - 1)[None]).ravel(); me = bpy.data.meshes.new("s"); me.from_pydata(P.tolist(), [], np.stack([i, i + 1, i + n + 1, i + n], 1).tolist()); l = me.uv_layers.new(name="map"); q = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", q); l.data.foreach_set("uv", np.stack([u.ravel()[q], v.ravel()[q]], 1).astype(np.float32).ravel()); o = bpy.data.objects.new("s", me); C.scene.collection.objects.link(o); return own(o, m, **k)
def empty(at=(0, 0, 0), turn=(0, 0, 0)): o = bpy.data.objects.new("e", None); o.location = at; o.rotation_euler = turn; C.scene.collection.objects.link(o); return o
def heart(k=1.0, n=120, round_=2.2):
    """its two corners a little rounded"""
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); p = np.stack([16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t) + 2], 1) / 16 * k; d = np.minimum(np.arange(n), n - np.arange(n)); g = np.exp(-(d / (round_ * n / 120)) ** 2 / 2); g /= g.sum(); return np.stack([np.real(np.fft.ifft(np.fft.fft(p[:, i]) * np.fft.fft(g))) for i in (0, 1)], 1)
def rounded(w, h, r, n=12): a = np.linspace(0, np.pi / 2, n); return np.concatenate([np.stack([x * (w / 2 - r) + r * np.cos(a + q), y * (h / 2 - r) + r * np.sin(a + q)], 1) for x, y, q in ((1, 1, 0), (-1, 1, np.pi / 2), (-1, -1, np.pi), (1, -1, 1.5 * np.pi))])

def smooth(P, k=8, closed=False):
    """a soft curve through these points"""
    P = [np.asarray(p, float) for p in P]; m = len(P); out = []
    for i in range(m if closed else m - 1):
        p0, p1, p2, p3 = (P[(i - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]) if closed else (P[max(0, i - 1)], P[i], P[i + 1], P[min(m - 1, i + 2)])
        for j in range(k): t = j / k; out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed: out.append(P[-1])
    return np.array(out)
def grid(P, m, closed_u=False, thick=0.0, uv=True, sharp=0, **k):
    """a surface: P has the points in rows (v) and columns (u)"""
    nv, nu, _ = P.shape; q = nu if closed_u else nu - 1; i, j = np.meshgrid(np.arange(q), np.arange(nv - 1)); a = j * nu + i; b = j * nu + (i + 1) % nu; F = np.stack([a, b, b + nu, a + nu], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("g"); me.from_pydata(P.reshape(-1, 3).tolist(), [], F.tolist())
    if uv: l = me.uv_layers.new(name="map"); ii, jj = i.ravel(), j.ravel(); U = np.stack([np.stack([ii, jj], -1), np.stack([ii + 1, jj], -1), np.stack([ii + 1, jj + 1], -1), np.stack([ii, jj + 1], -1)], 1) / [q, nv - 1]; l.data.foreach_set("uv", U.astype(np.float32).ravel())
    o = bpy.data.objects.new("g", me); C.scene.collection.objects.link(o); own(o, m, **k)
    if thick: z = o.modifiers.new("t", "SOLIDIFY"); z.thickness = thick; z.offset = 0
    if sharp: z = o.modifiers.new("e", "EDGE_SPLIT"); z.split_angle = math.radians(sharp)
    return o
def turned(line, m, n=96, sharp=38, **k):
    """something from a lathe: pairs of radius and height"""
    L = np.asarray(line, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False); return grid(np.stack([L[:, :1] * np.cos(a), L[:, :1] * np.sin(a), L[:, 1:] + 0 * a], -1), m, closed_u=True, uv=False, sharp=sharp, **k)
def ring(r, w, m, n=128, k_=20, flat=1.0, **k):
    """a round bar bent into a ring that lies flat"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); b = np.linspace(0, 2 * np.pi, k_ + 1); R = r + w * np.cos(b)[:, None]; return grid(np.stack([R * np.cos(a), R * np.sin(a), w * flat * np.sin(b)[:, None] + 0 * a], -1), m, closed_u=True, uv=False, **k)
def ribbon(path, wide, m, side=(0, 1, 0), thick=.004, **k):
    """a band along a path. wide: one number or one for every point"""
    P = np.asarray(path, float); s = np.asarray(side, float); w = np.broadcast_to(np.asarray(wide, float).reshape(-1, 1), (len(P), 1)); s = np.broadcast_to(s, P.shape) if s.ndim == 1 else s; return grid(np.stack([P + s * w * v for v in np.linspace(-.5, .5, 9)], 0), m, thick=thick, **k)
def pearls(r, n, s, m, up=None, flat=.8):
    for i in range(n): a = i / n * 2 * math.pi; b = ball(s, m, at=(r * math.cos(a), r * math.sin(a), 0), up=up); b.scale = (1, 1, flat)

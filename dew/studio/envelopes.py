"""Six envelopes, seen from right above, each closed with one drop of dew, in the moving shade of leaves. And one that can be opened: its back, its pocket, both sides of its flap.
    python studio/envelopes.py OUT_FOLDER name[,name] [width] [samples]        names: 0..5, back, pocket, flap, inside, drop"""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from PIL import Image
from mathutils import Vector
from stage import reset
from film import film
import things as T
from things import mat, cut, rounded, heart, own, C
W, H, FW, FH = 1.62, 1.08, 1.74, 1.20; TIP = -.13
def round_corners(p, r, n=9):
    """a flat shape whose corners are rounded, every one by its own radius"""
    out = []; p = [np.array(q, float) for q in p]; r = r if hasattr(r, "__len__") else [r] * len(p)
    for i, q in enumerate(p):
        a, b = p[i - 1] - q, p[(i + 1) % len(p)] - q; la, lb = np.linalg.norm(a), np.linalg.norm(b); k = min(r[i], la * .45, lb * .45)
        for t in np.linspace(0, 1, n): out.append((1 - t) ** 2 * (q + a / la * k) + 2 * t * (1 - t) * q + t * t * (q + b / lb * k))
    return np.array(out)
def paper(col, seed=0, thin=0.0):
    m = mat(col, .86, bump=.22, scale=46, thin=thin); t = m.node_tree; b = t.nodes["Principled BSDF"]
    # long fibres in the paper, and a cloudy tone
    n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.4; n.inputs["Detail"].default_value = 7; n.inputs["Roughness"].default_value = .62; c = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (seed * 3.1, seed, 0); t.links.new(c.outputs["Object"], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs["Vector"])
    r = t.nodes.new("ShaderNodeValToRGB"); k = np.array(T.lin(col)); r.color_ramp.elements[0].position = .30; r.color_ramp.elements[1].position = .74; r.color_ramp.elements[0].color = (*(k * .86), 1); r.color_ramp.elements[1].color = (*np.minimum(k * 1.06, 1), 1); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs["Base Color"]); return m
def liner(w=1100, h=740):
    """what one sees inside: leaf green, with small pale drops in rows"""
    y, x = np.mgrid[0:h, 0:w].astype(float); g = 62.0; row = np.floor(y / g); X = (x + (row % 2) * g / 2) % g - g / 2; Y = y % g - g / 2; r = 9.5; d = np.hypot(X, Y - 3) - r; up = (np.abs(X) - np.clip((Y + 22) * .34, 0, 99)); d = np.minimum(d, np.where(Y < 0, np.maximum(up, -(Y + 22)), 99)); a = np.clip(.5 - d, 0, 1)[..., None]; return np.array(T.lin("#1f4a30")) * (1 - a) + np.array(T.lin("#7fa98a")) * a
SUN = np.array([1.05, -.92, -1.62]); SUN = SUN / np.linalg.norm(SUN)
def bend(d, n, e):
    """a ray that goes into water"""
    c = -(d * n).sum(-1, keepdims=True); k = 1 - e * e * (1 - c * c); return e * d + (e * c - np.sqrt(np.maximum(k, 0))) * n
def drops(sky, sun, specs, px):
    """real water on it: every ray of the sun is followed through each drop, and every look, too. specs: x, y, radius, seed. All in the units of the scene"""
    from scipy.ndimage import gaussian_filter, map_coordinates
    h, w = sky.shape[:2]; u = FW / w; light = np.ones((h, w)); water = np.zeros((h, w)); out = []
    for x, y, r, seed in specs:
        R = np.random.default_rng(seed); q = [R.uniform(0, 6.283) for _ in range(3)]; am = (.050, .032, .016)
        def high(X, Y):
            a = np.arctan2(Y, X); s = np.hypot(X, Y) / (r * (1 + sum(k * np.cos((i + 2) * a + p) for i, (k, p) in enumerate(zip(am, q))))); return .50 * r * np.maximum(1 - s ** 2.5, 0) ** .54, s < 1
        def normal(X, Y, e): a = (high(X + e, Y)[0] - high(X - e, Y)[0]) / (2 * e); b = (high(X, Y + e)[0] - high(X, Y - e)[0]) / (2 * e); n = np.stack([-a, -b, np.ones_like(a)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
        N = int(np.clip(r / u * 11, 160, 1100)); g = (np.arange(N) + .5) / N * 2.4 - 1.2; X, Y = np.meshgrid(g * r, g * r); X = X + R.uniform(-.5, .5, X.shape) * 2.4 * r / N; Y = Y + R.uniform(-.5, .5, Y.shape) * 2.4 * r / N; Z, inside = high(X, Y); X, Y, Z = X[inside], Y[inside], Z[inside]; n = normal(X, Y, r * .004); f = np.maximum(-(SUN * n).sum(-1), 0) / (n[..., 2] * -SUN[2]); t = bend(SUN, n, 1 / 1.333); F = .02 + .98 * (1 - np.clip(-(SUN * n).sum(-1), 0, 1)) ** 5
        cell = (2.4 * r / N) ** 2 / (u * u); cx, cy, m = x / u + w / 2, h / 2 - y / u, 3.2 * r / u + 4; x0, x1, y0, y1 = max(0, int(cx - m)), min(w, int(cx + m)), max(0, int(cy - m)), min(h, int(cy + m))
        for dx, dy, W_ in ((SUN[0] / -SUN[2] * Z, SUN[1] / -SUN[2] * Z, -f), (t[:, 0] / -t[:, 2] * Z, t[:, 1] / -t[:, 2] * Z, f * (1 - F))):
            i = (X + dx + x) / u + w / 2 - .5; j = h / 2 - (Y + dy + y) / u - .5; i0 = np.floor(i).astype(int); j0 = np.floor(j).astype(int); a, b = i - i0, j - j0
            for ii, jj, k in ((i0, j0, (1 - a) * (1 - b)), (i0 + 1, j0, a * (1 - b)), (i0, j0 + 1, (1 - a) * b), (i0 + 1, j0 + 1, a * b)): ok = (ii >= x0) & (ii < x1) & (jj >= y0) & (jj < y1); light[y0:y1, x0:x1] += np.bincount((jj[ok] - y0) * (x1 - x0) + ii[ok] - x0, (W_ * k * cell)[ok], (y1 - y0) * (x1 - x0)).reshape(y1 - y0, x1 - x0)
        out.append((x, y, r, high, normal, x0, x1, y0, y1))
    light = gaussian_filter(np.maximum(light, 0), max(.45, .0022 / u)); dark = np.ones((h, w)); lit = sky + sun * light[..., None]; pic = lit.copy()
    for x, y, r, high, normal, x0, x1, y0, y1 in out:
        J, I_ = np.mgrid[y0:y1, x0:x1]; X = (I_ + .5 - w / 2) * u - x; Y = (h / 2 - J - .5) * u - y; Z, inside = high(X, Y); n = normal(X, Y, r * .010); v = np.array([0, 0, -1.0]); t = bend(v, n, 1 / 1.333); dx, dy = t[..., 0] / -t[..., 2] * Z, t[..., 1] / -t[..., 2] * Z
        see = np.stack([map_coordinates(lit[..., c], [J - dy / u, I_ + dx / u], order=1, mode="nearest") for c in range(3)], -1); co = n[..., 2]; F = (.02 + .98 * (1 - co) ** 5)[..., None]; ref = v - 2 * (v * n).sum(-1, keepdims=True) * n
        # above it: sky between dark leaves, brighter towards the light, and the sun itself
        up = np.clip(ref[..., 2:3], 0, 1); away = (ref * -SUN).sum(-1, keepdims=True); air = np.array([.62, .78, .84]) * (.25 + 1.5 * np.clip(away, 0, 1) ** 3) * up + np.array([.05, .10, .05]) * (1 - up); spark = np.array([1.0, .95, .86]) * (np.clip((away - .955) / .035, 0, 1) ** 2 * 14 + np.clip((away - .80) / .2, 0, 1) ** 2 * .7)
        got = see * (1 - F) * np.array([.965, .985, .975]) + air * F * 1.6 + spark * (F * 6 + .05); s = np.clip(gaussian_filter(inside.astype(float), .55), 0, 1)[..., None]; pic[y0:y1, x0:x1] = pic[y0:y1, x0:x1] * (1 - s) + got * s; water[y0:y1, x0:x1] = np.maximum(water[y0:y1, x0:x1], s[..., 0])
    return pic, light, water
def shoot(name, out, px, spp):
    t0 = time.time(); s = reset(spp, 5); s.view_settings.view_transform = "Raw"; s.cycles.use_denoising = False; s.render.film_transparent = True; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.62, .80, .92, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    k = int(name) if name.isdigit() else 0; R = np.random.default_rng(100 + k); cols = ["#f4eee0", "#eef0e2", "#f5e9dc", "#ecefe8", "#f6eed9", "#f1e8e2"]; col = cols[k]; P, Q = paper(col, k), paper(col, k + 9)
    closed = name.isdigit(); back = round_corners([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (-W / 2, H / 2)], .022)
    front = round_corners([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2 - .012), (W / 2 - .02, H / 2 - .012), (.055, -.045), (-.055, -.045), (-W / 2 + .02, H / 2 - .012), (-W / 2, H / 2 - .012)], [.022, .022, .01, .01, .05, .05, .01, .01]); low = round_corners([(-W / 2 + .03, -H / 2 + .004), (W / 2 - .03, -H / 2 + .004), (.075, -.005), (-.075, -.005)], [.02, .02, .07, .07])
    lid = round_corners([(-W / 2 + .004, H / 2), (W / 2 - .004, H / 2), (.085, TIP), (-.085, TIP)], [.03, .03, .10, .10])
    if closed or name in ("back",):
        b = cut(back, .010, P, .003, at=(0, 0, 0))
        if name == "back":
            bpy.ops.mesh.primitive_plane_add(size=1); q = C.object; q.scale = (W - .05, H - .05, 1); bpy.ops.object.transform_apply(scale=True); own(q, mat("#ffffff", .8, image=liner()), at=(0, 0, .0062))
    if closed or name == "pocket": cut(front, .010, P, .004, at=(0, 0, .014)); cut(low, .010, Q, .004, at=(0, 0, .025))
    if closed or name == "flap": cut(lid, .012, Q if name == "flap" else P, .0045, at=(0, 0, .040))
    if name == "inside":   # the inner side of the flap, as one sees it when it stands open: upside down
        cut(lid * [1, -1], .012, P, .0045, at=(0, 0, .040)); g = round_corners([(-W / 2 + .040, -H / 2 + .012), (W / 2 - .040, -H / 2 + .012), (.075, -TIP - .035), (-.075, -TIP - .035)], [.03, .03, .09, .09]); q = cut(g, .002, mat("#ffffff", .8, image=liner()), .0006, at=(0, 0, .0475)); C.view_layer.objects.active = q; q.select_set(True); bpy.ops.object.convert(target="MESH"); me = q.data; uv = me.uv_layers.new(name="map") if not me.uv_layers else me.uv_layers[0]; v = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", v); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)[v]; uv.data.foreach_set("uv", np.stack([co[:, 0] / W + .5, co[:, 1] / H + .5], 1).astype(np.float32).ravel())
    specs = [(.004 * math.cos(k), TIP + .075, .122 + .010 * math.sin(k * 2.3), 7 + k)]
    for _ in range(9):   # and a few that fell beside it
        a, q = R.uniform(0, 6.283), R.uniform(.24, .66); x, y, r = math.cos(a) * q, TIP + .07 + math.sin(a) * q * .62, .009 + .026 * R.uniform() ** 2
        if abs(x) < W / 2 - .06 and abs(y) < H / 2 - .06 and all(math.hypot(x - o[0], y - o[1]) > r + o[2] + .02 for o in specs): specs.append((x, y, r, int(R.integers(999))))
    # leaves high above it: they never stand in the picture, they only keep some of the light
    leaf = mat("#2f6a2c", .6); H_ = heart(1, 60, 1.6); H_[:, 1] = H_[:, 1] * 1.25 - .15 * np.clip(-H_[:, 1] - .6, 0, 9)
    for _ in range(13):
        x, y, z = R.uniform(-1.6, 1.6), R.uniform(-1.3, 1.3), R.uniform(2.2, 4.6); u = R.uniform(.22, .46)
        if abs(x) < .50 and abs(y) < .42: x += math.copysign(.55, x)
        cut(H_ * u, .004, leaf, .001, at=(x - 1.05 * z * .62, y + .92 * z * .62, z), turn=(R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(0, 6.283)))
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 5.2; l.color = (1.0, .84, .60); l.angle = .030; o = bpy.data.objects.new("sun", l); s.collection.objects.link(o); o.rotation_euler = Vector((1.05, -.92, -1.62)).to_track_quat("-Z", "Y").to_euler()
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = FW; q = bpy.data.objects.new("c", c); s.collection.objects.link(q); q.location = (0, 0, 2.0); s.camera = q; c.clip_start = .05
    s.render.resolution_x = px; s.render.resolution_y = round(px * FH / FW); s.render.resolution_percentage = 100; bg = w.node_tree.nodes["Background"].inputs[1]
    from denoise import denoise
    def take(sky, sun): bg.default_value, l.energy = sky, sun; p = os.path.join(out, f"env-{name}.exr"); s.render.filepath = p; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(p); w_, h_ = i.size; a = np.empty(w_ * h_ * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(h_, w_, 4)[::-1].copy(); bpy.data.images.remove(i); return denoise(a[..., :3].copy()), np.clip(a[..., 3:4], 0, 1)
    def give(rgb, al, tag=""): Image.fromarray((np.concatenate([np.clip(film(rgb / np.maximum(al, 1e-3), -.17, 1.14, 1.0), 0, 1), al], -1) * 255 + .5).astype(np.uint8), "RGBA").save(os.path.join(out, f"env-{name}{tag}.png"))
    (sky, al), (sun, _) = take(.62, 0), take(0, 5.0); give(sky + sun, al, "" if not closed else "-dry")
    if closed: give(drops(sky, sun, specs, px)[0], al)
    print(name, round(time.time() - t0, 1), "s", flush=True)
if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2].split(","): shoot(n, sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 800, int(sys.argv[4]) if len(sys.argv) > 4 else 128)

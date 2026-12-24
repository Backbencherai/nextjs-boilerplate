"""The long gallery on the film set. usage: python gallery_set.py picture OUT.png [moon,lamps,cove,pict] [samples]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
import gallery as G
from shapes import *

ART = os.environ.get("ART", "")          # folder with the painted stone, silk and ceiling

LOOK = {   # colour, roughness, metal, painted picture
    "marble": ((.74, .69, .61), .28, 0, None), "onyx": ((.022, .026, .024), .16, 0, None),
    "gold": ((.86, .56, .22), .26, 1, None), "spandrel": ((.62, .55, .44), .25, 0, "spandrel"),
    "silk": ((.012, .085, .095), .55, 0, "silk"), "dado": ((.62, .55, .46), .22, 0, "dado"),
    "vault": ((.030, .040, .085), .60, 0, "vault"), "jali": ((.72, .68, .62), .35, 0, None),
    "floor": ((.60, .55, .47), .10, 0, "floor"), "brass": ((.72, .46, .18), .25, 1, None),
    "glass": ((1, .82, .55), .1, 0, None),
}
MOON = (.52, .68, 1.0)
WARM = (1.0, .66, .36)


def mats(names):
    out = []
    for n in names:
        c, r, k, pic = LOOK[n]
        f = f"{ART}/{pic}.png" if pic and ART and os.path.exists(f"{ART}/{pic}.png") else None
        out.append(material(n, c, r, k, image=f, emit=(1, .62, .30) if n == "glass" else None, power=5.0 if n == "glass" else 0))
    return out


def put(name, m, uv2=None):
    P, N, U, F, M = m.arrays()
    names = sorted(set(M))
    return mesh_object(name, P, N, U, F, mats(names), [names.index(q) for q in M], uv2)


def build(repeat=2, target=None):
    """the hall: our module in the middle and its neighbours on both sides"""
    L = 2 * G.B
    o = put("module", G.module()) if target is None else target
    f = put("floor", G.floor())
    for k in range(-repeat, repeat + 1):
        if k:
            copy(o, z=-k * L); copy(f, z=-k * L)
    return o, f


def lamps(groups, repeat=2):
    L = 2 * G.B
    for k in range(-repeat, repeat + 1):
        for j, side in ((0, 1), (1, -1)):          # bay A has its window on the right, bay B on the left
            z = -G.B * (j + .5) - k * L
            if "lamps" in groups:
                light("POINT", "hundi", (0, 4.28, z), WARM, 95, size=.07)
            if "cove" in groups:
                for sx in (-1, 1):
                    light("AREA", "cove", (sx * 3.24, 4.84, z), WARM, 26, size=G.B - G.T - .1, size_y=.05, to=(sx * 2.2, 7.0, z)).rotation_euler = cove(sx)
            if "pict" in groups:
                light("AREA", "picture", (-side * 2.72, 4.05, z), (1, .80, .58), 34, size=.9, size_y=.06, to=(-side * 3.4, 2.35, z), spread=math.radians(120))
            if "moon" in groups:
                sky = light("AREA", "sky", (side * 4.3, 2.4, z), (.30, .46, 1.0), 26, size=2.6, size_y=3.6, to=(0, 2.2, z))
    if "moon" in groups:
        # one moon for each row of windows; walls of the neighbours stop the rest
        for side in (1, -1):
            light("SUN", "moon", (side * 10, 10, 0), MOON, 5.0, size=math.radians(.35), to=(side * 10 - side * 7.0, 10 - 6.1, -2.1))


def cove(sx):
    from mathutils import Euler, Matrix, Vector
    # long side along the hall, looking up and into the vault
    d = Vector(to_b(np.array([-sx * .55, 1.0, 0.0])).tolist()).normalized()
    x = Vector((0, 1, 0))
    y = d.cross(x) * -1
    m = Matrix((x, y, -d)).transposed()
    return m.to_euler()


def hang_lamps(repeat=2):
    g, b = G.hundi()
    og, ob = put("glass", g), put("brass", b)
    og.visible_shadow = False; ob.visible_shadow = False
    og.visible_diffuse = False
    L = 2 * G.B
    first = True
    for k in range(-repeat, repeat + 1):
        for j in (0, 1):
            z = -G.B * (j + .5) - k * L
            for o in (og, ob):
                c = o if first else copy(o)
                c.location = to_b([0, 4.02, z])
            if first: first = False


if __name__ == "__main__":
    out = sys.argv[1]
    groups = (sys.argv[2] if len(sys.argv) > 2 else "moon,lamps,cove,pict").split(",")
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 24
    s = reset(n, 5)
    build(2); lamps(groups, 2)
    if "lamps" in groups: hang_lamps(2)
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.01, .02, .05, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = .4
    size = os.environ.get("SIZE", "430x932").split("x")
    camera((0, 1.62, 9.5), (0, 2.0, -30), fov=float(os.environ.get("FOV", "62")), w=int(size[0]), h=int(size[1]))
    shoot(out, n, exposure=float(os.environ.get("EXP", "0")))

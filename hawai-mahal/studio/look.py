"""Test pictures of the palace, to judge the shapes before anything is baked: look.py out.png view [samples] [w h]"""
import sys, numpy as np, bpy
from stage import *
from shapes import *
import palace

def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))
# name: colour, roughness, metal
PAINT = dict(wall=("#E58E7F", .85, 0), trim=("#FFF3E6", .7, 0), stone=("#E9D8C4", .8, 0), wood=("#7A4A2C", .55, 0), brass=("#D9A441", .28, 1), dome=("#FFF1E4", .5, 0), door=("#157F86", .45, 0), doorlight=("#25A7A8", .45, 0), inside=("#FFE2BE", .9, 0), carpet=("#A3203B", .95, 0), terrace=("#D98B72", .8, 0), cloth=("#C8324E", .9, 0), cushion=("#F2B134", .9, 0), cushion2=("#2A8C93", .9, 0), cup=("#FFF8F0", .3, 0), tea=("#A65B28", .2, 0), lamp=("#FFE6B0", .3, 0), marble=("#FFFFFF", .3, 0), post=("#D22B2B", .35, 0), dark=("#1B1414", .8, 0), leather=("#6B3E22", .6, 0), leatherdark=("#432312", .6, 0), pinkshoe=("#EF6C98", .5, 0), clay=("#C4683F", .85, 0),
             marigold=("#FFA312", .8, 0), saffron=("#F4670B", .8, 0), leaf=("#3E7D3A", .7, 0), leaf2=("#5F9C41", .7, 0), bark=("#7A5A44", .9, 0), magenta=("#E0218A", .7, 0), magenta2=("#F04DA5", .7, 0), magenta3=("#C81070", .7, 0), rope=("#D8B98A", .9, 0), grass=("#5E9A3C", .9, 0), soil=("#6B4630", .95, 0), rock=("#A98A72", .9, 0), rock2=("#8F7260", .9, 0), rock3=("#C2A286", .9, 0), sole=("#3A2A20", .8, 0), blade=("#6FA33A", .8, 0), blade2=("#8DBB45", .8, 0), root=("#A58261", .9, 0), leaf3=("#7DB04A", .7, 0),
             g_red=("#E03A3A", .1, 0), g_yellow=("#FFC93C", .1, 0), g_green=("#2FA66A", .1, 0), g_blue=("#2C74D6", .1, 0), g_pink=("#F277A8", .1, 0), g_clear=("#CFE6EA", .08, 0))

def put(m, name, T=None):
    q = Mesh().join(m, T) if T is not None else m; P, N, U, F, M = q.arrays(); names = sorted(set(M)); mats = [bpy.data.materials.get(n) or material(n, lin(PAINT[n][0]), PAINT[n][1], PAINT[n][2]) for n in names]; ix = {n: i for i, n in enumerate(names)}; return mesh_object(name, P, N, U, F, mats, [ix[x] for x in M])

VIEWS = dict(hero=((3.4, 2.6, 23), (0, 2.9, 0), 42), under=((3.5, -5.2, 12), (0, -2.4, 0), 50), shoes=((.9, 1.35, 4.1), (.5, .5, 2.1), 34), tulsi=((4.2, 2.4, 6.8), (2.6, 1.2, 2.2), 40), front=((0, 4.6, 17.5), (0, 5.3, 0), 42), side=((9.5, 5.6, 13), (0, 5.0, 0), 42), door=((.6, 1.9, 6.4), (0, 1.75, 1.6), 46), balcony=((1.1, 5.0, 6.2), (0, 4.9, 1.7), 46), roof=((3.8, 9.2, 7.5), (0, 7.9, 0), 46), back=((-9, 6, -12), (0, 5, 0), 42), left=((-6.5, 4.0, 8), (-1.6, 3.6, 1.5), 42))

if __name__ == "__main__":
    out, views = sys.argv[1], sys.argv[2].split(","); smp = int(sys.argv[3]) if len(sys.argv) > 3 else 24; w, h = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (720, 960)
    s = reset(smp, 4); H, S, M, I = palace.build(); put(H, "hard"); put(S, "soft"); [put(m, k, move(*p)) for k, (m, p) in M.items()]; A, B = palace.island(); put(A, "earth"); put(B, "green"); C, D = palace.swing(); put(C, "swing", move(0, -3.35, 1.5)); put(D, "swingflowers", move(0, -3.35, 1.5)); print({k: sum(len(f) for f in m.F) for k, m in dict(hard=H, soft=S, earth=A, green=B, swing=C).items()})
    W = bpy.data.worlds.new("w"); s.world = W; W.use_nodes = True; b = W.node_tree.nodes["Background"]; b.inputs[0].default_value = (.42, .62, 1, 1); b.inputs[1].default_value = .9
    L = light("SUN", "sun", (-6, 9, 8), (1, .93, .82), 4.2, .012, to=(0, 0, 0)); s.view_settings.look = "AgX - Punchy"
    for v in views: a, t, f = VIEWS[v]; camera(a, t, f, w, h); shoot(f"{out}-{v}.png", smp, .0)

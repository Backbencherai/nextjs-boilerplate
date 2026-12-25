"""Our machines in Blender: reads what src/shape/dump.ts wrote."""
import json, os
import numpy as np
import bpy
from stage import mesh_object, material, to_b

HERE = os.path.dirname(os.path.abspath(__file__))
MESH = os.path.join(HERE, "out", "mesh")
KINDS = "gold turned rose steel grain stripes blue ruby pearl enamel words white stone dark straight paper print lamp glass wood".split()


def load(name):
    h = json.load(open(f"{MESH}/{name}.json")); n, t = h["n"], h["tris"]
    b = open(f"{MESH}/{name}.bin", "rb").read(); at = 0
    def take(count, kind):
        nonlocal at
        a = np.frombuffer(b, kind, count, at); at += count * 4
        return a
    P = take(n * 3, np.float32).reshape(-1, 3).astype(float); N = take(n * 3, np.float32).reshape(-1, 3).astype(float); U = take(n * 2, np.float32).reshape(-1, 2)
    K = take(n, np.uint32); G = take(n, np.uint32); F = take(t * 3, np.uint32).reshape(-1, 3).astype(int)
    return h["parts"], P, N, U, K, G, F


def rest(parts):
    """every piece as a 4 x 4 matrix"""
    M = np.zeros((len(parts), 4, 4)); M[:, 3, 3] = 1
    for i, p in enumerate(parts):
        r = np.array(p["rest"], float); M[i, :3, 0] = r[0:3]; M[i, :3, 1] = r[3:6]; M[i, :3, 2] = r[6:9]; M[i, :3, 3] = r[9:12]
    return M


def put(P, N, G, M):
    return np.einsum("nij,nj->ni", M[G][:, :3, :3], P) + M[G][:, :3, 3], np.einsum("nij,nj->ni", M[G][:, :3, :3], N)


def paints():
    """simple versions of our surfaces, good enough to see shapes and to throw the right light around"""
    g = dict(gold=((1, .62, .22), .16, 1), turned=((1, .66, .27), .3, 1), rose=((.95, .5, .36), .2, 1), steel=((.75, .75, .77), .2, 1), grain=((.72, .70, .68), .32, 1), stripes=((.78, .77, .78), .28, 1), blue=((.05, .12, .5), .2, 1), ruby=((.7, .02, .08), .1, 0), pearl=((.93, .88, .82), .2, 0), enamel=((.55, .006, .02), .18, .6), words=((1, .68, .32), .34, 1), white=((.92, .9, .85), .2, 0), stone=((.95, .95, .98), .05, .6), dark=((.02, .02, .02), .4, 0), straight=((.8, .79, .78), .28, 1), paper=((.9, .86, .78), .9, 0), print=((.5, .4, .35), .4, 0), lamp=((1, .8, .5), .4, 0), glass=((1, 1, 1), .02, 0), wood=((.2, .09, .04), .5, 0))
    return [material(k, g[k][0], g[k][1], g[k][2], coat=1.0 if k in ("enamel", "ruby", "white", "pearl") else 0.0) for k in KINDS]


def whole(name, M=None, keep=None):
    """the machine as one Blender object"""
    parts, P, N, U, K, G, F = load(name); M = rest(parts) if M is None else M
    if keep is not None: ok = np.array([keep(p) for p in parts])[G[F[:, 0]]]; F = F[ok]
    P, N = put(P, N, G, M)
    return mesh_object(name, P, N, U, F, paints(), K[F[:, 0]])

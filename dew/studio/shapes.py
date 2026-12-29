"""Building blocks: every wall, arch, column and lamp is made of these. Units are metres, y is up."""
import numpy as np
import mapbox_earcut as earcut
from shapely.geometry import Polygon, MultiPolygon, box
from shapely.geometry.polygon import orient


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


class Mesh:
    """positions, normals, texture coordinates, one material name per triangle, and for every
    corner the number of the piece it belongs to (the palace puts itself together piece by piece)"""

    def __init__(self):
        self.P, self.N, self.U, self.F, self.M, self.G = [], [], [], [], [], []
        self.count = self.pieces = 0

    def add(self, P, N, U, F, mat):
        P, N, U = (np.asarray(a, float) for a in (P, N, U))
        F = np.asarray(F, int).reshape(-1, 3)
        if not len(F):
            return self
        self.P.append(P); self.N.append(unit(N)); self.U.append(U)
        self.F.append(F + self.count); self.M += [mat] * len(F)
        self.G.append(np.full(len(P), self.pieces)); self.pieces += 1
        self.count += len(P)
        return self

    def join(self, other, T=None, rename=None):
        if not other.count:
            return self
        P, N, U, F, M = other.arrays()
        if T is not None:
            R = T[:3, :3]
            P = P @ R.T + T[:3, 3]
            N = N @ np.linalg.inv(R)          # normals go with the inverse transpose
            if np.linalg.det(R) < 0:
                F = F[:, ::-1]
        self.P.append(P); self.N.append(unit(N)); self.U.append(U); self.F.append(F + self.count)
        self.M += [rename.get(m, m) for m in M] if rename else list(M)
        self.G.append(other.parts() + self.pieces); self.pieces += other.pieces
        self.count += len(P)
        return self

    def one(self):
        """all of this moves as one piece"""
        if self.count: self.G, self.pieces = [np.zeros(self.count, int)], 1
        return self

    def parts(self):
        return np.concatenate(self.G)

    def arrays(self):
        return np.concatenate(self.P), np.concatenate(self.N), np.concatenate(self.U), np.concatenate(self.F), list(self.M)


def move(x=0, y=0, z=0):
    T = np.eye(4); T[:3, 3] = x, y, z
    return T


def turn(deg, axis="y"):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    T = np.eye(4)
    if axis == "y": T[:3, :3] = [[c, 0, s], [0, 1, 0], [-s, 0, c]]
    if axis == "x": T[:3, :3] = [[1, 0, 0], [0, c, -s], [0, s, c]]
    if axis == "z": T[:3, :3] = [[c, -s, 0], [s, c, 0], [0, 0, 1]]
    return T


def scale(x, y=None, z=None):
    T = np.eye(4)
    T[0, 0], T[1, 1], T[2, 2] = x, x if y is None else y, x if z is None else z
    return T


# ── flat shapes ─────────────────────────────────────────────────

def bezier(p, n):
    t = np.linspace(0, 1, n)[:, None]
    p = [np.asarray(q, float) for q in p]
    if len(p) == 3:
        return (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * p[1] + t ** 2 * p[2]
    return (1 - t) ** 3 * p[0] + 3 * t * (1 - t) ** 2 * p[1] + 3 * t * t * (1 - t) * p[2] + t ** 3 * p[3]


def cusped(a, spring, apex, foils=4, sag=0.30, seg=6, tip=0.16):
    """a Mughal arch: from the right springing (a, spring) over the point to the left one"""
    h = apex - spring
    base = bezier([(a, spring), (a, spring + h * 0.62), (a * 0.46, apex - h * 0.07), (0, apex)], 500)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(base, axis=0), axis=1))])
    n = foils + 0.60
    at = lambda f: np.array([np.interp(f * s[-1], s, base[:, k]) for k in (0, 1)])
    cuts = [at(i / n) for i in range(foils + 1)]
    pts = [cuts[0]]
    for A, B in zip(cuts[:-1], cuts[1:]):
        d = B - A
        L = np.linalg.norm(d)
        out = np.array([d[1], -d[0]]) / L               # away from the opening
        if out @ (A - np.array([0, spring])) < 0:
            out = -out
        k = sag * L
        R = (L * L / 4 + k * k) / (2 * k)
        C = (A + B) / 2 + out * (k - R)
        a0, a1 = (np.arctan2(*(q - C)[::-1]) for q in (A, B))
        if a1 - a0 > np.pi: a1 -= 2 * np.pi
        if a0 - a1 > np.pi: a1 += 2 * np.pi
        for t in np.linspace(0, 1, seg + 1)[1:]:
            w = a0 + (a1 - a0) * t
            pts.append(C + R * np.array([np.cos(w), np.sin(w)]))
    A = cuts[-1]
    top = np.array([0, apex + tip * h])
    pts += list(bezier([A, A + np.array([0.10 * a, 0.20 * h]) * 0.9, (A[0] * 0.10, apex + 0.03 * h), top], seg)[1:])
    right = np.array(pts)
    return np.concatenate([right, right[-2::-1] * [-1, 1]])


def opening(a, spring, apex, floor=0.0, **k):
    """a doorway or a niche: straight sides, a cusped arch on top"""
    c = cusped(a, spring, apex, **k)
    return Polygon(np.concatenate([[(a, floor)], c, [(-a, floor)]]))


def heart(w=1.0, n=22):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    x = 16 * np.sin(t) ** 3
    y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)
    p = np.stack([x, y + 2.4], 1) / 32 * w
    return p[::-1]


def polys(g):
    if g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    return [p for p in getattr(g, "geoms", []) if isinstance(p, Polygon) and p.area > 1e-6]


# ── solid shapes ────────────────────────────────────────────────

def ring_offset(r, d):
    """the ring moved inwards by d (towards the material), corner by corner"""
    e = unit(np.roll(r, -1, 0) - r)
    n = np.stack([-e[:, 1], e[:, 0]], 1)
    m = np.roll(n, 1, 0)
    k = 1 + (m * n).sum(1)
    return r + (m + n) / np.maximum(k, 0.35)[:, None] * d


def slab(g, z0, z1, mat, side=None, bevel=0.0, uv=1.0, back=False, uvo=(0, 0), smooth=40, front=True, sides=True, uvrot=False):
    """a flat shape cut out of stone: its face looks to +z, its edges are softly rounded"""
    out = Mesh()
    side = side or mat
    for p in polys(g):
        p = orient(p, 1.0)
        rings = [np.array(p.exterior.coords)[:-1]] + [np.array(h.coords)[:-1] for h in p.interiors]
        inner = [ring_offset(r, bevel) if bevel else r for r in rings]
        flat = np.concatenate(inner)
        ends = np.cumsum([len(r) for r in inner]).astype(np.uint32)
        tri = earcut.triangulate_float64(flat, ends).reshape(-1, 3)
        a, b, c = flat[tri[:, 0]], flat[tri[:, 1]], flat[tri[:, 2]]
        flip = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]) < 0
        tri[flip] = tri[flip][:, ::-1]
        fu = (flat[:, ::-1] if uvrot else flat) * uv + np.asarray(uvo)
        if front:
            out.add(np.c_[flat, np.full(len(flat), z1)], np.tile([0, 0, 1], (len(flat), 1)), fu, tri, mat)
        if back:
            out.add(np.c_[flat, np.full(len(flat), z0)], np.tile([0, 0, -1], (len(flat), 1)), fu, tri[:, ::-1], mat)
        if not sides:
            continue
        for r, q in zip(rings, inner):
            n = len(r)
            e = np.roll(r, -1, 0) - r
            L = np.linalg.norm(e, axis=1)
            en = np.stack([e[:, 1], -e[:, 0]], 1) / np.maximum(L, 1e-9)[:, None]   # out of the material
            prev = np.roll(en, 1, 0)
            soft = (prev * en).sum(1) > np.cos(np.radians(smooth))
            na = np.where(soft[:, None], prev + en, en)                    # start of edge i
            nb = np.roll(np.where(soft[:, None], prev + en, prev), -1, 0)  # end of edge i
            run = np.concatenate([[0], np.cumsum(L)])
            j = np.roll(np.arange(n), -1)
            z = lambda v: np.full((n, 1), v)
            deep = z0 + (bevel if back else 0)
            levels = [(r, deep, None), (r, z1 - bevel, None)]
            P = np.concatenate([np.c_[r, z(deep)], np.c_[r[j], z(deep)], np.c_[r[j], z(z1 - bevel)], np.c_[r, z(z1 - bevel)]])
            N = np.concatenate([np.c_[na, z(0)], np.c_[nb, z(0)], np.c_[nb, z(0)], np.c_[na, z(0)]])
            U = np.concatenate([np.c_[run[:-1], z(deep)], np.c_[run[1:], z(deep)], np.c_[run[1:], z(z1)], np.c_[run[:-1], z(z1)]]) * uv
            i = np.arange(n)
            F = np.concatenate([np.stack([i, i + n, i + 2 * n], 1), np.stack([i, i + 2 * n, i + 3 * n], 1)])
            out.add(P, N, U, F, side)
            if bevel:
                P = np.concatenate([np.c_[r, z(z1 - bevel)], np.c_[r[j], z(z1 - bevel)], np.c_[q[j], z(z1)], np.c_[q, z(z1)]])
                N = np.concatenate([np.c_[na, z(0.25)], np.c_[nb, z(0.25)], np.tile([0, 0, 1], (n, 1)) + np.c_[nb, z(0)] * 0.25, np.tile([0, 0, 1], (n, 1)) + np.c_[na, z(0)] * 0.25])
                U = np.concatenate([r, r[j], q[j], q]) * uv
                out.add(P, N, U, F, side)
    return out.one()


def lathe(profile, mat, seg=20, sharp=38, lobes=0, depth=0.0, turns=1.0, uv=1.0, start=0.0):
    """a turned piece: columns, bases, lamps. profile: (radius, height) from bottom to top.
    lobes and depth carve flutes or petals into it"""
    p = np.asarray(profile, float)
    d = np.diff(p, axis=0)
    L = np.linalg.norm(d, axis=1)
    keep = np.concatenate([[True], L > 1e-7])
    p = p[keep]; d = np.diff(p, axis=0); L = np.linalg.norm(d, axis=1)
    n = np.stack([d[:, 1], -d[:, 0]], 1) / L[:, None]
    run = np.concatenate([[0], np.cumsum(L)])
    out = Mesh()
    k = seg + 1
    th = start + np.linspace(0, 2 * np.pi * turns, k)
    lob = 1 + depth * (np.abs(np.cos(th * lobes / 2)) - 1) if lobes else np.ones(k)
    dl = np.gradient(np.r_[lob[-2], lob, lob[1]], np.r_[2 * th[0] - th[1], th, 2 * th[-1] - th[-2]])[1:-1] if lobes and turns == 1 else np.gradient(lob, th) if lobes else np.zeros(k)
    for i in range(len(d)):
        na = n[i] if i == 0 or n[i] @ n[i - 1] < np.cos(np.radians(sharp)) else unit(n[i] + n[i - 1])
        nb = n[i] if i == len(d) - 1 or n[i] @ n[i + 1] < np.cos(np.radians(sharp)) else unit(n[i] + n[i + 1])
        P, N, U = [], [], []
        for (r, y), nn, v in ((p[i], na, run[i]), (p[i + 1], nb, run[i + 1])):
            P.append(np.stack([np.sin(th) * r * lob, np.full(k, y), np.cos(th) * r * lob], 1))
            tang = -dl / lob
            nx = np.sin(th) + np.cos(th) * tang
            nz = np.cos(th) - np.sin(th) * tang
            N.append(np.stack([nx * nn[0], np.full(k, nn[1]), nz * nn[0]], 1))
            U.append(np.stack([th / (2 * np.pi) * 2 * np.pi * max(p[:, 0].mean(), 0.02), np.full(k, v)], 1) * uv)
        a = np.arange(seg)
        F = np.concatenate([np.stack([a, a + 1, a + k + 1], 1), np.stack([a, a + k + 1, a + k], 1)])
        out.add(np.concatenate(P), np.concatenate(N), np.concatenate(U), F, mat)
    return out.one()


def sweep(profile, z0, z1, mat, sharp=32, uv=1.0, steps=1):
    """a moulding: the profile (x, y), looking to +x, drawn along z"""
    p = np.asarray(profile, float)
    d = np.diff(p, axis=0)
    L = np.linalg.norm(d, axis=1)
    n = np.stack([d[:, 1], -d[:, 0]], 1) / L[:, None]
    run = np.concatenate([[0], np.cumsum(L)])
    out = Mesh()
    zs = np.linspace(z0, z1, steps + 1)
    for i in range(len(d)):
        na = n[i] if i == 0 or n[i] @ n[i - 1] < np.cos(np.radians(sharp)) else unit(n[i] + n[i - 1])
        nb = n[i] if i == len(d) - 1 or n[i] @ n[i + 1] < np.cos(np.radians(sharp)) else unit(n[i] + n[i + 1])
        k = len(zs)
        P = np.concatenate([np.c_[np.tile(p[i], (k, 1)), zs], np.c_[np.tile(p[i + 1], (k, 1)), zs]])
        N = np.concatenate([np.tile([*na, 0], (k, 1)), np.tile([*nb, 0], (k, 1))])
        U = np.concatenate([np.c_[zs, np.full(k, run[i])], np.c_[zs, np.full(k, run[i + 1])]]) * uv
        a = np.arange(k - 1)
        F = np.concatenate([np.stack([a, a + k + 1, a + 1], 1), np.stack([a, a + k, a + k + 1], 1)])
        out.add(P, N, U, F, mat)
    return fix(out).one()


def fix(m):
    """turn every triangle so that it faces the way its normals point"""
    for k in range(len(m.P)):
        base = 0 if k == 0 else sum(len(q) for q in m.P[:k])
        F = m.F[k] - base
        P, N = m.P[k], m.N[k]
        g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        bad = (g * N[F].mean(1)).sum(1) < 0
        F[bad] = F[bad][:, ::-1]
        m.F[k] = F + base
    return m


def quad(p00, p10, p11, p01, mat, uv=((0, 0), (1, 0), (1, 1), (0, 1)), nx=1, ny=1):
    """a flat patch, cut into nx by ny pieces"""
    p = [np.asarray(q, float) for q in (p00, p10, p11, p01)]
    t = [np.asarray(q, float) for q in uv]
    u, v = np.meshgrid(np.linspace(0, 1, nx + 1), np.linspace(0, 1, ny + 1))
    u, v = u.ravel()[:, None], v.ravel()[:, None]
    mix = lambda q: (1 - u) * (1 - v) * q[0] + u * (1 - v) * q[1] + u * v * q[2] + (1 - u) * v * q[3]
    n = unit(np.cross(p[1] - p[0], p[3] - p[0]))
    a = (np.arange(ny)[:, None] * (nx + 1) + np.arange(nx)).ravel()
    F = np.concatenate([np.stack([a, a + 1, a + nx + 2], 1), np.stack([a, a + nx + 2, a + nx + 1], 1)])
    return Mesh().add(mix(p), np.tile(n, (len(u), 1)), mix(t), F, mat)


def tube(path, r, mat, seg=8, uv=1.0):
    """a rope or a chain along a line of points"""
    p = np.asarray(path, float)
    t = unit(np.gradient(p, axis=0))
    up = np.array([0.0, 1, 0]) if abs(t[0][1]) < 0.9 else np.array([1.0, 0, 0])
    P, N, U = [], [], []
    run = 0
    for i in range(len(p)):
        s = unit(np.cross(t[i], up)); up = unit(np.cross(s, t[i]))
        th = np.linspace(0, 2 * np.pi, seg + 1)
        n = np.cos(th)[:, None] * s + np.sin(th)[:, None] * up
        if i: run += np.linalg.norm(p[i] - p[i - 1])
        P.append(p[i] + n * r); N.append(n); U.append(np.c_[th / (2 * np.pi), np.full(seg + 1, run)] * uv)
    k = seg + 1
    a = (np.arange(len(p) - 1)[:, None] * k + np.arange(seg)).ravel()
    F = np.concatenate([np.stack([a, a + 1, a + k + 1], 1), np.stack([a, a + k + 1, a + k], 1)])
    return fix(Mesh().add(np.concatenate(P), np.concatenate(N), np.concatenate(U), F, mat))


def ball(r, mat, seg=12, rings=7, y=0):
    a = np.linspace(-np.pi / 2, np.pi / 2, rings + 1)
    return lathe(np.c_[np.cos(a) * r, np.sin(a) * r + y], mat, seg=seg, sharp=80)

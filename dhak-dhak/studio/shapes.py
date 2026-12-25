"""Turned, bent and scattered shapes for the chambers. Units: metres, y up."""
import numpy as np

TAU = np.pi * 2
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


class Bag:
    """many pieces as one mesh with materials"""
    def __init__(s): s.P, s.N, s.U, s.F, s.M, s.n = [], [], [], [], [], 0
    def add(s, P, N, U, F, m):
        P = np.asarray(P, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3); s.P.append(P); s.N.append(np.broadcast_to(N, P.shape)); s.U.append(np.asarray(U, float).reshape(-1, 2)); s.F.append(F + s.n); s.M.append(np.full(len(F), m)); s.n += len(P); return s
    def arrays(s): return np.concatenate(s.P), np.concatenate(s.N), np.concatenate(s.U), np.concatenate(s.F), np.concatenate(s.M)


def grid(P, U=None, flip=False):
    """a sheet of points (rows, columns, 3) with smooth directions"""
    a = np.gradient(P, axis=1); b = np.gradient(P, axis=0); N = unit(np.cross(a, b)) * (-1 if flip else 1); h, w = P.shape[:2]; i = np.arange((h - 1) * w).reshape(h - 1, w)[:, :-1].ravel()
    F = np.concatenate([np.stack([i, i + 1, i + w + 1], 1), np.stack([i, i + w + 1, i + w], 1)]); F = F[:, ::-1] if flip else F
    if U is None: v, u = np.mgrid[0:1:h * 1j, 0:1:w * 1j]; U = np.stack([u, v], -1)
    return P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), F


def spline(p, n):
    """a soft line through points, n points on it at equal distances"""
    p = np.asarray(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(len(p) - 1):
        t = np.linspace(0, 1, 40, endpoint=i == len(p) - 2)[:, None]; a, b, c, d = q[i:i + 4]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(out); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; at = np.linspace(0, s[-1], n); return np.stack([np.interp(at, s, o[:, k]) for k in range(o.shape[1])], 1)


def turned(profile, seg=96, a0=0., a1=TAU):
    """a profile (radius, height) turned around y"""
    p = np.asarray(profile, float); t = np.linspace(a0, a1, seg + 1); r, y = p[:, 0][:, None], p[:, 1][:, None]
    return np.stack([r * np.sin(t), np.broadcast_to(y, (len(p), seg + 1)), r * np.cos(t)], -1)


def tube(path, r, n=10, closed=False):
    path = np.asarray(path, float); c = len(path); T = unit(np.roll(path, -1, 0) - np.roll(path, 1, 0)) if closed else unit(np.gradient(path, axis=0)); up = np.array([0, 1, 0.]); X = np.cross(np.broadcast_to(up, T.shape), T); bad = np.linalg.norm(X, axis=1) < 1e-3; X[bad] = [1, 0, 0]; X = unit(X); Y = np.cross(T, X); a = np.linspace(0, TAU, n + 1); r = np.broadcast_to(r, (c,))[:, None, None]
    P = path[:, None] + r * (X[:, None] * np.cos(a)[None, :, None] + Y[:, None] * np.sin(a)[None, :, None])
    if closed: P = np.concatenate([P, P[:1]])
    return P


def balls(C, r, seg=10, rings=7):
    """many little balls at once"""
    C = np.asarray(C, float); v, u = np.mgrid[0:np.pi:(rings + 1) * 1j, 0:TAU:(seg + 1) * 1j]; S = np.stack([np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)], -1).reshape(-1, 3); w = seg + 1; i = np.arange(rings * w).reshape(rings, w)[:, :-1].ravel(); f = np.concatenate([np.stack([i, i + 1, i + w + 1], 1), np.stack([i, i + w + 1, i + w], 1)]); r = np.broadcast_to(r, (len(C),))[:, None, None]
    P = C[:, None] + S[None] * r; N = np.broadcast_to(S, P.shape); F = f[None] + (np.arange(len(C)) * len(S))[:, None, None]; return P.reshape(-1, 3), N.reshape(-1, 3), np.zeros((P.shape[0] * P.shape[1], 2)), F.reshape(-1, 3)

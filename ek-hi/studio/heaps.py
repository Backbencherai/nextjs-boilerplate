"""Heaps of balls that become clouds. Every ball carries smaller ones on its upper side, those carry smaller ones again:
that is what the top of a real cumulus looks like."""
import numpy as np

def grow(rng, B, least, many=(9, 7, 6), up=-.25, size=(.34, .56), out=.86):
    """B: n x 4 (x, y, z, r). Adds children until they are smaller than `least`."""
    all_ = [B]; cur = B
    for m in many:
        cur = cur[cur[:, 3] * size[1] > least]
        if not len(cur): break
        n = len(cur) * m; p = np.repeat(cur, m, 0); u = rng.uniform(up, 1, n); a = rng.uniform(0, 2 * np.pi, n); s = np.sqrt(1 - u * u); d = np.stack([np.cos(a) * s, u, np.sin(a) * s], 1); r = p[:, 3] * rng.uniform(*size, n)
        q = np.concatenate([p[:, :3] + d * (p[:, 3:4] * out), r[:, None]], 1); all_.append(q); cur = q
    return np.concatenate(all_)

def cumulus(rng, x, y, z, R, H, least=40, lean=(0, 0), many=(9, 7, 6), full=.66):
    """a heap with a flat foot at y, R wide, H high"""
    n = int(rng.integers(7, 12)); a = rng.uniform(0, 2 * np.pi, n); k = np.sqrt(rng.uniform(0, 1, n)) * .78; k[0] = .1; top = H * (1 - k ** 2) ** .75 * rng.uniform(.62, 1, n); top[0] = H; B = []
    for i in range(n):
        r0 = R * rng.uniform(.30, .44) * (1 - .35 * k[i]); h = r0 * .55
        while True:
            f = min(1, h / max(top[i], 1)); r = r0 * (1.04 - full * f ** 2.2) * rng.uniform(.84, 1.14); B.append([x + np.cos(a[i]) * k[i] * R + lean[0] * h + rng.normal(0, r * .16), y + h, z + np.sin(a[i]) * k[i] * R + lean[1] * h + rng.normal(0, r * .16), r])
            if h + r * .7 >= top[i]: break
            h += r * .62
    return grow(rng, np.array(B), least, many)

def bed(rng, y, half, step, r, wild=.35, keep=None):
    """a closed layer, seen from above"""
    n = int(2 * half / step); g = (np.arange(n) + .5) / n * 2 * half - half; X, Z = np.meshgrid(g, g); X = X.ravel() + rng.uniform(-.5, .5, n * n) * step; Z = Z.ravel() + rng.uniform(-.5, .5, n * n) * step
    if keep is not None: k = keep(X, Z); X, Z = X[k], Z[k]
    q = rng.uniform(1 - wild, 1 + wild, len(X)) * r; return np.stack([X, y - q * .45 + rng.normal(0, r * .10, len(X)), Z, q], 1)

def waves(rng, n=26, far=(5000, 26000)):
    """a slow up and down, for places where the clouds are higher"""
    k = 2 * np.pi / rng.uniform(*far, n); a = rng.uniform(0, 2 * np.pi, n); p = rng.uniform(0, 2 * np.pi, n); w = 1 / np.sqrt(k); w = w / np.sqrt((w ** 2).sum() / 2)
    return lambda x, z: sum(w[i] * np.sin(k[i] * (np.cos(a[i]) * x + np.sin(a[i]) * z) + p[i]) for i in range(n))

def save(B, path): np.asarray(B, np.float32).tofile(path); return len(B)

def params(path, **k): open(path, "w").write("\n".join(f"{a}={','.join(str(x) for x in b) if isinstance(b, (tuple, list)) else b}" for a, b in k.items()) + "\n")

def raw(path): h = np.fromfile(path, np.int32, 3); return np.fromfile(path, np.float32, offset=12).reshape(h[1], h[0], h[2])

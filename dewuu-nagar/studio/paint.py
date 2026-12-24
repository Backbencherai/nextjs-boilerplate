"""Paints the surfaces of the city. Every picture repeats without a seam. usage: python paint.py OUT_DIR
Each one covers 2.56 metres and is only as light or dark as the surface itself; the colour of a house comes on top."""
import sys, os
import numpy as np, cv2
from PIL import Image

N = 512
out = sys.argv[1]; os.makedirs(out, exist_ok=True)


def soft(cells, seed, w=N, h=None, cy=None):
    """soft random clouds that fit together at the edges, from 0 to 1"""
    h = h or w; cy = cy or cells
    g = np.random.default_rng(seed).random((cy, cells)).astype(np.float32)
    p = 3; g = np.pad(g, p, mode="wrap")
    sx, sy = w / cells, h / cy
    big = cv2.resize(g, (int(round((cells + 2 * p) * sx)), int(round((cy + 2 * p) * sy))), interpolation=cv2.INTER_CUBIC)
    x, y = int(round(p * sx)), int(round(p * sy))
    return big[y:y + h, x:x + w]


def fbm(cells, seed, oct=5, k=.5, cy=None):
    a, s, t = 1.0, 0, 0
    for i in range(oct):
        if cells * 2 ** i > N: break
        s = s + a * soft(cells * 2 ** i, seed + i * 17, cy=(cy * 2 ** i if cy else None)); t += a; a *= k
    s = s / t
    return (s - s.mean()) / (s.std() + 1e-6)


def blur(a, sx, sy=None): return cv2.GaussianBlur(np.tile(a, (3, 3)), (0, 0), sx, sigmaY=sy or sx)[N:2 * N, N:2 * N]


def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def cracks(cells, seed, width=.02, wob=.35):
    """edges of random stones"""
    r = np.random.default_rng(seed); pt = r.random((cells, cells, 2))
    y, x = np.mgrid[0:N, 0:N] / N * cells
    x = x + wob * fbm(cells * 2, seed + 5, 4) * .22; y = y + wob * fbm(cells * 2, seed + 9, 4) * .22
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    d = []
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            q = pt[(iy + dy) % cells, (ix + dx) % cells]
            d.append(np.hypot(ix + dx + q[..., 0] - x, iy + dy + q[..., 1] - y))
    d = np.sort(np.stack(d), 0)
    return 1 - step(0, width * cells, d[1] - d[0])


def spots(n, r0, r1, seed, soft_=1.0):
    """round marks of random size"""
    r = np.random.default_rng(seed); a = np.zeros((N, N), np.float32)
    y, x = np.mgrid[0:N, 0:N]
    for _ in range(n):
        cx, cy, rr = r.random() * N, r.random() * N, r.uniform(r0, r1)
        dx = (x - cx + N / 2) % N - N / 2; dy = (y - cy + N / 2) % N - N / 2
        a = np.maximum(a, np.clip((rr - np.hypot(dx, dy)) / soft_ + .5, 0, 1) * r.uniform(.4, 1))
    return a


def runs(seed, cells=46, long=5):
    """rain marks: thin at the top, washed out below"""
    a = soft(cells, seed, cy=long) * .6 + soft(cells * 3, seed + 1, cy=long * 2) * .4
    a = (a - a.mean()) / a.std()
    return blur(np.clip(a, -2, 2).astype(np.float32), .8, 14)


def save(name, rgb):
    rgb = np.asarray(rgb, np.float32)
    if rgb.ndim == 2: rgb = np.repeat(rgb[..., None], 3, 2)
    s = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-6) ** (1 / 2.4) - .055)
    Image.fromarray((np.clip(s, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{out}/m-{name}.png")


col = lambda *c: np.array(c, np.float32)
mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
grey = lambda v: np.repeat(np.asarray(v, np.float32)[..., None], 3, 2)

# plaster: brushed by hand, washed by thirty monsoons
b = .80 + .035 * fbm(5, 1) + .03 * fbm(40, 3, 3) + .05 * runs(5)
c = grey(b) * col(1, .985, .96)
damp = step(.5, 1.9, fbm(3, 11, 6) + .35 * runs(8)); c = mix(c, c * col(.52, .50, .46), damp * .75)
peel = step(1.35, 1.55, fbm(7, 21, 6)); edge = np.clip(blur(peel, 1.5) - blur(np.roll(peel, (2, 2), (0, 1)), 1.5), 0, 1)
c = mix(c, grey(.40 + .06 * fbm(60, 5, 3)) * col(1, .95, .88), peel * .85) - edge[..., None] * .35
c = c * (1 - .45 * cracks(3, 4, .004) * step(.2, 1.2, fbm(4, 33)))[..., None]
save("plaster", c)

# a painted wall inside a house
save("wall", grey(.84 + .018 * fbm(4, 141) + .012 * fbm(60, 142, 2)) * (1 - .10 * step(.8, 2.2, fbm(4, 143, 5)))[..., None])

# raw concrete with the marks of the boards it was poured in
y = np.arange(N)[:, None] / N
b = .46 + .05 * fbm(6, 41) + .05 * fbm(70, 42, 2) + .03 * runs(43) - .10 * spots(150, .8, 2.6, 44)
joint = np.exp(-((np.minimum((y * 4) % 1, 1 - (y * 4) % 1)) / .018) ** 2) * np.ones((1, N)); b = b * (1 - .30 * joint)
c = grey(b) * col(1, .975, .93); c = mix(c, c * .42, step(.4, 1.8, runs(46) + .4 * fbm(4, 47)) * .8)
save("concrete", c)

# painted sheet metal
b = .82 + .03 * fbm(3, 51) + .015 * fbm(120, 52, 1); c = grey(b)
rust = step(1.35, 2.1, fbm(9, 53, 6) + .5 * runs(54)); c = mix(c, (.6 + .25 * fbm(60, 55, 3))[..., None] * col(.30, .11, .04), rust * .9)
scr = np.clip(soft(150, 57, cy=5) - .80, 0, 1) * 3; c = c + scr[..., None] * .16
save("metal", c)

# old wood, boards of 16 cm
x = np.arange(N) / N * 16; k = np.floor(x).astype(int); f = x - k
tone = np.random.default_rng(61).uniform(.62, 1.08, 16)[k % 16][None]
warp = fbm(2, 62, 3, cy=2) * .35
grain = np.sin((np.arange(N)[None] / N * 16 * 7 + warp * 3 + 2.2 * soft(16, 63, cy=2)) * 2 * np.pi) * .5 + .5
b = (.56 + .13 * grain + .07 * (soft(180, 64, cy=6) - .5) * 2) * tone; b = b * (1 - .75 * np.exp(-((np.minimum(f, 1 - f)) / .035) ** 2)[None])
c = grey(b) * col(1, .80, .60); c = mix(c, c * .5, step(.6, 1.9, fbm(4, 65) + .4 * runs(66)) * .6)
save("wood", c)

# corrugated sheet, waves of 8 cm (32 of them)
ph = np.arange(N) / N * 32 * 2 * np.pi; wave = (np.sin(ph) * .5 + .5)[None]
b = .30 + .52 * wave ** 1.3 + .03 * fbm(30, 71, 3); c = grey(b) * col(.94, .97, 1)
rust = step(.5, 1.8, fbm(5, 72, 6) + .7 * runs(73)); c = mix(c, (b * (.75 + .2 * fbm(50, 74, 3)))[..., None] * col(.62, .23, .08), rust * .9)
c = c * (1 - .5 * np.exp(-((np.minimum((y * 2) % 1, 1 - (y * 2) % 1)) / .008) ** 2))[..., None]
save("tin", c)

# clay roof tiles
Y = y * 10; row = np.floor(Y).astype(int); fy = Y - row; X = np.arange(N)[None] / N * 12 + (row % 2) * .5; fx = X - np.floor(X)
idx = (np.floor(X).astype(int) % 12) + row * 12; tone = np.random.default_rng(81).uniform(.55, 1.15, 12 * 11)[idx % 132]
b = (.30 + .42 * np.sin(fx * np.pi) ** .8) * (.45 + .55 * step(0, .25, fy)) * tone * (.92 + .05 * fbm(50, 82, 3))
c = grey(b) * col(1.05, .46, .26); c = mix(c, grey(b * .45) * col(.75, .85, .6), step(.7, 2.0, fbm(6, 83, 5)) * .7)
save("tile", c)

# woven cloth with soft folds
f = np.sin((np.arange(N)[None] / N * 9 + .8 * soft(9, 91, cy=3)) * 2 * np.pi) * .5 + .5
b = .60 + .30 * f + .03 * ((np.add.outer(np.arange(N) % 2, np.arange(N) % 2)) - 1)
save("cloth", b)

# bricks where the plaster is gone
Y = y * 32; row = np.floor(Y).astype(int); fy = Y - row; X = np.arange(N)[None] / N * 11 + (row % 2) * .5; fx = X - np.floor(X)
idx = (np.floor(X).astype(int) % 11) + row * 11; tone = np.random.default_rng(95).uniform(.6, 1.2, 11 * 33)[idx % 363]
m = np.minimum(np.minimum(fx, 1 - fx) * 2.9, np.minimum(fy, 1 - fy)); brick = step(.05, .14, m + .02 * fbm(60, 96, 2))
c = mix(grey(.42 + .05 * fbm(60, 97, 3)) * col(1, .95, .88), (tone * (.40 + .05 * fbm(70, 98, 3)))[..., None] * col(1, .44, .28), brick)
save("brick", c * (1 - .4 * step(.5, 1.8, fbm(4, 99) + .5 * runs(100)))[..., None])

# asphalt: small stones, mended patches, cracks
st = cracks(62, 101, .010, .2); b = .070 + .050 * (1 - st) * soft(62, 102) + .012 * fbm(4, 103)
b = b * (1 - .30 * step(.2, 1.6, fbm(3, 104, 6))); b = b * (1 - .6 * cracks(3, 105, .006, .6) * step(-.2, .8, fbm(3, 106)))
save("road", grey(b) * col(1, .99, .97))

# footpath: square cement tiles of 32 cm, two colours, grime
q = N // 8; X, Y2 = np.meshgrid(np.arange(N), np.arange(N)); i, j = X // q, Y2 // q; fx, fy = (X % q) / q, (Y2 % q) / q
m = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)); gap = step(.012, .035, m)
rib = .5 + .5 * np.cos(np.where((i + j) % 2 == 0, fx, fy) * 2 * np.pi * 5); tone = np.random.default_rng(111).uniform(.75, 1.1, (8, 8))[j, i]
two = np.where(((i + j) % 2 == 0)[..., None], col(.36, .30, .22), col(.30, .13, .09))
c = two * (tone * (.72 + .32 * rib) * (.95 + .05 * fbm(60, 112, 3)))[..., None] * (.18 + .82 * gap)[..., None]
save("pave", mix(c, c * .4 + .015, step(0, 1.7, fbm(4, 113, 5)) * .8))

# fan grille of an air conditioner, meters, anything grey and technical (one metre is enough)
X, Y2 = np.meshgrid((np.arange(N) + .5) / N * 2 - 1, (np.arange(N) + .5) / N * 2 - 1); r = np.hypot(X, Y2)
b = np.where(r < .86, .10 + .30 * (np.abs((r * 11) % 1 - .5) < .20), .72 + .02 * fbm(30, 121, 3)); b = np.where(r < .13, .5, b)
save("fan", b * (1 - .35 * step(.3, 1.6, fbm(5, 122))))
print("painted", sorted(f for f in os.listdir(out) if f.startswith("m-")))

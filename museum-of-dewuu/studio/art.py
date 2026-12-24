"""Prepares the painted pictures: even light, the right colours, ready to be laid on walls and floors.
usage: python art.py PAINT_DIR"""
import os, sys
import numpy as np, cv2
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "art")
WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "art")      # the same pictures for the light baker
os.makedirs(OUT, exist_ok=True); os.makedirs(WORK, exist_ok=True)
S = 768
rng = np.random.default_rng(3)


def have(n): return os.path.exists(f"{SRC}/m8_{n}.png")
def load(n): return np.asarray(Image.open(f"{SRC}/m8_{n}.png").convert("RGB")).astype(np.float32) / 255
def lin(a): return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def size(a, w, h=None): return cv2.resize(a.astype(np.float32), (w, h or w), interpolation=cv2.INTER_AREA if a.shape[1] > w else cv2.INTER_CUBIC)


def even(a, sigma=120, k=.85):
    """take out the photographer's light, keep the pattern"""
    l = cv2.GaussianBlur(a.mean(2), (0, 0), sigma, borderType=cv2.BORDER_REFLECT)
    return a * (l.mean() / l)[..., None] ** k


def mean_to(a, target):
    m = a.reshape(-1, 3).mean(0)
    return a * (np.array(target) / m)


def save(name, a, q=82):
    im = Image.fromarray((srgb(a) * 255 + .5).astype(np.uint8))
    im.save(f"{OUT}/{name}.webp", quality=q, method=6)
    im.save(f"{WORK}/{name}.png")
    print(name, im.size, os.path.getsize(f"{OUT}/{name}.webp") // 1024, "KB", "mean", np.round(a.reshape(-1, 3).mean(0), 3))


def fractal(n, k=5, base=4):
    out = np.zeros((n, n), np.float32)
    for i in range(k):
        g = rng.random((base * 2 ** i + 3,) * 2).astype(np.float32)
        out += cv2.resize(g, (n, n), interpolation=cv2.INTER_CUBIC) / 2 ** i
    return (out - out.min()) / (out.max() - out.min())


# white Makrana marble
STONE = np.array([.715, .665, .590])
if have("marble"):
    a = load("marble"); m = int(len(a) * .042)          # the painter left a dark edge
    a = even(lin(size(a[m:-m, m:-m], S)), 90, .95)
    # veins a little stronger, the rest warm and quiet
    g = np.median(a.reshape(-1, 3), axis=0)
    a = STONE * np.clip(a / g, .2, 1.12) ** 1.5
else:
    v = np.abs(fractal(S) - .5)
    a = np.array([.72, .67, .60]) * (1 - .25 * np.exp(-v * 40))[..., None]
save("marble", a, 80)

for n in ("spandrel", "dado"):
    if have(n):
        b = load(n)
        if n == "spandrel": m = round(len(b) * .064); b = b[m:-m, m:-m]      # only the vines, without the frame around them
        a = even(lin(size(b, S)), 200, .35)
        a = a / np.percentile(a.reshape(-1, 3), 72, axis=0) * STONE      # the ground becomes our own marble
        g = a.mean(2, keepdims=True)
        a = np.clip(g + (a - g) * 1.12, 0, .9)
    else: a = np.ones((S, S, 3)) * STONE * .8
    save(n, a, 82)

if have("silk"):
    a = even(lin(size(load("silk"), S)), 90, .95)
    l = a.mean(2, keepdims=True)
    t = np.clip(l / l.mean() - .55, 0, 2.2)
    gold = np.clip((a[..., :1] - a[..., 2:] * .8) * 9, 0, 1)
    a = np.array([.0035, .042, .050]) + t * np.array([.012, .092, .098])
    a = a * (1 - gold) + gold * np.array([.30, .20, .06])
else: a = np.ones((S, S, 3)) * (.01, .08, .09)
save("silk", a, 84)

if have("vault"):
    b = lin(size(load("vault"), S))
    a = even(b, 110, .8)
    gold = np.clip((a[..., :1] - a[..., 2:]) * 7, 0, 1)
    a = a * np.array([1.0, .92, .80]) * 1.10 * gold + (1 - gold) * a * np.array([.8, .9, .62])
else: a = np.ones((S, S, 3)) * (.03, .04, .09)
save("vault", a, 84)

# ── the floor of one bay: 6.8 m wide, 5.6 m long ────────────────
K = 4                       # drawn four times larger, then made smaller
PX = 200                    # pictures points per metre in the finished picture
w, h = int(6.8 * PX), int(5.6 * PX)
base = np.asarray(Image.open(f"{WORK}/marble.png").convert("RGB")).astype(np.float32) / 255
big = np.zeros((h, w, 3), np.float32)
tile = .85
flip = [lambda a: a, lambda a: a[:, ::-1], lambda a: a[::-1], lambda a: a[::-1, ::-1]]
n, nh = int(round(tile * PX)), h // 7
for iy in range(7):
    for ix in range(8):
        r = rng.integers(0, 768 - 384, 2)
        t = flip[rng.integers(4)](base[r[0]:r[0] + 384, r[1]:r[1] + 384])
        t = cv2.resize(t.copy(), (n, nh), interpolation=cv2.INTER_AREA) * rng.uniform(.94, 1.04)
        y0, x0 = iy * nh, ix * n
        hh, ww = min(nh, h - y0), min(n, w - x0)
        if hh > 0 and ww > 0: big[y0:y0 + hh, x0:x0 + ww] = t[:hh, :ww]
floor = lin(np.clip(big, 0, 1))
from PIL import ImageDraw


def mask(draw):
    m = Image.new("L", (w * K, h * K), 0); draw(ImageDraw.Draw(m), PX * K)
    return np.asarray(m.resize((w, h), Image.LANCZOS)).astype(np.float32)[..., None] / 255


def lay(m, colour, grain=.35):
    global floor
    g = 1 + (cv2.resize(fractal(512, 6, 8), (w, h))[..., None] - .5) * grain
    floor = floor * (1 - m) + np.array(colour, np.float32) * g * m


DARK, BRASS, HONEY, GREEN = (.012, .017, .016), (.46, .29, .09), (.42, .24, .09), (.020, .075, .060)
C = (w / 2 / PX, h / 2 / PX)


def rect(d, s, x0, y0, x1, y1): d.rectangle([x0 * s, y0 * s, x1 * s - 1, y1 * s - 1], fill=255)
def circle(d, s, x, y, r, f=255): d.ellipse([(x - r) * s, (y - r) * s, (x + r) * s, (y + r) * s], fill=f)
def poly(d, s, p): d.polygon([(x * s, y * s) for x, y in p], fill=255)


# joints, and a small dark diamond where four slabs meet
def joints(d, s):
    for i in range(9): rect(d, s, i * tile - .0025, 0, i * tile + .0025, 5.6)
    for i in range(8): rect(d, s, 0, i * .8 - .0025, 6.8, i * .8 + .0025)
lay(mask(joints), (.20, .17, .13), .2)
# long borders beside the walls
for sx in (0, 1):
    X = lambda x: 6.8 - x if sx else x
    band = lambda a, b: (lambda d, s: rect(d, s, min(X(a), X(b)), 0, max(X(a), X(b)), 5.6))
    lay(mask(band(.86, 1.14)), DARK)
    lay(mask(band(.835, .85)), BRASS, .1); lay(mask(band(1.15, 1.165)), BRASS, .1)
    N = 20
    def gems(d, s):
        for i in range(N):
            y = (i + .5) * 5.6 / N; x = X(1.0)
            poly(d, s, [(x - .075, y), (x, y - .115), (x + .075, y), (x, y + .115)])
    lay(mask(gems), HONEY)
    def seeds(d, s):
        for i in range(N): poly(d, s, [(X(1.0) - .022, (i + .5) * 5.6 / N), (X(1.0), (i + .5) * 5.6 / N - .034), (X(1.0) + .022, (i + .5) * 5.6 / N), (X(1.0), (i + .5) * 5.6 / N + .034)])
    lay(mask(seeds), (.60, .55, .47))
# the star in the middle of every bay
R = 1.72
if have("floorstar"):
    # the painter stood a little too low: pull the eight tips of the star onto a true circle
    tips = np.float32([(385, 68), (607, 146), (728, 345), (648, 578), (382, 692), (118, 578), (38, 343), (165, 143)])
    n = int(R * 2 * PX) * 2
    ang = np.arange(8) * np.pi / 4
    goal = np.float32(np.stack([n / 2 + np.sin(ang) * n * .468, n / 2 - np.cos(ang) * n * .468], 1))
    H, _ = cv2.findHomography(tips, goal, 0)
    st = cv2.warpPerspective(load("floorstar"), H, (n, n), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    st = lin(np.clip(cv2.resize(st, (n // 2, n // 2), interpolation=cv2.INTER_AREA), 0, 1))
    m = st.shape[0] // 2
    half = st[:, :m]
    st = np.concatenate([half, half[:, ::-1]], 1)             # left and right are twins
    st = st * np.array([.98, .90, .78]) * 1.02                 # the warm white of our own marble
    y0, x0 = int((C[1] - R) * PX), int((C[0] - R) * PX)
    full = np.zeros_like(floor); hh, ww = st.shape[:2]
    full[y0:y0 + hh, x0:x0 + ww] = st
    ring = mask(lambda d, s: circle(d, s, *C, R - .075))
    lay(mask(lambda d, s: circle(d, s, *C, R)), DARK); lay(mask(lambda d, s: circle(d, s, *C, R - .055)), BRASS, .1)
    floor = floor * (1 - ring) + full * ring
else:
    lay(mask(lambda d, s: circle(d, s, *C, R)), DARK); lay(mask(lambda d, s: circle(d, s, *C, R - .05)), (.60, .55, .47))
    def star(r0, r1, k, a0=0.):
        def f(d, s): poly(d, s, [(C[0] + (r0 if i % 2 == 0 else r1) * np.sin(a0 + i * np.pi / k), C[1] + (r0 if i % 2 == 0 else r1) * np.cos(a0 + i * np.pi / k)) for i in range(2 * k)])
        return f
    lay(mask(star(1.60, .98, 8)), GREEN); lay(mask(star(1.42, .82, 8, np.pi / 8)), HONEY); lay(mask(star(1.18, .62, 8)), (.60, .55, .47)); lay(mask(star(.72, .34, 8, np.pi / 8)), DARK); lay(mask(star(.56, .22, 8)), HONEY)
save("floor", floor, 84)

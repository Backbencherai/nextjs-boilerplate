"""The woven rug and the stitched quilt: one square metre and a half of each, side by side. Painted here, from nothing."""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); N = 1024
im = Image.new("RGB", (N, N), "#8e1b2e"); d = ImageDraw.Draw(im)
red, pink, blue, gold, green, cream, violet, orange, ink = "#a3162f", "#d6246e", "#1f3f9c", "#f0ab25", "#0f7a4e", "#f7e6c4", "#5a2182", "#e5601f", "#2a0d18"
# left half: the rug (dhurrie), rows of teeth and diamonds. It repeats downwards
W = N // 2
def teeth(y, h, n, a, b): d.rectangle((0, y, W, y + h), fill=a); s = W / n; [d.polygon([(i * s, y + h), ((i + .5) * s, y), ((i + 1) * s, y + h)], fill=b) for i in range(n)]
def gems(y, h, n, a, b, c): d.rectangle((0, y, W, y + h), fill=a); s = W / n; [(d.polygon([((i + .5) * s, y + 3), ((i + 1) * s - 3, y + h / 2), ((i + .5) * s, y + h - 3), (i * s + 3, y + h / 2)], fill=b), d.polygon([((i + .5) * s, y + h * .28), ((i + .78) * s, y + h / 2), ((i + .5) * s, y + h * .72), ((i + .22) * s, y + h / 2)], fill=c)) for i in range(n)]
def line(y, h, c): d.rectangle((0, y, W, y + h), fill=c)
y = 0
for f, h, a in ((line, 14, (gold,)), (teeth, 52, (16, ink, cream)), (line, 14, (gold,)), (gems, 128, (6, blue, cream, red)), (line, 14, (gold,)), (teeth, 52, (16, red, gold)), (line, 12, (cream,)), (gems, 150, (4, red, gold, violet)), (line, 12, (cream,)), (teeth, 52, (16, green, cream)), (line, 14, (gold,)), (gems, 128, (6, violet, orange, cream)), (line, 14, (gold,)), (teeth, 52, (16, ink, pink)), (line, 14, (gold,)), (gems, 150, (4, red, cream, green)), (line, 12, (cream,)), (teeth, 52, (16, blue, gold)), (line, 12, (cream,)), (line, 76, (red,))):
    f(y, h, *a); y += h
print("rows end at", y)
# right half: patches of the quilt with running stitches
r = np.random.default_rng(8); k = 4; s = W // k
pal = [red, pink, blue, gold, green, violet, orange, "#b8862b", "#17808a"]
for j in range(N // s):
    for i in range(k):
        c = pal[(i * 2 + j * 5 + (i * j) % 3) % len(pal)]; x, y = W + i * s, j * s; e = pal[(i * 3 + j * 2 + 4) % len(pal)]; d.rectangle((x, y, x + s, y + s), fill=c); q = (i + j) % 4
        if q == 0: [d.ellipse((x + s * a - 8, y + s * b - 8, x + s * a + 8, y + s * b + 8), fill=cream) for a in (.2, .5, .8) for b in (.2, .5, .8)]
        elif q == 1: [d.ellipse((x + s / 2 + np.cos(a) * s * .25 - 15, y + s / 2 + np.sin(a) * s * .25 - 15, x + s / 2 + np.cos(a) * s * .25 + 15, y + s / 2 + np.sin(a) * s * .25 + 15), fill=gold if c != gold else cream) for a in np.arange(8) * np.pi / 4]; d.ellipse((x + s / 2 - 15, y + s / 2 - 15, x + s / 2 + 15, y + s / 2 + 15), fill=e)
        elif q == 2: [d.rectangle((x, y + b, x + s, y + b + 9), fill=e) for b in range(6, s, 26)]
        else: d.polygon([(x + s / 2, y + 12), (x + s - 12, y + s / 2), (x + s / 2, y + s - 12), (x + 12, y + s / 2)], fill=e); d.polygon([(x + s / 2, y + 38), (x + s - 38, y + s / 2), (x + s / 2, y + s - 38), (x + 38, y + s / 2)], fill=cream)
        for o in (5, s - 7): [d.line((x + o, y + b, x + o, y + b + 7), fill=cream, width=2) for b in range(2, s, 14)]; [d.line((x + b, y + o, x + b + 7, y + o), fill=cream, width=2) for b in range(2, s, 14)]
a = np.asarray(im.filter(ImageFilter.GaussianBlur(.7))).astype(float); yy, xx = np.mgrid[0:N, 0:N]
weave = 1 + .09 * np.sin(yy * np.pi / 2.0) * (xx < W) + .05 * np.sin(xx * np.pi / 3) * (xx < W) + .06 * r.normal(size=(N, N)); fade = np.asarray(Image.fromarray((r.random((9, 9)) * 255).astype("uint8")).resize((N, N), Image.BICUBIC)).astype(float) / 255
a = a * weave[..., None] * (.80 + .28 * fade[..., None]); Image.fromarray(np.clip(a * .93 + 6, 0, 255).astype("uint8")).save(f"{HERE}/art/m-rug.png")

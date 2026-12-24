"""Outlines of the big letters (Rozha One, SIL Open Font License) as a small file the browser can turn into gold.
usage: python letters.py FONT.woff2 OUT.json"""
import json, sys
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

font = TTFont(sys.argv[1])
glyphs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
S = 1000 / upm


def flat(name, tol=1.1):
    pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen)
    rings, cur = [], []
    def curve(f, a, b):
        # as many points as the bend needs
        t = np.linspace(0, 1, 33); p = np.array([f(x) for x in t])
        d = np.linalg.norm(np.diff(np.diff(p, axis=0), axis=0), axis=1).sum()
        n = int(np.clip(np.ceil(np.sqrt(d / tol) * 1.7), 2, 12))
        return [tuple(f(x)) for x in np.linspace(0, 1, n + 1)[1:]]
    for op, a in pen.value:
        ring = op == "qCurveTo" and a[-1] is None      # a round shape without a single corner
        a = [np.array(p, float) * S for p in a if p is not None]
        if ring:
            cur = [tuple((a[-1] + a[0]) / 2)]
            a = a + [(a[-1] + a[0]) / 2]
        if op == "moveTo": cur = [tuple(a[0])]
        elif op == "lineTo": cur.append(tuple(a[0]))
        elif op == "curveTo":
            p = [np.array(cur[-1])] + a
            cur += curve(lambda t: (1 - t) ** 3 * p[0] + 3 * t * (1 - t) ** 2 * p[1] + 3 * t * t * (1 - t) * p[2] + t ** 3 * p[3], 0, 1)
        elif op == "qCurveTo":
            p0 = np.array(cur[-1])
            for i, c in enumerate(a[:-1]):
                e = a[-1] if i == len(a) - 2 else (c + a[i + 1]) / 2
                q0 = p0
                cur += curve(lambda t: (1 - t) ** 2 * q0 + 2 * t * (1 - t) * c + t * t * e, 0, 1)
                p0 = e
        elif op in ("closePath", "endPath"):
            r = [tuple(np.round(p).astype(int)) for p in cur]
            r = [p for i, p in enumerate(r) if p != r[i - 1]]
            if len(r) > 2: rings.append(r)
    return rings


out = {}
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&.'-":
    n = cmap[ord(ch)]
    out[ch] = [round(font["hmtx"][n][0] * S), [[int(v) for p in r for v in p] for r in flat(n)]]
json.dump(out, open(sys.argv[2], "w"), separators=(",", ":"))
import os
print(len(out), "letters", os.path.getsize(sys.argv[2]) // 1024, "KB", {c: (out[c][0], [len(r) // 2 for r in out[c][1]]) for c in "DEWUTHMSOF"})

"""The letters beyond plain Latin: Polish, Czech, Turkish and other Latin letters, Vietnamese and Cyrillic.
The first page only needs the small Latin fonts; these come with the program.

  python studio/fonts.py      (needs fonttools and brotli, reads the fonts from node_modules)
"""
import os
from fontTools import subset
from fontTools.ttLib import TTFont

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
src = lambda font, part: os.path.join(root, f"node_modules/@fontsource-variable/{font}/files/{font}-{part}-wght-normal.woff2")
span = lambda a, b: set(range(a, b + 1))
VIET = span(0x1EA0, 0x1EF9) | {0x1A0, 0x1A1, 0x1AF, 0x1B0, 0x110, 0x111, 0x128, 0x129, 0x168, 0x169, 0x102, 0x103}
EXT = span(0x100, 0x17F) | {0x18F, 0x259, 0x218, 0x219, 0x21A, 0x21B, 0x1E9E}
CYR = span(0x401, 0x45F) | {0x490, 0x491}

def cut(font, part, want, name):
    f = TTFont(src(font, part)); have = set(f.getBestCmap()) & want
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["kern", "mark", "mkmk", "ccmp", "locl", "liga"]; o.hinting = False; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(f); out = os.path.join(root, f"public/fonts/{name}.woff2"); f.flavor = "woff2"; f.save(out)
    print(f"{name}: {len(have)} letters, {os.path.getsize(out)} bytes")
    r, start, last = [], None, None
    for c in sorted(have) + [None]:
        if start is not None and (c is None or c != last + 1): r.append(f"U+{start:X}" + (f"-{last:X}" if last != start else "")); start = c
        elif start is None: start = c
        last = c
    print("  unicode-range:", ", ".join(r))

cut("unbounded", "latin-ext", EXT, "unbounded-ext"); cut("unbounded", "vietnamese", VIET, "unbounded-viet"); cut("unbounded", "cyrillic", CYR, "unbounded-cyr"); cut("figtree", "latin-ext", EXT, "figtree-ext")

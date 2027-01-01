"""The four fonts of the site, only with the signs it needs. python fonts.py FOLDER_WITH_TTF"""
import sys, os
from fontTools import subset
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/fonts")
LATIN = "U+0020-007E,U+00A0-00FF,U+0131,U+0152,U+0153,U+2013,U+2014,U+2018-201D,U+2022,U+2026,U+20B9,U+2190-2193,U+00D7"
for name, signs in {"baloo": LATIN + ",U+0900-097F,U+200C,U+200D,U+25CC", "young": LATIN, "rethink": LATIN, "mansalva": LATIN}.items():
    subset.main([os.path.join(src, name + ".ttf"), "--unicodes=" + signs, "--layout-features=*", "--no-hinting", "--desubroutinize", "--flavor=woff2", "--output-file=" + os.path.join(out, name + ".woff2")]); print(name, os.path.getsize(os.path.join(out, name + ".woff2")))

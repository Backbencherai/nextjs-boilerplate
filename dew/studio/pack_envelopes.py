"""python studio/pack_envelopes.py IN_FOLDER public/art/"""
import sys, glob, os
from PIL import Image
for p in sorted(glob.glob(sys.argv[1] + "/env-*.png")):
    n = os.path.basename(p)[:-4]
    if n.endswith("-dry"): continue
    m = Image.open(p); m.save(f"{sys.argv[2]}/{n}.webp", quality=84, method=6, alpha_quality=90); print(n, m.size, os.path.getsize(f"{sys.argv[2]}/{n}.webp") // 1024, "KB")

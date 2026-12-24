"""Gets the photos ready: smaller files, and depth maps with a little room around every person,
so that moving the camera stretches the background and never a face. Runs only on this machine.
usage: python photos.py PHOTO_DIR DEPTH_DIR OUT_DIR"""
import glob, os, sys
import numpy as np, cv2
from PIL import Image

src, dep, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
total = 0
for f in sorted(glob.glob(f"{src}/[0-9]*.jpg")):
    k = os.path.basename(f)[:3]
    im = Image.open(f).convert("RGB")
    im.thumbnail((1440, 1440), Image.LANCZOS)
    im.save(f"{out}/{k}.webp", quality=80, method=6)
    d = cv2.imread(f"{dep}/{k}.jpg", 0)
    d = cv2.GaussianBlur(cv2.dilate(d, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), (0, 0), 1.3)
    Image.fromarray(d).save(f"{out}/{k}-d.webp", quality=90, method=6)
    total += os.path.getsize(f"{out}/{k}.webp") + os.path.getsize(f"{out}/{k}-d.webp")
print(len(glob.glob(f"{out}/*-d.webp")), "photos", total // 1024, "KB")

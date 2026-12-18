"""Prepare the photos for ADASHI.

usage: python3 scripts/photos.py FOLDER_OF_PHOTOS

Takes every .jpg/.jpeg/.png in the folder, in name order, and writes
public/photos/full/000.jpg, 001.jpg, …  (1500px long side, 2000px for the hero photos)
public/photos/thumbs/000.jpg, …         (520px)
The numbers are what app/content.ts refers to.
"""
import os, sys
from PIL import Image, ImageOps

src = sys.argv[1]
HERO = {"038", "042"}
root = os.path.join(os.path.dirname(__file__), "..", "public", "photos")
for sub in ("full", "thumbs"):
    os.makedirs(os.path.join(root, sub), exist_ok=True)

files = sorted(f for f in os.listdir(src) if f.lower().endswith((".jpg", ".jpeg", ".png")))
for i, name in enumerate(files):
    key = f"{i:03d}"
    im = ImageOps.exif_transpose(Image.open(os.path.join(src, name))).convert("RGB")
    big = im.copy()
    side = 2000 if key in HERO else 1500
    big.thumbnail((side, side), Image.LANCZOS)
    big.save(os.path.join(root, "full", key + ".jpg"), quality=82, optimize=True, progressive=True)
    small = im.copy()
    small.thumbnail((520, 520), Image.LANCZOS)
    small.save(os.path.join(root, "thumbs", key + ".jpg"), quality=76, optimize=True, progressive=True)
    print(key, "←", name)
print(f"{len(files)} photos ready")

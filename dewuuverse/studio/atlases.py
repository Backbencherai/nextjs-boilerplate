"""The twelve rooms behind the windows on one picture, and the signs of the town."""
import glob, os, sys
import numpy as np, cv2, bpy
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOMS = sys.argv[1]; PUB = f"{HERE}/../public/roof"
def read(f): im = bpy.data.images.load(f); im.colorspace_settings.name = "Non-Color"; w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1, :, :3].copy(); bpy.data.images.remove(im); return a
fs = sorted(glob.glob(ROOMS + "/flats-*.exr")); ims = []
for f in fs: a = read(f); m = np.percentile(a.max(-1), 90); a = a / m * .62; a = a / (1 + np.maximum(a.max(-1, keepdims=True) - .6, 0) * .9); ims.append(cv2.resize(np.sqrt(np.clip(a, 0, 1)), (256, 225), interpolation=cv2.INTER_AREA))
s = np.concatenate([np.concatenate(ims[i:i + 4], 1) for i in range(0, 12, 4)]); Image.fromarray((s * 255).astype("uint8")).save(f"{PUB}/flats.webp", quality=74, method=6)
im = Image.open(f"{HERE}/art/signs-old.png").convert("RGBA"); im.save(f"{PUB}/signs.webp", quality=72, method=6, alpha_quality=70); print({f: os.path.getsize(f"{PUB}/{f}") // 1024 for f in ("flats.webp", "signs.webp")}, s.shape)

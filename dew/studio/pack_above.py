"""Packs the clouds from above.  python studio/pack_above.py folder/above-3072.raw public/sky/above.webp
   Cool shadows, warm lights; stored like the garden: the root of x / (1 + x)."""
import sys, os, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from heaps import raw
r = raw(sys.argv[1]); x = cv2.resize(r[..., :3], (2560, 1706), interpolation=cv2.INTER_AREA); l = (x * [.2126, .7152, .0722]).sum(-1, keepdims=True); k = np.clip((np.log2(l + 1e-6) + 4.6) / 3.4, 0, 1); k = k * k * (3 - 2 * k)
x = x * (np.array([.74, .84, 1.14]) * (1 - k) + np.array([1.24, .99, .82]) * k); m = (x * [.2126, .7152, .0722]).sum(-1, keepdims=True); x = np.maximum(m + (x - m) * 1.12, 0) * 5.2; e = (28 - (np.arange(len(x)) + .5) / len(x) * 100)[:, None, None]
# the farther down one looks, the more of the blue shadow of the morning there is
x = x * (1 - .30 * np.clip((-e - 18) / 40, 0, 1)); y = np.sqrt(x / (1 + x)); q = (np.clip(y, 0, 1) * 255 + .5).astype(np.uint8)
# where the clouds have a hole one sees the ground: cloud grows over it
f = q.astype(np.float32); hole = ((f[..., 1] > f[..., 0] * 1.25) & (f[..., 1] > f[..., 2] * .68) & (e[:, 0] < -20)).astype(np.uint8); hole = cv2.dilate(cv2.morphologyEx(hole, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((13, 13), np.uint8)); print("holes", int(hole.sum()))
if hole.any(): z = cv2.inpaint(q, hole, 9, cv2.INPAINT_TELEA); k2 = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 5)[..., None]; q = (q * (1 - k2) + cv2.GaussianBlur(z, (0, 0), 6) * k2 + .5).astype(np.uint8)
Image.fromarray(q).save(sys.argv[2], quality=84, method=6); print(os.path.getsize(sys.argv[2]) // 1024, "KB", np.percentile(x, [5, 50, 95]).round(3))

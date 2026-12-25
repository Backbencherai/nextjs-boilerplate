"""Turns the picture of the words into one that says how deep a groove is: python words.py IN.png OUT.webp
Every dot holds the distance to the edge of its letter, so the letters stay sharp from close up."""
import sys
import cv2, numpy as np
from PIL import Image
a = cv2.imread(sys.argv[1], 0); s = 2; spread = 14.0
inside = cv2.distanceTransform((a > 127).astype(np.uint8), cv2.DIST_L2, 5); outside = cv2.distanceTransform((a <= 127).astype(np.uint8), cv2.DIST_L2, 5); d = np.where(a > 127, inside - .5, .5 - outside) + 0.0
edge = (a > 0) & (a < 255); d = np.where(edge, a / 255. - .5, d)      # the soft edge of the browser knows it better
h, w = a.shape; q = cv2.resize(d.astype(np.float32), (w // s, h // s), interpolation=cv2.INTER_AREA); v = np.clip(q / spread * .5 + .5, 0, 1); Image.fromarray((v * 255 + .5).astype(np.uint8)).save(sys.argv[2], quality=int(sys.argv[3]) if len(sys.argv) > 3 else 78, method=6)
import os; print(v.shape, os.path.getsize(sys.argv[2]) // 1024, "KB")

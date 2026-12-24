"""All little rooms on one picture. usage: python sheet_rooms.py ROOMS_DIR OUT.jpg [exposure]"""
import sys, glob
import numpy as np, cv2, bpy


def read(f):
    im = bpy.data.images.load(f); im.colorspace_settings.name = "Non-Color"; w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1, :, :3].copy(); bpy.data.images.remove(im); return a


if __name__ == "__main__":
    fs = sorted(glob.glob(sys.argv[1] + "/*.exr")); k = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0; ims = []
    for f in fs:
        a = read(f) * k; print(f.split("/")[-1], a.shape, "median", round(float(np.median(a.max(-1))), 3), "bright", round(float(np.percentile(a.max(-1), 99)), 2)); a = a / (1 + a.max(-1, keepdims=True) * .35); a = np.clip(a, 0, 1) ** (1 / 2.2)
        a = cv2.resize(a, (400, round(400 * a.shape[0] / a.shape[1]))); a = np.pad(a, ((0, 352 - a.shape[0]), (4, 4), (0, 0))); ims.append(a)
    while len(ims) % 4: ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(sys.argv[2], (np.concatenate([np.concatenate(ims[i:i + 4], 1) for i in range(0, len(ims), 4)])[..., ::-1] * 255).astype(np.uint8))

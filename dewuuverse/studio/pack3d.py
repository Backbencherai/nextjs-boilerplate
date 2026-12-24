"""Writes rooms for the browser: one small binary per room (shapes) and WebP pictures (light)."""
import json, os, struct
import numpy as np
from PIL import Image


def binary(path, meshes):
    """meshes: {name: {attribute: array}}; positions are kept to a fifth of a millimetre"""
    head, blob = {}, b""
    def put(a):
        nonlocal blob
        blob += b"\0" * (-len(blob) % 4)
        at = len(blob); blob += a.tobytes()
        return at
    for name, m in meshes.items():
        P = m["P"]; lo, hi = P.min(0), P.max(0)
        span = np.maximum(hi - lo, 1e-6)
        q = np.round((P - lo) / span * 65535).astype(np.uint16)
        N = np.round(np.clip(m["N"], -1, 1) * 127).astype(np.int8)
        e = {"count": len(P), "lo": [round(float(x), 5) for x in lo], "span": [round(float(x), 5) for x in span], "P": put(q), "N": put(N)}
        if "U" in m: e["U"] = put(m["U"].astype(np.float16))
        if "L" in m: e["L"] = put(np.round(np.clip(m["L"], 0, 1) * 65535).astype(np.uint16))
        if "M" in m: e["M"] = put(m["M"].astype(np.uint8))
        if "G" in m: e["G"] = put(m["G"].astype(np.uint16))
        for k in "CAB":
            if k in m: e[k] = put(m[k].astype(np.uint8))
        F = m["F"].astype(np.uint32)
        wide = len(P) > 65535
        e["F"] = put(F.astype(np.uint32 if wide else np.uint16)); e["tris"] = len(F); e["wide"] = wide
        head[name] = e
    j = json.dumps(head, separators=(",", ":")).encode()
    j += b" " * (-(len(j) + 4) % 4)
    with open(path, "wb") as f: f.write(struct.pack("<I", len(j)) + j + blob)
    print("wrote", path, os.path.getsize(path) // 1024, "KB")


def light(path, a, size=None, q=80, top=None):
    """linear light to a picture: square root curve, brightest useful value at white. returns that value"""
    import cv2
    a = np.asarray(a, np.float32)
    if size: a = cv2.resize(a, size, interpolation=cv2.INTER_AREA)
    top = float(top or np.percentile(a.max(-1), 99.8))
    b = np.sqrt(np.clip(a / top, 0, 1))
    b = (b * 255 + np.random.default_rng(1).random(b.shape) * .8 + .1).astype(np.uint8)
    Image.fromarray(b[::-1]).save(path, quality=q, method=6)
    print("wrote", path, b.shape[:2], os.path.getsize(path) // 1024, "KB  white =", round(top, 3))
    return round(top, 4)

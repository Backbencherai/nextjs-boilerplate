"""room.npy -> the half of the room that lies above the table, as a disc of equal areas (public/art/room.webp), and the soft light that comes from it (numbers for src/world/light.ts)"""
import sys, math, numpy as np, cv2
src, out = sys.argv[1], sys.argv[2]; a = np.load(src).astype(np.float32); H, W = a.shape[:2]; N = 384; MOST = 12.0
def look(d):  # directions in the coordinates of the site: y up, -z away from the viewer
    az = np.arctan2(d[..., 0], -d[..., 2]); el = np.arcsin(np.clip(d[..., 1], -1, 1)); u = ((az / (2 * math.pi) + .5) * W - .5) % W; v = (.5 - el / math.pi) * H - .5; b = np.concatenate([a, a[:, :2]], 1); return cv2.remap(b, u.astype(np.float32), np.clip(v, 0, H - 1).astype(np.float32), cv2.INTER_LINEAR)
g = (np.arange(N) + .5) / N * 2 - 1; x, z = np.meshgrid(g, g); r = np.sqrt(x * x + z * z); k = np.minimum(1, .995 / np.maximum(r, 1e-6)); x, z = x * k, z * k; y = 1 - (x * x + z * z); s = np.sqrt(1 + y); c = look(np.stack([x * s, y, z * s], -1)); e = np.sqrt(np.clip(c / MOST, 0, 1))
cv2.imwrite(out, (e[:, :, ::-1] * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])
# what a small piece of paper gets from the upper half, for every way it can face: nine numbers for each colour
n = 200000; i = np.arange(n) + .5; yy = i / n; ph = i * 2.39996323; q = np.sqrt(1 - yy * yy); d = np.stack([np.cos(ph) * q, yy, np.sin(ph) * q], -1); L = look(d.reshape(400, 500, 3)).reshape(-1, 3); X, Y, Z = d.T
B = np.stack([np.full(n, .282095), .488603 * Y, .488603 * Z, .488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, .315392 * (3 * Z * Z - 1), 1.092548 * X * Z, .546274 * (X * X - Y * Y)], 1); K = np.array([math.pi] + [2.094395] * 3 + [.785398] * 5); C = (B.T @ L) * (2 * math.pi / n) * K[:, None]
def E(nx, ny, nz): X, Y, Z = np.array([nx, ny, nz]) / math.sqrt(nx * nx + ny * ny + nz * nz); return np.array([.282095, .488603 * Y, .488603 * Z, .488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, .315392 * (3 * Z * Z - 1), 1.092548 * X * Z, .546274 * (X * X - Y * Y)]) @ C
print("up", E(0, 1, 0).round(3), "window", E(-.7, .2, -.6).round(3), "me", E(0, .1, 1).round(3), "down", E(0, -1, 0).round(3)); print("[" + ", ".join("[" + ", ".join(f"{v:.4f}" for v in row) + "]" for row in C) + "]")

import sys, cv2, numpy as np; out, n = sys.argv[1], int(sys.argv[2]); row = int(sys.argv[3]) if len(sys.argv) > 3 else n; a = [cv2.imread(f"{out}.{i}.png") for i in range(n)]
while len(a) % row: a.append(np.zeros_like(a[0]))
cv2.imwrite(out, np.concatenate([np.concatenate(a[i:i + row], 1) for i in range(0, len(a), row)], 0), [1, 90])

"""From light to a picture: the curve bends bright colours towards white the way film does (after AgX)."""
import numpy as np
A = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]]); B = np.linalg.inv(A)
def film(x, ev=0, sat=1.0, power=1.0, tint=(1, 1, 1), lift=0.0):
    """linear light in, sRGB 0..1 out"""
    x = np.maximum(x[..., :3], 1e-10) * 2 ** ev * np.array(tint); x = np.maximum(x @ A.T, 1e-10); x = (np.clip(np.log2(x), -12.47393, 4.026069) + 12.47393) / 16.499999
    y = 15.5 * x ** 6 - 40.14 * x ** 5 + 31.96 * x ** 4 - 6.868 * x ** 3 + .4298 * x ** 2 + .1191 * x - .00232; y = np.clip(y, 0, 1) ** power; l = (y * [.2126, .7152, .0722]).sum(-1, keepdims=True); y = l + (y - l) * sat
    return np.clip(np.clip(y @ B.T, 0, 1) * (1 - lift) + lift, 0, 1)

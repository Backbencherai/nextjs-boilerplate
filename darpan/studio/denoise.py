"""Blender's own denoiser (Intel Open Image Denoise), called directly."""
import ctypes, glob, os
import numpy as np
import bpy

_lib = None


def lib():
    global _lib
    if _lib is None:
        import sysconfig
        d = os.path.join(sysconfig.get_paths()["platlib"], "bpy", "lib")
        for n in sorted(glob.glob(d + "/libtbb.so*")): 
            try: ctypes.CDLL(n, mode=ctypes.RTLD_GLOBAL)
            except OSError: pass
        for n in ("libOpenImageDenoise_core.so.2.5.0", "libOpenImageDenoise.so.2"):
            f = os.path.join(d, n)
            if os.path.exists(f): _lib = ctypes.CDLL(f, mode=ctypes.RTLD_GLOBAL)
        V, C, S, I = ctypes.c_void_p, ctypes.c_char_p, ctypes.c_size_t, ctypes.c_int
        _lib.oidnNewDevice.restype = V; _lib.oidnNewDevice.argtypes = [I]
        _lib.oidnCommitDevice.argtypes = [V]
        _lib.oidnNewFilter.restype = V; _lib.oidnNewFilter.argtypes = [V, C]
        _lib.oidnSetSharedFilterImage.argtypes = [V, C, V, I, S, S, S, S, S]
        _lib.oidnSetFilterBool.argtypes = [V, C, ctypes.c_bool]
        _lib.oidnCommitFilter.argtypes = [V]; _lib.oidnExecuteFilter.argtypes = [V]
        _lib.oidnGetDeviceError.restype = I; _lib.oidnGetDeviceError.argtypes = [V, ctypes.POINTER(C)]
        _lib.oidnReleaseFilter.argtypes = [V]; _lib.oidnReleaseDevice.argtypes = [V]
    return _lib


def denoise(img, kind=b"RT"):
    """img: height x width x 3, linear light"""
    L = lib()
    a = np.ascontiguousarray(img, np.float32)
    out = np.zeros_like(a)
    h, w, _ = a.shape
    d = L.oidnNewDevice(1)          # the processor
    L.oidnCommitDevice(d)
    f = L.oidnNewFilter(d, kind)
    L.oidnSetSharedFilterImage(f, b"color", a.ctypes.data, 3, w, h, 0, 0, 0)
    L.oidnSetSharedFilterImage(f, b"output", out.ctypes.data, 3, w, h, 0, 0, 0)
    if kind == b"RT": L.oidnSetFilterBool(f, b"hdr", True)
    L.oidnCommitFilter(f); L.oidnExecuteFilter(f)
    msg = ctypes.c_char_p()
    if L.oidnGetDeviceError(d, ctypes.byref(msg)): raise RuntimeError(msg.value)
    L.oidnReleaseFilter(f); L.oidnReleaseDevice(d)
    return out

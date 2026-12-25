"""A quick look at a machine: python look.py heart out.png azimuth height distance fov samples [w h] [tags to leave out]"""
import sys, math
import numpy as np
import stage as T
import bpy
from models import whole

name, out = sys.argv[1:3]; az, h, dist, fov, spp = map(float, sys.argv[3:8]); w, hh = (int(sys.argv[8]), int(sys.argv[9])) if len(sys.argv) > 9 else (500, 640); no = set(sys.argv[10].split(",")) if len(sys.argv) > 10 else set()
s = T.reset(int(spp), 4)
whole(name, keep=lambda p: p["tag"] not in no)
wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (.012, .008, .01, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 1
T.light("AREA", "top", (0, 3.4, 1.6), (1, .95, .88), 90, 2.6, (0, 0, 0), size_y=1.3)
T.light("AREA", "left", (-3, .6, 1.8), (1, .93, .85), 60, .5, (0, 0, 0), size_y=3)
T.light("AREA", "right", (3, .2, 1.2), (1, .8, .75), 40, .5, (0, 0, 0), size_y=3)
T.light("AREA", "back", (1.4, 1.2, -3), (.9, .9, 1), 60, .6, (0, 0, 0), size_y=2.4)
T.light("AREA", "front", (0, -.4, 5), (1, .9, .85), 14, 2.4, (0, 0, 0), size_y=2.4)
a = math.radians(az); T.camera((dist * math.sin(a), h, dist * math.cos(a)), (0, .1, 0), fov, w, hh)
T.shoot(out, int(spp))

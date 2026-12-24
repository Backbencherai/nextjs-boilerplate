"""Test pictures. usage: python look.py OUT.jpg VIEW [samples] [w] [h] [what]"""
from film_set import *
import street, json, time
out, view, spp, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
VIEW = {"roof": ((0, 12.15, 1.4), (0, 4.9, -20.0), 50), "walk": ((.6, 2.2, -6), (-.6, 2.9, -30), 62), "low": ((-.8, 1.1, -30), (.6, 3.4, -52), 66), "umb": ((0, 2.0, -58), (0, 4.6, -80), 66), "wall": ((3.2, 3.0, -9), (-5.5, 3.9, -14.5), 60), "back": ((0, 4.5, -62), (0, 4.0, -30), 60), "high": ((0, 16, 12), (0, 0, -40), 55), "wallr": ((-3.2, 2.6, -31), (5.5, 3.6, -37.5), 62)}
t = time.time(); table = json.load(open(f"{ART}/signs.json")); g = street.build(table)
s = reset(spp, 5); s.cycles.sample_clamp_indirect = 4; world((.035, .055, .11), .35 if view != "dark" else 1); a = g.arrays()
put_geo("street", g, arrays=a); rope("wires", g.wires); shops_simple(g); put_lights(g, table=table)
s.view_settings.look = "None"; at, to, fov = VIEW[view]; camera(at, to, fov, w, h); print("built", round(time.time() - t, 1))
s.render.image_settings.quality = 92; shoot(out + ".png", spp, exposure=float(os.environ.get("EV", "0")))

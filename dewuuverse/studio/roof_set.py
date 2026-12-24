"""Lights the roof in Blender. python roof_set.py look OUT.png shot samples [picture for the cloth]"""
import sys, os
from film_set import *
import roof as RF
from kit import hexc

FLAME = (1.0, .46, .13)
SHOTS = {  # where the eye is, what it looks at, field of view, width, height
    "seat": ((-.85, 1.95, 5.05), (-.02, 1.82, -5), 57, 412, 915), "wide": ((-1.2, 1.85, 5.0), (.35, 1.75, -5), 46, 1100, 560), "above": ((-7, 7.5, 11), (0, .6, -1.4), 48, 900, 700), "left": ((1.6, 1.6, 1.2), (-5, .9, -1.2), 60, 700, 700), "screen": ((.8, 1.5, -1.0), (0, 2.3, -5), 70, 700, 700)}


def geo(g):
    P, N, U, C, M_, K, F = g.arrays(); return put_geo("roof", g, None, None, (P, N, U, C, M_, K, F))


def lights(g, k=1.0):
    for i, s in enumerate(g.strings): pass
    m = glow("bulbs", (1, .62, .27), 60 * k)
    import shapes as S
    q = Geo(); [q.mesh(S.ball(.026, "metal", seg=6, rings=4), (1, 1, 1), True, S.move(*b["at"])) for b in g.bulbs if b["id"] == "string"]; P, N, U, C, M_, K, F = q.arrays(); mesh_object("bulbs", P, N, U, F, [m], np.zeros(len(F), int))
    for b in g.bulbs:
        if b["id"] == "door": light("POINT", "door", b["at"] - [0, .05, .02], b["col"], 26 * k, .05)
    for i, f in enumerate(g.flames): light("POINT", f"flame{i}", f + [0, .02, 0], FLAME, 1.5 * k, .012)
    for i, q in enumerate(g.kandils): light("POINT", f"kandil{i}", q["at"], KANDIL[q["c"]], 12 * k, .15)


def night(k=1.0):
    """blue from above, the orange of the city from the side"""
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; b = n["Background"]; c = n.new("ShaderNodeTexCoord"); s = n.new("ShaderNodeSeparateXYZ"); r = n.new("ShaderNodeValToRGB"); m = n.new("ShaderNodeMapRange"); m.inputs[1].default_value = -1; m.inputs[2].default_value = 1
    l.new(c.outputs["Generated"], s.inputs[0]); l.new(s.outputs[2], m.inputs[0]); l.new(m.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs[0]); e = r.color_ramp.elements; e[0].position = .0; e[0].color = (.16, .07, .03, 1); e[1].position = 1; e[1].color = (.030, .045, .115, 1)
    for p, col in ((.44, (.30, .13, .05, 1)), (.52, (.20, .10, .075, 1)), (.62, (.055, .050, .095, 1))): x = r.color_ramp.elements.new(p); x.color = col
    b.inputs[1].default_value = .55 * k


def cloth(img=None, power=3.0):
    """the cloth with the film on it"""
    x, y, z = RF.SCREEN["at"]; w, h = RF.SCREEN["w"] / 2, RF.SCREEN["h"] / 2; P = np.array([(x - w, y - h, z), (x + w, y - h, z), (x + w, y + h, z), (x - w, y + h, z)]); F = np.array([[0, 1, 2], [0, 2, 3]])
    m = bpy.data.materials.new("film"); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (.8, .78, .74, 1); b.inputs["Roughness"].default_value = 1; b.inputs["Emission Color"].default_value = (1, 1, 1, 1); b.inputs["Emission Strength"].default_value = power
    if img: t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(img); u = n.new("ShaderNodeUVMap"); u.uv_map = "map"; l.new(u.outputs[0], t.inputs[0]); l.new(t.outputs[0], b.inputs["Emission Color"])
    return mesh_object("cloth", P, np.tile([0, 0, 1.0], (4, 1)), np.array([[0, 0], [1, 0], [1, 1], [0, 1.0]]), F, [m], [0, 0])


if __name__ == "__main__":
    out, shot, spp = sys.argv[2], sys.argv[3], int(sys.argv[4]); s = reset(spp, 5); s.view_settings.view_transform = "AgX"; g = RF.build(); geo(g); rope("wires", g.wires); lights(g); night(); img = sys.argv[5] if len(sys.argv) > 5 else None  # any wide picture for the cloth; without one it stays white
    cloth(img, 2.2); at, to, fov, w, h = SHOTS[shot]; camera(at, to, fov, w, h)
    if w > h: bpy.context.scene.camera.data.sensor_fit = "VERTICAL"
    shoot(out, spp, 1.1)

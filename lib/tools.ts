import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type ToolKind = "tennis" | "badminton" | "squash" | "padel" | "pickleball" | "bat" | "stick";
/** How far beyond the hand each tool meets the ball. */
export const sweet: Record<ToolKind, number> = { tennis: 0.46, badminton: 0.5, squash: 0.48, padel: 0.26, pickleball: 0.22, bat: 0.56, stick: 0.52 };

const tint = (g: THREE.BufferGeometry, color: string) => {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
const rod = (r0: number, r1: number, y0: number, y1: number, c: string, sx = 1) => tint(new THREE.CylinderGeometry(r1, r0, y1 - y0, 8).scale(sx, 1, 1).translate(0, (y0 + y1) / 2, 0), c);

function strung(length: number, head: [number, number], frame: string, grip: string, wire: number, shaft: number) {
  const [w, h] = head, cy = length - h / 2 - 0.1, g = [
    rod(0.016, 0.015, -0.1, 0.12, grip),
    tint(new THREE.TorusGeometry(1, wire / w * 2, 6, 36).scale(w / 2, h / 2, w / 2).translate(0, cy, 0), frame),
  ];
  const foot = cy - h / 2;
  if (shaft) g.push(rod(shaft, shaft, 0.1, foot, frame));
  else for (const s of [-1, 1]) g.push(tint(new THREE.CylinderGeometry(wire, wire, foot - 0.1 + 0.05, 6).rotateZ(s * -0.2).translate(s * 0.025, (foot + 0.13) / 2, 0), frame));
  for (let i = -5; i <= 5; i++) {
    const x = (i / 6) * (w / 2), y = (i / 6) * (h / 2);
    g.push(tint(new THREE.BoxGeometry(0.0035, h * Math.sqrt(1 - (i / 6) ** 2), 0.002).translate(x, cy, 0), "#e9ecea"));
    g.push(tint(new THREE.BoxGeometry(w * Math.sqrt(1 - (i / 6) ** 2), 0.0035, 0.002).translate(0, cy + y, 0), "#e9ecea"));
  }
  return mergeGeometries(g);
}
function paddle(length: number, w: number, h: number, round: number, face: string, edge: string) {
  const s = new THREE.Shape(), y0 = length - h - 0.08, r = round;
  s.moveTo(-w / 2 + r, y0); s.lineTo(w / 2 - r, y0); s.quadraticCurveTo(w / 2, y0, w / 2, y0 + r); s.lineTo(w / 2, y0 + h - r);
  s.quadraticCurveTo(w / 2, y0 + h, w / 2 - r, y0 + h); s.lineTo(-w / 2 + r, y0 + h); s.quadraticCurveTo(-w / 2, y0 + h, -w / 2, y0 + h - r); s.lineTo(-w / 2, y0 + r); s.quadraticCurveTo(-w / 2, y0, -w / 2 + r, y0);
  const body = (d: number, k: number, c: string) => { const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -d / 2); if (k !== 1) e.translate(0, -y0 - h / 2, 0).scale(k, k, 1).translate(0, y0 + h / 2, 0); return tint(e, c); };
  return mergeGeometries([rod(0.017, 0.016, -0.08, y0 + 0.02, "#1a1d20"), body(0.014, 1, edge), body(0.018, 0.93, face)]);
}

const made = new Map<ToolKind, THREE.BufferGeometry>();
/** The handle runs up the y axis with the hand at the origin; the face looks along z. */
export function tool(kind: ToolKind): THREE.BufferGeometry {
  const hit = made.get(kind);
  if (hit) return hit.clone();
  let g: THREE.BufferGeometry;
  if (kind === "tennis") g = strung(0.685, [0.26, 0.34], "#d7362b", "#15181b", 0.011, 0);
  else if (kind === "badminton") g = strung(0.675, [0.2, 0.25], "#e8f0f4", "#c8f03c", 0.005, 0.004);
  else if (kind === "squash") g = strung(0.685, [0.21, 0.3], "#2f6fd0", "#15181b", 0.009, 0);
  else if (kind === "padel") g = paddle(0.455, 0.26, 0.28, 0.11, "#1b2024", "#e8a317");
  else if (kind === "pickleball") g = paddle(0.4, 0.2, 0.24, 0.045, "#1d6fd1", "#f2f4f3");
  else if (kind === "bat") g = mergeGeometries([
    rod(0.018, 0.017, -0.16, 0.14, "#b3202a"),
    tint(new THREE.BoxGeometry(0.108, 0.56, 0.03).translate(0, 0.42, 0.005), "#e4c793"),
    tint(new THREE.CylinderGeometry(0.035, 0.05, 0.54, 3, 1).rotateY(Math.PI).scale(1, 1, 0.75).translate(0, 0.42, -0.018), "#d9b87f"),
    tint(new THREE.BoxGeometry(0.106, 0.12, 0.004).translate(0, 0.52, 0.022), "#1f5fae"),
  ]);
  else g = mergeGeometries([
    rod(0.018, 0.017, -0.34, 0.1, "#15181b"),
    rod(0.015, 0.018, 0.1, 0.5, "#f0a417", 1.5),
    tint(new THREE.TorusGeometry(0.05, 0.019, 7, 14, Math.PI).rotateZ(Math.PI).rotateY(-Math.PI / 2).translate(0, 0.5, 0.05), "#f0a417"),
  ]);
  made.set(kind, g);
  return g.clone();
}

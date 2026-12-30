import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { POSE, ROW, solve, Squad, type Body, type Look, type Place, type Reach } from "./athlete";
import { Director } from "./direct";
import type { Member, V3 } from "./plays";
import type { Sport } from "./sports";
import { ballTexture } from "./textures";
import { tool, type ToolKind } from "./tools";

const skins = ["#a87350", "#c2906a", "#8f5d3f", "#d2a27c", "#9b6848", "#b67f5a", "#c99a74", "#7f5238"];
const house: [[string, string, string], [string, string, string]] = [["#f0a417", "#1c2b52", "#ffffff"], ["#5a2ea6", "#f3f3f3", "#f0a417"]];

const tint = (g: THREE.BufferGeometry, color: string) => {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
/** Things worn, drawn once around the resting body and then carried by a bone. */
type Gear = { bone: number; geo: THREE.BufferGeometry };
type GearKind = "bat" | "keeper" | "goalie" | "skate";
const wears = (kit: string, m: Member): GearKind | null =>
  m.special === "skate" ? "skate"
  : kit === "cricket" || kit === "box" ? (m.tool === "bat" ? "bat" : m.hold === "keeper" ? "keeper" : null)
  : m.hold !== "keeper" ? null : kit === "hockey" ? "bat" : kit === "football" || kit === "futsal" ? "goalie" : null;
function gearFor(kind: GearKind, b: Body): Gear[] {
  const at = (i: number) => [b.bind[i * 3], b.bind[i * 3 + 1], b.bind[i * 3 + 2]] as const;
  const out: Gear[] = [];
  if (kind === "skate") {
    for (const f of [16, 20]) {
      const [x, , z] = at(f), g = [
        tint(new THREE.BoxGeometry(0.03, 0.04, 0.27).translate(x, -0.03, z + 0.07), "#15181b"),
        ...[-0.055, 0.03, 0.115, 0.2].map((o) => tint(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 14).rotateZ(Math.PI / 2).translate(x, -0.054, z + o), "#c8f03c")),
      ];
      out.push({ bone: f, geo: mergeGeometries(g) });
    }
    return out;
  }
  // Gloves, along the line of the forearm.
  const wide = kind === "bat" ? 1 : kind === "keeper" ? 1.35 : 1.12, [palm, cuff] = kind === "bat" ? ["#f1f2ee", "#16366e"] : kind === "keeper" ? ["#c8f03c", "#1b2a4a"] : ["#eef0ec", "#1b2a4a"];
  for (const [arm, hand] of [[8, 9], [12, 13]]) {
    const [x, y, z] = at(hand), [x0, y0, z0] = at(arm), d = new THREE.Vector3(x - x0, y - y0, z - z0).normalize();
    const g = mergeGeometries([
      tint(new THREE.SphereGeometry(1, 14, 10).scale(0.045 * wide, 0.052 * wide, 0.036 * wide).translate(0, 0.05, 0), palm),
      tint(new THREE.CylinderGeometry(0.043, 0.038, 0.05, 14).translate(0, -0.002, 0), cuff),
    ]);
    out.push({ bone: hand, geo: g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(x, y, z) });
  }
  if (kind === "goalie") return out;
  // Leg pads, buckled over the shin.
  for (const [k, a] of [[15, 16], [19, 20]]) {
    const [x, y1, z1] = at(k), [x2, y0, z0] = at(a), h = y1 - y0 + 0.13, x0 = (x + x2) / 2, z = (z1 + z0) / 2 + 0.035;
    const roll = (o: number, r: number, c: string) => tint(new THREE.CapsuleGeometry(r, h - r * 2, 4, 10).scale(1, 1, 0.7).translate(x0 + o, (y0 + y1) / 2 + 0.02, z + 0.045 - Math.abs(o) * 0.5), c);
    const knee = tint(new THREE.CapsuleGeometry(0.046, 0.05, 6, 12).rotateZ(Math.PI / 2).scale(1, 1.15, 0.62).translate(x0, y1 + 0.004, z + 0.05), "#f4f5f2");
    out.push({ bone: k, geo: mergeGeometries([roll(0, 0.036, "#f4f5f2"), roll(-0.052, 0.033, "#e9ebe6"), roll(0.052, 0.033, "#e9ebe6"), knee]) });
  }
  const [hx, hy, hz] = at(5);
  if (kind === "bat") {
    // Helmet: a close shell, higher at the brow than at the neck, with a peak, side guards and a steel grille.
    const shell = "#16366e", steel = "#59646d", y = hy + 0.085, z = hz - 0.002, g = [
      tint(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.1, 0.108, 0.127).rotateX(-0.22).translate(hx, y, z), shell),
      tint(new THREE.CylinderGeometry(0.094, 0.1, 0.009, 24, 1, false, -Math.PI * 0.36, Math.PI * 0.72).scale(1, 1, 1.72).rotateX(0.05).translate(hx, y + 0.012, z), shell),
    ];
    for (const a of [0.3, 1.18]) g.push(tint(new THREE.CylinderGeometry(0.099, 0.094, 0.085, 10, 1, true, Math.PI * a, Math.PI * 0.52).scale(1, 1, 1.12).translate(hx, y - 0.04, z), shell));
    for (let i = 0; i < 4; i++) g.push(tint(new THREE.TorusGeometry(0.098, 0.0028, 6, 24, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 1.42 - i * 0.03).translate(hx, y - 0.022 - i * 0.027, z), steel));
    for (const o of [-0.036, 0.036]) g.push(tint(new THREE.CylinderGeometry(0.0028, 0.0028, 0.085, 6).translate(hx + o, y - 0.062, z + 0.127), steel));
    out.push({ bone: 5, geo: mergeGeometries(g) });
  }
  return out;
}

const BALL = 0.0026;
/** Players, equipment in hand and ball for one sport, all in metres. */
export class Show {
  readonly root = new THREE.Group();
  readonly director: Director;
  readonly ball: V3 = [0, 0, 0];
  private squads: { squad: Squad; who: number[] }[] = [];
  private tools: { mesh: THREE.InstancedMesh; who: number[]; kind: ToolKind }[] = [];
  private gear: { mesh: THREE.InstancedMesh; bone: number; rows: [Squad, number][] }[] = [];
  private grips: Float32Array;
  private pose = new Float32Array(POSE);
  private place: Place = { x: 0, z: 0, yaw: 0, k: 1 };
  private reach: Reach = { x: 0, y: 0, z: 0, r: 0, l: 0, len: 0 };
  private ballMesh: THREE.Mesh | null = null;
  private trail: THREE.Mesh | null = null;
  private spin = new THREE.Vector3();
  private last: V3 = [0, 0, 0];
  private size = 0;

  constructor(readonly sport: Sport, bodies: { m: Body; f: Body }, folds: boolean) {
    const d = (this.director = new Director(sport)), cast = d.cast, play = d.play, kits = play.colours ?? house;
    this.grips = new Float32Array(cast.length * 6);
    for (const sex of ["m", "f"] as const) {
      const who = cast.flatMap((m, i) => ((m.sex ?? "m") === sex ? [i] : []));
      if (!who.length) continue;
      const squad = new Squad(bodies[sex], who.length, folds);
      who.forEach((i, n) => {
        const m = cast[i], [shirt, shorts, trim] = m.team === 2 ? ["#f4f5f2", "#15181b", "#15181b"] : kits[m.team];
        const goalie = m.hold === "keeper" && sport.kit !== "cricket" && sport.kit !== "box";
        const mates = cast.slice(0, i).filter((o) => o.team === m.team).length;
        const look: Look = {
          shirt: goalie ? (m.team ? "#35c46a" : "#ff7a3c") : shirt, shorts: goalie ? "#15181b" : shorts, trim: goalie ? "#15181b" : trim,
          skin: skins[(i * 5 + (i >> 2)) % skins.length], gloves: { bat: 1, goalie: 1, keeper: 2, skate: 0 }[wears(sport.kit, m) ?? "skate"], number: m.team === 2 ? 100 : ((mates * 7) % 23) + 1, sock: play.sock || 1, stripe: m.team === 2 ? 0 : 1 - (m.team % 2) + (sport.kit === "football" && m.team === 1 ? 2 : 0),
        };
        squad.dress(n, look);
      });
      this.squads.push({ squad, who });
      this.root.add(squad.mesh);
      for (const kind of ["bat", "keeper", "goalie", "skate"] as const) {
        const w = who.flatMap((i, n) => (wears(sport.kit, cast[i]) === kind ? [n] : []));
        if (!w.length) continue;
        for (const g of gearFor(kind, bodies[sex])) {
          const mesh = new THREE.InstancedMesh(g.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), w.length);
          mesh.castShadow = true;
          mesh.frustumCulled = false;
          this.gear.push({ mesh, bone: g.bone, rows: w.map((n) => [squad, n]) });
          this.root.add(mesh);
        }
      }
    }
    const thick = Math.max(1, play.view.span / 26);
    for (const kind of new Set(cast.map((m) => m.tool).filter((k): k is ToolKind => !!k))) {
      const who = cast.flatMap((m, i) => (m.tool === kind ? [i] : []));
      const g = tool(kind);
      if (kind === "stick") g.scale(thick, 1, thick);
      const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }), who.length);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.tools.push({ mesh, who, kind });
      this.root.add(mesh);
    }
    if (play.touches.length) {
      const shuttle = sport.kit === "badminton";
      this.size = Math.max(sport.ball.r, play.view.span * BALL);
      const r = this.size;
      if (shuttle) {
        const g = mergeGeometries([
          tint(new THREE.SphereGeometry(0.013, 10, 8), "#d8c39a"),
          tint(new THREE.CylinderGeometry(0.034, 0.012, 0.06, 14, 1, true).translate(0, 0.04, 0), "#ffffff"),
        ]).scale(r / 0.035, r / 0.035, r / 0.035);
        this.ballMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
      } else this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ map: ballTexture(sport), roughness: sport.kit === "tennis" || sport.kit === "padel" ? 0.95 : 0.5 }));
      this.ballMesh.name = "ball";
      this.ballMesh.castShadow = true;
      const N = 14, g = new THREE.BufferGeometry(), a = new Float32Array(N * 2), idx: number[] = [];
      for (let i = 0; i < N; i++) { a[i * 2] = a[i * 2 + 1] = 1 - i / (N - 1); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute("fade", new THREE.BufferAttribute(a, 1));
      g.setIndex(idx);
      const color = new THREE.Color(sport.ball.color === "#111111" ? "#ffe07a" : sport.ball.color);
      this.trail = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: color } },
        vertexShader: "attribute float fade;varying float f;void main(){f=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "uniform vec3 c;varying float f;void main(){gl_FragColor=vec4(c,f*f*.55);\n#include <colorspace_fragment>\n}",
      }));
      this.trail.frustumCulled = false;
      this.root.add(this.ballMesh, this.trail);
    }
  }

  private m = new THREE.Matrix4();
  private d = new THREE.Vector3();
  private f = new THREE.Vector3();
  private s = new THREE.Vector3();
  private b: V3 = [0, 0, 0];

  /** Puts everyone where they should be at time `t` of the play. */
  tick(t: number, dt: number, eye: THREE.Vector3) {
    const { director: dir, pose, place, reach } = this;
    for (const { squad, who } of this.squads) {
      who.forEach((i, n) => {
        dir.pose(i, t, pose, place, reach);
        solve(squad.body, pose, place, squad.data, n * ROW * 4, reach, this.grips, i * 6);
      });
      squad.flush();
    }
    const { m, d, f, s } = this;
    for (const { mesh, who, kind } of this.tools) {
      who.forEach((i, n) => {
        const g = this.grips, o = i * 6;
        d.set(g[o + 3], g[o + 4], g[o + 5]);
        // The face looks the way the player does; a batter stands side-on, so a bat looks to the left.
        const yaw = dir.spot(i, t, place).yaw + (kind === "bat" ? Math.PI / 2 : 0);
        f.set(Math.sin(yaw), 0, Math.cos(yaw));
        f.addScaledVector(d, -f.dot(d)).normalize();
        s.crossVectors(d, f);
        mesh.setMatrixAt(n, m.makeBasis(s, d, f).setPosition(g[o], g[o + 1], g[o + 2]));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const { mesh, bone, rows } of this.gear) {
      rows.forEach(([squad, n], k) => {
        const a = squad.data, o = (n * ROW + bone * 3) * 4;
        mesh.setMatrixAt(k, m.set(a[o], a[o + 1], a[o + 2], a[o + 3], a[o + 4], a[o + 5], a[o + 6], a[o + 7], a[o + 8], a[o + 9], a[o + 10], a[o + 11], 0, 0, 0, 1));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (!this.ballMesh || !this.trail) return;
    const b = dir.ball(t, this.ball), v = this.spin, lift = this.size - this.sport.ball.r;
    v.set(b[0] - this.last[0], b[1] - this.last[1], b[2] - this.last[2]);
    this.last = [...b];
    const go = v.length();
    this.ballMesh.position.set(b[0], b[1] + lift, b[2]);
    if (this.sport.kit === "badminton") {
      if (go > 1e-4 && go < 3) this.ballMesh.quaternion.setFromUnitVectors(f.set(0, 1, 0), v.multiplyScalar(-1 / go));
    } else if (go > 1e-5 && go < 3) {
      s.set(v.z, 0, -v.x).normalize();
      if (dt > 0) this.ballMesh.rotateOnWorldAxis(s, Math.min(0.9, go / this.size));
    }
    // A ribbon through the last few hundredths of a second, always turned to the camera.
    const pos = this.trail.geometry.attributes.position as THREE.BufferAttribute, N = pos.count / 2, q = this.b;
    dir.ball(Math.max(0, t - 0.03), q);
    d.set(b[0] - q[0], b[1] - q[1], b[2] - q[2]);
    this.trail.visible = d.length() / 0.03 > 7;
    if (!this.trail.visible) return;
    const from = Math.max(0, t - 0.26);
    let px = b[0], py = b[1] + lift, pz = b[2];
    for (let i = 0; i < N; i++) {
      dir.ball(Math.max(from, t - (i / (N - 1)) * 0.26), q);
      const y = q[1] + lift;
      if (i === 0) { dir.ball(Math.max(0, t - 0.02), this.last); d.set(q[0] - this.last[0], q[1] - this.last[1], q[2] - this.last[2]); } else d.set(px - q[0], py - y, pz - q[2]);
      f.set(eye.x - q[0], eye.y - y, eye.z - q[2]);
      s.crossVectors(d, f);
      if (s.lengthSq() < 1e-9) s.set(0, 1, 0);
      s.normalize().multiplyScalar(this.size * 0.85 * (1 - i / N));
      pos.setXYZ(i * 2, q[0] + s.x, y + s.y, q[2] + s.z);
      pos.setXYZ(i * 2 + 1, q[0] - s.x, y - s.y, q[2] - s.z);
      px = q[0]; py = y; pz = q[2];
    }
    this.last = [...b];
    pos.needsUpdate = true;
  }

  dispose() {
    for (const { squad } of this.squads) squad.dispose();
    this.root.traverse((n) => {
      const k = n as THREE.Mesh;
      if (!k.isMesh || this.squads.some((q) => q.squad.mesh === k)) return;
      k.geometry.dispose();
      for (const x of [k.material].flat()) { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); }
      (k as THREE.InstancedMesh).dispose?.();
    });
  }
}

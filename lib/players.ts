import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Sport } from "./sports";

type P2 = [number, number];
type Act = "kick" | "swing" | "throw" | "none";
type Player = {
  team: 0 | 1;
  home: P2;
  act: Act;
  /** Hops this player finishes, i.e. the moments they meet the ball. */
  hits: number[];
  /** How far they drift with the play, 0 to 1. */
  roam: number;
  /** Replaces the default movement. Returns x, y and height off the ground. */
  path?: (t: number) => [number, number, number];
};

const p = (team: 0 | 1, x: number, y: number, hits: number[] = [], act: Act = "none", roam = 0.22): Player => ({ team, home: [x, y], hits, act, roam });

/** Who is on court and which touches are theirs. Positions are in metres. */
function cast(s: Sport): Player[] {
  const [L, W] = s.size;
  const at = (fx: number, fy: number): P2 => [fx * L, fy * W];
  const squad = (list: P2[], hitters: number[][], act: Act) => [
    ...list.map((h, i) => p(0, ...at(...h), hitters[i] ?? [], act)),
    ...list.map(([x, y], i) => p(1, ...at(-x + (i ? 0.05 : 0), y + (i ? 0.06 : 0)), [], act, i ? 0.3 : 0.03)),
  ];
  switch (s.kit) {
    case "football":
    case "hockey": {
      const a = squad([[-0.47, 0], [-0.3, -0.3], [-0.33, -0.1], [-0.33, 0.12], [-0.3, 0.32], [-0.2, -0.25], [-0.05, 0.2], [-0.08, -0.05], [0.24, -0.18], [0.2, 0.05], [0.18, 0.3]],
        [[], [], [], [], [], [0], [1], [5], [2]], s.kit === "hockey" ? "swing" : "kick");
      a[0].roam = 0.03;
      return a;
    }
    case "futsal":
    case "handball": {
      const act = s.kit === "handball" ? "throw" : "kick";
      const a = squad([[-0.46, 0], [-0.2, -0.25], [0, 0.2], [0.26, -0.18], [-0.04, 0]], [[], [0], [1], [2], [5]], act);
      a[0].roam = 0.03;
      return a;
    }
    case "tennis":
    case "pickleball":
    case "padel": {
      const x = L * 0.46;
      const list = [p(0, -x, 0, [0, 4], "swing", 0.08), p(1, x, 0, [2, 6], "swing", 0.08)];
      if (s.kit !== "tennis") list.push(p(0, -L * 0.2, W * 0.27, [], "swing", 0.12), p(1, L * 0.2, -W * 0.27, [], "swing", 0.12));
      return list;
    }
    case "badminton": return [p(0, -L * 0.3, 0, [0, 2], "swing", 0.05), p(1, L * 0.3, 0, [1, 3], "swing", 0.05)];
    case "squash": return [p(0, 2.2, 1.2, [0], "swing", 0.12), p(1, 2.4, -1.4, [3], "swing", 0.12)];
    case "volleyball": {
      const six: P2[] = [[-6, -2.5], [-3.6, 2.5], [-1.4, -2.6], [-1.4, 0.2], [-6.4, 2.6], [-6.8, 0]];
      return [
        ...six.map(([x, y], i) => p(0, x, y, i === 0 ? [0] : i === 1 ? [2] : [], "throw", 0.08)),
        ...six.map(([x, y], i) => p(1, -x, -y, i === 0 ? [1] : i === 1 ? [3] : [], "throw", 0.08)),
      ];
    }
    case "basketball": return [
      p(0, 5, 2.6, [0, 1, 2, 3], "throw", 0.1), p(0, 10.4, 1.2, [6], "throw", 0.1), p(0, 9, -4.6), p(0, 4, -4), p(0, 11, 4.6),
      p(1, 7.6, 1.7, [], "none", 0.12), p(1, 11.4, -0.8, [], "none", 0.12), p(1, 9.8, -3.4), p(1, 5.6, -3), p(1, 11.4, 3.4),
    ];
    case "cricket": return [
      p(0, 9.4, 1.1, [2], "swing", 0), p(0, -9, -3, [], "none", 0),
      p(1, -10.6, 0.9, [0], "throw", 0), p(1, 15, 0, [], "none", 0), p(1, -50, 40, [4], "none", 0.1),
      ...([[-30, -34], [8, -40], [38, -26], [46, 14], [14, 36], [-22, 22], [20, -8]] as P2[]).map(([x, y]) => p(1, x, y, [], "none", 0.08)),
    ];
    case "box": return [
      p(0, 7, 0.9, [2], "swing", 0), p(0, -8.6, -2.2, [], "none", 0),
      p(1, -10.8, 0.8, [0], "throw", 0), p(1, 10.4, 0, [], "none", 0), p(1, -11, 5, [4], "none", 0.1), p(1, 1, -5.6), p(1, 3, 5.4), p(1, -5, -4),
    ];
    case "kabaddi": return [
      { ...p(0, 0, 0), path: (t) => [1.2 + 1.9 * Math.sin(t * 0.9) + 0.35 * Math.sin(t * 3.1), 2.6 * Math.sin(t * 0.55), 0] },
      ...[-3.2, -2.1, -1, 0, 1, 2.1, 3.2].map((y, i): Player => ({
        ...p(1, 5.4, y),
        path: (t) => [5.5 - 0.09 * (y * y - 8) * 0.6 - 0.7 * Math.sin(t * 0.9 + 2.6 + i * 0.12), y + 0.55 * Math.sin(t * 0.55 - 0.3), 0],
      })),
      ...[-2.6, 0, 2.6].map((y) => p(0, -5.4, y, [], "none", 0)),
    ];
    case "skating": return Array.from({ length: 7 }, (_, i): Player => ({
      ...p((i % 2) as 0 | 1, 0, 0),
      path: (t) => {
        // Round the oval: two 20 m straights joined by half circles.
        const r = 6.4 + (i % 3) * 1.1, lap = 40 + 2 * Math.PI * r, half = lap / 2;
        const d = (t * (6.2 + (i % 4) * 0.45) + i * 11) % lap, side = d < half ? 1 : -1, q = d % half;
        if (q < 20) return [side * (-10 + q), side * r, 0];
        const a = (q - 20) / r;
        return [side * (10 + Math.sin(a) * r), side * Math.cos(a) * r, 0];
      },
    }));
    case "track": return Array.from({ length: 8 }, (_, lane): Player => ({
      ...p((lane % 2) as 0 | 1, 41, 37.1 + lane * 1.22),
      path: (t) => {
        const k = Math.max(0, ((t + 0.2) % 9.5) - 0.9 + lane * 0.017);
        const x = 41 - Math.min(100, 9.1 * k * (0.97 + 0.012 * ((lane * 5) % 7)));
        const near = [0, 1, 2, 3, 4, 5].reduce((m, i) => Math.min(m, Math.abs(x - (28.5 - i * 9.14))), 99);
        return [x, 37.1 + lane * 1.22, near < 2.2 ? 1.7 * Math.cos((near / 2.2) * (Math.PI / 2)) : 0];
      },
    }));
  }
}

const paint = (g: THREE.BufferGeometry, color: string) => {
  const c = new THREE.Color(color), n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
};
const cap = (r: number, l: number, y: number, c: string) => paint(new THREE.CapsuleGeometry(r, l, 5, 12).translate(0, y, 0), c);
const ball = (r: number, x: number, y: number, z: number, c: string, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z), c);

/** One figure, 1.8 m tall, split at the joints. It faces +z. */
function parts(shirt: string, shorts: string, skin: string, trim: string, tool: string | null) {
  const lathe = (pts: P2[], c: string) => paint(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 20).scale(1, 1, 0.66), c);
  const body = [
    lathe([[0, 0], [0.165, 0], [0.16, 0.12], [0.185, 0.3], [0.205, 0.44], [0.17, 0.53], [0.07, 0.57], [0, 0.575]], shirt),
    lathe([[0, -0.1], [0.16, -0.1], [0.185, -0.02], [0.17, 0.06], [0, 0.07]], shorts),
    paint(new THREE.BoxGeometry(0.075, 0.2, 0.012).translate(0, 0.32, -0.135), trim),
    cap(0.052, 0.06, 0.6, skin),
    ball(0.105, 0, 0.76, 0.005, skin, 0.88, 1.12, 1),
    ball(0.112, 0, 0.795, -0.016, "#17110d", 0.9, 0.92, 0.98),
    ball(0.02, 0, 0.745, 0.108, skin),
    ball(0.013, -0.036, 0.775, 0.093, "#15110f"),
    ball(0.013, 0.036, 0.775, 0.093, "#15110f"),
  ];
  const arm = (withTool: boolean) => {
    const g = [cap(0.052, 0.17, -0.1, shirt), cap(0.038, 0.42, -0.3, skin), ball(0.046, 0, -0.57, 0, skin)];
    if (withTool && tool === "racket") {
      g.push(paint(new THREE.CylinderGeometry(0.012, 0.014, 0.34, 8).translate(0, -0.72, 0), "#20262b"));
      g.push(paint(new THREE.TorusGeometry(0.13, 0.013, 6, 22).scale(1, 1.25, 1).translate(0, -1.03, 0), "#e8ecee"));
    }
    if (withTool && tool === "bat") {
      g.push(paint(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8).translate(0, -0.68, 0), "#22292e"));
      g.push(paint(new THREE.BoxGeometry(0.11, 0.56, 0.045).translate(0, -1.06, 0), "#e2c48c"));
    }
    if (withTool && tool === "stick") {
      g.push(paint(new THREE.CylinderGeometry(0.018, 0.018, 0.8, 8).translate(0, -0.9, 0), "#d9dee0"));
      g.push(paint(new THREE.TorusGeometry(0.07, 0.022, 6, 12, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(0, -1.28, 0.07), "#d9dee0"));
    }
    return mergeGeometries(g);
  };
  return [
    mergeGeometries(body),
    arm(false), arm(true),
    ...[0, 1].flatMap(() => [
      mergeGeometries([cap(0.088, 0.14, -0.1, shorts), cap(0.07, 0.3, -0.24, skin)]),
      mergeGeometries([cap(0.052, 0.32, -0.2, trim), ball(0.06, 0, -0.41, 0.055, "#101418", 0.85, 0.65, 1.9)]),
    ]),
  ];
}

const KITS = [
  { shirt: "#e8a317", shorts: "#1c2b52", trim: "#ffffff", skin: "#8a5a3c" },
  { shirt: "#5a2ea6", shorts: "#f3f3f3", trim: "#e8a317", skin: "#6f452d" },
];

/** Animated players for a court. `tick` poses everyone for the given moment. */
export function buildPlayers(sport: Sport, s: number, ballAt: (t: number) => THREE.Vector3 | null) {
  const list = cast(sport);
  const tall = Math.max(1.8 * s, { track: 0.62, cricket: 0.72, football: 1.12, hockey: 1.12 }[sport.kit as "track"] ?? 1);
  const k = tall / 1.8;
  const group = new THREE.Group();
  const tool = ["tennis", "badminton", "squash", "padel", "pickleball"].includes(sport.kit) ? "racket" : sport.kit === "hockey" ? "stick" : null;
  const batting = sport.kit === "cricket" || sport.kit === "box";
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const meshes = [0, 1].map((t) => {
    const n = list.filter((q) => q.team === t).length;
    return parts(KITS[t].shirt, KITS[t].shorts, KITS[t].skin, KITS[t].trim, batting ? (t ? null : "bat") : tool).map((g) => {
      const m = new THREE.InstancedMesh(g, mat, n);
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      group.add(m);
      return m;
    });
  });

  // One skeleton, posed in turn for each player and copied to the instances.
  const J = Array.from({ length: 7 }, () => new THREE.Object3D());
  const [hip, armL, armR, thighL, shinL, thighR, shinR] = J;
  hip.add(armL, armR, thighL, thighR);
  thighL.add(shinL);
  thighR.add(shinR);
  armL.position.set(-0.225, 0.47, 0);
  armR.position.set(0.225, 0.47, 0);
  thighL.position.set(-0.09, -0.02, 0);
  thighR.position.set(0.09, -0.02, 0);
  shinL.position.y = shinR.position.y = -0.43;
  hip.scale.setScalar(k);
  hip.rotation.order = "YXZ";

  const hops = sport.ball.hops;
  const total = hops.reduce((a, h) => a + h.s, 0) || 1;
  const ends = hops.map((_, i) => hops.slice(0, i + 1).reduce((a, h) => a + h.s, 0));
  const state = list.map((_, i) => ({ phase: i * 1.7, yaw: list[i].team ? -Math.PI / 2 : Math.PI / 2, speed: 0 }));
  const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
  const reach = sport.kit === "football" || sport.kit === "hockey" ? 2.1 : sport.kit === "badminton" ? 0.75 : 1;

  /** Signed seconds to the player's nearest touch, and which one it is. */
  const nearest = (q: Player, t: number) => {
    let best = 99, hop = -1;
    for (const h of q.hits) {
      let d = (((t - ends[h]) % total) + total) % total;
      if (d > total / 2) d -= total;
      if (Math.abs(d) < Math.abs(best)) { best = d; hop = h; }
    }
    return [best, hop] as const;
  };
  const where = (q: Player, i: number, t: number): [number, number, number] => {
    if (q.path) return q.path(t);
    const b = ballAt(t);
    const wob = q.roam ? 0.35 : 0.06;
    let x = q.home[0] + Math.sin(t * 0.7 + i * 2.1) * wob, y = q.home[1] + Math.cos(t * 0.6 + i * 1.3) * wob;
    if (b) { x += (b.x - x) * q.roam * 0.6; y += (b.z - y) * q.roam; }
    const [d, h] = nearest(q, t);
    if (h >= 0) {
      const w = smooth(1.15 - Math.abs(d) / reach);
      const c = hops[h].at;
      const side = q.act === "kick" ? 0.12 * k / s : 0.5 * k / s;
      const back = (q.team ? 1 : -1) * 0.3 * k / s;
      x += (c[0] + back - x) * w;
      y += (c[1] + (q.team ? side : -side) * (q.act === "kick" ? 1 : 0.8) - y) * w;
    }
    return [x, y, 0];
  };

  const tick = (t: number, dt: number) => {
    const count = [0, 0];
    const b = ballAt(t);
    list.forEach((q, i) => {
      const [x, y, up] = where(q, i, t), [x2, y2] = where(q, i, t + 0.04);
      const st = state[i];
      const vx = ((x2 - x) * s) / 0.04 / k, vy = ((y2 - y) * s) / 0.04 / k;
      const v = Math.min(8, Math.hypot(vx, vy));
      st.speed += (v - st.speed) * Math.min(1, dt * 9 + 0.02);
      st.phase += st.speed * dt * 2.5;
      const want = v > 1.3 || (q.path && sport.kit === "track") ? Math.atan2(vx, vy) : b ? Math.atan2(b.x - x, b.z - y) : q.team ? -Math.PI / 2 : Math.PI / 2;
      let turn = want - st.yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      st.yaw += turn * Math.min(1, dt * 8);

      const run = Math.min(1, st.speed / 4.5), sw = Math.sin(st.phase), co = Math.cos(st.phase);
      const amp = 0.12 + run * 0.78;
      const crouch = sport.kit === "kabaddi" || (tool && run < 0.4) ? 0.32 : 0;
      thighL.rotation.x = -sw * amp - crouch;
      thighR.rotation.x = sw * amp - crouch;
      shinL.rotation.x = crouch * 1.8 + 0.1 + run * Math.max(0, co) * 1.5;
      shinR.rotation.x = crouch * 1.8 + 0.1 + run * Math.max(0, -co) * 1.5;
      armL.rotation.set(sw * amp * 0.9 - run * 0.4 - crouch, 0, -0.16 - crouch * 0.9);
      armR.rotation.set(-sw * amp * 0.9 - run * 0.4 - crouch, 0, 0.16 + crouch * 0.7);
      hip.rotation.set(run * 0.22 + crouch * 0.5, st.yaw, 0);
      let jump = up;
      if (up > 0) { thighL.rotation.x = -1.5; shinL.rotation.x = 0.2; thighR.rotation.x = 0.5; shinR.rotation.x = 1.5; }

      const [d] = nearest(q, t);
      if (q.act !== "none" && Math.abs(d) < 0.5) {
        const e = smooth(1 - Math.abs(d) / 0.5), swing = Math.max(-1, Math.min(1, d / 0.22));
        if (q.act === "kick") {
          thighR.rotation.x = THREE.MathUtils.lerp(thighR.rotation.x, d < 0 ? 0.9 * -swing : -1.35 * swing - 0.2, e);
          shinR.rotation.x = THREE.MathUtils.lerp(shinR.rotation.x, d < 0 ? 1.3 * -swing : 0.1, e);
          armL.rotation.z -= e * 0.9;
        } else if (q.act === "swing" && (sport.kit === "badminton")) {
          armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -2.6 + (swing + 1) * 0.75, e);
          jump = e * 0.12 / s;
        } else if (q.act === "swing") {
          armR.rotation.set(THREE.MathUtils.lerp(armR.rotation.x, -0.9 - (swing + 1) * 0.45, e), THREE.MathUtils.lerp(0, -1.2 * swing, e), 0.35 * e);
          hip.rotation.y -= swing * 0.45 * e;
        } else {
          armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -2.7 + (swing + 1) * 0.35, e);
          armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, sport.kit === "cricket" || sport.kit === "box" ? -1.4 : -2.6, e);
          const [h] = [hops[q.hits[0]]?.at[2] ?? 0];
          jump = h > 1.5 ? e * 0.3 : 0;
        }
      }
      // The hips sink as the knees bend, which keeps the feet on the floor.
      hip.position.set(x * s, (0.9 - crouch * 0.12 - run * 0.05 + Math.abs(co) * run * 0.05 + Math.sin(t * 2 + i) * 0.006) * k + jump * s * (sport.kit === "track" ? 1.6 : 1), y * s);
      hip.updateMatrixWorld(true);
      const slot = count[q.team]++;
      meshes[q.team].forEach((m, j) => m.setMatrixAt(slot, J[j].matrixWorld));
    });
    for (const m of meshes.flat()) m.instanceMatrix.needsUpdate = true;
  };
  return { group, tick };
}

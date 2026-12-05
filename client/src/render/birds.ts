// Procedurally generated, original rigged birds (goose, turkey, ostrich) with jointed necks,
// alternating planted feet, blinking, and species-specific warning poses. Low-detail LOD included.
import * as THREE from "three";
import type { Species } from "../../../shared/constants";
import type { GuardianStateName } from "../../../shared/protocol";
import { featherTex, labelTexture } from "./textures";

interface Dim {
  bodyLen: number; bodyR: number; hip: number; neckSegs: number; segLen: number; segR: number; headR: number;
  beak: number; beakColor: number; legColor: number; skin: number | null; legThick: number;
}
const DIMS: Record<Species, Dim> = {
  goose: { bodyLen: 0.8, bodyR: 0.2, hip: 0.3, neckSegs: 4, segLen: 0.085, segR: 0.04, headR: 0.06, beak: 0.085, beakColor: 0xe08a2e, legColor: 0xe08a2e, skin: null, legThick: 0.018 },
  turkey: { bodyLen: 0.74, bodyR: 0.28, hip: 0.42, neckSegs: 3, segLen: 0.085, segR: 0.04, headR: 0.055, beak: 0.04, beakColor: 0xc9b48e, legColor: 0xb59a8a, skin: 0xb8383a, legThick: 0.022 },
  ostrich: { bodyLen: 1.05, bodyR: 0.4, hip: 1.0, neckSegs: 6, segLen: 0.15, segR: 0.045, headR: 0.075, beak: 0.1, beakColor: 0xd7b9a2, legColor: 0xd1a394, skin: 0xb59a92, legThick: 0.05 },
};

interface Pose { neck: number[]; head: number; body: number; wing: number; fan: number; beak: number; puff: number; stamp: number; scan: number }

function poseFor(sp: Species, s: GuardianStateName | "idle", d: Dim): Pose {
  const n = d.neckSegs;
  const curve = (base: number, rest: number, top = rest) => Array.from({ length: n }, (_, i) => (i === 0 ? base : i === n - 1 ? top : rest));
  const p: Pose = { neck: curve(0.35, -0.22, -0.15), head: 0, body: 0, wing: 0, fan: sp === "turkey" ? 0.1 : 0, beak: 0, puff: 1, stamp: 0, scan: 0 };
  switch (s) {
    case "dip": p.neck = curve(sp === "ostrich" ? 1.05 : 1.25, 0.32, 0.2); p.head = 0.6; p.body = 0.12; p.scan = 0.6; break;
    case "notice": p.neck = curve(-0.15, 0.02, 0); p.head = -0.1; break;
    case "warn":
      if (sp === "goose") { p.neck = curve(1.05, -0.2, -0.35); p.head = -0.2; p.wing = 0.9; p.beak = 0.5; p.body = 0.1; }
      else if (sp === "turkey") { p.neck = curve(-0.45, 0.25, 0.2); p.fan = 1; p.wing = 0.35; p.puff = 1.14; p.body = -0.05; }
      else { p.neck = curve(-0.1, 0.02, 0); p.wing = 1.0; p.stamp = 1; p.puff = 1.06; }
      break;
    case "chase": p.neck = curve(sp === "ostrich" ? 0.45 : 0.85, -0.12, -0.2); p.head = -0.1; p.wing = sp === "ostrich" ? 0.55 : 0.45; p.fan = sp === "turkey" ? 0.5 : 0; p.body = 0.08; p.beak = sp === "goose" ? 0.3 : 0; break;
    case "search": p.neck = curve(-0.05, 0.0, 0); p.scan = 1; break;
  }
  return p;
}

export interface BirdRig {
  root: THREE.Object3D; species: Species;
  update(dt: number, t: number, state: GuardianStateName | "idle", speed: number): void;
}

const matCache = new Map<string, THREE.Material>();
function mat(key: string, make: () => THREE.Material) { if (!matCache.has(key)) matCache.set(key, make()); return matCache.get(key)!; }

function lathedBody(len: number, r: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const phi = (i / 16) * Math.PI;
    pts.push(new THREE.Vector2(Math.max(1e-3, Math.sin(phi) * r * (1 + 0.18 * Math.cos(phi))), (-Math.cos(phi) * len) / 2));
  }
  const g = new THREE.LatheGeometry(pts, 18);
  g.rotateX(Math.PI / 2); // axis along +Z; the blunt end at the back
  g.rotateY(Math.PI);
  return g;
}

let warnTex: THREE.Texture | null = null;

export function makeBird(sp: Species, marked = false): BirdRig {
  const d = DIMS[sp];
  const feather = mat("f" + sp, () => new THREE.MeshStandardMaterial({ map: featherTex(sp), roughness: 0.95 }));
  const wingM = mat("w" + sp, () => new THREE.MeshStandardMaterial({ map: featherTex(sp === "goose" ? "gooseWing" : sp === "turkey" ? "turkey" : "ostrichPlume"), roughness: 0.95, side: THREE.DoubleSide }));
  const beakM = mat("b" + sp, () => new THREE.MeshStandardMaterial({ color: d.beakColor, roughness: 0.6 }));
  const legM = mat("l" + sp, () => new THREE.MeshStandardMaterial({ color: d.legColor, roughness: 0.7 }));
  const skinM = d.skin !== null ? mat("s" + sp, () => new THREE.MeshStandardMaterial({ color: d.skin!, roughness: 0.75 })) : feather;
  const eyeM = mat("eye", () => new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 }));
  const lidM = mat("lid" + sp, () => new THREE.MeshStandardMaterial({ color: sp === "goose" ? 0x7a7368 : 0x8a5a50, roughness: 0.9 }));
  const neckM = sp === "goose" ? feather : skinM;

  const root = new THREE.Object3D();
  const lod = new THREE.LOD();
  root.add(lod);
  const high = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = d.hip + d.bodyR * 0.55;
  high.add(body);
  const torso = new THREE.Mesh(lathedBody(d.bodyLen, d.bodyR), feather);
  torso.castShadow = true;
  body.add(torso);
  if (sp === "goose") { // pale belly
    const belly = new THREE.Mesh(lathedBody(d.bodyLen * 0.8, d.bodyR * 0.8), mat("belly", () => new THREE.MeshStandardMaterial({ color: 0xe4ddcf, roughness: 0.95 })));
    belly.position.set(0, -d.bodyR * 0.25, 0.02); belly.scale.set(0.95, 0.8, 1); body.add(belly);
  }

  // wings: flattened ellipsoids hinged at the shoulder
  const wings: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Object3D();
    hinge.position.set(side * d.bodyR * 0.82, d.bodyR * 0.3, d.bodyLen * 0.15);
    const w = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), wingM);
    w.scale.set(d.bodyR * 0.18, d.bodyR * 0.62, d.bodyLen * 0.42);
    w.position.set(side * d.bodyR * 0.05, -d.bodyR * 0.1, -d.bodyLen * 0.22);
    w.castShadow = true;
    hinge.add(w); hinge.userData.side = side;
    body.add(hinge); wings.push(hinge);
  }

  // tail
  const fanFeathers: THREE.Object3D[] = [];
  const tailBase = new THREE.Object3D();
  tailBase.position.set(0, d.bodyR * 0.2, -d.bodyLen * 0.45);
  body.add(tailBase);
  if (sp === "turkey") {
    const tailM = mat("tt", () => new THREE.MeshStandardMaterial({ map: featherTex("turkeyTail"), roughness: 0.95, side: THREE.DoubleSide }));
    const shape = new THREE.Shape();
    shape.moveTo(-0.03, 0); shape.quadraticCurveTo(-0.07, 0.4, 0, 0.62); shape.quadraticCurveTo(0.07, 0.4, 0.03, 0); shape.lineTo(-0.03, 0);
    const fg = new THREE.ShapeGeometry(shape, 6);
    const uv = fg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4 + 0.5, uv.getY(i) * 1.5);
    for (let i = 0; i < 15; i++) {
      const piv = new THREE.Object3D();
      const f = new THREE.Mesh(fg, tailM); f.castShadow = true;
      piv.add(f); piv.userData.k = (i - 7) / 7;
      tailBase.add(piv); fanFeathers.push(piv);
    }
  } else if (sp === "ostrich") {
    for (let i = 0; i < 5; i++) {
      const plume = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), wingM);
      plume.scale.set(0.09, 0.08, 0.22); plume.position.set((i - 2) * 0.07, 0.06 + Math.abs(i - 2) * -0.02, -0.12);
      plume.rotation.x = -0.5; tailBase.add(plume);
    }
  } else {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 8), feather);
    t.rotation.x = -Math.PI / 2 - 0.4; t.position.z = -0.05; t.scale.set(1, 1, 0.5); tailBase.add(t);
  }

  // neck chain
  const neckJoints: THREE.Object3D[] = [];
  let parent: THREE.Object3D = body;
  const neckBase = new THREE.Object3D();
  neckBase.position.set(0, d.bodyR * 0.45, d.bodyLen * 0.38);
  body.add(neckBase);
  parent = neckBase;
  for (let i = 0; i < d.neckSegs; i++) {
    const j = new THREE.Object3D();
    if (i > 0) j.position.y = d.segLen;
    const taper = 1 - (i / d.neckSegs) * 0.25;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(d.segR * taper * 0.92, d.segR * taper * 1.05, d.segLen * 1.25, 8), neckM);
    seg.position.y = d.segLen / 2; seg.castShadow = true;
    j.add(seg);
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(d.segR * taper * 1.02, 8, 6), neckM);
    j.add(knuckle);
    parent.add(j); neckJoints.push(j); parent = j;
  }
  // head
  const headPivot = new THREE.Object3D();
  headPivot.position.y = d.segLen;
  parent.add(headPivot);
  const headYaw = new THREE.Object3D();
  headPivot.add(headYaw);
  const head = new THREE.Mesh(new THREE.SphereGeometry(d.headR, 12, 10), sp === "goose" ? feather : skinM);
  head.scale.set(0.9, 0.95, 1.25);
  headYaw.add(head);
  const beakUp = new THREE.Mesh(new THREE.ConeGeometry(d.headR * (sp === "ostrich" ? 0.55 : 0.45), d.beak, 8), beakM);
  beakUp.rotation.x = Math.PI / 2; beakUp.position.set(0, -d.headR * 0.05, d.headR * 1.05 + d.beak / 2); beakUp.scale.set(sp === "ostrich" ? 1.4 : 1, 0.55, 1);
  headYaw.add(beakUp);
  const jaw = new THREE.Object3D(); jaw.position.set(0, -d.headR * 0.2, d.headR * 0.9);
  const beakLo = new THREE.Mesh(new THREE.ConeGeometry(d.headR * 0.35, d.beak * 0.85, 8), beakM);
  beakLo.rotation.x = Math.PI / 2; beakLo.position.z = d.beak * 0.45; beakLo.scale.set(1, 0.4, 1);
  jaw.add(beakLo); headYaw.add(jaw);
  const lids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(d.headR * (sp === "ostrich" ? 0.3 : 0.2), 8, 6), eyeM);
    eye.position.set(side * d.headR * 0.78, d.headR * 0.25, d.headR * 0.45);
    headYaw.add(eye);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(d.headR * (sp === "ostrich" ? 0.34 : 0.24), 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), lidM);
    lid.position.copy(eye.position); lid.scale.y = 0.05;
    headYaw.add(lid); lids.push(lid);
  }
  if (sp === "turkey") { // snood and wattle
    const snood = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.09, 6), skinM);
    snood.position.set(0, 0.02, d.headR * 1.25); snood.rotation.x = 0.4; headYaw.add(snood);
    const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), skinM);
    wattle.position.set(0, -d.headR * 1.1, d.headR * 0.4); wattle.scale.set(0.7, 1.4, 0.8); headYaw.add(wattle);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(d.headR * 0.8, 8, 6), mat("tblue", () => new THREE.MeshStandardMaterial({ color: 0x8fb4d8, roughness: 0.7 })));
    cap.position.set(0, d.headR * 0.35, 0); cap.scale.set(1, 0.6, 1.1); headYaw.add(cap);
  }

  // legs: hip -> thigh -> backward-bending ankle -> foot with three toes
  const legs: { hip: THREE.Object3D; ankle: THREE.Object3D; foot: THREE.Object3D }[] = [];
  const upper = d.hip * 0.5, lower = d.hip * 0.55;
  for (const side of [-1, 1]) {
    const hip = new THREE.Object3D();
    hip.position.set(side * d.bodyR * 0.38, d.hip + 0.02, 0.0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(d.legThick * (sp === "ostrich" ? 2.4 : 1.4), d.legThick, upper, 8), sp === "ostrich" ? skinM : legM);
    thigh.position.y = -upper / 2; thigh.castShadow = true; hip.add(thigh);
    const ankle = new THREE.Object3D(); ankle.position.y = -upper; hip.add(ankle);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(d.legThick, d.legThick * 0.85, lower, 8), legM);
    shin.position.y = -lower / 2; shin.castShadow = true; ankle.add(shin);
    const foot = new THREE.Object3D(); foot.position.y = -lower; ankle.add(foot);
    const toes = sp === "ostrich" ? [0, 0.35] : [-0.5, 0, 0.5];
    for (const a of toes) {
      const toe = new THREE.Mesh(new THREE.BoxGeometry(d.legThick * (sp === "goose" ? 1.2 : 1.1), d.legThick * 0.6, d.hip * (sp === "ostrich" ? 0.16 : 0.32)), legM);
      toe.position.set(Math.sin(a) * d.hip * 0.08, 0, Math.cos(a) * d.hip * 0.12); toe.rotation.y = a; foot.add(toe);
    }
    if (sp === "goose") { // webbing
      const web = new THREE.Mesh(new THREE.CircleGeometry(0.07, 8, -0.6, 1.2), mat("web", () => new THREE.MeshStandardMaterial({ color: 0xd07a28, side: THREE.DoubleSide })));
      web.rotation.x = -Math.PI / 2; web.rotation.z = Math.PI / 2; foot.add(web);
    }
    high.add(hip);
    legs.push({ hip, ankle, foot });
  }

  // contact shadow
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(d.bodyLen * 0.55, 16), mat("bshadow", () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02;
  high.add(shadow);

  // low-detail model for distance
  const low = new THREE.Group();
  const lowM = mat("low" + sp, () => new THREE.MeshLambertMaterial({ color: sp === "goose" ? 0x8a8478 : sp === "turkey" ? 0x47301f : 0x2a2826 }));
  const lb = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), lowM);
  lb.scale.set(d.bodyR, d.bodyR * 0.85, d.bodyLen / 2); lb.position.y = body.position.y; low.add(lb);
  const ln = new THREE.Mesh(new THREE.CylinderGeometry(d.segR, d.segR, d.segLen * d.neckSegs, 5), sp === "goose" ? lowM : mat("lowskin" + sp, () => new THREE.MeshLambertMaterial({ color: d.skin ?? 0x888888 })));
  ln.position.set(0, body.position.y + d.bodyR * 0.4 + (d.segLen * d.neckSegs) / 2, d.bodyLen * 0.4); low.add(ln);
  for (const side of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(d.legThick, d.legThick, d.hip, 4), legM); l.position.set(side * d.bodyR * 0.38, d.hip / 2, 0); low.add(l); }
  if (sp === "turkey") { const fan = new THREE.Mesh(new THREE.CircleGeometry(0.55, 10, 0, Math.PI), lowM); fan.position.set(0, body.position.y + 0.1, -d.bodyLen * 0.45); low.add(fan); }
  lod.addLevel(high, 0);
  lod.addLevel(low, sp === "ostrich" ? 45 : 32);

  if (marked) {
    const sparkle = mat("speck", () => new THREE.MeshStandardMaterial({ color: 0xffd257, emissive: 0x8a6000, emissiveIntensity: 0.8 }));
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(d.bodyR * 0.07, 5, 4), sparkle);
      const a = i * 2.4, y = Math.sin(i * 1.7) * 0.6;
      s.position.set(Math.cos(a) * d.bodyR * 0.95, y * d.bodyR, Math.sin(a) * d.bodyLen * 0.4);
      body.add(s);
    }
  }

  // warning indicator (visible tell)
  warnTex ??= labelTexture("!", "#ffffff", "rgba(224,65,43,0.95)", 64);
  const warn = new THREE.Sprite(new THREE.SpriteMaterial({ map: warnTex, depthTest: false, transparent: true }));
  warn.scale.set(1.6, 0.3, 1); warn.position.y = d.hip + d.bodyR + d.segLen * d.neckSegs + 0.55; warn.visible = false; warn.renderOrder = 10;
  root.add(warn);

  // animation state
  const cur = poseFor(sp, "idle", d);
  let phase = Math.random() * 6, blinkT = 1 + Math.random() * 3, blink = 0, stampT = 0;
  const stride = d.hip * 1.6;

  return {
    root, species: sp,
    update(dt, t, state, speed) {
      const target = poseFor(sp, state, d);
      const k = Math.min(1, dt * (state === "warn" || state === "notice" ? 10 : 5));
      for (let i = 0; i < cur.neck.length; i++) cur.neck[i] += (target.neck[i] - cur.neck[i]) * k;
      for (const key of ["head", "body", "wing", "fan", "beak", "puff", "stamp", "scan"] as const) cur[key] += (target[key] - cur[key]) * k;
      // locomotion: alternating planted feet
      const moving = speed > 0.15;
      phase += (speed * dt * Math.PI * 2) / stride;
      const amp = moving ? Math.min(0.75, 0.25 + speed * 0.09) : 0;
      legs.forEach((L, i) => {
        const ph = phase + i * Math.PI;
        const swing = Math.sin(ph) * amp;
        const lift = moving ? Math.max(0, Math.cos(ph)) : 0; // swing phase lifts; stance stays planted
        L.hip.rotation.x = swing;
        L.ankle.rotation.x = -lift * 0.9 - (sp === "ostrich" ? 0.15 : 0.1);
        L.foot.rotation.x = -L.hip.rotation.x - L.ankle.rotation.x;
      });
      if (cur.stamp > 0.5) { // ostrich stamp: one leg lifts and slams
        stampT += dt * 7;
        const s = Math.max(0, Math.sin(stampT));
        legs[0].hip.rotation.x = -s * 0.7; legs[0].ankle.rotation.x = -s * 1.2;
      }
      const bob = moving ? Math.abs(Math.sin(phase)) * 0.03 * (sp === "ostrich" ? 2 : 1) : Math.sin(t * 1.3) * 0.005;
      body.position.y = d.hip + d.bodyR * 0.55 + bob;
      body.rotation.x = cur.body + (moving ? Math.sin(phase * 2) * 0.02 : 0);
      body.rotation.z = moving ? Math.sin(phase) * 0.05 : 0;
      body.scale.setScalar(cur.puff);
      // neck with a gentle bob synced to the gait, head kept level
      let acc = cur.body;
      neckJoints.forEach((j, i) => { j.rotation.x = cur.neck[i] + (moving && i === 0 ? Math.sin(phase * 2) * 0.08 : 0); acc += j.rotation.x; });
      headPivot.rotation.x = -acc + cur.head;
      headYaw.rotation.y = cur.scan * Math.sin(t * (state === "dip" ? 3 : 1.6)) * 0.7;
      jaw.rotation.x = cur.beak * (0.6 + Math.sin(t * 30) * 0.15);
      wings.forEach((w) => {
        const flap = state === "chase" && sp !== "ostrich" ? Math.sin(t * 14) * 0.25 : 0;
        w.rotation.z = w.userData.side * (cur.wing * 1.1 + flap);
        w.rotation.y = w.userData.side * cur.wing * 0.3;
      });
      fanFeathers.forEach((f) => {
        const kk = f.userData.k as number;
        f.rotation.z = kk * (0.25 + cur.fan * 1.25);
        f.rotation.x = -0.9 + cur.fan * 0.85;
      });
      // blinking
      blinkT -= dt;
      if (blinkT <= 0) { blink = 0.14; blinkT = 2 + Math.random() * 3.5; }
      if (blink > 0) blink -= dt;
      for (const l of lids) l.scale.y = blink > 0 ? 1 : 0.05;
      warn.visible = state === "notice" || state === "warn" || state === "chase";
      if (warn.visible) warn.material.opacity = state === "chase" ? 0.6 + Math.sin(t * 12) * 0.4 : 1;
    },
  };
}

/** Hatchling: small fluffy chick that potters around its pen. */
export function makeChick(sp: Species, marked: boolean) {
  const colors: Record<Species, number> = { goose: 0xd9cf6a, turkey: 0xc6a476, ostrich: 0xb8a68c };
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: colors[sp], roughness: 1, map: marked ? featherTex("goose") : null });
  if (marked) m.color.setHex(0xe8c34a);
  const s = sp === "ostrich" ? 1.5 : 1;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 10, 8), m);
  body.position.y = 0.12 * s; body.scale.set(1, 0.9, 1.15); body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 10, 8), m);
  head.position.set(0, 0.24 * s, 0.08 * s);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02 * s, 0.05 * s, 6), new THREE.MeshStandardMaterial({ color: 0xe08a2e }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.235 * s, 0.16 * s);
  for (const side of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.012 * s, 6, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    e.position.set(side * 0.04 * s, 0.26 * s, 0.13 * s); g.add(e);
  }
  if (sp === "ostrich") for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.105 * s, 0.012, 4, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5a4a3a })); st.rotation.y = Math.PI / 2; st.position.set(0, 0.13 * s, -0.04 + i * 0.05); g.add(st); }
  g.add(body, head, beak);
  if (marked) {
    const sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture("★", "#ffd257", "rgba(0,0,0,0)", 60), depthWrite: false }));
    sp2.scale.set(0.9, 0.17, 1); sp2.position.y = 0.55; g.add(sp2);
  }
  return g;
}

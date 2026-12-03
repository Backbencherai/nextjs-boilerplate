"use client";
/*
 * The game itself: reads your controls, flies your plane, places your partner's plane, moves the camera,
 * scores heart rings and formation flying, and turns events from your partner into hearts, waves,
 * lanterns and fireworks.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FLAG, type CEvent, type PlaneKind, type Profile, type Seat, type Snap } from "@/lib/couple/types";
import { timeU, windU } from "@/components/roam/Weather";
import { Flight, PLANES, noInput } from "./flight";
import { readInput, prefs } from "./input";
import { CoupleLink, worldNow } from "./net";
import { Car, readCarInput } from "./car";
import { railAt, trainAt } from "./rail";
import { TRAINS, trainCars, trainState } from "./Rail";
import { CarModel, Rider, type Pose } from "./Vehicles";
import { PENS, ZOO_PARKING, zooBlocked } from "./Zoo";
import { PlaneModel, newView, type Fitted, type PlaneView } from "./Plane";
import { Sound, type Sfx } from "./sound";
import { S } from "./state";
import { AIRPORT, TOWN, ZOO, groundAt, rings as makeRings, slopeAt, spawnSpot, town, type Grid, type Ring } from "./world";
import { FX, KIND, explode, heartBurst, releaseLantern, rocket } from "./Effects";

export type CamMode = "chase" | "cockpit" | "couple" | "flyby";
export const CAM_META: Record<CamMode, { icon: string; name: string }> = {
  chase: { icon: "🎥", name: "Chase" },
  cockpit: { icon: "🧑‍✈️", name: "Cockpit" },
  couple: { icon: "💑", name: "Both of us" },
  flyby: { icon: "🎬", name: "Flyby" },
};
export type Toast = { id: number; icon: string; text: string; big?: boolean };
/* ───────── the zoo's voices (positions from the enclosures; timing from the shared clock) ───────── */
function hash01(a: number, b: number) {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
const penAt = (kind: string) => PENS.find((p) => p.kind === kind) ?? { x: ZOO.x, z: ZOO.z };
const ZOO_CALLS: { name: string; sfx: Sfx; x: number; z: number; every: number; chance: number; salt: number; vol: number; near: number }[] = [
  { name: "lion", sfx: "lion", ...penAt("lion"), every: 38, chance: 0.75, salt: 11, vol: 1, near: 70 },
  { name: "tiger", sfx: "lion", ...penAt("tiger"), every: 61, chance: 0.5, salt: 21, vol: 0.7, near: 50 },
  { name: "elephant", sfx: "elephant", x: ZOO.x - 60, z: ZOO.z + 25, every: 47, chance: 0.7, salt: 31, vol: 1, near: 70 },
  { name: "zebra", sfx: "zebra", x: ZOO.x + 50, z: ZOO.z + 65, every: 53, chance: 0.6, salt: 41, vol: 0.8, near: 40 },
  { name: "peafowl", sfx: "peacock", x: ZOO.x, z: ZOO.z - 240, every: 71, chance: 0.6, salt: 51, vol: 0.7, near: 35 },
];

export type Mode = "plane" | "car" | "train";
export const MODE_META: Record<Mode, { icon: string; name: string }> = {
  plane: { icon: "✈️", name: "Fly" },
  car: { icon: "🚗", name: "Drive" },
  train: { icon: "🚆", name: "Train" },
};
/** Seats on the train: side by side in the second car, by the left-hand windows. */
const SEAT = { a: new THREE.Vector3(1.15, 1.5, 2.32), b: new THREE.Vector3(0.67, 1.5, 2.32) };
const fmtEta = (s: number) => (s < 60 ? `${Math.max(0, Math.round(s))} s` : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);

/** Everything the HUD and the 3D scene share about this flight. */
export class Ctl {
  flight: Flight;
  me = newView();
  partner = newView();
  sound = new Sound();
  camMode: CamMode = "chase";
  trail: 0 | 1 | 2 = 0; // off, smoke, hearts
  started = false;
  riding = false;
  partnerRiding = false;
  together = 0;
  ringsMine = new Map<number, number>();
  ringsTheirs = new Map<number, number>();
  rings: Ring[] = [];
  nextRing = 0;
  look = { yaw: 0, pitch: 0, at: -99 };
  photo: ((url: string) => void) | null = null;
  toasts: Toast[] = [];
  onToast: () => void = () => {};
  partnerProfile: Profile | null = null;
  respawnAt = 0;
  mode: Mode = "plane";
  car = new Car();
  trainK = 0;
  seatP = new THREE.Vector3();
  seatQ = new THREE.Quaternion();
  seatV = new THREE.Vector3();
  partnerSeat = { p: new THREE.Vector3(), q: new THREE.Quaternion(), on: false };
  onMode: () => void = () => {};
  private tid = 0;
  link: CoupleLink;

  constructor(
    public token: string,
    public seat: Seat,
    public profile: Profile,
    public g: Grid
  ) {
    this.flight = new Flight(PLANES[profile.plane]);
    this.rings = makeRings(g);
    const s = spawnSpot(seat);
    this.flight.park(s.x, s.z, groundAt(g, s.x, s.z), Math.PI / 2);
    this.link = new CoupleLink(
      token,
      () => this.snapNow(Date.now()),
      () => this.profile
    );
    this.link.onEvent = (e) => this.onEvent(e);
  }

  get partnerName() {
    const m = this.link.meta;
    return this.partnerProfile?.name ?? (m ? m.names[this.seat === "a" ? 1 : 0] : "Partner");
  }
  get myName() {
    return this.profile.name;
  }

  flags() {
    if (this.mode !== "plane") return 0;
    return (this.trail === 1 ? FLAG.smoke : 0) | (this.trail === 2 ? FLAG.hearts : 0) | (this.riding ? FLAG.ride : 0);
  }

  /** What goes to your partner many times a second: your plane, your car, or your seat on the train. */
  snapNow(now: number): Snap | null {
    if (this.mode === "car") return this.car.snap(FLAG.car | FLAG.ground, now);
    if (this.mode === "train") {
      const r = (x: number) => Math.round(x * 100) / 100;
      const r4 = (x: number) => Math.round(x * 10000) / 10000;
      const { seatP: p, seatQ: q, seatV: v } = this;
      return { p: [r(p.x), r(p.y), r(p.z)], q: [r4(q.x), r4(q.y), r4(q.z), r4(q.w)], v: [r(v.x), r(v.y), r(v.z)], th: this.trainK, f: FLAG.train, t: Math.round(now) };
    }
    return this.started || this.riding ? this.flight.snap(this.flags(), now) : null;
  }
  get partnerMode(): Mode {
    const f = this.partner.f;
    return f & FLAG.car ? "car" : f & FLAG.train ? "train" : "plane";
  }
  /** Where you are right now, whatever you're in. */
  here() {
    return this.mode === "car" ? this.car.p : this.mode === "train" ? this.seatP : this.flight.p;
  }

  /** Switch between flying, driving and the train. */
  setMode(m: Mode) {
    if (m === this.mode) return;
    if (this.riding) {
      this.riding = false;
      this.link.send({ k: "ride", d: "off" });
    }
    const from = this.here().clone();
    const was = this.mode;
    if (m === "car") this.placeCar(from, was);
    else if (m === "train") this.board(from);
    this.mode = m;
    if (m === "plane") {
      this.respawn("auto");
      this.toast("✈️", S.partnerOn && this.partnerMode === "plane" ? `Back in the air beside ${this.partnerName}` : "Back in your plane");
    }
    this.look.yaw = 0;
    this.look.pitch = 0;
    this.camMode = m === "train" ? "cockpit" : "chase";
    this.onMode();
  }

  private placeCar(from: THREE.Vector3, was: Mode) {
    const g = this.g;
    const pv = this.partner;
    let x = 0;
    let z = 0;
    let yaw = 0;
    let note = "";
    if (S.partnerOn && this.partnerMode === "car") {
      const fwd = _a.set(0, 0, 1).applyQuaternion(pv.q);
      yaw = Math.atan2(fwd.x, fwd.z);
      const side = this.seat === "a" ? 1 : -1;
      x = pv.p.x + Math.cos(yaw) * 4.5 * side - Math.sin(yaw) * 7;
      z = pv.p.z - Math.sin(yaw) * 4.5 * side - Math.cos(yaw) * 7;
      note = ` right behind ${this.partnerName}`;
    } else if (was === "plane" && this.flight.onGround && !this.flight.crashed) {
      const fw = _a.set(0, 0, 1).applyQuaternion(this.flight.q);
      yaw = Math.atan2(fw.x, fw.z);
      const f = this.flight.p;
      x = f.x - Math.cos(yaw) * 12;
      z = f.z + Math.sin(yaw) * 12;
    } else if (was === "train") {
      const st = trainState[this.trainK];
      const p = railAt(st.s, 30);
      x = p.x;
      z = p.z;
      yaw = Math.atan2(p.tx, p.tz);
      note = " outside the station";
    } else {
      const spots = parkingSpots();
      let best = spots[0];
      for (const sp of spots) if (Math.hypot(sp.x - from.x, sp.z - from.z) < Math.hypot(best.x - from.x, best.z - from.z)) best = sp;
      x = best.x;
      z = best.z;
      yaw = best.yaw;
      note = ` at ${best.name}`;
    }
    if (groundAt(g, x, z) < 0.8 || zooBlocked(x, z)) {
      const sp = parkingSpots()[0];
      x = sp.x;
      z = sp.z;
      yaw = sp.yaw;
    }
    this.car.place(x, z, yaw, groundAt(g, x, z));
    this.toast("🚗", `Behind the wheel${note}. ${matchMedia("(pointer: coarse)").matches ? "Push the stick up to go" : "W / ↑ to drive, A D to steer"}`);
  }

  private board(from: THREE.Vector3) {
    let k = 0;
    if (S.partnerOn && this.partnerMode === "train") k = Math.round(this.partner.th) % TRAINS;
    else {
      let bd = 1e12;
      for (let i = 0; i < TRAINS; i++) {
        const p = railAt(trainAt(i, worldNow()).s);
        const d = Math.hypot(p.x - from.x, p.z - from.z);
        if (d < bd) (bd = d), (k = i);
      }
    }
    this.trainK = k;
    const st = trainAt(k, worldNow());
    const stop = ["Airport", "Town Centre", "Zoo"][st.next] ?? "";
    const together = S.partnerOn && this.partnerMode === "train" && Math.round(this.partner.th) % TRAINS === k;
    this.toast("🚆", together ? `You're sitting next to ${this.partnerName}. Next stop: ${stop}` : `All aboard! Next stop: ${stop} in ${fmtEta(st.eta)}`, together);
  }

  toast(icon: string, text: string, big = false) {
    const t = { id: ++this.tid, icon, text, big };
    this.toasts = [...this.toasts.slice(-3), t];
    this.onToast();
    setTimeout(
      () => {
        this.toasts = this.toasts.filter((x) => x.id !== t.id);
        this.onToast();
      },
      big ? 3200 : 5200
    );
  }

  setPlane(kind: PlaneKind, livery: string) {
    const was = this.flight;
    this.profile = { ...this.profile, plane: kind, livery };
    if (was.spec.kind !== kind) {
      const f = new Flight(PLANES[kind]);
      if (was.onGround || !this.started) {
        const s = spawnSpot(this.seat);
        f.park(s.x, s.z, groundAt(this.g, s.x, s.z), Math.PI / 2);
      } else f.launch(was.p, was.q, Math.max(was.speed, PLANES[kind].stall + 8));
      this.flight = f;
    }
  }

  /** Back in the sky: beside your partner if they're flying, otherwise lined up on the runway. */
  respawn(prefer: "auto" | "runway" | "air" = "auto") {
    const pp = this.partner;
    const partnerFlying = S.partnerOn && !(pp.f & FLAG.ground) && !(pp.f & FLAG.crashed) && pp.p.y > 60;
    if ((prefer === "auto" && partnerFlying) || (prefer === "air" && partnerFlying)) {
      const right = _a.set(-1, 0, 0).applyQuaternion(pp.q);
      right.y = 0;
      right.normalize();
      const back = _b.set(0, 0, -1).applyQuaternion(pp.q);
      const at = pp.p.clone().addScaledVector(right, this.seat === "a" ? -28 : 28).addScaledVector(back, 26);
      const fwd = _c3.set(0, 0, 1).applyQuaternion(pp.q);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.asin(Math.max(-0.2, Math.min(0.2, fwd.y))), Math.atan2(fwd.x, fwd.z), 0, "YXZ"));
      this.flight.launch(at, q, Math.max(this.flight.spec.stall + 12, 38));
    } else if (prefer === "air") {
      const at = new THREE.Vector3(AIRPORT.x - 600, 320, AIRPORT.z + 400);
      this.flight.launch(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0, "YXZ")), 42);
    } else {
      const s = spawnSpot(this.seat);
      this.flight.park(s.x, s.z, groundAt(this.g, s.x, s.z), Math.PI / 2);
    }
    this.respawnAt = 0;
  }

  /* ───────── things you send ───────── */
  emote(e: "heart" | "wave" | "kiss") {
    if (e === "wave") this.me.waveAt = S.time;
    if (e !== "wave") heartBurst(this.me.p, e === "kiss" ? 40 : 26);
    this.link.send({ k: "emote", d: e });
    this.sound.chime(e === "kiss");
  }
  chat(text: string) {
    const t = text.trim().slice(0, 140);
    if (!t) return;
    this.link.send({ k: "chat", d: t });
    this.toast("💬", `You: ${t}`);
  }
  lantern() {
    const at = this.me.p.clone().add(_a.set(0, -4, 0));
    releaseLantern(at, true);
    this.link.send({ k: "lantern", p: [at.x, at.y, at.z] });
    this.toast("🏮", "Lantern released. Make a wish together");
  }
  firework() {
    const fwd = _a.set(0, 0, 1).applyQuaternion(this.me.q);
    const at = this.me.p.clone().addScaledVector(fwd, 160);
    const base = at.clone();
    base.y = Math.max(groundAt(this.g, at.x, at.z), 0);
    const h = Math.max(60, at.y - base.y + 20);
    rocket(base, h, Math.random() < 0.35);
    this.link.send({ k: "firework", p: [base.x, base.y, base.z], d: String(Math.round(h)) });
    setTimeout(() => this.sound.boom(0.6), 900);
  }
  ride(on: boolean) {
    if (on && (!S.partnerOn || this.partnerMode !== "plane")) return this.toast("🤝", `${this.partnerName} isn't flying right now`);
    this.riding = on;
    this.link.send({ k: "ride", d: on ? "on" : "off" });
    if (on) this.toast("🤝", `Riding with ${this.partnerName}. Enjoy the view`);
    else this.respawn("air");
  }

  /* ───────── things that arrive ───────── */
  onEvent(e: CEvent) {
    const who = this.partnerName;
    switch (e.k) {
      case "emote":
        if (e.d === "wave") {
          this.partner.waveAt = S.time;
          this.toast("👋", `${who} waved at you`);
        } else if (e.d === "kiss") {
          heartBurst(this.partner.p, 40);
          this.toast("😘", `${who} sent you a kiss`, true);
        } else {
          heartBurst(this.partner.p, 26);
          this.toast("❤️", `${who} sent you love`);
        }
        this.sound.chime(e.d === "kiss");
        break;
      case "chat":
        if (e.d) this.toast("💬", `${who}: ${e.d}`);
        this.sound.chime(true);
        break;
      case "lantern":
        if (e.p) releaseLantern(_a.set(...e.p), false);
        this.toast("🏮", `${who} released a sky lantern`);
        break;
      case "firework":
        if (e.p) rocket(new THREE.Vector3(...e.p), Number(e.d) || 120, Math.random() < 0.35);
        setTimeout(() => this.sound.boom(0.5), 900);
        break;
      case "ring": {
        const id = Number(e.d);
        this.ringsTheirs.set(id, S.time);
        const mine = this.ringsMine.get(id);
        if (mine != null && S.time - mine < 10) this.loveRing(id);
        break;
      }
      case "ride":
        this.partnerRiding = e.d === "on";
        this.toast("🤝", this.partnerRiding ? `${who} hopped in with you. Fly nice!` : `${who} is flying their own plane again`);
        break;
      case "photo":
        this.toast("📸", `${who} took a photo of you two`);
        break;
    }
  }

  ringPassed(r: Ring) {
    this.ringsMine.set(r.id, S.time);
    this.link.send({ k: "ring", d: String(r.id) });
    this.sound.chime(true);
    if (FX.glow) for (let k = 0; k < 40; k++) FX.glow.emit([r.x, r.y, r.z], [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30], 1.3, 3, KIND.spark, [1, 0.5, 0.7], -3);
    const theirs = this.ringsTheirs.get(r.id);
    if (theirs != null && S.time - theirs < 10) this.loveRing(r.id);
    else {
      this.toast("💗", `${r.name}! +1 heart`);
      void this.link.meta_({ hearts: (this.link.meta?.hearts ?? 0) + 1 });
    }
    this.nextRing = (r.id + 1) % this.rings.length;
  }
  private loveRing(id: number) {
    const r = this.rings[id];
    heartBurst(new THREE.Vector3(r.x, r.y, r.z), 60);
    this.toast("💞", `Love ring together: ${r.name}! +3 hearts`, true);
    if (this.seat === "a") void this.link.meta_({ hearts: (this.link.meta?.hearts ?? 0) + 3 });
  }
}
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c3 = new THREE.Vector3();

/** Car parks to start a drive from: the airport apron, a street downtown, the zoo car park. */
function parkingSpots() {
  const rot = 0.18;
  return [
    { name: "the airport", x: AIRPORT.x + 260, z: AIRPORT.z + 150, yaw: Math.PI / 2 },
    { name: "downtown", x: TOWN.x - 47.5 * Math.sin(rot), z: TOWN.z + 47.5 * Math.cos(rot), yaw: Math.atan2(Math.cos(rot), Math.sin(rot)) },
    { name: "the zoo", x: ZOO_PARKING.x, z: ZOO_PARKING.z, yaw: ZOO_PARKING.yaw },
  ];
}

/* ───────── heart rings ───────── */
function heartCurve(r: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 96; i++) {
    const t = (i / 96) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push(new THREE.Vector3((x / 17) * r, (y / 17) * r + r * 0.15, 0));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}
function Rings({ ctl }: { ctl: Ctl }) {
  const geo = useMemo(() => new THREE.TubeGeometry(heartCurve(ctl.rings[0]?.r ?? 34), 160, 1.1, 8, true), [ctl]);
  const mats = useMemo(
    () => ({
      next: new THREE.MeshStandardMaterial({ color: "#ff5d8f", emissive: new THREE.Color("#ff2d6f"), emissiveIntensity: 2.2, roughness: 0.3 }),
      open: new THREE.MeshStandardMaterial({ color: "#ff8fb1", emissive: new THREE.Color("#ff4f86"), emissiveIntensity: 0.9, roughness: 0.4 }),
      done: new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: new THREE.Color("#ffb84d"), emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.4 }),
    }),
    []
  );
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useEffect(() => () => (geo.dispose(), Object.values(mats).forEach((m) => m.dispose())), [geo, mats]);
  useFrame(() => {
    const t = S.time;
    ctl.rings.forEach((r, i) => {
      const m = refs.current[i];
      if (!m) return;
      const done = ctl.ringsMine.has(r.id);
      m.material = i === ctl.nextRing ? mats.next : done ? mats.done : mats.open;
      const s = i === ctl.nextRing ? 1 + Math.sin(t * 3) * 0.04 : 1;
      m.scale.setScalar(s);
    });
    mats.next.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.6 + (S.pal?.night ?? 0) * 0.8;
  });
  return (
    <>
      {ctl.rings.map((r, i) => (
        <mesh key={r.id} ref={(el) => void (refs.current[i] = el)} geometry={geo} position={[r.x, r.y, r.z]} rotation={[0, r.yaw, 0]} />
      ))}
    </>
  );
}

/* ───────── the loop ───────── */
export function Game({ ctl, onFit }: { ctl: Ctl; onFit?: (f: Fitted) => void }) {
  const { camera, gl, scene, size } = useThree();
  const g = ctl.g;
  const blds = useMemo(() => town(g).b, [g]);
  const env = useMemo(
    () => ({
      wind: S.wind,
      ground: (x: number, z: number) => groundAt(g, x, z),
      slope: (x: number, z: number) => slopeAt(g, x, z),
      hitsBuilding: (x: number, y: number, z: number) => {
        if (Math.hypot(x - TOWN.x, z - TOWN.z) > TOWN.r + 60) return false;
        for (const b of blds) {
          const dx = x - b.x;
          const dz = z - b.z;
          if (Math.abs(dx) > 45 || Math.abs(dz) > 45) continue;
          if (y > groundAt(g, b.x, b.z) + b.h + 1) continue;
          const c = Math.cos(-b.rot);
          const s = Math.sin(-b.rot);
          if (Math.abs(dx * c - dz * s) < b.w / 2 && Math.abs(dx * s + dz * c) < b.d / 2) return true;
        }
        return false;
      },
      assist: true,
    }),
    [g, blds]
  );
  const carEnv = useMemo(
    () => ({
      ground: (x: number, z: number) => groundAt(g, x, z),
      blocked: (x: number, z: number, y: number) => zooBlocked(x, z) || env.hitsBuilding(x, y + 1, z),
    }),
    [g, env]
  );
  const lastStop = useRef(-2);
  const prev = useRef(new THREE.Vector3());
  const camVel = useRef(new THREE.Vector3());
  const flyby = useRef({ at: new THREE.Vector3(), t: -99 });
  const trailT = useRef(0);
  const lastCrash = useRef<number | null>(null);
  const pp = useRef({ p: new THREE.Vector3(), q: new THREE.Quaternion() });
  const fitMe = useRef<Fitted | null>(null);
  const keyCam = useRef(new THREE.Vector3());
  const proj = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    camera.position.set(AIRPORT.x - AIRPORT.len / 2 + 30, AIRPORT.h + 12, AIRPORT.z + 40);
    (camera as THREE.PerspectiveCamera).far = 60000;
    camera.updateProjectionMatrix();
  }, [camera]);

  useFrame((state, raw) => {
    const dt = Math.min(0.05, raw);
    S.time += dt;
    timeU.value = S.time;
    windU.value = Math.min(1.2, 0.08 + S.windKmh / 30 + Math.sin(S.time * 0.6) * 0.04 * S.windKmh / 20);
    const f = ctl.flight;
    env.assist = prefs.assist;

    const mode = ctl.mode;
    // fly, drive or ride
    prev.current.copy(f.p);
    if (mode === "plane") {
      const inp = ctl.started && !ctl.riding && !f.crashed ? readInput() : noInput();
      if (!ctl.started && !f.crashed) inp.throttle = 0;
      if (!ctl.riding) f.step(dt, inp, env, S.time);
    } else if (mode === "car") {
      const knock = ctl.car.bump;
      ctl.car.step(dt, readCarInput(), carEnv);
      if (ctl.car.bump > 6 && ctl.car.bump !== knock) ctl.sound.boom(Math.min(0.5, ctl.car.bump / 40));
      ctl.car.bump = 0;
    } else {
      const grp = trainCars[ctl.trainK]?.[1];
      if (grp) {
        grp.updateMatrixWorld(true);
        ctl.seatP.copy(SEAT[ctl.seat]).applyMatrix4(grp.matrixWorld);
        grp.getWorldQuaternion(ctl.seatQ);
      }
      const st = trainState[ctl.trainK];
      const rp = railAt(st.s);
      ctl.seatV.set(rp.tx * st.v * st.dir, 0, rp.tz * st.v * st.dir);
      if (st.station !== lastStop.current) {
        if (st.station >= 0 && lastStop.current !== -2) ctl.toast("🚉", `${["Airport", "Town Centre", "Zoo"][st.station]}. Doors open for ${Math.round(st.eta)} s`);
        lastStop.current = st.station;
      }
    }
    if (mode === "plane" && f.crashed && lastCrash.current !== f.crashed.at) {
      lastCrash.current = f.crashed.at;
      explode(f.p, f.crashed.kind === "splash");
      ctl.sound.boom(1);
      ctl.toast(f.crashed.kind === "splash" ? "🌊" : "💥", f.crashed.kind === "splash" ? "Splash! Back to the sky in a moment" : f.crashed.kind === "building" ? "Oops, that building came out of nowhere" : "Too hard! Gentle and level next time");
      ctl.respawnAt = S.time + 3;
    }
    if (mode === "plane" && f.crashed && ctl.respawnAt && S.time > ctl.respawnAt) ctl.respawn("auto");
    if (mode !== "train") lastStop.current = -2;

    // my plane as drawn
    const me = ctl.me;
    me.p.copy(ctl.here());
    me.q.copy(mode === "car" ? ctl.car.q : mode === "train" ? ctl.seatQ : f.q);
    me.th = f.throttle;
    me.f = ctl.flags() | (f.onGround ? FLAG.ground : 0) | (f.crashed ? FLAG.crashed : 0);
    me.visible = mode === "plane" && !f.crashed && !ctl.riding;

    // trails: smoke or hearts streaming from the tail
    trailT.current += dt;
    if (trailT.current > 0.045) {
      trailT.current = 0;
      emitTrail(me, f.speed, fitMe.current);
    }

    // partner
    const now = Date.now();
    const snap = ctl.link.pose(now, pp.current.p, pp.current.q);
    const pv = ctl.partner;
    ctl.partnerProfile = ctl.link.partner?.p ?? ctl.partnerProfile;
    if (snap) {
      pv.p.copy(pp.current.p);
      pv.q.copy(pp.current.q);
      pv.th = snap.th;
      pv.f = snap.f;
      ctl.partnerRiding = !!(snap.f & FLAG.ride);
      pv.visible = !(snap.f & (FLAG.crashed | FLAG.car | FLAG.train)) && !ctl.partnerRiding;
      // on the train, sit them in their seat on our copy of the same train (no lag at 90 km/h)
      const ps = ctl.partnerSeat;
      ps.on = !!(snap.f & FLAG.train);
      if (ps.on) {
        const grp = trainCars[Math.round(snap.th) % TRAINS]?.[1];
        if (grp) {
          grp.updateMatrixWorld(true);
          ps.p.copy(SEAT[ctl.seat === "a" ? "b" : "a"]).applyMatrix4(grp.matrixWorld);
          grp.getWorldQuaternion(ps.q);
          pv.p.copy(ps.p);
        }
      }
      S.partnerOn = true;
      S.partner.copy(pv.p);
      S.partnerQ.copy(pv.q);
      if (pv.visible) emitTrail(pv, Math.hypot(snap.v[0], snap.v[1], snap.v[2]), null, true);
    } else {
      pv.visible = false;
      ctl.partnerSeat.on = false;
      S.partnerOn = false;
    }
    // riding along: you sit in their plane
    if (ctl.riding && mode === "plane") {
      if (!S.partnerOn || pv.f & FLAG.crashed) {
        if (!S.partnerOn) ctl.ride(false);
      } else {
        f.p.copy(pv.p);
        f.q.copy(pv.q);
      }
    }

    // together meter: formation flying, a road trip side by side or a train ride next to each other fills it up
    const sep = S.partnerOn ? me.p.distanceTo(pv.p) : 1e9;
    const pm = ctl.partnerMode;
    const bothFlying = mode === "plane" && pm === "plane" && S.partnerOn && !f.onGround && !(pv.f & FLAG.ground) && !f.crashed;
    const roadTrip = mode === "car" && pm === "car" && S.partnerOn && sep < 40 && Math.abs(ctl.car.speed) > 4;
    const sameTrain = mode === "train" && pm === "train" && S.partnerOn && sep < 3;
    if (bothFlying && sep < 160 && !ctl.riding) ctl.together += dt * (sep < 60 ? 10 : 6);
    else if (roadTrip) ctl.together += dt * 3.5;
    else if (sameTrain) ctl.together += dt * 1.2;
    else ctl.together = Math.max(0, ctl.together - dt * 1.5);
    if (ctl.together >= 100) {
      ctl.together = 0;
      heartBurst(me.p.clone().lerp(pv.p, 0.5).add(_e3.set(0, 2, 0)), 50);
      ctl.toast("💞", mode === "car" ? "Road trip together! +1 heart" : mode === "train" ? "A train ride side by side. +1 heart" : "Formation flight! +1 heart", true);
      ctl.sound.chime(true);
      if (ctl.seat === "a") void ctl.link.meta_({ hearts: (ctl.link.meta?.hearts ?? 0) + 1 });
    }

    // heart rings
    if (mode === "plane" && !f.crashed && !ctl.riding && ctl.started)
      for (const r of ctl.rings) {
        const nx = Math.sin(r.yaw);
        const nz = Math.cos(r.yaw);
        const d0 = (prev.current.x - r.x) * nx + (prev.current.z - r.z) * nz;
        const d1 = (f.p.x - r.x) * nx + (f.p.z - r.z) * nz;
        if (Math.sign(d0) === Math.sign(d1) || d0 === 0) continue;
        const lx = (f.p.x - r.x) * nz - (f.p.z - r.z) * nx;
        const ly = f.p.y - (r.y + r.r * 0.1);
        if (Math.hypot(lx, ly) < r.r * 0.78 && (!ctl.ringsMine.has(r.id) || S.time - (ctl.ringsMine.get(r.id) ?? 0) > 20)) ctl.ringPassed(r);
      }

    // camera
    const focus = ctl.riding && mode === "plane" ? pv : me;
    S.focus.copy(focus.p);
    if (mode === "car") camCar(dt);
    else if (mode === "train") camTrain(dt);
    else camFollow(dt, focus, f.speed);
    ctl.link.frame(now);

    // sound: a propeller, an engine or the hum of the train
    const vp = camera.position;
    const partnerSound = S.partnerOn && pm !== "train" ? { rpm: pm === "car" ? 0.2 + pv.th * 0.4 : pv.th, dist: vp.distanceTo(pv.p), pan: panOf(pv.p) } : null;
    const wet = Math.max(S.rain, S.storm);
    if (mode === "car") ctl.sound.update(0.18 + ctl.car.gas * 0.45 + Math.min(0.25, Math.abs(ctl.car.speed) / 160), Math.abs(ctl.car.speed) * 0.8, partnerSound, wet, true);
    else if (mode === "train") ctl.sound.update(0.06 + trainState[ctl.trainK].v / 200, trainState[ctl.trainK].v * 0.5, partnerSound, wet, true);
    else ctl.sound.update(f.crashed ? 0 : ctl.riding ? pv.th : f.throttle, f.speed, partnerSound, wet, !f.crashed && ctl.started);
    worldSound(mode, wet);

    // the off-screen arrow pointing at your partner
    const dom = HUDDOM.arrow;
    if (dom) {
      if (!S.partnerOn || ctl.riding || ctl.partnerRiding || (mode === "train" && pm === "train" && sep < 5)) dom.style.opacity = "0";
      else {
        proj.copy(pv.p).project(camera);
        const behind = proj.z > 1;
        const on = !behind && Math.abs(proj.x) < 0.92 && Math.abs(proj.y) < 0.86;
        if (on) dom.style.opacity = "0";
        else {
          let x = behind ? -proj.x : proj.x;
          let y = behind ? -proj.y : proj.y;
          const m = Math.max(Math.abs(x) / 0.88, Math.abs(y) / 0.78, 1e-3);
          x /= m;
          y /= m;
          const ang = Math.atan2(-y, x);
          dom.style.opacity = "1";
          dom.style.transform = `translate(${((x + 1) / 2) * size.width}px, ${((1 - y) / 2) * size.height}px) translate(-50%, -50%)`;
          const arrow = dom.firstElementChild as HTMLElement | null;
          if (arrow) arrow.style.transform = `rotate(${ang}rad)`;
        }
      }
    }
    void state;
  });

  // photos: grab the finished frame right after it's drawn
  useFrame(() => {
    if (!ctl.photo) return;
    const cb = ctl.photo;
    ctl.photo = null;
    try {
      cb(gl.domElement.toDataURL("image/jpeg", 0.92));
    } catch {
      cb("");
    }
  }, 2);

  function panOf(p: THREE.Vector3) {
    const r = _a.set(1, 0, 0).applyQuaternion(camera.quaternion);
    return _b.copy(p).sub(camera.position).normalize().dot(r);
  }

  function emitTrail(v: PlaneView, speed: number, fit: Fitted | null, other = false) {
    const soft = FX.soft;
    if (!soft || !(v.f & (FLAG.smoke | FLAG.hearts)) || v.f & FLAG.ground || speed < 8) return;
    const tail = _a.set(0, 0, fit ? fit.tail : -4).applyQuaternion(v.q).add(v.p);
    if (v.f & FLAG.hearts) soft.emit(tail, [0, 0.6, 0], 5.5, 2.2 + Math.random() * 1.2, KIND.heart, other ? [1, 0.55, 0.75] : [1, 0.42, 0.62], 0.15);
    else soft.emit(tail, [0, 0.2, 0], 7, 3.2, KIND.puff, [0.97, 0.97, 1], 0.1);
  }

  /**
   * The world's own sounds: birdsong over the fields by day, insects at dusk, the train's cabin, and the zoo's
   * residents calling on the shared clock (so you both hear the lion roar at the same moment), trains sounding
   * their horns as they leave a platform, and the odd peacock in the countryside.
   */
  const heard = useRef({ calls: new Map<string, number>(), dep: [-1, -1], peacock: 0 });
  function worldSound(mode: Mode, wet: number) {
    const snd = ctl.sound;
    const cp = camera.position;
    const fw = _a.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = _b.set(0, 1, 0).applyQuaternion(camera.quaternion);
    snd.listen(cp.x, cp.y, cp.z, fw.x, fw.y, fw.z, up.x, up.y, up.z);
    const gy = groundAt(g, cp.x, cp.z);
    const low = 1 - THREE.MathUtils.smoothstep(cp.y - Math.max(gy, 0), 25, 260);
    const land = gy > 1.5 ? 1 : 0.15;
    const town = Math.hypot(cp.x - TOWN.x, cp.z - TOWN.z) < TOWN.r ? 0.35 : 1;
    const day = THREE.MathUtils.clamp(1 - S.night * 1.6, 0, 1);
    const dusk = THREE.MathUtils.clamp(S.night * 2.2, 0, 1) * (1 - THREE.MathUtils.smoothstep(S.night, 0.85, 1) * 0.5);
    const dry = 1 - wet * 0.85;
    const inCabin = (mode === "car" && ctl.camMode === "cockpit") || (mode === "train" && (ctl.camMode === "cockpit" || ctl.camMode === "couple"));
    const v = mode === "train" ? trainState[ctl.trainK].v : 0;
    snd.ambience({ birds: low * land * town * day * dry, cicadas: low * land * (0.25 * day + dusk) * dry, train: mode === "train" ? (inCabin ? 0.35 + v / 30 : 0.15 + v / 60) : 0 }, inCabin ? (mode === "train" ? 0.75 : 0.6) : 0);
    // the zoo calls out on the shared clock
    const t = worldNow() / 1000;
    const zd = Math.hypot(cp.x - ZOO.x, cp.z - ZOO.z);
    if (zd < 1800)
      for (const c of ZOO_CALLS) {
        const slot = Math.floor(t / c.every);
        const at = slot * c.every + hash01(slot, c.salt) * c.every * 0.75;
        if (t < at || hash01(slot, c.salt + 1) > c.chance || (heard.current.calls.get(c.name) ?? -1) >= slot) continue;
        heard.current.calls.set(c.name, slot);
        if (t - at < 3) snd.emit(c.sfx, c.x, ZOO.h + 1.5, c.z, c.vol, c.near);
      }
    // trains sound their horns as they pull out
    for (let k = 0; k < TRAINS; k++) {
      const ts = trainState[k];
      const was = heard.current.dep[k];
      heard.current.dep[k] = ts.station;
      if (was >= 0 && ts.station < 0) {
        const lead = trainCars[k]?.[0];
        if (lead) snd.emit("horn", lead.matrixWorld.elements[12], lead.matrixWorld.elements[13] + 4, lead.matrixWorld.elements[14], 0.9, 90);
      }
    }
    // a peacock somewhere nearby in the countryside
    if (low > 0.5 && day > 0.4 && town === 1 && land === 1 && S.time > heard.current.peacock) {
      if (heard.current.peacock > 0) {
        const a = Math.random() * Math.PI * 2;
        const r = 60 + Math.random() * 160;
        const px = cp.x + Math.sin(a) * r;
        const pz = cp.z + Math.cos(a) * r;
        snd.emit("peacock", px, Math.max(0, groundAt(g, px, pz)) + 3, pz, 0.8, 35);
      }
      heard.current.peacock = S.time + 35 + Math.random() * 60;
    }
  }

  /** Behind the car, in the driver's seat, both of you, or a roadside camera. */
  function camCar(dt: number) {
    const cam = camera as THREE.PerspectiveCamera;
    const c = ctl.car;
    const fwd = _a.set(Math.sin(c.yaw), 0, Math.cos(c.yaw));
    const k = 1 - Math.exp(-dt * 4.5);
    lookSpring(dt);
    let mode = ctl.camMode;
    if (mode === "couple" && !S.partnerOn) mode = "chase";
    if (mode === "cockpit") {
      cam.position.copy(_b.set(0.35, 1.13, -0.2).applyQuaternion(c.q).add(c.p)); // (the driver's seat, left-hand drive)
      cam.quaternion.copy(c.q).multiply(_q.setFromEuler(_e.set(ctl.look.pitch - 0.04, Math.PI + ctl.look.yaw, 0, "YXZ")));
      cam.fov += (72 - cam.fov) * k;
      cam.near = 0.08;
    } else if (mode === "flyby") {
      const fb = flyby.current;
      if (S.time - fb.t > 9 || fb.at.distanceTo(c.p) > 160 || _b.copy(fb.at).sub(c.p).dot(fwd) < -40) {
        const side = _c3.set(-fwd.z, 0, fwd.x).multiplyScalar(Math.random() < 0.5 ? 9 : -9);
        fb.at.copy(c.p).addScaledVector(fwd, 30 + Math.abs(c.speed) * 2.5).add(side);
        fb.at.y = Math.max(groundAt(g, fb.at.x, fb.at.z), 0) + 1.4;
        fb.t = S.time;
        cam.position.copy(fb.at);
      }
      cam.lookAt(_b.copy(c.p).add(_e3.set(0, 0.9, 0)));
      cam.fov += (40 - cam.fov) * k;
      cam.near = 0.2;
    } else {
      let target = keyCam.current.copy(c.p).addScaledVector(fwd, 2.2).add(_e3.set(0, 1.2, 0));
      let dist = 7.4 + Math.min(3, Math.abs(c.speed) / 14);
      let hgt = 2.5;
      if (mode === "couple") {
        target = keyCam.current.copy(c.p).lerp(S.partner, 0.5).add(_e3.set(0, 1, 0));
        dist = Math.min(400, Math.max(10, c.p.distanceTo(S.partner) * 0.9 + 8));
        hgt = dist * 0.35;
      }
      const back = _c3.copy(fwd).applyAxisAngle(_Y, ctl.look.yaw);
      const want = _d2.copy(target).addScaledVector(back, -dist).add(_e3.set(0, hgt - ctl.look.pitch * dist * 0.6, 0));
      cam.position.lerp(want, 1 - Math.exp(-dt * 7));
      const gy = Math.max(groundAt(g, cam.position.x, cam.position.z), 0) + 0.8;
      if (cam.position.y < gy) cam.position.y = gy;
      cam.up.set(0, 1, 0);
      cam.lookAt(target);
      cam.fov += (60 + Math.min(1, Math.abs(c.speed) / 40) * 10 - cam.fov) * k;
      cam.near = 0.2;
    }
    cam.updateProjectionMatrix();
  }

  /** Your window seat, the driver's cab, a chase view outside, or a trackside camera as the train sweeps by. */
  function camTrain(dt: number) {
    const cam = camera as THREE.PerspectiveCamera;
    const k = 1 - Math.exp(-dt * 4.5);
    const st = trainState[ctl.trainK];
    lookSpring(dt);
    const mode = ctl.camMode;
    const seatCar = trainCars[ctl.trainK]?.[1];
    const lead = trainCars[ctl.trainK]?.[0];
    if (mode === "cockpit" && seatCar) {
      // eyes a little in from the glass, so you see the window frame and the carriage around you
      cam.position.copy(_b.copy(SEAT[ctl.seat]).add(_e3.set(-0.42, 0.78, -0.35))).applyMatrix4(seatCar.matrixWorld);
      cam.quaternion.copy(ctl.seatQ).multiply(_q.setFromEuler(_e.set(ctl.look.pitch - 0.05, -Math.PI / 2 - 0.38 + ctl.look.yaw, 0, "YXZ")));
      cam.fov += (70 - cam.fov) * k;
      cam.near = 0.05;
    } else if (mode === "couple" && lead) {
      lead.updateMatrixWorld(true);
      cam.position.set(0, 3.5, 12.2).applyMatrix4(lead.matrixWorld);
      lead.getWorldQuaternion(_q2);
      cam.quaternion.copy(_q2).multiply(_q.setFromEuler(_e.set(ctl.look.pitch - 0.06, Math.PI + ctl.look.yaw, 0, "YXZ")));
      cam.fov += (66 - cam.fov) * k;
      cam.near = 0.05;
    } else {
      const off = ctl.trainK === 0 ? 2.6 : -2.6;
      const here = railAt(st.s, off, _rp);
      const inTunnel = here.tunnel;
      const fb = flyby.current;
      if (mode === "flyby" && !inTunnel) {
        if (S.time - fb.t > 12 || fb.at.distanceTo(ctl.seatP) > 420) {
          const ahead = railAt(st.s + st.dir * (120 + st.v * 3), off * 0 + (Math.random() < 0.5 ? 22 : -22), _rp2);
          fb.at.set(ahead.x, Math.max(ahead.y - 4, groundAt(g, ahead.x, ahead.z) + 1.7), ahead.z);
          if (ahead.tunnel) fb.at.y = ahead.y + 12;
          fb.t = S.time;
          cam.position.copy(fb.at);
        }
        cam.lookAt(ctl.seatP);
        cam.fov += (38 - cam.fov) * k;
      } else {
        const back = railAt(st.s - st.dir * (inTunnel ? 62 : 80), off, _rp2);
        const want = _d2.set(back.x, back.y + (inTunnel ? 4.2 : 11), back.z);
        if (!inTunnel) want.add(_e3.set(-back.tz, 0, back.tx).multiplyScalar(6 * Math.sin(ctl.look.yaw + 0.4) * 3));
        cam.position.lerp(want, inTunnel ? 1 : 1 - Math.exp(-dt * 3));
        const gy = Math.max(groundAt(g, cam.position.x, cam.position.z), 0) + 2;
        if (!inTunnel && cam.position.y < gy) cam.position.y = gy;
        const look = railAt(st.s + st.dir * 25, off, _rp);
        cam.up.set(0, 1, 0);
        cam.lookAt(_b.set(look.x, look.y + 2.5, look.z));
        cam.fov += (55 - cam.fov) * k;
      }
      cam.near = 0.3;
    }
    cam.updateProjectionMatrix();
  }

  function lookSpring(dt: number) {
    if (S.time - ctl.look.at < 2.5) return;
    ctl.look.yaw *= 1 - Math.min(1, dt * 2.5);
    ctl.look.pitch *= 1 - Math.min(1, dt * 2.5);
  }

  function camFollow(dt: number, v: PlaneView, speed: number) {
    const cam = camera as THREE.PerspectiveCamera;
    const spec = ctl.riding ? PLANES[ctl.partnerProfile?.plane ?? "piper"] : ctl.flight.spec;
    const fwd = _a.set(0, 0, 1).applyQuaternion(v.q);
    const k = 1 - Math.exp(-dt * 4.5);
    let mode = ctl.camMode;
    if (!ctl.started) mode = "flyby";
    if (mode === "couple" && !S.partnerOn) mode = "chase";
    const looking = S.time - ctl.look.at < 2.5;
    if (!looking) {
      ctl.look.yaw *= 1 - Math.min(1, dt * 2.5);
      ctl.look.pitch *= 1 - Math.min(1, dt * 2.5);
    }
    if (mode === "cockpit") {
      cam.position.copy(_b.set(...spec.cockpit).applyQuaternion(v.q).add(v.p));
      cam.quaternion.copy(v.q).multiply(_q.setFromEuler(_e.set(ctl.look.pitch, Math.PI + ctl.look.yaw, 0, "YXZ")));
      cam.fov += (68 - cam.fov) * k;
      cam.near = 0.15;
    } else if (mode === "flyby") {
      // a fixed camera beside the flight path that the plane sweeps past (or a slow orbit on the ground)
      const fb = flyby.current;
      if (!ctl.started) {
        const a = S.time * 0.12;
        _b.set(Math.cos(a) * 22, 5 + Math.sin(S.time * 0.2) * 2, Math.sin(a) * 22).add(v.p);
        cam.position.lerp(_b, k);
        cam.lookAt(v.p);
      } else {
        const passed = _b.copy(fb.at).sub(v.p).dot(fwd) < -90;
        if (S.time - fb.t > 14 || passed || fb.at.distanceTo(v.p) > 600) {
          const side = _c3.set(-fwd.z, 0, fwd.x).normalize().multiplyScalar(Math.random() < 0.5 ? 26 : -26);
          fb.at.copy(v.p).addScaledVector(fwd, 60 + speed * 3.2).add(side);
          fb.at.y += 4 + Math.random() * 6;
          fb.at.y = Math.max(fb.at.y, Math.max(groundAt(g, fb.at.x, fb.at.z), 0) + 3);
          fb.t = S.time;
          cam.position.copy(fb.at);
        }
        cam.lookAt(v.p);
      }
      cam.fov += (50 - cam.fov) * k;
      cam.near = 0.5;
    } else {
      const flat = _b.set(fwd.x, 0, fwd.z);
      if (flat.lengthSq() < 1e-4) flat.set(0, 0, 1);
      flat.normalize();
      let dist = spec.chase[0];
      let hgt = spec.chase[1];
      let target = keyCam.current.copy(v.p).addScaledVector(fwd, 10);
      let back = _c3.copy(fwd).lerp(flat, 0.55).normalize();
      if (mode === "couple") {
        const mid = _d.copy(v.p).lerp(S.partner, 0.5);
        const sep = v.p.distanceTo(S.partner);
        dist = Math.min(900, Math.max(24, sep * 0.9 + 18));
        hgt = dist * 0.28;
        target = keyCam.current.copy(mid);
        back = _c3.copy(flat);
      }
      // drag to look around the plane
      back.applyAxisAngle(_Y, ctl.look.yaw);
      const want = _d2.copy(target).addScaledVector(back, -dist).add(_e3.set(0, hgt + ctl.look.pitch * -dist * 0.8, 0));
      // a little lag gives a sense of speed; stiffer when close to the ground
      const stiff = 1 - Math.exp(-dt * (mode === "couple" ? 2.5 : 6));
      camVel.current.copy(want).sub(cam.position).multiplyScalar(stiff);
      cam.position.add(camVel.current);
      const gy = Math.max(groundAt(g, cam.position.x, cam.position.z), 0) + 1.8;
      if (cam.position.y < gy) cam.position.y = gy;
      cam.up.set(0, 1, 0);
      cam.lookAt(target);
      // lean into the bank a touch
      const bank = ctl.riding ? 0 : ctl.flight.bank;
      if (mode === "chase") cam.rotateZ(-bank * 0.22);
      cam.fov += (58 + Math.min(1, speed / 70) * 10 - cam.fov) * k;
      cam.near = 0.5;
    }
    cam.updateProjectionMatrix();
  }

  void scene;
  const partnerProfile = ctl.link.partner?.p ?? ctl.partnerProfile;
  const myCar = useMemo<Pose>(() => ({ p: ctl.car.p, q: ctl.car.q, on: false }), [ctl]);
  const theirCar = useMemo<Pose>(() => ({ p: ctl.partner.p, q: ctl.partner.q, on: false }), [ctl]);
  const meSeat = useMemo<Pose>(() => ({ p: ctl.seatP, q: ctl.seatQ, on: false }), [ctl]);
  const themSeat = useMemo<Pose>(() => ({ p: ctl.partnerSeat.p, q: ctl.partnerSeat.q, on: false }), [ctl]);
  return (
    <>
      <Suspense fallback={null}>
        <PlaneModel
          key={ctl.profile.plane + ctl.profile.livery}
          kind={ctl.profile.plane}
          livery={ctl.profile.livery}
          view={{ current: ctl.me }}
          me
          onFit={(fit) => {
            fitMe.current = fit;
            ctl.flight.gearH = fit.gearH;
            onFit?.(fit);
          }}
        />
      </Suspense>
      <PartnerPlane ctl={ctl} />
      <Rings ctl={ctl} />
      <CarModel key={"me" + ctl.profile.livery} color={ctl.profile.livery} pose={() => ((myCar.on = ctl.mode === "car"), (myCar.speed = ctl.car.speed), (myCar.steer = ctl.car.steer), myCar)} />
      <CarModel key={"them" + (partnerProfile?.livery ?? "")} color={partnerProfile?.livery ?? "#ff5fa2"} label={`❤ ${ctl.partnerName}`} pose={() => ((theirCar.p = ctl.partner.p), (theirCar.q = ctl.partner.q), (theirCar.on = S.partnerOn && ctl.partnerMode === "car"), theirCar)} />
      <Rider color={ctl.profile.livery} pose={() => ((meSeat.on = ctl.mode === "train" && ctl.camMode !== "cockpit"), meSeat)} />
      <Rider color={partnerProfile?.livery ?? "#ff5fa2"} label={`❤ ${ctl.partnerName}`} pose={() => ((themSeat.on = ctl.partnerSeat.on), themSeat)} />
    </>
  );
}

function PartnerPlane({ ctl }: { ctl: Ctl }) {
  const p = ctl.link.partner?.p ?? ctl.partnerProfile;
  if (!p) return null;
  return (
    <Suspense fallback={null}>
      <PlaneModel key={p.plane + p.livery} kind={p.plane} livery={p.livery} view={{ current: ctl.partner }} label={`❤ ${p.name}`} />
    </Suspense>
  );
}

export const HUDDOM = { arrow: null as HTMLElement | null };
const _Y = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _d = new THREE.Vector3();
const _d2 = new THREE.Vector3();
const _e3 = new THREE.Vector3();
const _q2 = new THREE.Quaternion();
const _rp = { x: 0, y: 0, z: 0, tx: 0, tz: 1, grade: 0, tunnel: false };
const _rp2 = { x: 0, y: 0, z: 0, tx: 0, tz: 1, grade: 0, tunnel: false };

"use client";
/*
 * The game itself: reads your controls, flies your plane, places your partner's plane, moves the camera,
 * scores heart rings and formation flying, and turns events from your partner into hearts, waves,
 * lanterns and fireworks.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FLAG, type CEvent, type PlaneKind, type Profile, type Seat } from "@/lib/couple/types";
import { timeU, windU } from "@/components/roam/Weather";
import { Flight, PLANES, noInput } from "./flight";
import { readInput, prefs } from "./input";
import { CoupleLink } from "./net";
import { PlaneModel, newView, type Fitted, type PlaneView } from "./Plane";
import { Sound } from "./sound";
import { S } from "./state";
import { AIRPORT, TOWN, groundAt, rings as makeRings, slopeAt, spawnSpot, town, type Grid, type Ring } from "./world";
import { FX, KIND, explode, heartBurst, releaseLantern, rocket } from "./Effects";

export type CamMode = "chase" | "cockpit" | "couple" | "flyby";
export const CAM_META: Record<CamMode, { icon: string; name: string }> = {
  chase: { icon: "🎥", name: "Chase" },
  cockpit: { icon: "🧑‍✈️", name: "Cockpit" },
  couple: { icon: "💑", name: "Both of us" },
  flyby: { icon: "🎬", name: "Flyby" },
};
export type Toast = { id: number; icon: string; text: string; big?: boolean };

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
      () => (this.started || this.riding ? this.flight.snap(this.flags(), Date.now()) : null),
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
    return (this.trail === 1 ? FLAG.smoke : 0) | (this.trail === 2 ? FLAG.hearts : 0) | (this.riding ? FLAG.ride : 0);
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
    if (on && !S.partnerOn) return this.toast("🤝", `${this.partnerName} isn't flying right now`);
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

    // fly
    const inp = ctl.started && !ctl.riding && !f.crashed ? readInput() : noInput();
    if (!ctl.started && !f.crashed) inp.throttle = 0;
    prev.current.copy(f.p);
    if (!ctl.riding) f.step(dt, inp, env, S.time);
    if (f.crashed && lastCrash.current !== f.crashed.at) {
      lastCrash.current = f.crashed.at;
      explode(f.p, f.crashed.kind === "splash");
      ctl.sound.boom(1);
      ctl.toast(f.crashed.kind === "splash" ? "🌊" : "💥", f.crashed.kind === "splash" ? "Splash! Back to the sky in a moment" : f.crashed.kind === "building" ? "Oops, that building came out of nowhere" : "Too hard! Gentle and level next time");
      ctl.respawnAt = S.time + 3;
    }
    if (f.crashed && ctl.respawnAt && S.time > ctl.respawnAt) ctl.respawn("auto");

    // my plane as drawn
    const me = ctl.me;
    me.p.copy(f.p);
    me.q.copy(f.q);
    me.th = f.throttle;
    me.f = ctl.flags() | (f.onGround ? FLAG.ground : 0) | (f.crashed ? FLAG.crashed : 0);
    me.visible = !f.crashed && !ctl.riding;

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
      pv.visible = !(snap.f & FLAG.crashed) && !ctl.partnerRiding;
      S.partnerOn = true;
      S.partner.copy(pv.p);
      S.partnerQ.copy(pv.q);
      if (pv.visible) emitTrail(pv, Math.hypot(snap.v[0], snap.v[1], snap.v[2]), null, true);
    } else {
      pv.visible = false;
      S.partnerOn = false;
    }
    // riding along: you sit in their plane
    if (ctl.riding) {
      if (!S.partnerOn || pv.f & FLAG.crashed) {
        if (!S.partnerOn) ctl.ride(false);
      } else {
        f.p.copy(pv.p);
        f.q.copy(pv.q);
      }
    }

    // together meter: formation flying fills it up
    const sep = S.partnerOn ? me.p.distanceTo(pv.p) : 1e9;
    const bothFlying = S.partnerOn && !f.onGround && !(pv.f & FLAG.ground) && !f.crashed;
    if (bothFlying && sep < 160 && !ctl.riding) ctl.together += dt * (sep < 60 ? 10 : 6);
    else ctl.together = Math.max(0, ctl.together - dt * 1.5);
    if (ctl.together >= 100) {
      ctl.together = 0;
      heartBurst(me.p.clone().lerp(pv.p, 0.5), 50);
      ctl.toast("💞", "Formation flight! +1 heart", true);
      ctl.sound.chime(true);
      if (ctl.seat === "a") void ctl.link.meta_({ hearts: (ctl.link.meta?.hearts ?? 0) + 1 });
    }

    // heart rings
    if (!f.crashed && !ctl.riding && ctl.started)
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
    const focus = ctl.riding ? pv : me;
    S.focus.copy(focus.p);
    camFollow(dt, focus, f.speed);
    ctl.link.frame(now);

    // sound
    const vp = camera.position;
    ctl.sound.update(f.crashed ? 0 : ctl.riding ? pv.th : f.throttle, f.speed, S.partnerOn ? { rpm: pv.th, dist: vp.distanceTo(pv.p), pan: panOf(pv.p) } : null, Math.max(S.rain, S.storm), !f.crashed && ctl.started);

    // the off-screen arrow pointing at your partner
    const dom = HUDDOM.arrow;
    if (dom) {
      if (!S.partnerOn || ctl.riding || ctl.partnerRiding) dom.style.opacity = "0";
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

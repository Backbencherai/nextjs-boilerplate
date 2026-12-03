/*
 * How the planes fly. Friendly enough for a first-time pilot (auto-level, coordinated turns, forgiving landings),
 * real enough to feel right: thrust against drag, gravity on climbs and dives, stalls when slow,
 * take-off rotation, gentle-landing rules, wind drift and a crash when you hit something hard.
 * Plane frame: nose +z, up +y, right wing -x.
 */
import * as THREE from "three";
import type { PlaneKind, Snap } from "@/lib/couple/types";
import { FLAG } from "@/lib/couple/types";

export interface PlaneSpec {
  kind: PlaneKind;
  name: string;
  blurb: string;
  url: string;
  /** model fit: longest horizontal size (the wingspan), model yaw to face +z */
  span: number;
  yaw: number;
  max: number; // top speed, m/s
  stall: number;
  rotate: number;
  thrust: number; // m/s² at full throttle
  roll: number; // rad/s
  pitch: number;
  gearH: number; // pivot to wheels (updated from the real model)
  propY: number; // propeller height relative to the pivot (fraction of model height)
  propR: number;
  wingY: number; // wing height relative to the pivot (fraction of model height)
  chase: [number, number]; // chase camera distance, height
  cockpit: [number, number, number];
  metal: number; // override metalness (some exports are far too metallic)
}

export const PLANES: Record<PlaneKind, PlaneSpec> = {
  piper: {
    kind: "piper",
    name: "Piper Cub",
    blurb: "Classic cream-and-red taildragger. Slow, gentle, made for sightseeing.",
    url: "/models/sf/piper.glb",
    span: 10.7,
    yaw: Math.PI / 2,
    max: 56,
    stall: 18,
    rotate: 21,
    thrust: 7.2,
    roll: 2.0,
    pitch: 1.15,
    gearH: 1.05,
    propY: -0.03,
    propR: 0.95,
    wingY: 0.27,
    chase: [17, 4.6],
    cockpit: [0, 0.5, 1.0],
    metal: 0.05,
  },
  cessna: {
    kind: "cessna",
    name: "Skyhawk",
    blurb: "Sleek high-wing tourer. Faster, smoother, great for long trips.",
    url: "/models/sf/cessna.glb",
    span: 11,
    yaw: 0,
    max: 66,
    stall: 22,
    rotate: 25,
    thrust: 8.2,
    roll: 2.2,
    pitch: 1.1,
    gearH: 1.3,
    propY: -0.06,
    propR: 0.95,
    wingY: 0.3,
    chase: [19, 5],
    cockpit: [0.35, 0.55, 0.6],
    metal: 0.15,
  },
};

export interface Input {
  pitch: number; // +1 nose up
  roll: number; // +1 bank right
  yaw: number; // +1 nose right
  throttle: number | null; // absolute 0..1 (slider), or null
  throttleDelta: number; // per second (keys)
  brake: boolean;
}
export const noInput = (): Input => ({ pitch: 0, roll: 0, yaw: 0, throttle: null, throttleDelta: 0, brake: false });

export interface Env {
  wind: THREE.Vector3;
  ground: (x: number, z: number) => number;
  slope: (x: number, z: number) => number;
  hitsBuilding: (x: number, y: number, z: number) => boolean;
  assist: boolean;
}

const _f = new THREE.Vector3();
const _u = new THREE.Vector3();
const _r = new THREE.Vector3();
const _dq = new THREE.Quaternion();
const _e = new THREE.Euler();
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export type CrashKind = "crash" | "splash" | "building";

export class Flight {
  p = new THREE.Vector3();
  q = new THREE.Quaternion();
  vel = new THREE.Vector3();
  speed = 0;
  throttle = 0;
  onGround = true;
  crashed: { at: number; kind: CrashKind } | null = null;
  agl = 0;
  bank = 0;
  pitchA = 0;
  heading = 0;
  stalling = false;
  gearH: number;
  flags = 0;
  landedAt = 0;
  airborneAt = 0;

  constructor(public spec: PlaneSpec) {
    this.gearH = spec.gearH;
  }

  /** Line up on the runway, engine idling. */
  park(x: number, z: number, ground: number, heading: number) {
    this.p.set(x, ground + this.gearH, z);
    this.q.setFromEuler(_e.set(0, heading, 0, "YXZ"));
    this.vel.set(0, 0, 0);
    this.speed = 0;
    this.throttle = 0;
    this.onGround = true;
    this.crashed = null;
  }

  /** Appear in the air (beside the partner, or over the island), already flying. */
  launch(p: THREE.Vector3, q: THREE.Quaternion, speed: number) {
    this.p.copy(p);
    this.q.copy(q);
    this.speed = speed;
    this.throttle = 0.7;
    this.onGround = false;
    this.crashed = null;
    this.vel.set(0, 0, 1).applyQuaternion(q).multiplyScalar(speed);
  }

  step(dt: number, inp: Input, env: Env, now: number) {
    if (this.crashed) return;
    const n = Math.ceil(dt / (1 / 60));
    const h = dt / n;
    for (let i = 0; i < n && !this.crashed; i++) this.sub(h, inp, env, now);
  }

  private sub(dt: number, inp: Input, env: Env, now: number) {
    const s = this.spec;
    _f.copy(Z).applyQuaternion(this.q);
    _u.copy(Y).applyQuaternion(this.q);
    _r.copy(X).multiplyScalar(-1).applyQuaternion(this.q);
    this.pitchA = Math.asin(clamp(_f.y, -1, 1));
    this.bank = Math.atan2(-_r.y, _u.y);

    // engine
    if (inp.throttle != null) this.throttle += (inp.throttle - this.throttle) * Math.min(1, dt * 3);
    this.throttle = clamp(this.throttle + inp.throttleDelta * dt, 0, 1);
    const thin = 1 - clamp((this.p.y - 3000) / 1800, 0, 0.9);
    const k = s.thrust / (s.max * s.max);
    let acc = s.thrust * this.throttle * thin - k * this.speed * this.speed * (1 + Math.abs(Math.sin(this.bank)) * 0.25) - 9.81 * _f.y;
    if (this.onGround) acc -= inp.brake ? 7 : 0.35 + (this.throttle < 0.05 ? 0.6 : 0);
    this.speed = Math.max(0, this.speed + acc * dt);

    const ctrl = clamp(this.speed / s.stall, 0.12, 1.25);
    if (this.onGround) {
      // nosewheel / tailwheel steering and the take-off rotation
      const steer = clamp(inp.yaw + inp.roll, -1, 1) * 0.55 * Math.min(1, this.speed / 5);
      let pitch = this.pitchA;
      if (this.speed > s.rotate * 0.85 && inp.pitch > 0.1) pitch += inp.pitch * 0.5 * dt;
      else pitch -= Math.sign(pitch) * Math.min(Math.abs(pitch), 0.6 * dt);
      pitch = clamp(pitch, 0, 0.22);
      this.heading = Math.atan2(_f.x, _f.z) - steer * dt;
      this.q.setFromEuler(_e.set(-pitch, this.heading, 0, "YXZ"));
      _f.copy(Z).applyQuaternion(this.q);
      if (pitch > 0.06 && this.speed > s.rotate) {
        this.onGround = false;
        this.airborneAt = now;
      }
    } else {
      let pIn = inp.pitch;
      let rIn = inp.roll;
      if (env.assist) {
        if (Math.abs(rIn) < 0.06) rIn = clamp(-this.bank * 1.1, -0.8, 0.8);
        else if (Math.abs(this.bank) > 1.1 && Math.sign(rIn) === Math.sign(this.bank)) rIn = 0; // no barrel rolls by accident
        if (Math.abs(pIn) < 0.06 && Math.abs(this.pitchA) > 0.5) pIn = -Math.sign(this.pitchA) * 0.25;
      }
      // stall: below stall speed the nose drops until there's flying speed again
      this.stalling = this.speed < s.stall;
      if (this.stalling && _f.y > -0.6) pIn -= ((s.stall - this.speed) / s.stall) * 1.6;
      _dq.setFromAxisAngle(X, -pIn * s.pitch * ctrl * dt);
      this.q.multiply(_dq);
      _dq.setFromAxisAngle(Z, rIn * s.roll * ctrl * dt);
      this.q.multiply(_dq);
      _dq.setFromAxisAngle(Y, -inp.yaw * 0.45 * ctrl * dt);
      this.q.multiply(_dq);
      // coordinated turn: a banked plane turns
      const turn = clamp((9.81 * Math.tan(clamp(this.bank, -1.35, 1.35))) / Math.max(this.speed, 14), -0.9, 0.9) * Math.cos(this.pitchA);
      _dq.setFromAxisAngle(Y, -turn * dt);
      this.q.premultiply(_dq);
      // keep the far edge of the map soft: drift back towards the island
      const out = Math.hypot(this.p.x, this.p.z);
      if (out > 10500) {
        const want = Math.atan2(-this.p.x, -this.p.z);
        const cur = Math.atan2(_f.x, _f.z);
        const d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
        _dq.setFromAxisAngle(Y, clamp(d, -1, 1) * 0.4 * dt);
        this.q.premultiply(_dq);
      }
      this.q.normalize();
      _f.copy(Z).applyQuaternion(this.q);
    }

    // where the plane actually goes: along the nose, sinking if stalled, carried by the wind
    const sink = this.onGround ? 0 : this.stalling ? (s.stall - this.speed) * 0.7 : 0;
    this.vel.copy(_f).multiplyScalar(this.speed);
    this.vel.y -= sink;
    if (!this.onGround) this.vel.addScaledVector(env.wind, 1);
    this.p.addScaledVector(this.vel, dt);

    // the ground, the sea and the town
    const gy = env.ground(this.p.x, this.p.z);
    const surface = Math.max(gy, 0);
    this.agl = this.p.y - this.gearH - surface;
    if (!this.onGround && this.p.y < 260 && env.hitsBuilding(this.p.x, this.p.y, this.p.z)) return this.crash(now, "building");
    if (this.agl <= 0) {
      if (gy < 0.4) return this.crash(now, "splash");
      const vs = -this.vel.y;
      const rough = env.slope(this.p.x, this.p.z) < 0.93 && this.speed > 10;
      if (!this.onGround && (vs > 7.5 || Math.abs(this.bank) > 0.6 || this.pitchA < -0.3 || rough)) return this.crash(now, "crash");
      if (this.onGround && rough && this.speed > 20) return this.crash(now, "crash");
      if (!this.onGround) this.landedAt = now;
      this.onGround = true;
      this.p.y = surface + this.gearH;
      this.vel.y = 0;
      this.agl = 0;
    } else if (this.onGround && this.agl > 0.4) {
      this.onGround = false; // rolled off an edge
    }
    this.heading = Math.atan2(_f.x, _f.z);
  }

  crash(now: number, kind: CrashKind) {
    this.crashed = { at: now, kind };
    this.speed = 0;
    this.vel.set(0, 0, 0);
  }

  /** Compass heading in degrees (0 = north, 90 = east). */
  get hdg() {
    _f.copy(Z).applyQuaternion(this.q);
    return ((Math.atan2(_f.x, -_f.z) * 180) / Math.PI + 360) % 360;
  }

  snap(extra: number, now: number): Snap {
    const r = (x: number) => Math.round(x * 100) / 100;
    const r4 = (x: number) => Math.round(x * 10000) / 10000;
    return {
      p: [r(this.p.x), r(this.p.y), r(this.p.z)],
      q: [r4(this.q.x), r4(this.q.y), r4(this.q.z), r4(this.q.w)],
      v: [r(this.vel.x), r(this.vel.y), r(this.vel.z)],
      th: r(this.throttle),
      f: extra | (this.onGround ? FLAG.ground : 0) | (this.crashed ? FLAG.crashed : 0),
      t: Math.round(now),
    };
  }
}

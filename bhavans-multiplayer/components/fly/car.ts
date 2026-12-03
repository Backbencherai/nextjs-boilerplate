/*
 * Driving: an arcade-real car that hugs the ground. Gas, brake/reverse, steering that tightens at low speed,
 * slopes that slow you down, suspension that leans in the corners, water and buildings that stop you.
 */
import * as THREE from "three";
import type { Snap } from "@/lib/couple/types";
import { keys, touch } from "./input";

export type CarInput = { gas: number; brake: number; steer: number; hand: boolean };
const k = (...c: string[]) => (c.some((x) => keys.has(x)) ? 1 : 0);

export function readCarInput(): CarInput {
  const i: CarInput = { gas: k("KeyW", "ArrowUp"), brake: k("KeyS", "ArrowDown"), steer: k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"), hand: !!k("Space", "KeyB") };
  if (touch.active) {
    i.steer = Math.max(-1, Math.min(1, i.steer + touch.x * 1.2));
    if (touch.y < -0.15) i.gas = Math.max(i.gas, Math.min(1, -touch.y * 1.3));
    if (touch.y > 0.15) i.brake = Math.max(i.brake, Math.min(1, touch.y * 1.3));
  }
  if (touch.throttle != null && touch.throttle > 0.05) i.gas = Math.max(i.gas, touch.throttle);
  if (touch.brake) i.hand = true;
  const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of pads) {
    if (!g || !g.connected) continue;
    const ax = g.axes[0] ?? 0;
    i.steer = Math.max(-1, Math.min(1, i.steer + (Math.abs(ax) > 0.12 ? ax : 0)));
    i.gas = Math.max(i.gas, g.buttons[7]?.value ?? 0);
    i.brake = Math.max(i.brake, g.buttons[6]?.value ?? 0);
    if (g.buttons[1]?.pressed) i.hand = true;
    break;
  }
  return i;
}

export type CarEnv = { ground: (x: number, z: number) => number; blocked: (x: number, z: number, y: number) => boolean };

const VMAX = 42; // m/s, about 150 km/h
const WHEELBASE = 2.75;

export class Car {
  p = new THREE.Vector3();
  q = new THREE.Quaternion();
  vel = new THREE.Vector3();
  yaw = 0;
  speed = 0;
  steer = 0;
  pitch = 0;
  roll = 0;
  gas = 0;
  bump = 0; // last knock, for a thud
  private e = new THREE.Euler(0, 0, 0, "YXZ");

  place(x: number, z: number, yaw: number, ground: number) {
    this.p.set(x, ground, z);
    this.yaw = yaw;
    this.speed = 0;
    this.steer = 0;
    this.pitch = 0;
    this.roll = 0;
    this.vel.set(0, 0, 0);
    this.e.set(0, yaw, 0, "YXZ");
    this.q.setFromEuler(this.e);
  }

  get kmh() {
    return Math.abs(this.speed) * 3.6;
  }

  step(dt: number, inp: CarInput, env: CarEnv) {
    const n = Math.ceil(dt / (1 / 60));
    for (let i = 0; i < n; i++) this.sub(dt / n, inp, env);
  }

  private sub(dt: number, inp: CarInput, env: CarEnv) {
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    // engine, brakes and reverse
    let a = 0;
    const v = this.speed;
    if (inp.gas > 0) a += inp.gas * (v < 0 ? 14 : 8.5 * (1 - Math.max(0, v) / VMAX) + 0.6);
    if (inp.brake > 0) a -= v > 0.6 ? inp.brake * 13 : inp.brake * (v > -11 ? 5 : 0);
    if (inp.hand) a -= Math.sign(v) * Math.min(Math.abs(v) / dt, 9);
    // rolling resistance, air drag and the hill you're on
    a -= Math.sign(v) * 0.35 + v * Math.abs(v) * 0.0016;
    a += 9.8 * Math.sin(this.pitch); // (pitch is negative nose-up: uphill slows you)
    if (inp.gas === 0 && inp.brake === 0 && Math.abs(v) < 0.4) this.speed = 0;
    else this.speed += a * dt;
    this.gas = inp.gas;
    // steering: sharp when slow, gentle at speed
    const maxSteer = 0.6 / (1 + Math.abs(this.speed) / 9);
    this.steer += (inp.steer * maxSteer - this.steer) * Math.min(1, dt * 7);
    const turn = (this.speed * Math.tan(this.steer)) / WHEELBASE;
    this.yaw -= turn * dt * (inp.hand ? 1.35 : 1);
    // move; stop at the sea and at walls
    const nx = this.p.x + fx * this.speed * dt;
    const nz = this.p.z + fz * this.speed * dt;
    const gy = env.ground(nx, nz);
    if (gy < 0.6 || env.blocked(nx, nz, gy)) {
      this.bump = Math.abs(this.speed);
      this.speed *= -0.25;
    } else {
      this.p.x = nx;
      this.p.z = nz;
    }
    // ride on the ground: pitch from front and rear wheels, roll from left and right, a little body lean in turns
    const g = env.ground(this.p.x, this.p.z);
    const gf = env.ground(this.p.x + fx * 1.4, this.p.z + fz * 1.4);
    const gb = env.ground(this.p.x - fx * 1.4, this.p.z - fz * 1.4);
    const gl = env.ground(this.p.x + fz * 0.85, this.p.z - fx * 0.85);
    const gr = env.ground(this.p.x - fz * 0.85, this.p.z + fx * 0.85);
    const wantPitch = -Math.atan2(gf - gb, 2.8);
    const lean = Math.max(-0.06, Math.min(0.06, -turn * this.speed * 0.004)); // body rolls to the outside of the turn
    const wantRoll = Math.atan2(gl - gr, 1.7) + lean;
    const sk = Math.min(1, dt * 10);
    this.pitch += (wantPitch - this.pitch) * sk;
    this.roll += (wantRoll - this.roll) * sk;
    const ty = Math.max(g, (gf + gb) / 2);
    const prevY = this.p.y;
    this.p.y += (ty - this.p.y) * Math.min(1, dt * 18);
    this.vel.set(fx * this.speed, (this.p.y - prevY) / dt, fz * this.speed);
    this.e.set(this.pitch, this.yaw, this.roll, "YXZ");
    this.q.setFromEuler(this.e);
  }

  snap(flags: number, now: number): Snap {
    const r = (x: number) => Math.round(x * 100) / 100;
    const r4 = (x: number) => Math.round(x * 10000) / 10000;
    return {
      p: [r(this.p.x), r(this.p.y), r(this.p.z)],
      q: [r4(this.q.x), r4(this.q.y), r4(this.q.z), r4(this.q.w)],
      v: [r(this.vel.x), r(this.vel.y), r(this.vel.z)],
      th: r(Math.min(1, this.gas)),
      f: flags,
      t: Math.round(now),
    };
  }
}

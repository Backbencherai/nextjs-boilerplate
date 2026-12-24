import { Vector3, type Data3DTexture } from "three";
import type { Stage, World } from "../engine/stage";
import { Gas, clamp, ease, flight, look, mix, pose, span, type Key } from "../space/view";
import type { Roof } from "./roof";
import { HAZE } from "./city";

/* The last way down: through a thunderstorm, over a sleeping town, and onto one roof where a film is about to start. */
export const TOUCH = 9.4, LEADER = 10.2, FILM = LEADER + 3, UP = FILM + 8.2, LAND_END = UP + 9;
const CLOUDS = /* glsl */ `
uniform float uOpen, uK; uniform vec3 uFlash; uniform vec4 uBolt; ${HAZE}
float dens(vec3 p) { float h = (p.y - 300.) / 620.; if (h < 0. || h > 1.) return 0.; vec4 a = texture(uN, p * .00058 + vec3(uT * .0012, 0., 0.)); vec4 b = texture(uN, p * .0021 + a.rga * .10); float d = a.r * .75 + a.b * .30 + b.b * .30 - .60; d -= .55 * pow(abs(h * 2. - .85), 2.4) * .5; float hole = length(p.xz - vec2(0., -40.)); d -= uOpen * .9 + .16 * (1. - smoothstep(60., 420., hole)) * (1. - smoothstep(.0, .55, h)); d += (b.g - .5) * .12; return clamp(d * 3.2, 0., 1.); }
void main() {
  vec3 rd = ray(), ro = uCam; float t0 = 0., t1 = 0.; if (abs(rd.y) > 1e-4) { float a = (300. - ro.y) / rd.y, b = (920. - ro.y) / rd.y; t0 = max(0., min(a, b)); t1 = max(a, b); } t1 = min(t1, t0 + 2600.); vec3 L = vec3(0.); float Tr = 1.;
  if (t1 > t0 && uOpen < .99) { float n = 40., dt = (t1 - t0) / n; dt = min(dt, 46.); float t = t0 + dt * jitter(); for (int i = 0; i < 40; i++) { if (t > t1) break; vec3 p = ro + rd * t; float d = dens(p); if (d > .004) { float up = dens(p + vec3(22., 34., 14.)) * .7 + dens(p + vec3(52., 104., 34.)), a = 1. - exp(-d * dt * .026); float h = (p.y - 300.) / 620.; vec3 moon = vec3(.19, .25, .56) * (exp(-up * 3.1) * 1.25 + .055) * (.22 + h * 1.25), town = vec3(1., .36, .15) * pw(1. - h, 3.2) * .40 * (.35 + .65 * (1. - d)); vec3 q = p - uBolt.xyz; float f = uBolt.w / (1. + dot(q, q) * .000035); vec3 c = moon + town + uFlash * f * (1.2 - .6 * d); vec3 far = vec3(.030, .032, .075); c = mix(c, far, 1. - exp(-t * .00042)); c *= mix(.16, 1., smoothstep(0., 420., t)) + .35 * uBolt.w * f; L += Tr * a * c; Tr *= 1. - a; if (Tr < .015) break; } t += dt * (d > .004 ? 1. : 1.45); } }
  o = vec4(L * uK, mix(1., Tr, uK));
}`;

export class Landing implements World {
  get scene() { return this.roof.scene; } get cam() { return this.roof.cam; } get look() { return this.roof.look; } readonly ready: Promise<void>;
  private gas: Gas; private p = pose(); private go!: ReturnType<typeof flight>; private shape = 0; private busy = false;
  constructor(private stage: Stage, noise: Data3DTexture, readonly roof: Roof) { this.gas = new Gas(stage, noise, CLOUDS, { uOpen: { value: 0 }, uK: { value: 1 }, uFlash: { value: new Vector3(.75, .80, 1.6) }, uBolt: { value: { x: 0, y: 600, z: 0, w: 0 } }, uHaze: { value: 1 } }, 1 / 3, 9); this.ready = roof.ready.then(async () => { await roof.photo("038"); }); }
  /** the place from which one watches the film */
  static seat(tall: boolean, aspect: number, h: number): Key {
    const fov = tall ? Math.min(66, Math.max(52, 2 * Math.atan((aspect > .6 ? .378 : .2607) / aspect) * 57.3)) : 47;
    // on short phones everything sits a little lower: the sign on the roof behind must not get under the line at the top. On small phones held sideways it sits a little higher, above the words
    const low = Math.min(.17, 1 - 2 * (92 / h + .1635 / Math.tan(fov / 114.6))); return [0, [-.02, tall ? 1.80 : 1.95, -5], tall ? 1.654 : 1.66, tall ? .012 : -.004, 10.05, { fov, sy: tall ? low : aspect < 1.2 ? Math.min(.05, low) : .05 + Math.max(0, (.86 * (392 - h)) / h) }];
  }
  private plan() {
    const { stage: s } = this, tall = s.aspect < .9; this.shape = s.aspect; const seat = Landing.seat(tall, s.aspect, s.cssH), at = (t: number): Key => [t, seat[1], seat[2], seat[3], seat[4], seat[5]], f = seat[5]!.fov!;
    // at the end only the sky is left, and the sign: on tall screens the eye rises a little and looks up until the cloth is out of sight
    const up = tall ? ((f + 4) / 2 + 4.5) / 57.3 : .56, high = tall ? 3.3 + 10.05 * Math.sin(up) : 8.6;
    this.go = flight([[0, [40, 0, -120], 2.5, 1.02, 1980, { fov: 62, roll: .20 }], [2.4, [10, 0, -60], 2.25, 1.08, 1010, { fov: 64, roll: .10 }], [4.0, [0, 0, -30], 2.05, 1.02, 420, { fov: 62, roll: .02 }], [5.7, [0, 0, -8], 1.86, .84, 118, { fov: 58 }], [7.4, [0, .4, -3], 1.72, .52, 31, { fov: mix(56, f, .4) }], at(TOUCH), at(UP), [UP + 3.4, [-.02, high - .8, -5], seat[2], .06 - up, 10.05, { fov: f + 4, sy: 0 }], [LAND_END, [-.02, high, -5], seat[2], -up, 10.05, { fov: f + 4, sy: 0 }]]);
  }
  tick(t: number) {
    const { roof: r, stage: s, gas } = this; if (this.shape !== s.aspect) this.plan(); look(s, r.cam, this.go(t, this.p)); const y = r.cam.position.y; r.cam.near = y > 60 ? 1 : .06; r.cam.updateProjectionMatrix(); const e = r.cam.projectionMatrix.elements; e[8] = -this.p.sx; e[9] = -this.p.sy; r.cam.projectionMatrixInverse.copy(r.cam.projectionMatrix).invert();
    const open = ease(t, 3.4, 7.2); gas.u.uOpen.value = open; gas.mesh.visible = this.busy = open < .985; if (this.busy) { if (!gas.mesh.parent) r.scene.add(gas.mesh); } const B = gas.u.uBolt.value as { x: number; y: number; z: number; w: number }, bolt = (a: number, x: number, z: number, yy: number, k = 1.5) => { const q = t - a; if (q > 0 && q < .9) { B.x = x; B.y = yy; B.z = z; B.w = Math.max(Math.exp(-q * 9), .75 * Math.exp(-Math.pow((q - .34) * 9, 2))) * k; } }; B.w = 0; bolt(.55, -260, -420, 620); bolt(1.75, 240, -160, 560); bolt(2.75, -60, -90, 470, .5);
    r.clear = ease(t, 4.6, 8); r.on = span(t, LEADER - .5, LEADER, 1e4, 1e5); r.beamK = r.on; r.lamps = mix(1, .62, ease(t, LEADER - .4, LEADER + .8)); r.leader(t < LEADER ? 0 : FILM - t); if (t >= FILM - .02) r.show("038", FILM); r.tick(t); const l = r.look; l.fade = ease(t, 0, .8); l.fadeColor = [.10, .085, .13]; l.exposure = 1.05; l.glow = mix(.55, .34, ease(t, 4, 8)); l.cut = .8;
  }
  before(s: Stage) { if (this.busy) this.gas.run(this.roof.cam); this.roof.before(s); }
  warm() { return this.gas.warm(); }
  /** when somebody else uses the roof */
  leave() { this.gas.mesh.removeFromParent(); this.busy = false; }
}
void clamp;

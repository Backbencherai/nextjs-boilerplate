import { signal } from "@preact/signals";
import { Matrix4, Quaternion, Vector3 } from "three";
import { LANGUAGES } from "../lib/languages";
import { COUNT, wordAt, wordSize } from "../space/words";
import { ORBITS } from "../space/system";
import { clamp, ease } from "../space/view";
import { play } from "../app/sound";
import type { Home } from "./home";

/* Flying along the ring, from one "I love you" to another. Every one of the 22,000 can be visited. */
const A = new Vector3(), B = new Vector3(), M = new Matrix4(), Q = new Quaternion(), P = new Vector3();
export class Read {
  readonly n = signal(0); private w = 0; private want = 0; private k = 1; private from = 0; private long = 1; private free = 0; private d = .30; private d0 = .30;
  constructor(private home: Home) { this.n.value = Math.floor(Math.random() * COUNT); }
  get lang() { return LANGUAGES[this.home.sys.ring!.lang[this.n.value]]; }
  on(yes: boolean) { this.want = yes ? 1 : 0; const u = this.home.sys.ring!.u; u.uPick.value = yes ? this.n.value : -9; if (yes) this.home.own = (dt) => this.tick(dt); }
  /** flies to word number i (from 0) */
  go(i: number) { i = ((i % COUNT) + COUNT) % COUNT; if (i === this.n.value) return; this.from = this.n.value; this.n.value = i; this.home.sys.ring!.u.uPick.value = i; const t = this.home.sys.ring!.u.T.value as number, far = wordAt(this.home.sys.ring!, this.from, t, A).distanceTo(wordAt(this.home.sys.ring!, i, t, B)); this.long = clamp(1.2 + far * .55, 1.2, 3.2); this.k = 0; play("fly", .7); }
  /** the next one in this language, or in another one */
  same(d = 1) { const l = this.home.sys.ring!.lang, me = l[this.n.value]; for (let i = this.n.value + d * 40, c = 0; c < COUNT; i += d, c++) { const q = ((i % COUNT) + COUNT) % COUNT; if (l[q] === me) return this.go(q); } }
  speak(code: number) { const l = this.home.sys.ring!.lang, r = Math.floor(Math.random() * COUNT); for (let c = 0; c < COUNT; c++) { const q = (r + c) % COUNT; if (l[q] === code) return this.go(q); } }
  drag(dx: number) { this.free = clamp(this.free + dx * .5, -.5, .5); }
  private tick(dt: number) {
    const h = this.home, ring = h.sys.ring!, c = h.cam, z = ORBITS.rings.size, t = ring.u.T.value as number; this.w = clamp(this.w + clamp(this.want - this.w, -dt * .8, dt * .45)); if (this.w <= 0 && !this.want) { h.own = null; return; } this.k = Math.min(1, this.k + dt / this.long); this.free *= Math.exp(-dt * 1.5);
    const s = this.k * this.k * (3 - 2 * this.k), g = h.sys.groups.rings; g.updateMatrixWorld(); const to = wordAt(ring, this.n.value, t, A), was = wordAt(ring, this.from, t, B);
    // around the ring, never through the world in the middle
    let a0 = Math.atan2(was.z, was.x), a1 = Math.atan2(to.z, to.x); const r0 = Math.hypot(was.x, was.z), r1 = Math.hypot(to.x, to.z); if (a1 - a0 > Math.PI) a1 -= 6.28319; if (a0 - a1 > Math.PI) a1 += 6.28319; const a = this.k >= 1 ? a1 : a0 + (a1 - a0) * s, r = this.k >= 1 ? r1 : r0 + (r1 - r0) * s, up_ = Math.sin(Math.PI * s) * Math.min(1.1, .10 + Math.abs(a1 - a0) * .55) * (this.k < 1 ? 1 : 0);
    const tall = this.home.tall, [ww, wh] = wordSize(ring, this.n.value); this.d0 = Math.max(ww / (.4245 * c.aspect * (tall ? .80 : .40)), wh / (.4245 * (tall ? .062 : .095))); (ring.u.uOnly as { value: number }).value = this.w * ease(this.k, .55, 1); this.d += (this.d0 - this.d) * (1 - Math.exp(-dt * 2.4)); const aim = P.set(Math.cos(a) * r, 0, Math.sin(a) * r), out = new Vector3(Math.cos(a + this.free * .4), 0, Math.sin(a + this.free * .4)), eye = aim.clone().addScaledVector(out, (this.d + up_) * .50).add(new Vector3(0, (this.d + up_) * .87, 0));
    g.localToWorld(aim.multiplyScalar(z)); g.localToWorld(eye.multiplyScalar(z)); const inn = out.clone().multiplyScalar(-1).transformDirection(g.matrixWorld); M.lookAt(eye, aim, inn); Q.setFromRotationMatrix(M);
    const e = this.w * this.w * this.w * (this.w * (this.w * 6 - 15) + 10); c.position.lerp(eye, e); c.quaternion.slerp(Q, e); c.fov += (46 - c.fov) * e; c.near = Math.min(c.near, .002 + .05 * (1 - e)); c.updateProjectionMatrix(); c.projectionMatrix.elements[9] = -(tall ? .16 : .04); c.projectionMatrix.elements[8] = innerHeight < 520 && innerWidth > innerHeight ? .47 : 0; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
  }
}

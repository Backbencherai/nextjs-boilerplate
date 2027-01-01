import { bar, clock, dhak } from "../../app/sound";
import { us } from "../../content";
import { fromB64, sealed, toB64, unsealed } from "../../lib/b64";
import { names, type Who } from "../two";

/* A tune is a flower: sixteen steps around it, five notes from the middle outwards. Whatever one pegs in, it never sounds wrong,
   because all five belong to the same scale; and every time round there is another chord below. */
export const STEPS = 16, RINGS = 5;
const KEYS = [69, 71, 74, 76, 78];
/** one number for every ring, from the middle outwards. Bit s: a peg at step s */
export type Rows = number[];
export type Tune = { rows: Rows; speed: number; who: Who | null; at: number };
export const SPEEDS = 9, /** seconds from one step to the next */ beat = (speed: number) => 30 / (66 + speed * 10);
/** the innermost ring only has room for every other step */
export const fits = (r: number, s: number) => r > 0 || s % 2 === 0;
export const has = (rows: Rows, r: number, s: number) => ((rows[r] >> (((s % STEPS) + STEPS) % STEPS)) & 1) === 1;
export const count = (rows: Rows) => rows.reduce((a, b) => { let n = 0; for (let v = b; v; v &= v - 1) n++; return a + n; }, 0);
export const same = (a: Rows, b: Rows) => a.every((v, i) => v === b[i]);
/** written as it is played: one sign for every step, a number is a ring */
const of = (...voices: string[]): Rows => { const o = [0, 0, 0, 0, 0]; for (const v of voices) [...v].forEach((c, s) => { if (c !== "." && s < STEPS && fits(+c, s)) o[+c] |= 1 << s; }); return o; };
/** a letter is always the same note */
const letters = (name: string) => [...name.normalize("NFC").toLowerCase()].filter((c) => /\p{L}/u.test(c)).map((c) => { const n = c.codePointAt(0)!; return n >= 97 && n < 123 ? n - 97 : n; });
/** a name: one letter after the other, and then a breath */
export const sung = (name: string): Rows => { const o = [0, 0, 0, 0, 0], l = letters(name), wide = l.length <= STEPS / 2 ? 2 : 1; l.slice(0, STEPS).forEach((n, i) => { const s = i * wide, r = n % RINGS; o[fits(r, s) ? r : 1] |= 1 << s; }); return o; };
/** two names: the letters of the first on the beat, those of the second in between */
export const both = (a: string, b: string): Rows => { const o = [0, 0, 0, 0, 0]; letters(a).slice(0, 8).forEach((n, i) => { o[n % RINGS] |= 1 << (i * 2); }); letters(b).slice(0, 8).forEach((n, i) => { o[1 + (n % (RINGS - 1))] |= 1 << (i * 2 + 1); }); return o; };
export type Song = { name: string; line: string; rows: Rows; speed: number };
export const songs = (): Song[] => [
  { name: us.pet, line: `Every letter of ${names().b} is one peg. That's how your name sounds.`, rows: sung(names().b), speed: 4 },
  { name: "Both of us", line: "Your letters are on the beat, mine are in between. They fit.", rows: both(names().b, names().a), speed: 4 },
  { name: "Morning", line: "For the first tea of the day.", rows: of("2.34..3.2.120.1."), speed: 4 },
  { name: "Garba", line: "Turn on the long ones, clap on the short ones.", rows: of("4..43.2.3..32.1.", "0.......0......."), speed: 7 },
  { name: "Flower", line: "It sounds exactly the way it looks.", rows: of("4323432343234323", "1...1...1...1..."), speed: 5 },
  { name: "Rain", line: "It forgot its umbrella.", rows: of("4.2.34.1.3.42..3", "0.....0.....0..."), speed: 6 },
  { name: "Lullaby", line: "For the last ten minutes of the day.", rows: of("4...3.2.3...1.0."), speed: 1 },
];
/** makes up something of its own: one idea, and then the same idea with another end */
export function surprise(): Rows {
  const pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)], how = pick(["x.xx..x.", "x..x..x.", "x.x.xxx.", "xx.xx.x.", "x.xx.xx.", "x...x.xx"]), o = [0, 0, 0, 0, 0], set = (r: number, s: number) => { o[fits(r, s) ? r : 1] |= 1 << s; }; let at = 1 + Math.floor(Math.random() * 3); const a: number[] = [];
  [...how].forEach((c, s) => { if (c !== "x") return; a.push(at); set(at, s); at = Math.max(0, Math.min(4, at + pick([-2, -1, -1, 1, 1, 2]))); }); let n = 0; const l = a.length; [...how].forEach((c, s) => { if (c !== "x") return; set(n < l - 2 ? a[n] : n === l - 1 ? 2 : Math.max(1, Math.min(3, a[n] + pick([-1, 1]))), s + 8); n++; }); if (Math.random() < .6) { set(0, 0); set(0, 8); } return o;
}
/** small enough for a link: who made it, how fast, and ten bytes */
export const write = (t: Tune) => sealed(`${t.who ?? "b"}${t.speed}${toB64(Uint8Array.from(t.rows.flatMap((v) => [v >> 8, v & 255])))}`);
export function read(code?: string | null): Tune | null { const s = code ? unsealed(code) : null, m = s ? /^([ab])(\d)([\w-]{14})$/.exec(s) : null; if (!m) return null; try { const b = fromB64(m[3]); if (b.length !== RINGS * 2) return null; return { who: m[1] as Who, speed: Math.min(SPEEDS, +m[2]), rows: Array.from({ length: RINGS }, (_, r) => ((b[r * 2] << 8) | b[r * 2 + 1]) & (r ? 0xffff : 0x5555)), at: Date.now() }; } catch { return null; } }

/** what it sounds like when one puts a peg into this ring */
export const ring = (r: number) => KEYS[r] + .32;
const CHORDS = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 64]];
/** keeps the time. It listens to the clock of the loudspeaker, so it never hurries and never drags */
export class Player {
  rows: Rows; /** how many steps have gone by. Below 0: it is about to begin */ b = 0; on = false; private s: number; private t0 = 0; private tied = false; private done = -1;
  constructor(rows: Rows, speed: number) { this.rows = [...rows]; this.s = speed; }
  get speed() { return this.s; }
  set speed(v: number) { this.s = v; this.tied = false; }
  get step() { return beat(this.s); }
  /** begins in so many seconds */
  play(lead: number) { this.on = true; this.b = -lead / this.step; this.done = -1; this.tied = false; }
  stop() { this.on = false; }
  tick(dt: number) {
    if (!this.on) return; const c = clock(), T = this.step; if (c === null) { this.tied = false; this.b += dt / T; this.done = Math.max(this.done, Math.floor(this.b)); return; } if (!this.tied) { this.b += dt / T; this.t0 = c - this.b * T; this.tied = true; } else this.b = (c - this.t0) / T;
    // after a long sleep it does not play everything it has missed
    if (this.b - this.done > 6) this.done = Math.floor(this.b); while (this.done + 1 <= this.b + .15 / T) { this.done++; if (this.done >= 0) this.sound(this.done, Math.max(c, this.t0 + this.done * T)); }
  }
  /** the first time round only the pegs; then somebody brings a bass, and then a heart */
  private sound(n: number, t: number) {
    const e = n % STEPS, turn = Math.floor(n / STEPS), side = Math.sin((e / STEPS) * Math.PI * 2) * .45, lone = count(this.rows) < 9; for (let r = 0; r < RINGS; r++) if (has(this.rows, r, e)) bar(t, KEYS[r], (lone ? .36 : .31) * (e % 4 ? .88 : 1), side, .55);
    const c = CHORDS[turn % 4]; if (turn > 0) { if (e % 8 === 0) bar(t, c[0], .30, -.15, .45); if (e % 8 === 4) bar(t, c[1], .20, -.15, .45); if (e === 14) bar(t, c[1] + 2, .12, -.15, .45); } if (turn > 1) { if (e % 2 === 1) bar(t, c[1 + ((e >> 1) % 3)], .09, .3, .6); if (e % 8 === 0) dhak(t, this.step * .62, .8); }
  }
}

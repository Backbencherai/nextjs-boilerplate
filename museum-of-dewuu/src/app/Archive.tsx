import { useEffect, useRef, useState } from "preact/hooks";
import { file } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { LANGUAGES } from "../lib/languages";
import { shareText } from "../lib/share";
import { focus, ratio } from "../photos";
import { I } from "./icons";
import { Scr } from "./Scr";
import { play } from "./sound";
import { calm, device, quiet, say } from "./state";
import { CODES, speak, voiceFor } from "./voice";

/* All 22,000 of them. Each one is a small card in one of the languages, and its colour is a piece of a
   photo, so from far away they are the two of them. 100 in a row and 220 rows on a phone, 176 by 125
   and a wide photo on a wide screen. */
const N = 22000;
let COLS = 100, ROWS = 220, PHOTO = "014", T = 1, HEART = 0;
function hang() {
  const wide = innerWidth > innerHeight * 1.15; [COLS, ROWS, PHOTO] = wide ? [176, 125, "038"] : [100, 220, "014"]; T = (ratio(PHOTO) * ROWS) / COLS;
  const [x, y] = wide ? [0.665, 0.42] : focus(PHOTO); HEART = Math.floor(y * ROWS) * COLS + Math.floor(x * COLS);
}
/** No. 1 has its place right between the two faces; the card from there sits in the corner instead */
const place = (n: number) => (n === 0 ? HEART : n === HEART ? 0 : n);
/** the language of the card at this place */
const langOf = (at: number) => { const n = place(at); return LANGUAGES[(n * 37 + Math.floor(n / 100) * 5) % LANGUAGES.length]; };
const number = (at: number) => (place(at) + 1).toLocaleString("en-US");

type View = { x: number; y: number; z: number };
type Plan = { size: number; rows: string[] };

/** the way a camera would fly from one place to another: up, over, and down again */
function flight(a: View, b: View, w: number): { at: (t: number) => View; long: number } {
  const wa = w / a.z, wb = w / b.z, dx = b.x - a.x, dy = (b.y - a.y) / T, d2 = dx * dx + dy * dy, R = 1.42;
  if (d2 < 1e-6) { const S = Math.log(wb / wa) / R; return { long: Math.abs(S), at: (t) => ({ x: a.x, y: a.y, z: w / (wa * Math.exp(R * t * S)) }) }; }
  const d = Math.sqrt(d2), r2 = R * R, r4 = r2 * r2, b0 = (wb * wb - wa * wa + r4 * d2) / (2 * wa * r2 * d), b1 = (wb * wb - wa * wa - r4 * d2) / (2 * wb * r2 * d), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (r1 - r0) / R;
  return { long: S, at: (t) => { const s = t * S, c = Math.cosh(r0), u = (wa / (r2 * d)) * (c * Math.tanh(R * s + r0) - Math.sinh(r0)); return { x: a.x + u * dx, y: a.y + u * dy * T, z: w / ((wa * c) / Math.cosh(R * s + r0)) }; } };
}

class Mosaic {
  view: View = { x: 0, y: 0, z: 4 };
  chosen = -1;
  onView: () => void = () => {};
  private g: CanvasRenderingContext2D; private w = 1; private h = 1; private k = 1;
  private pixels = document.createElement("canvas"); private words = document.createElement("canvas"); private atlas = document.createElement("canvas");
  private col = new Uint8ClampedArray(N * 4); private photo: ImageBitmap | null = null; private plans: Plan[] = [];
  private raf = 0; private fly: { at: (t: number) => View; ms: number; t0: number; then?: () => void } | null = null; private vx = 0; private vy = 0; private last = 0;

  constructor(private c: HTMLCanvasElement) { this.g = c.getContext("2d", { alpha: false })!; }
  async load() {
    this.photo = await createImageBitmap(await file(`/photos/${PHOTO}.webp`)); await Promise.race([document.fonts.load("500 40px Anek", "I love you मैं આપ"), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
    const s = document.createElement("canvas"); s.width = COLS; s.height = ROWS; const q = s.getContext("2d", { willReadFrequently: true })!; q.imageSmoothingQuality = "high"; q.drawImage(this.photo, 0, 0, COLS, ROWS);
    this.col = q.getImageData(0, 0, COLS, ROWS).data;
    for (let i = 0; i < N; i++) { const v = 1 + ((((i * 2654435761) >>> 0) % 1000) / 1000 - 0.5) * 0.11; for (let j = 0; j < 3; j++) this.col[i * 4 + j] = 12 + this.col[i * 4 + j] * 0.95 * v; }
    this.pixels.width = COLS; this.pixels.height = ROWS; this.pixels.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(this.col), COLS, ROWS), 0, 0);
    // how every language fits on its card: one, two or three lines, as big as possible (a card is 100 wide)
    const m = document.createElement("canvas").getContext("2d")!, H = 100 / T; m.font = "500 100px Anek, system-ui, sans-serif";
    this.plans = LANGUAGES.map(({ text }) => { const words = text.split(" "); let best: Plan = { size: 0, rows: [text] }; for (let n = 1; n <= Math.min(4, words.length); n++) { const rows: string[] = []; let left = words.slice(); for (let r = n; r > 0; r--) { let row = left.shift()!; const goal = [row, ...left].join(" ").length / r; while (left.length > r - 1 && left.length && row.length + left[0].length / 2 < goal) row += ` ${left.shift()}`; rows.push(row); } if (left.length) rows[rows.length - 1] += ` ${left.join(" ")}`; const wide = Math.max(...rows.map((r) => m.measureText(r).width)) / 100, size = Math.min(84 / wide, (H * 0.80) / (rows.length * 1.22), 30); if (size > best.size) best = { size, rows }; } return best; });
    const cw = 128, ch = Math.round(cw / T), per = 12; this.atlas.width = cw * per * 2; this.atlas.height = ch * Math.ceil(LANGUAGES.length / per); const a = this.atlas.getContext("2d")!;
    for (const dark of [0, 1]) LANGUAGES.forEach((_, i) => { a.save(); a.translate((i % per) * cw + dark * cw * per, Math.floor(i / per) * ch); this.text(a, i, 0, 0, cw, dark ? "#1b120b" : "#fff8ea"); a.restore(); });
    // the same words very small, all of them at once, for the view from far away
    const tw = 14, th = 11; this.words.width = COLS * tw; this.words.height = ROWS * th; const b = this.words.getContext("2d")!, half = document.createElement("canvas"); half.width = this.atlas.width / 4; half.height = this.atlas.height / 4; const hg = half.getContext("2d")!; hg.imageSmoothingQuality = "high"; hg.drawImage(this.atlas, 0, 0, half.width, half.height);
    for (let n = 0; n < N; n++) { const [sx, sy] = this.cell(n); b.drawImage(half, sx / 4, sy / 4, cw / 4, ch / 4, (n % COLS) * tw, Math.floor(n / COLS) * th, tw, th); }
    this.size();
  }
  private light(n: number) { const i = n * 4; return this.col[i] * 0.3 + this.col[i + 1] * 0.59 + this.col[i + 2] * 0.11; }
  private cell(n: number): [number, number] { const i = LANGUAGES.indexOf(langOf(n)), cw = 128, ch = Math.round(cw / T); return [(i % 12) * cw + (this.light(n) > 138 ? cw * 12 : 0), Math.floor(i / 12) * ch]; }
  private text(g: CanvasRenderingContext2D, lang: number, x: number, y: number, w: number, color: string) { const p = this.plans[lang], k = w / 100, s = p.size * k; g.font = `500 ${s}px Anek, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; p.rows.forEach((r, i) => g.fillText(r, x + w / 2, y + w / T / 2 + (i - (p.rows.length - 1) / 2) * s * 1.2 + s * 0.05)); }

  size() { this.k = Math.min(devicePixelRatio || 1, 2); this.w = this.c.clientWidth; this.h = this.c.clientHeight; this.c.width = Math.round(this.w * this.k); this.c.height = Math.round(this.h * this.k); this.draw(); }
  get fit(): View { const z = Math.min((this.w * 0.94) / COLS, ((this.h * 0.97) / ROWS) * T); return { x: COLS / 2, y: ROWS / 2, z }; }
  get near() { return Math.min(this.w * 0.74, this.h * 0.5 * T, 460); }
  look(n: number, z = this.near): View { return { x: (n % COLS) + 0.5, y: Math.floor(n / COLS) + 0.5, z }; }
  at(px: number, py: number) { const x = Math.floor(this.view.x + (px - this.w / 2) / this.view.z), y = Math.floor(this.view.y + ((py - this.h / 2) / this.view.z) * T); return x < 0 || y < 0 || x >= COLS || y >= ROWS ? -1 : y * COLS + x; }
  private keep() { const v = this.view, f = this.fit; v.z = Math.min(Math.max(v.z, f.z * 0.9), this.near * 1.5); const mx = Math.max(0, COLS / 2 - (this.w / v.z) * 0.38), my = Math.max(0, ROWS / 2 - (this.h / v.z) * T * 0.38); v.x = Math.min(COLS / 2 + mx, Math.max(COLS / 2 - mx, v.x)); v.y = Math.min(ROWS / 2 + my, Math.max(ROWS / 2 - my, v.y)); }
  zoom(k: number, px: number, py: number) { this.halt(); const v = this.view, z = Math.min(Math.max(v.z * k, this.fit.z * 0.9), this.near * 1.5), dx = px - this.w / 2, dy = (py - this.h / 2) * T; v.x += dx / v.z - dx / z; v.y += dy / v.z - dy / z; v.z = z; this.keep(); this.draw(); }
  pull(dx: number, dy: number) { const v = this.view; v.x -= dx / v.z; v.y -= (dy / v.z) * T; this.keep(); this.draw(); }
  /** let go while moving: it glides on */
  glide(vx: number, vy: number) { this.vx = vx; this.vy = vy; this.last = performance.now(); if (!calm.value) this.loop(); }
  halt() { this.fly = null; this.vx = this.vy = 0; }
  go(to: View, then?: () => void, ms?: number) { this.halt(); if (calm.value) { this.view = { ...to }; this.draw(); then?.(); return; } const f = flight(this.view, to, this.w); this.fly = { at: f.at, ms: ms ?? Math.min(4200, Math.max(500, f.long * 620)), t0: performance.now(), then }; this.loop(); }
  private loop = () => { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame((now) => {
    if (this.fly) { const f = this.fly, t = Math.min(1, (now - f.t0) / f.ms), e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; this.view = f.at(e); this.draw(); if (t < 1) this.loop(); else { this.fly = null; f.then?.(); } return; }
    if (Math.hypot(this.vx, this.vy) > 0.02) { const dt = Math.min(40, now - this.last); this.last = now; this.pull(this.vx * dt, this.vy * dt); const q = Math.exp(-dt / 300); this.vx *= q; this.vy *= q; this.loop(); }
  }); };
  stop() { cancelAnimationFrame(this.raf); this.photo?.close(); this.photo = null; }

  draw() {
    const { g, k, w, h, view: v } = this; if (!this.photo) return; const z = v.z, zh = z / T, x0 = w / 2 - v.x * z, y0 = h / 2 - v.y * zh;
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = "#0a0d10"; g.fillRect(0, 0, w, h);
    const a = Math.max(0, Math.floor(-x0 / z)), b = Math.min(COLS, Math.ceil((w - x0) / z)), c = Math.max(0, Math.floor(-y0 / zh)), d = Math.min(ROWS, Math.ceil((h - y0) / zh));
    if (z < 15) {
      g.imageSmoothingEnabled = false; g.drawImage(this.pixels, x0, y0, COLS * z, ROWS * zh); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      const p = Math.min(1, Math.max(0, (15 - z) / 10)); g.globalAlpha = 0.14 + 0.32 * p; g.drawImage(this.photo, x0, y0, COLS * z, ROWS * zh);
      g.globalAlpha = 0.62 - 0.12 * p; g.drawImage(this.words, x0, y0, COLS * z, ROWS * zh); g.globalAlpha = 1;
    } else {
      const gap = Math.max(0.5, z * 0.022), real = z > 88, r = Math.min(8, z * 0.045); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = z > 40 ? "high" : "medium";
      for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
        const n = y * COLS + x, i = n * 4, px = x0 + x * z, py = y0 + y * zh; g.fillStyle = `rgb(${this.col[i]},${this.col[i + 1]},${this.col[i + 2]})`;
        if (r > 2) { g.beginPath(); g.roundRect(px + gap / 2, py + gap / 2, z - gap, zh - gap, r); g.fill(); } else g.fillRect(px + gap / 2, py + gap / 2, z - gap, zh - gap);
        if (real) this.text(g, LANGUAGES.indexOf(langOf(n)), px, py, z, this.light(n) > 138 ? "#1b120b" : "#fff8ea"); else { const [sx, sy] = this.cell(n); g.drawImage(this.atlas, sx, sy, 128, Math.round(128 / T), px, py, z, zh); }
      }
      if (this.chosen >= 0) { const px = x0 + (this.chosen % COLS) * z, py = y0 + Math.floor(this.chosen / COLS) * zh; g.strokeStyle = "#f6dc9d"; g.lineWidth = Math.max(1.500, z * 0.018); g.beginPath(); g.roundRect(px, py, z, zh, r + 1); g.stroke(); }
    }
    this.onView();
  }
}

export function Archive() {
  const box = useRef<HTMLCanvasElement>(null), mo = useRef<Mosaic | null>(null), [n, setN] = useState(-1), [close, setClose] = useState(false), [ready, setReady] = useState(false), [want, setWant] = useState("");
  const pick = (i: number, fly = true) => { const m = mo.current; if (!m || i < 0) return; m.chosen = i; setN(i); buzz(8); if (fly) m.go(m.look(i, Math.max(m.view.z, m.near))); else m.draw(); };
  useEffect(() => {
    hang(); const c = box.current!, m = (mo.current = new Mosaic(c)); let gone = false; m.onView = () => { const q = m.view.z > 34; setClose((o) => (o === q ? o : q)); };
    void m.load().then(() => {
      if (gone) return; setReady(true); m.view = m.look(HEART, m.near); m.chosen = HEART; m.draw(); setN(HEART);
      // it begins with a single one, and then there are more, and more
      setTimeout(() => { if (gone || m.view.z < m.near * 0.98) return; play("tiles", 0.5); m.go(m.fit, () => { m.chosen = -1; setN(-1); }, 5200); }, 1300);
    }).catch(() => say("The picture did not arrive. Try once more."));
    const o = new ResizeObserver(() => { const far = m.view.z <= m.fit.z * 1.1; m.size(); if (far) { m.view = m.fit; m.draw(); } }); o.observe(c);
    const pts = new Map<number, [number, number]>(); let moved = 0, vx = 0, vy = 0, t0 = 0;
    const spot = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = (e: PointerEvent) => { try { c.setPointerCapture(e.pointerId); } catch { /* fine */ } m.halt(); pts.set(e.pointerId, spot(e)); if (pts.size === 1) { moved = 0; vx = vy = 0; } t0 = e.timeStamp; };
    const move = (e: PointerEvent) => {
      const was = pts.get(e.pointerId); if (!was) return; const p = spot(e);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); pts.set(e.pointerId, p); const [q, r] = [...pts.values()]; m.pull((q[0] + r[0] - a[0] - b[0]) / 2, (q[1] + r[1] - a[1] - b[1]) / 2); m.zoom(Math.hypot(q[0] - r[0], q[1] - r[1]) / (d0 || 1), (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); moved = 99; return; }
      const dx = p[0] - was[0], dy = p[1] - was[1]; moved += Math.hypot(dx, dy); pts.set(e.pointerId, p); if (moved < 5) return; const dt = Math.max(1, e.timeStamp - t0); t0 = e.timeStamp; vx += (dx / dt - vx) * 0.4; vy += (dy / dt - vy) * 0.4; m.pull(dx, dy);
    };
    const up = (e: PointerEvent) => { if (!pts.delete(e.pointerId) || pts.size) return; if (moved < 7) { const i = m.at(...spot(e)); if (i >= 0) { play("tap"); pick(i); } } else if (e.timeStamp - t0 < 70 && Math.hypot(vx, vy) > 0.12) m.glide(vx, vy); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); const r = c.getBoundingClientRect(); m.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX - r.left, e.clientY - r.top); };
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("wheel", wheel, { passive: false });
    return () => { gone = true; o.disconnect(); m.stop(); };
  }, []);
  const l = n >= 0 ? langOf(n) : null, sayIt = () => { if (!l) return; play("tap"); if (quiet.value) { say("The sound is off."); return; } if (!speak(l.text, voiceFor(CODES[l.lang]), { rate: 0.86 })) { play("chime", n % 9); say(`This ${device} has no voice for ${l.lang}. Say it yourself, it counts double.`); } };
  const out = () => { play("page"); const m = mo.current!; m.chosen = -1; setN(-1); m.go(m.fit); };
  const find = (e: Event) => { e.preventDefault(); const q = Math.round(Number(want.replace(/[^\d]/g, ""))); if (!q || q > N) { play("no"); say("Any number from 1 to 22,000."); return; } (document.activeElement as HTMLElement | null)?.blur(); setWant(""); play("tap"); pick(place(q - 1)); };
  return (
    <Scr title="The archive" tone="t-arch" side={close && <button class="round" type="button" aria-label="All 22,000 at once" onClick={out}><I n="grid" /></button>}>
      <div class={`ar ${ready ? "in" : ""}`}>
        <canvas ref={box} role="img" aria-label="22,000 cards that say I love you. Together they are a photo of the two of you." />
        <div class="ar-b">
          <div class="ar-t" role="status">{l ? <><p>No. {number(n)}, {l.lang}</p><h2 dir="auto">{l.text}</h2></> : <><p>22,000 cards, {LANGUAGES.length} languages</p><h2>{ready ? "Touch anywhere to go closer" : "One moment"}</h2></>}</div>
          <div class="ar-r">
            {l ? <><button class="btn line" type="button" onClick={sayIt}><I n="sound" s={20} />Say it</button><button class="btn line" type="button" onClick={async () => { play("tap"); const r = await shareText(`${l.text}\n(${l.lang}, no. ${number(n)} of 22,000)`); if (r === "copied") say("Copied. Paste it in our chat."); }}><I n="share" s={20} />Send it</button></> : <form onSubmit={find}><input inputMode="numeric" value={want} maxLength={6} placeholder="Number" aria-label="Go to number, from 1 to 22,000" onInput={(e) => setWant(e.currentTarget.value)} /><button class="btn line" type="submit">Go</button></form>}
            <button class="btn gold" type="button" disabled={!ready} onClick={() => { play("page"); pick(Math.floor(Math.random() * N)); }}>{l ? "Another" : "Any one"}</button>
          </div>
        </div>
      </div>
    </Scr>
  );
}

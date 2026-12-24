import { useEffect, useRef, useState } from "preact/hooks";
import { cases, us } from "../content";
import { buzz } from "../lib/haptic";
import { shareText } from "../lib/share";
import { Pic } from "./Pic";
import { Scr } from "./Scr";
import { play } from "./sound";
import { broken, calm, say } from "./state";

type P = [number, number];
type Shard = { p: P[]; c: P; v: P; r: number; w: number; z: number; g: number };

/** glass that really breaks: first it cracks where she touches it, then it falls out of the frame */
class Glass {
  private g: CanvasRenderingContext2D; private w = 0; private h = 0; private shards: Shard[] = []; private lines: P[][] = []; private raf = 0; private t = 0;
  constructor(private c: HTMLCanvasElement) { this.g = c.getContext("2d")!; this.size(); }
  size() { const k = Math.min(2.5, devicePixelRatio), r = this.c.getBoundingClientRect(); this.w = r.width; this.h = r.height; this.c.width = r.width * k; this.c.height = r.height * k; this.g.setTransform(k, 0, 0, k, 0, 0); this.pane(); }
  private light(g: CanvasRenderingContext2D) { const { w, h } = this, f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, "#ffffff2e"); f.addColorStop(0.24, "#ffffff0c"); f.addColorStop(0.25, "#ffffff3a"); f.addColorStop(0.36, "#ffffff30"); f.addColorStop(0.37, "#ffffff08"); f.addColorStop(0.62, "#ffffff05"); f.addColorStop(0.63, "#ffffff22"); f.addColorStop(0.68, "#ffffff1a"); f.addColorStop(0.69, "#ffffff06"); f.addColorStop(1, "#cfe8ff20"); return f; }
  private pane() { const { g, w, h } = this; g.clearRect(0, 0, w, h); g.fillStyle = this.light(g); g.fillRect(0, 0, w, h); g.strokeStyle = "#ffffff55"; g.lineWidth = 1; g.strokeRect(1, 1, w - 2, h - 2); for (const l of this.lines) { g.strokeStyle = "#fffffff0"; g.lineWidth = 1.1; g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.strokeStyle = "#0007"; g.lineWidth = 0.7; g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x + 1.2, y + 1.2) : g.moveTo(x + 1.2, y + 1.2))); g.stroke(); } }
  /** the net of cracks around a point: rays, and rings between them */
  crack(x: number, y: number) {
    const { w, h } = this, n = 13, R = [0, 0.055, 0.13, 0.25, 0.44, 0.75, 1.6].map((q) => q * Math.max(w, h)), at: P[][] = [];
    const turn = Array.from({ length: n }, (_, i) => ((i + 0.15 + Math.random() * 0.7) / n) * Math.PI * 2);
    for (let j = 0; j < R.length; j++) at.push(turn.map((a) => { const b = a + (Math.random() - 0.5) * 0.12 * (j > 0 ? 1 : 0), r = R[j] * (0.82 + Math.random() * 0.36); return [Math.min(w, Math.max(0, x + Math.cos(b) * r)), Math.min(h, Math.max(0, y + Math.sin(b) * r))]; }));
    this.lines = turn.map((_, i) => at.map((q) => q[i])); this.shards = [];
    for (let j = 1; j < 5; j++) for (let i = 0; i < n; i++) if (Math.random() < 0.72) this.lines.push([at[j][i], at[j][(i + 1) % n]]);
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) {
      const p: P[] = [at[j][i], at[j + 1][i], at[j + 1][(i + 1) % n], at[j][(i + 1) % n]], c: P = [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4], d = Math.hypot(c[0] - x, c[1] - y) || 1;
      if (Math.abs(p.reduce((s, q, k) => { const o = p[(k + 1) % 4]; return s + q[0] * o[1] - o[0] * q[1]; }, 0)) < 6) continue;
      const k = 260 / (1 + d * 0.02); this.shards.push({ p: p.map((q) => [q[0] - c[0], q[1] - c[1]]), c, v: [((c[0] - x) / d) * k * (0.5 + Math.random()), ((c[1] - y) / d) * k * (0.4 + Math.random()) - 90 * Math.random()], r: 0, w: (Math.random() - 0.5) * 9, z: d / 900 + Math.random() * 0.05, g: 0.3 + Math.random() * 0.7 });
    }
    this.pane();
  }
  fall(done: () => void) {
    let last = performance.now(); this.t = 0;
    const step = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000), { g, w, h } = this; last = now; this.t += dt; g.clearRect(0, 0, w, h); let left = 0;
      for (const s of this.shards) {
        const on = this.t - s.z; if (on > 0) { s.v[1] += 1500 * dt; s.c[0] += s.v[0] * dt; s.c[1] += s.v[1] * dt; s.r += s.w * dt; }
        if (s.c[1] > h + 60) continue; left++;
        g.save(); g.translate(s.c[0], s.c[1]); g.rotate(s.r); g.scale(1, Math.max(0.15, Math.abs(Math.cos(s.r * 1.7)))); g.beginPath(); s.p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fillStyle = `rgba(226,242,255,${0.10 + 0.34 * s.g * Math.abs(Math.sin(s.r * 2.3 + 0.6))})`; g.fill(); g.strokeStyle = "#ffffffcc"; g.lineWidth = 0.9; g.stroke(); g.restore();
      }
      if (left && this.t < 2.4) this.raf = requestAnimationFrame(step); else done();
    };
    this.raf = requestAnimationFrame(step);
  }
  stop() { cancelAnimationFrame(this.raf); }
}

export function Case({ n }: { n: number }) {
  const c = cases[n], [state, setState] = useState<"whole" | "cracked" | "falling" | "open">(broken.value.includes(n) ? "open" : "whole");
  const pane = useRef<HTMLCanvasElement>(null), glass = useRef<Glass | null>(null), last = useRef<P>([0, 0]);
  useEffect(() => { if (state === "open") return; const g = (glass.current = new Glass(pane.current!)), f = () => state === "whole" && g.size(); addEventListener("resize", f); return () => { g.stop(); removeEventListener("resize", f); }; }, []);
  const hit = (e?: PointerEvent) => {
    const g = glass.current; if (!g) return; const r = pane.current!.getBoundingClientRect(); last.current = e && e.clientX ? [e.clientX - r.left, e.clientY - r.top] : [r.width * 0.55, r.height * 0.45];
    if (state === "whole") { g.crack(...last.current); play("crack"); buzz(26); setState("cracked"); return; }
    if (state !== "cracked") return;
    g.crack(...last.current); play("glass"); buzz([40, 30, 14, 30, 10, 30, 8]); setState("falling"); broken.value = [...broken.value, n];
    if (calm.value) { setState("open"); return; }
    g.fall(() => setState("open"));
  };
  const answer = async () => { const r = await shareText(`I broke the glass “when ${c.when}”.`); if (r === "copied") say("Copied. Paste it in our chat."); };
  return (
    <Scr title={`When ${c.when}`} tone="t-ink" bare>
      {state !== "open" ? (
        <div class="case">
          <div class={`case-b ${state}`}>
            <div class="case-in"><span class="cs-e big"><i /></span></div>
            <canvas ref={pane} class="case-g" onPointerDown={hit} role="button" tabIndex={0} aria-label={state === "whole" ? "Tap the glass" : "Tap once more"} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(); } }} />
          </div>
          <div class="case-t"><p>In an emergency break the glass</p><h2>when {c.when}</h2><p class="case-h" role="status">{state === "whole" ? "Tap the glass" : state === "cracked" ? "Once more. Harder." : ""}</p></div>
        </div>
      ) : (
        <article class="lt">
          <figure class="lt-p"><Pic id={c.photo} h={820} box={1.15} now /></figure>
          <h2>When {c.when}</h2>
          {c.text.map((t) => <p key={t}>{t}</p>)}
          <p class="lt-s">{us.from}</p>
          <button class="btn ink" type="button" onClick={() => void answer()}>Tell {us.from} you opened it</button>
        </article>
      )}
    </Scr>
  );
}

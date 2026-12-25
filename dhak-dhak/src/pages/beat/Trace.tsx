import { useEffect, useRef } from "preact/hooks";
import { calm } from "../../app/state";

/** The line of a heart, drawn while it beats. Every line keeps its last seconds. */
export class Lines { rows: { v: number[]; color: string }[]; constructor(colors: string[], readonly n = 760) { this.rows = colors.map((color) => ({ v: new Array(n).fill(0), color })); } add(i: number, v: number) { const r = this.rows[i].v; r.push(v); if (r.length > this.n) r.shift(); } }
export function Trace({ of, label }: { of: Lines; label: string }) {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = el.current!, g = c.getContext("2d")!; let id = 0; const draw = () => {
      id = requestAnimationFrame(draw); const k = Math.min(2, devicePixelRatio), w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = "round"; const many = of.rows.length > 1;
      of.rows.forEach(({ v, color }, r) => { const y0 = h * (many ? (r ? .88 : .38) : .66), a = h * (many ? .29 : .54), end = w - 9 * k, fade = g.createLinearGradient(0, 0, w * .5, 0); fade.addColorStop(0, `${color}00`); fade.addColorStop(1, color); g.beginPath(); for (let i = 0; i < v.length; i++) { const x = (i / (v.length - 1)) * end, y = y0 - v[i] * a; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = fade; g.globalAlpha = .22; g.lineWidth = 7 * k; g.stroke(); g.globalAlpha = 1; g.lineWidth = 2.1 * k; g.stroke(); const y = y0 - v[v.length - 1] * a; g.fillStyle = "#fff6e2"; g.shadowColor = color; g.shadowBlur = 12 * k; g.beginPath(); g.arc(end, y, 3.6 * k, 0, 7); g.fill(); g.shadowBlur = 0; });
    }; draw(); return () => cancelAnimationFrame(id);
  }, [of, calm.value]);
  return <canvas ref={el} class="tr" role="img" aria-label={label} />;
}

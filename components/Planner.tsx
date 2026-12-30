"use client";

import { useMemo, useState } from "react";
import { getSport, sports, type Sport } from "@/lib/sports";
import { useChat } from "./Chat";
import { CourtPlan } from "./CourtPlan";

const FT = 3.28084;

type Fit = { cols: number; rows: number; turned: boolean; n: number };
export function fit(s: Sport, L: number, W: number): Fit {
  const [l, w] = s.total;
  // A hair of tolerance, so a plot of exactly the right size still counts.
  const grid = (a: number, b: number) => [Math.floor(L / a + 1e-6), Math.floor(W / b + 1e-6)];
  const [a, b] = grid(l, w), [c, d] = grid(w, l);
  return c * d > a * b ? { cols: c, rows: d, turned: true, n: c * d } : { cols: a, rows: b, turned: false, n: a * b };
}

export function Planner() {
  const [unit, setUnit] = useState<"m" | "ft">("m");
  const [raw, setRaw] = useState<[string, string]>(["60", "40"]);
  const [slug, setSlug] = useState("tennis");
  const show = useChat();
  const k = unit === "m" ? 1 : FT;
  const [L, W] = raw.map((v) => Math.min(400, Math.max(0, (parseFloat(v) || 0) / k)));
  const sport = getSport(slug)!;
  const all = useMemo(() => sports.map((s) => ({ s, f: fit(s, L, W) })), [L, W]);
  const f = all.find((x) => x.s === sport)!.f;
  const [l, w] = f.turned ? [sport.total[1], sport.total[0]] : sport.total;
  const shown = Math.min(f.n, 60);
  const gx = (L - f.cols * l) / (f.cols + 1), gy = (W - f.rows * w) / (f.rows + 1);
  const fmt = (v: number) => `${+(v * k).toFixed(1)}`;

  const swap = (u: "m" | "ft") => {
    if (u === unit) return;
    const r = u === "ft" ? FT : 1 / FT;
    setRaw(raw.map((v) => (v ? `${+((parseFloat(v) || 0) * r).toFixed(1)}` : "")) as [string, string]);
    setUnit(u);
  };
  const plural = (n: number) => (["football", "cricket", "hockey", "box-cricket", "athletics-track"].includes(slug) ? "ground" : "court") + (n === 1 ? "" : "s");

  return (
    <section className="planner" id="planner">
      <div className="planner-side">
        <h2>What fits on your plot?</h2>
        <p>Enter the clear ground you have. Courts are drawn to scale with their run-off included.</p>
        <div className="fields">
          {["Length", "Width"].map((n, i) => (
            <label key={n}>{n}
              <span><input inputMode="decimal" value={raw[i]} onChange={(e) => {
                const v = e.target.value.replace(/[^\d.]/g, "");
                setRaw(i ? [raw[0], v] : [v, raw[1]]);
              }} />{unit}</span>
            </label>
          ))}
          <div className="seg" role="group" aria-label="Units">
            <button aria-pressed={unit === "m"} onClick={() => swap("m")}>Metres</button>
            <button aria-pressed={unit === "ft"} onClick={() => swap("ft")}>Feet</button>
          </div>
        </div>
        <ul>
          {all.map(({ s, f: q }) => (
            <li key={s.slug}>
              <button aria-pressed={s.slug === slug} data-none={!q.n} onClick={() => setSlug(s.slug)}>
                <i style={{ background: s.colors.court }} />{s.name}<b>{q.n || "0"}</b>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="planner-view">
        <svg viewBox={L && W ? `${-L * 0.02} ${-L * 0.02} ${L * 1.04} ${W + L * 0.04}` : "0 0 1 1"} role="img"
          aria-label={`${f.n} ${sport.name} ${plural(f.n)} on a plot of ${fmt(L)} by ${fmt(W)} ${unit}`}>
          <rect width={L} height={W} className="plot" vectorEffect="non-scaling-stroke" />
          {Array.from({ length: shown }, (_, n) => {
            const c = n % f.cols, r = Math.floor(n / f.cols);
            const cx = gx + c * (l + gx) + l / 2, cy = gy + r * (w + gy) + w / 2;
            const [tl, tw] = sport.total;
            return (
              <g key={`${slug}${f.turned}${n}`} className="placed" style={{ animationDelay: `${Math.min(n * 45, 600)}ms` }}>
                <g transform={`translate(${cx} ${cy})${f.turned ? " rotate(90)" : ""}`}>
                  <svg x={-tl / 2} y={-tw / 2} width={tl} height={tw} viewBox={`0 0 ${tl} ${tw}`}><CourtPlan sport={sport} /></svg>
                </g>
              </g>
            );
          })}
        </svg>
        <div className="planner-out" aria-live="polite">
          <p><strong>{f.n ? `${f.n} ${sport.name.toLowerCase()} ${plural(f.n)}` : `Not enough room for ${sport.name.toLowerCase()}`}</strong>
            <span>{f.n ? `on ${fmt(L)} × ${fmt(W)} ${unit}, before parking and paths` : `It needs ${fmt(sport.total[0])} × ${fmt(sport.total[1])} ${unit} with run-off. Smaller recreational layouts are possible.`}</span></p>
          <button className="btn" onClick={() => show({ sport: sport.name, size: `${fmt(L)} × ${fmt(W)} ${unit}` })}>Discuss this plot</button>
        </div>
      </div>
    </section>
  );
}

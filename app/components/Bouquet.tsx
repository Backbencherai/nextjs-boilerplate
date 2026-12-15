"use client";

import { useState } from "react";
import { LANGUAGES } from "../data/languages";
import Reveal, { useInView } from "./Reveal";

type F = { kind: "rose" | "tulip" | "daisy"; x: number; y: number; s: number; c: string; c2: string };

const FLOWERS: F[] = [
  { kind: "tulip", x: 92, y: 210, s: 0.95, c: "#ff8fc2", c2: "#e8487f" },
  { kind: "tulip", x: 312, y: 205, s: 0.95, c: "#ffb3d4", c2: "#ff5fa2" },
  { kind: "daisy", x: 150, y: 250, s: 0.8, c: "#fff6fa", c2: "#ffd166" },
  { kind: "daisy", x: 258, y: 252, s: 0.75, c: "#fff6fa", c2: "#ffd166" },
  { kind: "rose", x: 132, y: 160, s: 1.0, c: "#ff5fa2", c2: "#b0174f" },
  { kind: "rose", x: 272, y: 158, s: 1.0, c: "#ff8fc2", c2: "#c2185b" },
  { kind: "rose", x: 200, y: 205, s: 0.95, c: "#ffb3d4", c2: "#e8487f" },
  { kind: "rose", x: 202, y: 112, s: 1.25, c: "#e8487f", c2: "#8e0f3e" },
];

function Rose({ c, c2 }: { c: string; c2: string }) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} rx="17" ry="25" fill={c} stroke={c2} strokeWidth="1" opacity="0.95" transform={`rotate(${a}) translate(0,-14)`} />
      ))}
      {[36, 126, 216, 306].map((a) => (
        <ellipse key={a} rx="12" ry="17" fill={c2} opacity="0.55" transform={`rotate(${a}) translate(0,-8)`} />
      ))}
      <circle r="13" fill={c2} />
      <path d="M0,0 m-2,-1 a3,3 0 1,1 4,2 a6,6 0 1,1 -9,-4 a9,9 0 1,1 13,7" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}
function Tulip({ c, c2 }: { c: string; c2: string }) {
  return (
    <g>
      <path d="M-18,-4 C-22,-30 -10,-42 -6,-44 L0,-30 L6,-44 C10,-42 22,-30 18,-4 C12,10 -12,10 -18,-4Z" fill={c} stroke={c2} strokeWidth="1.5" />
      <path d="M-6,-44 C-2,-30 2,-30 6,-44 C4,-20 -4,-20 -6,-44Z" fill={c2} opacity="0.5" />
    </g>
  );
}
function Daisy({ c, c2 }: { c: string; c2: string }) {
  return (
    <g>
      {Array.from({ length: 12 }, (_, k) => (
        <ellipse key={k} rx="5" ry="15" fill={c} stroke="#f3c6da" strokeWidth="0.8" transform={`rotate(${k * 30}) translate(0,-13)`} />
      ))}
      <circle r="8" fill={c2} />
    </g>
  );
}

export default function Bouquet() {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const [note, setNote] = useState<{ i: number; t: string; l: string } | null>(null);

  const pick = (i: number) => {
    const l = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)];
    setNote({ i, t: l.text, l: l.lang });
  };

  return (
    <section className="section bouquet" id="bouquet">
      <Reveal>
        <p className="eyebrow">a bouquet for you</p>
        <h2 className="title">Every flower says it differently</h2>
        <p className="lede">Tap a flower to hear what it whispers.</p>
      </Reveal>

      <div ref={ref} className={`bq-wrap ${inView ? "in" : ""}`}>
        <svg viewBox="0 0 400 540" className="bq-svg" role="img" aria-label="A bouquet of flowers">
          <defs>
            <linearGradient id="paperBack" x1="0" x2="1">
              <stop offset="0" stopColor="#f7d6e4" />
              <stop offset="1" stopColor="#e9b3cb" />
            </linearGradient>
            <linearGradient id="paperFront" x1="0" x2="1">
              <stop offset="0" stopColor="#fff1f6" />
              <stop offset="0.5" stopColor="#ffd9e8" />
              <stop offset="1" stopColor="#f5bfd5" />
            </linearGradient>
            <linearGradient id="ribbon" x1="0" x2="1">
              <stop offset="0" stopColor="#c2185b" />
              <stop offset="1" stopColor="#ff5fa2" />
            </linearGradient>
          </defs>

          {/* back paper */}
          <path d="M60,250 L200,505 L340,250 Q300,215 200,232 Q100,215 60,250Z" fill="url(#paperBack)" />

          {/* stems + leaves */}
          <g className="bq-stems">
            {FLOWERS.map((f, i) => (
              <path key={i} d={`M${f.x},${f.y} Q${(f.x + 200) / 2},${(f.y + 420) / 2 + 10} 200,430`} stroke="#3fae7e" strokeWidth="3" fill="none" />
            ))}
            {[
              [118, 300, -35],
              [285, 300, 35],
              [160, 330, -20],
              [245, 330, 22],
              [70, 270, -55],
              [330, 268, 55],
            ].map(([x, y, r], k) => (
              <path key={k} d="M0,0 C10,-12 10,-36 0,-50 C-10,-36 -10,-12 0,0Z" fill={k % 2 ? "#5fd3a0" : "#3fae7e"} transform={`translate(${x},${y}) rotate(${r})`} className="bq-leaf" style={{ animationDelay: `${k * 80}ms` }} />
            ))}
          </g>

          {/* baby's breath */}
          <g className="bq-dots">
            {Array.from({ length: 40 }, (_, k) => {
              const a = (k / 40) * Math.PI * 2 * 3.1;
              const r = 60 + ((k * 37) % 90);
              return <circle key={k} cx={200 + Math.cos(a) * r * 1.25} cy={190 + Math.sin(a) * r * 0.75} r={2 + (k % 3)} fill="#fff" opacity="0.85" />;
            })}
          </g>

          {/* flowers */}
          {FLOWERS.map((f, i) => (
            <g key={i} transform={`translate(${f.x},${f.y}) scale(${f.s})`}>
              <g className="bq-flower" style={{ animationDelay: `${300 + i * 140}ms, ${i * 0.3}s` }} onClick={() => pick(i)}>
                {f.kind === "rose" && <Rose c={f.c} c2={f.c2} />}
                {f.kind === "tulip" && <Tulip c={f.c} c2={f.c2} />}
                {f.kind === "daisy" && <Daisy c={f.c} c2={f.c2} />}
              </g>
            </g>
          ))}

          {/* front paper */}
          <path d="M40,300 L200,520 L360,300 L300,330 L200,300 L100,330Z" fill="url(#paperFront)" stroke="#f0a8c6" strokeWidth="1" />
          <path d="M100,330 L200,520 L200,300Z" fill="#ffffff" opacity="0.25" />

          {/* ribbon */}
          <g transform="translate(200,425)">
            <path d="M-46,-8 L46,-8 L40,10 L-40,10Z" fill="url(#ribbon)" />
            <path d="M0,0 C-30,-30 -55,-10 -40,6 C-30,14 -12,6 0,0Z" fill="#ff5fa2" />
            <path d="M0,0 C30,-30 55,-10 40,6 C30,14 12,6 0,0Z" fill="#ff5fa2" />
            <path d="M-2,4 L-22,60 L-12,56 L-6,66 Z" fill="#e8487f" />
            <path d="M2,4 L22,60 L12,56 L6,66 Z" fill="#e8487f" />
            <circle r="7" fill="#c2185b" />
          </g>

          {/* tag */}
          <g className="bq-tag" transform="translate(250,440)">
            <line x1="-50" y1="-12" x2="0" y2="8" stroke="#c2185b" strokeWidth="1" />
            <g transform="rotate(10)">
              <rect x="0" y="0" width="98" height="52" rx="6" fill="#fffaf5" stroke="#f0a8c6" />
              <circle cx="10" cy="10" r="3" fill="#f0a8c6" />
              <text x="52" y="24" textAnchor="middle" fontSize="11" fill="#8e0f3e" fontFamily="var(--font-script)">117 ways</text>
              <text x="52" y="40" textAnchor="middle" fontSize="11" fill="#8e0f3e" fontFamily="var(--font-script)">to say it ♡</text>
            </g>
          </g>
        </svg>

        {note && (
          <div className="bq-note" key={note.t + note.i} onClick={() => setNote(null)}>
            <span className="bq-note-text">{note.t}</span>
            <span className="bq-note-lang">{note.l}</span>
          </div>
        )}
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { bouquet, us } from "../content";
import { sfx } from "../lib/sfx";
import { burst, rain } from "../lib/burst";
import { useEsc, useLocal } from "./ui";

type Kind = "rose" | "tulip" | "daisy";
const F: { x: number; y: number; r: number; kind: Kind; c: [string, string]; rot: number }[] = [
  { x: 200, y: 74, r: 34, kind: "rose", c: ["#e8325a", "#a3122c"], rot: 0 },
  { x: 138, y: 104, r: 30, kind: "tulip", c: ["#ff8fb0", "#e0457a"], rot: -14 },
  { x: 263, y: 102, r: 31, kind: "daisy", c: ["#ffffff", "#ffc93c"], rot: 10 },
  { x: 92, y: 160, r: 29, kind: "daisy", c: ["#ffd3e0", "#ff9a3c"], rot: -24 },
  { x: 308, y: 158, r: 31, kind: "rose", c: ["#ff9db5", "#d94f75"], rot: 22 },
  { x: 168, y: 158, r: 32, kind: "rose", c: ["#ff6a7f", "#c21d45"], rot: -6 },
  { x: 236, y: 160, r: 29, kind: "tulip", c: ["#ffd166", "#f29e1f"], rot: 8 },
  { x: 128, y: 214, r: 28, kind: "tulip", c: ["#ff9f7a", "#e8603c"], rot: -18 },
  { x: 274, y: 214, r: 29, kind: "daisy", c: ["#f3e9ff", "#ffb703"], rot: 16 },
];

function Head({ kind, r, c }: { kind: Kind; r: number; c: [string, string] }) {
  if (kind === "daisy")
    return (
      <>
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx="0" cy={-r * 0.55} rx={r * 0.22} ry={r * 0.5} fill={c[0]} stroke="rgba(0,0,0,.06)" transform={`rotate(${i * 30})`} />
        ))}
        <circle r={r * 0.3} fill={c[1]} />
        <circle r={r * 0.3} fill="url(#fl-dots)" opacity=".35" />
      </>
    );
  if (kind === "tulip")
    return (
      <>
        <path d={`M${-r * 0.7} ${-r * 0.2} C${-r * 0.8} ${r * 0.6} ${r * 0.8} ${r * 0.6} ${r * 0.7} ${-r * 0.2} L${r * 0.45} ${-r * 0.75} L${r * 0.2} ${-r * 0.3} L0 ${-r * 0.85} L${-r * 0.2} ${-r * 0.3} L${-r * 0.45} ${-r * 0.75}Z`} fill={c[0]} />
        <path d={`M0 ${-r * 0.85} L${-r * 0.2} ${-r * 0.3} C${-r * 0.25} ${r * 0.3} ${r * 0.25} ${r * 0.3} ${r * 0.2} ${-r * 0.3}Z`} fill={c[1]} opacity=".55" />
      </>
    );
  return (
    <>
      <circle r={r} fill={c[0]} />
      <path d={`M${-r * 0.75} ${r * 0.1} A${r * 0.8} ${r * 0.8} 0 0 0 ${r * 0.75} ${r * 0.1}`} fill="none" stroke={c[1]} strokeWidth={r * 0.12} strokeLinecap="round" />
      <path d={`M${-r * 0.5} ${-r * 0.15} A${r * 0.52} ${r * 0.52} 0 0 1 ${r * 0.5} ${-r * 0.1}`} fill="none" stroke={c[1]} strokeWidth={r * 0.11} strokeLinecap="round" />
      <path d={`M${-r * 0.22} ${r * 0.05} A${r * 0.26} ${r * 0.26} 0 1 0 ${r * 0.24} ${-r * 0.02}`} fill="none" stroke={c[1]} strokeWidth={r * 0.1} strokeLinecap="round" />
    </>
  );
}

/* Flowers: a bouquet that never wilts. Every flower hides a card. */
export default function Flowers(_: AppProps) {
  const [read, setRead] = useLocal<number[]>("dos-bouquet", []);
  const [card, setCard] = useState<number | null>(null);
  const [water, setWater] = useState(0);
  useEsc(card !== null, () => setCard(null));

  const mark = (k: number) => {
    if (read.includes(k)) return;
    const next = [...read, k];
    setRead(next);
    if (next.length === F.length) window.setTimeout(() => (rain(60), sfx.success()), 500);
  };

  const open = (k: number, el: Element) => {
    sfx.pop();
    setCard(k);
    mark(k);
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { n: 12, chars: ["❀", "♥"], colors: ["#ff8fb0", "#ffd166", "#e8325a"], size: [10, 18], speed: [120, 300] });
  };

  return (
    <div className="app fl-app">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Flowers</h1>
          <p className="app-sub">
            {read.length < bouquet.cards.length ? `${read.length} of ${bouquet.cards.length} cards found. Tap a flower.` : "every card found ♥ they never wilt"}
          </p>
        </div>
        <div className="head-end">
          <button
            className="btn tint sm"
            onClick={() => {
              setWater((w) => w + 1);
              sfx.whoosh();
            }}
          >
            Water them
          </button>
        </div>
      </header>
      <div className="app-body fl-body">
        <svg className={`fl-svg ${water ? "watered" : ""}`} key={water} viewBox="0 0 400 450" role="group" aria-label={`A bouquet of ${F.length} flowers`}>
          <defs>
            <pattern id="fl-dots" width="4" height="4" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.8" fill="#7a4300" />
            </pattern>
            <linearGradient id="fl-kraft" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e9c99d" />
              <stop offset="1" stopColor="#c99a62" />
            </linearGradient>
            <linearGradient id="fl-kraft2" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f3d9b5" />
              <stop offset="1" stopColor="#d6aa72" />
            </linearGradient>
          </defs>
          {/* paper behind */}
          <path d="M70 196 L200 420 L330 196 Q200 150 70 196Z" fill="url(#fl-kraft)" />
          {/* stems and leaves */}
          <g stroke="#3e9a5d" strokeWidth="4" strokeLinecap="round" fill="none">
            {F.map((f, k) => (
              <path key={k} d={`M${f.x} ${f.y + f.r * 0.6} Q${(f.x + 200) / 2} ${(f.y + 330) / 2 + 20} ${200 + (f.x - 200) * 0.08} 350`} />
            ))}
          </g>
          <g fill="#4fb873">
            <path d="M150 250 q-50 -10 -64 -48 q44 4 64 48z" />
            <path d="M252 252 q52 -8 66 -46 q-46 2 -66 46z" />
            <path d="M200 236 q-18 -40 0 -72 q18 32 0 72z" fill="#3e9a5d" />
          </g>
          {/* the flowers */}
          {F.map((f, k) => (
            <g key={k} className="fl-stem" style={{ "--k": k, transformOrigin: `200px 350px` } as React.CSSProperties}>
              <g
                className={`fl-head ${read.includes(k) ? "read" : ""}`}
                transform={`translate(${f.x} ${f.y}) rotate(${f.rot})`}
                role="button"
                tabIndex={0}
                aria-label={`Flower ${k + 1}${read.includes(k) ? ", card read" : ""}`}
                onClick={(e) => open(k, e.currentTarget)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    open(k, e.currentTarget);
                  }
                }}
              >
                <circle r={f.r + 8} fill="transparent" />
                {!read.includes(k) && <circle className="fl-glint" r={f.r + 5} />}
                <g className="fl-bloom" style={{ "--k": k } as React.CSSProperties}>
                  <Head kind={f.kind} r={f.r} c={f.c} />
                </g>
              </g>
            </g>
          ))}
          {/* paper in front, the ribbon and the tag */}
          <path d="M96 232 L200 432 L304 232 Q252 268 200 262 Q148 268 96 232Z" fill="url(#fl-kraft2)" />
          <path d="M200 262 L200 432" stroke="#c99a62" strokeWidth="1.2" opacity=".5" />
          <g transform="translate(200 352)">
            <path d="M0 0 C-30 -26 -54 -6 -40 10 C-30 20 -10 8 0 0Z" fill="#e8325a" />
            <path d="M0 0 C30 -26 54 -6 40 10 C30 20 10 8 0 0Z" fill="#e8325a" />
            <path d="M-4 2 L-22 56 L-10 50 L-2 62Z" fill="#c21d45" />
            <path d="M4 2 L22 56 L10 50 L2 62Z" fill="#c21d45" />
            <circle r="8" fill="#ff5c7a" />
          </g>
          <g className="fl-tag" transform="translate(262 372) rotate(-10)">
            <path d="M-6 -2 L-22 -30" stroke="#8a5a3a" strokeWidth="1.2" />
            <rect x="-12" y="-6" width="120" height="36" rx="6" fill="#fffaf2" stroke="#e5d6c2" />
            <text x="48" y="17" textAnchor="middle" className="fl-tag-txt">
              {bouquet.tag}
            </text>
          </g>
          {water > 0 &&
            Array.from({ length: 14 }, (_, i) => <circle key={i} className="fl-drop" cx={90 + ((i * 61) % 220)} cy="0" r="3" fill="#6cc4ff" style={{ "--d": `${(i % 7) * 0.12}s` } as React.CSSProperties} />)}
        </svg>
        <p className="fl-foot hand">a bouquet from {us.from}. it never wilts, and neither will this.</p>
      </div>

      {card !== null && (
        <div className="fl-card-wrap" onClick={(e) => e.target === e.currentTarget && setCard(null)}>
          <div className="fl-card" role="dialog" aria-label={`Card ${card + 1}`} key={card}>
            <small>
              card {card + 1} of {bouquet.cards.length}
            </small>
            <p className="hand">{bouquet.cards[card]}</p>
            <span className="fl-sig hand">— {us.from}</span>
            <div className="fl-card-btns">
              <button className="btn soft sm" onClick={() => setCard(null)}>
                Close
              </button>
              {read.length < bouquet.cards.length && (
                <button
                  className="btn sm"
                  onClick={() => {
                    const next = F.findIndex((_, k) => !read.includes(k));
                    if (next >= 0) {
                      setCard(next);
                      mark(next);
                      sfx.pop();
                    }
                  }}
                >
                  Next flower <G n="next" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

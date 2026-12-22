"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { bouquet, us } from "../content";
import { gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { burst, rain } from "../lib/burst";
import { useEsc, useLocal } from "./ui";

/* The picture of the bouquet and its nine flowers are rendered apart, so each flower can move and be picked.
   at: left, top, width and height in percent of the picture; near: how far it stands out towards you */
const F: { at: [number, number, number, number]; near: number; z: number }[] = [
  { at: [39.96, 7.73, 23.1, 17.82], near: 0.55, z: 4 },
  { at: [17.66, 15.7, 24.35, 19.04], near: 0.5, z: 2 },
  { at: [61.28, 14.73, 19.71, 14.97], near: 0.5, z: 3 },
  { at: [9.01, 30.27, 20.61, 18.06], near: 0.46, z: 1 },
  { at: [67.62, 28.23, 25.25, 20.5], near: 0.62, z: 5 },
  { at: [33.63, 26.77, 27.65, 22.78], near: 1.12, z: 9 },
  { at: [54.33, 25.63, 19.8, 16.92], near: 0.98, z: 8 },
  { at: [17.48, 39.63, 15.25, 13.75], near: 0.96, z: 7 },
  { at: [53.17, 40.93, 20.16, 13.02], near: 0.76, z: 6 },
];
const src = (k: number) => `/art/bouquet-${k + 1}.webp`;
/** the same flower alone, facing you: for its card */
const alone = (k: number) => `/art/bloom-${k + 1}.webp`;
/** where all the stems meet, in percent of the picture: every flower sways around it */
const KNOT = [50, 78];

/* Flowers: a bouquet that never wilts. Every flower hides a card. */
export default function Flowers(_: AppProps) {
  const [read, setRead] = useLocal<number[]>("dos-bouquet", []);
  const [card, setCard] = useState<number | null>(null);
  const [water, setWater] = useState(0);
  const [hint, setHint] = useState<{ k: number; n: number } | null>(null);
  const bq = useRef<HTMLDivElement>(null);
  const heads = useRef<(HTMLButtonElement | null)[]>([]);
  const flying = useRef<HTMLImageElement>(null);
  const total = bouquet.cards.length;
  const close = () => {
    const k = card;
    setCard(null);
    if (k !== null) heads.current[k]?.focus({ preventScroll: true });
  };
  useEsc(card !== null, close);

  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(null), 1500);
    return () => clearTimeout(t);
  }, [hint]);

  /* the flower is picked: it flies from the bouquet onto its card */
  useLayoutEffect(() => {
    const img = flying.current;
    const head = card === null ? null : heads.current[card];
    if (!img || !head || reduced()) return;
    const a = head.getBoundingClientRect();
    const b = img.getBoundingClientRect();
    if (!a.width || !b.width) return;
    const t = gsap.from(img, {
      x: a.left + a.width / 2 - (b.left + b.width / 2),
      y: a.top + a.height / 2 - (b.top + b.height / 2),
      // the flower itself fills about three quarters of its own picture
      scale: a.width / (b.width * 0.74),
      rotation: 14,
      duration: 0.75,
      ease: "back.out(1.25)",
      clearProps: "transform",
    });
    return () => {
      t.kill();
    };
  }, [card]);

  const pick = (k: number) => {
    sfx.pop();
    setCard(k);
    if (!read.includes(k)) {
      const next = [...read, k];
      setRead(next);
      if (next.length === total) window.setTimeout(() => (rain(60), sfx.success()), 700);
    }
    const r = heads.current[k]?.getBoundingClientRect();
    if (r) burst(r.left + r.width / 2, r.top + r.height / 2, { n: 12, chars: ["❀", "♥"], colors: ["#ff8fb0", "#ffd166", "#e8325a"], size: [10, 18], speed: [120, 300] });
  };

  /* the flowers lean after the pointer, the near ones more than the far ones */
  const lean = (e: React.PointerEvent) => {
    const el = bq.current;
    if (!el || reduced()) return;
    const r = el.getBoundingClientRect();
    const at = (v: number) => Math.max(-1, Math.min(1, v * 2 - 1)).toFixed(3);
    el.style.setProperty("--px", at((e.clientX - r.left) / r.width));
    el.style.setProperty("--py", at((e.clientY - r.top) / r.height));
  };
  const rest = () => {
    bq.current?.style.setProperty("--px", "0");
    bq.current?.style.setProperty("--py", "0");
  };

  return (
    <div className="app fl-app">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Flowers</h1>
          <p className="app-sub">{read.length < total ? `${read.length} of ${total} cards found. Tap a flower.` : "Every card found ♥ They never wilt."}</p>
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
        <div className="fl-vase" onPointerMove={lean} onPointerLeave={rest} onPointerUp={(e) => e.pointerType !== "mouse" && rest()}>
          <div ref={bq} className="fl-bq" role="group" aria-label={`A bouquet of ${F.length} flowers`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="fl-base" src="/art/bouquet.webp" alt="" draggable={false} />
            {F.map((f, k) => {
              const [x, y, w, h] = f.at;
              const got = read.includes(k);
              return (
                <button
                  key={k}
                  ref={(el) => {
                    heads.current[k] = el;
                  }}
                  className={`fl-f ${card === k ? "picked" : ""} ${water ? (water % 2 ? "wet a" : "wet b") : ""} ${hint?.k === k ? "hint" : ""}`}
                  style={
                    {
                      left: `${x}%`,
                      top: `${y}%`,
                      width: `${w}%`,
                      height: `${h}%`,
                      "--k": k,
                      "--near": (f.near - 0.4).toFixed(2),
                      zIndex: f.z,
                      transformOrigin: `${(((KNOT[0] - x) / w) * 100).toFixed(0)}% ${(((KNOT[1] - y) / h) * 100).toFixed(0)}%`,
                    } as React.CSSProperties
                  }
                  aria-label={`${bouquet.flowers[k][0]}${got ? ", card found" : ""}`}
                  onClick={() => pick(k)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src(k)} alt="" draggable={false} />
                  {water > 0 && <i className="fl-dew" />}
                  {!got && <i className="fl-glint" />}
                </button>
              );
            })}
            <span className="fl-tag hand">
              <svg viewBox="0 0 60 40" aria-hidden>
                <path d="M2 4 C20 2 40 14 56 34" />
              </svg>
              <b>{bouquet.tag}</b>
            </span>
            {water > 0 && (
              <div className="fl-rain" key={water} aria-hidden>
                {Array.from({ length: 22 }, (_, i) => (
                  <i key={i} style={{ left: `${10 + ((i * 37) % 80)}%`, "--d": `${(i % 8) * 0.09}s`, "--y": `${26 + ((i * 17) % 30)}cqh` } as React.CSSProperties} />
                ))}
              </div>
            )}
          </div>
        </div>
        <p className="fl-foot hand">a bouquet from {us.from}. it never wilts, and neither will this.</p>
        <ol className="fl-cards" aria-label="The cards">
          {bouquet.cards.map((t, k) => {
            const got = read.includes(k);
            return (
              <li key={k}>
                <button
                  className={`fl-mini ${got ? "got" : ""}`}
                  aria-label={got ? `Card ${k + 1}: ${t}` : `Card ${k + 1} is still hidden. Show me its flower`}
                  onClick={() => {
                    if (got) return pick(k);
                    sfx.tap();
                    setHint({ k, n: (hint?.n ?? 0) + 1 });
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={alone(k)} alt="" draggable={false} loading="lazy" />
                  {got ? <span className="hand">{t}</span> : <small>still hiding</small>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {card !== null && (
        <div className="fl-card-wrap" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="fl-card" role="dialog" aria-label={`Card ${card + 1}`} key={card}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={flying} className="fl-pick" src={alone(card)} alt="" />
            <small>
              {bouquet.flowers[card][0]}: {bouquet.flowers[card][1]}
            </small>
            <p className="hand">{bouquet.cards[card]}</p>
            <span className="fl-sig hand">— {us.from}</span>
            <div className="fl-card-btns">
              <button className="btn soft sm" onClick={close}>
                Put it back
              </button>
              {read.length < total && (
                <button
                  className="btn sm"
                  onClick={() => {
                    const next = F.findIndex((_, k) => !read.includes(k));
                    if (next >= 0) pick(next);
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

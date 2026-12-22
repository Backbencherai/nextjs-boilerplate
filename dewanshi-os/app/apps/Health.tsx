"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { APPS } from "../os/registry";
import { useOS } from "../os/store";
import { audible, useMusic } from "../os/music";
import { G } from "../os/icons";
import { us } from "../content";
import { sfx } from "../lib/sfx";
import { burst } from "../lib/burst";
import { buzz } from "../lib/haptic";
import { reduced } from "../lib/gsap";
import { useEsc, useLocal } from "./ui";

const today = () => new Date().toDateString();

/* one heartbeat, four times: flat, P, QRS, T */
const ECG = (() => {
  let d = "M0 40";
  for (let k = 0; k < 4; k++) {
    const x = k * 150;
    d += ` L${x + 30} 40 Q${x + 38} 32 ${x + 46} 40 L${x + 58} 40 L${x + 63} 46 L${x + 70} 6 L${x + 77} 58 L${x + 83} 40 L${x + 98} 40 Q${x + 110} 26 ${x + 122} 40 L${x + 150} 40`;
  }
  return d;
})();

const MOODS = [
  { e: "🥰", name: "In love", reply: "Same. Exactly the same." },
  { e: "😊", name: "Happy", reply: "Your smile is my favourite thing. Keep it." },
  { e: "😴", name: "Sleepy", reply: "Go sleep, cutie. I’ll be in your dreams." },
  { e: "🥺", name: "Missing you", reply: "I miss you more. Open Messages and tell me." },
  { e: "😤", name: "Grumpy", reply: "Uh oh. There’s a coupon in Wallet for exactly this." },
];

/* Health: her heart, measured by me */
export default function Health({ visible }: AppProps) {
  const os = useOS();
  const m = useMusic();
  const song = audible(m);
  const [boost, setBoost] = useState(0);
  const [taps, setTaps] = useState(0);
  const [water, setWater] = useLocal<{ d: string; n: number }>("dos-water", { d: today(), n: 0 });
  const [mood, setMood] = useLocal<{ d: string; i: number } | null>("dos-mood", null);
  const [breathe, setBreathe] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const glasses = water.d === today() ? water.n : 0;
  const moodNow = mood && mood.d === today() ? mood.i : -1;

  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => setDrawn(true), 120);
    return () => clearTimeout(t);
  }, [visible]);

  useEffect(() => {
    if (!boost) return;
    const t = window.setTimeout(() => setBoost(0), 4000);
    return () => clearTimeout(t);
  }, [boost, taps]);

  const bpm = (song ? 112 : 74) + boost;
  const beat = 60 / bpm;
  const state = boost ? "you tapped it. it raced." : song ? "Jiya Dhadak Dhadak is playing" : "resting · thinking of you";

  const feel = (el: HTMLElement) => {
    setTaps((t) => t + 1);
    setBoost(36);
    sfx.tap();
    buzz([40, 140, 40]);
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { n: 10, size: [10, 18], speed: [120, 280] });
  };

  // Trash lives on the computer only, so a phone can still close the ring
  const ids = (Object.keys(APPS) as (keyof typeof APPS)[]).filter((id) => os.mode !== "phone" || id !== "trash");
  const explored = os.s.opened.filter((id) => ids.includes(id)).length;
  const total = ids.length;
  const rings = [
    { k: "love", name: "Love", val: "22,000 / 22,000", sub: "I love yous", p: 1.35, c: "#ff2d55" },
    { k: "found", name: "Explored", val: `${explored} / ${total}`, sub: "apps opened", p: explored / total, c: "#a6ff00" },
    { k: "water", name: "Water", val: `${glasses} / 8`, sub: "glasses today", p: glasses / 8, c: "#2fd4ff" },
  ];

  return (
    <div className="app hl-app">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Health</h1>
          <p className="app-sub">{new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
      </header>
      <div className="app-body hl-body">
        <section className="hl-card hl-heart" style={{ "--beat": `${beat}s`, "--run": `${beat * 4}s` } as React.CSSProperties}>
          <div className="hl-heart-top">
            <span className="hl-tag">
              <G n="heartFill" /> Heart rate
            </span>
            <span className="hl-live">live</span>
          </div>
          <div className="hl-bpm">
            <button className="hl-beat" onClick={(e) => feel(e.currentTarget)} aria-label="Tap to feel my heart">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 21s-8.5-5.2-8.5-11.4C3.5 6.3 6 4 8.8 4c1.4 0 2.6.6 3.2 1.6C12.6 4.6 13.8 4 15.2 4 18 4 20.5 6.3 20.5 9.6 20.5 15.8 12 21 12 21z" />
              </svg>
            </button>
            <div>
              <b aria-live="polite">{bpm}</b>
              <small>BPM</small>
            </div>
          </div>
          <p className="hl-state">{state}</p>
          <div className="hl-ecg" aria-hidden="true">
            <svg viewBox="0 0 1200 64" preserveAspectRatio="none">
              <path d={ECG} />
              <path d={ECG} transform="translate(600 0)" />
            </svg>
          </div>
          <p className="hl-hint">tap the heart to feel it go dhadak dhadak</p>
        </section>

        <section className="hl-card hl-rings-card">
          <div className="hl-rings" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              {rings.map((r, k) => {
                const rad = 50 - k * 14;
                const C = 2 * Math.PI * rad;
                const laps = Math.min(r.p, 1.999);
                return (
                  <g key={r.k} className="hl-ring">
                    <circle cx="60" cy="60" r={rad} stroke={r.c} strokeOpacity=".2" />
                    <circle cx="60" cy="60" r={rad} stroke={r.c} strokeDasharray={`${C} ${C}`} strokeDashoffset={drawn ? C * (1 - Math.min(1, laps)) : C} className="hl-arc" style={{ "--d": `${k * 0.15}s` } as React.CSSProperties} />
                    {laps > 1 && <circle cx="60" cy="60" r={rad} stroke={r.c} strokeDasharray={`${C} ${C}`} strokeDashoffset={drawn ? C * (2 - laps) : C} className="hl-arc lap" style={{ "--d": `${0.9 + k * 0.15}s` } as React.CSSProperties} />}
                  </g>
                );
              })}
            </svg>
          </div>
          <ul className="hl-legend">
            {rings.map((r) => (
              <li key={r.k} style={{ "--c": r.c } as React.CSSProperties}>
                <span>{r.name}</span>
                <b>{r.val}</b>
                <small>{r.k === "love" ? "ring closed 135%. it always is." : r.sub}</small>
              </li>
            ))}
          </ul>
        </section>

        <div className="hl-grid">
          <section className="hl-card hl-water">
            <span className="hl-tag t-water">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3.5s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" />
              </svg>
              Water
            </span>
            <div className="hl-glasses" aria-label={`${glasses} of 8 glasses`}>
              {Array.from({ length: 8 }, (_, k) => (
                <i key={k} className={k < glasses ? "on" : ""} />
              ))}
            </div>
            <p>{glasses >= 8 ? "All 8! I’m proud of you ♥" : glasses ? `${8 - glasses} more to go. I’m reminding you because I care.` : "Drink some water, cutie. For me."}</p>
            <div className="hl-row">
              <button
                className="btn tint sm"
                onClick={() => {
                  setWater({ d: today(), n: Math.min(12, glasses + 1) });
                  sfx.pop();
                  buzz(10);
                }}
              >
                <G n="plus" /> Glass
              </button>
              {glasses > 0 && (
                <button className="link hl-undo" onClick={() => setWater({ d: today(), n: glasses - 1 })}>
                  Undo
                </button>
              )}
            </div>
          </section>

          <section className="hl-card hl-mood">
            <span className="hl-tag t-mood">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M8.5 14c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <circle cx="9.3" cy="10" r="1.2" />
                <circle cx="14.7" cy="10" r="1.2" />
              </svg>
              Mood
            </span>
            <div className="hl-moods" role="radiogroup" aria-label="How are you feeling today?">
              {MOODS.map((x, k) => (
                <button key={x.name} role="radio" aria-checked={moodNow === k} aria-label={x.name} className={moodNow === k ? "on" : ""} onClick={() => (setMood({ d: today(), i: k }), sfx.tap())}>
                  {x.e}
                </button>
              ))}
            </div>
            <p key={moodNow}>{moodNow >= 0 ? MOODS[moodNow].reply : "How are you feeling today?"}</p>
          </section>

          <section className="hl-card hl-breathe-card">
            <span className="hl-tag t-mind">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4c2 2.4 2 5.6 0 8-2-2.4-2-5.6 0-8zM4.5 9.5c3 .2 5.4 2.3 6.6 5.3-3 .4-6-1.6-6.6-5.3zM19.5 9.5c-3 .2-5.4 2.3-6.6 5.3 3 .4 6-1.6 6.6-5.3zM6 17.5c3.8 2 8.2 2 12 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Mindful
            </span>
            <p>One minute. Breathe with me.</p>
            <button className="btn sm hl-go" onClick={() => setBreathe(true)}>
              Start
            </button>
          </section>

          <section className="hl-card hl-sleep">
            <span className="hl-tag t-sleep">
              <G n="moon" /> Sleep
            </span>
            <b className="hl-big">
              8<small>h</small> 12<small>m</small>
            </b>
            <p>dreamt about {us.from} (probably)</p>
            <div className="hl-bars" aria-hidden="true">
              {[5, 7, 6, 8, 7, 9, 8].map((v, k) => (
                <i key={k} style={{ "--h": v / 9 } as React.CSSProperties} />
              ))}
            </div>
          </section>
        </div>

        <p className="hl-foot">The numbers are pretend. The love is not. Everything here stays on this device.</p>
      </div>
      {breathe && <Breathe onClose={() => setBreathe(false)} />}
    </div>
  );
}

const PHASES = [
  { t: "Breathe in", s: 4 },
  { t: "Hold", s: 4 },
  { t: "Breathe out", s: 6 },
];

function Breathe({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState(60);
  const done = left <= 0;
  const t0 = useRef(Date.now());
  useEsc(true, onClose);

  useEffect(() => {
    if (done) return;
    const p = PHASES[step % 3];
    buzz(step % 3 === 1 ? 8 : 20);
    const t = window.setTimeout(() => setStep((s) => s + 1), p.s * 1000);
    return () => clearTimeout(t);
  }, [step, done]);

  useEffect(() => {
    const t = window.setInterval(() => setLeft(60 - Math.floor((Date.now() - t0.current) / 1000)), 250);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (done) sfx.chime();
  }, [done]);

  const p = PHASES[step % 3];
  const big = step % 3 !== 2;
  const calm = reduced();
  const lines = useMemo(() => ["you’re doing great", "I’m right here", "slow and soft", "in for me, out for you"], []);

  return (
    <div className="hl-breathe" role="dialog" aria-label="Breathe with me" data-tone="light">
      <div className="hl-orb-wrap">
        {!done ? (
          <>
            <i className={`hl-orb ${big ? "big" : ""} ${calm ? "calm" : ""}`} style={{ "--s": `${p.s}s` } as React.CSSProperties} />
            <div className="hl-orb-txt" aria-live="polite">
              <b key={step}>{p.t}</b>
              <small>{lines[Math.floor(step / 3) % lines.length]}</small>
            </div>
          </>
        ) : (
          <div className="hl-orb-txt done">
            <b>That’s one minute</b>
            <small>Your heart says thank you. So do I.</small>
          </div>
        )}
      </div>
      <p className="hl-left">{done ? "" : `${Math.max(0, left)}s`}</p>
      <button className="btn block" onClick={onClose} autoFocus>
        {done ? "Done" : "Stop"}
      </button>
    </div>
  );
}

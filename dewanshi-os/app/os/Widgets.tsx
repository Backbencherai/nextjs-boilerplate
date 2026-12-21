"use client";

import { useEffect, useState } from "react";
import { useOS } from "./store";
import { G } from "./icons";
import { useMusic, audible, toggle } from "./music";
import { BOTH, captions, thumb, music as M, us } from "../content";
import { LANGUAGES } from "../data/languages";
import { load, save } from "../lib/store";
import { reduced, seeded } from "../lib/gsap";
import { sfx } from "../lib/sfx";

type WP = { className?: string; i?: number };
const v = (i?: number) => ({ "--i": i ?? 0 }) as React.CSSProperties;

/* twelve photos for the Memories widget, in the same shuffled order every time */
const PICKS = (() => {
  const r = seeded(117);
  const a = [...BOTH];
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(r() * (k + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a.slice(0, 12);
})();

export function PhotoWidget({ className = "", i }: WP) {
  const os = useOS();
  const [s, setS] = useState({ k: 0, prev: -1 });
  useEffect(() => {
    if (reduced()) return;
    const t = window.setInterval(() => !document.hidden && setS((o) => ({ prev: o.k, k: (o.k + 1) % PICKS.length })), 6000);
    return () => clearInterval(t);
  }, []);
  const id = PICKS[s.k];
  const shown = s.prev >= 0 ? [PICKS[s.prev], id] : [id];
  return (
    <button
      className={`wg wg-photo ${className}`}
      style={v(i)}
      aria-label={`Memories: ${captions[id]}. Open Photos`}
      onClick={(e) => {
        sfx.tap();
        os.open("photos", { tab: "foryou" }, e.currentTarget);
      }}
    >
      {shown.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p} className={`wg-ph ${p === id ? "cur" : "prev"}`} src={thumb(p)} alt="" />
      ))}
      <span className="wg-cap">
        <small>Memories</small>
        <b>{captions[id]}</b>
      </span>
    </button>
  );
}

export function MusicWidget({ className = "", i, wide = false }: WP & { wide?: boolean }) {
  const os = useOS();
  const m = useMusic();
  const on = audible(m);
  return (
    <div className={`wg wg-music ${wide ? "wide" : ""} ${on ? "on" : ""} ${className}`} style={v(i)}>
      <button
        className="wg-hit"
        aria-label="Open Music"
        onClick={(e) => {
          sfx.tap();
          os.open("music", undefined, e.currentTarget.parentElement);
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wg-art" src={thumb(M.art)} alt="" />
      <span className="wg-mtxt">
        <small>
          <span className="eq" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          {on ? "Now playing" : "Our song"}
        </small>
        <b>{M.title}</b>
        <span>{M.sub}</span>
      </span>
      <button className="wg-play" aria-label={on ? "Pause our song" : "Play our song"} onClick={() => toggle()}>
        <G n={on ? "pause" : "play"} />
      </button>
    </div>
  );
}

export function CounterWidget({ className = "", i }: WP) {
  const os = useOS();
  const [k, setK] = useState(0);
  const [extra, setExtra] = useState(0);
  useEffect(() => {
    setExtra(load<number>("dos-count-extra", 0));
    const a = window.setInterval(() => !document.hidden && setK((x) => (x + 1) % LANGUAGES.length), 2600);
    const b = window.setInterval(() => {
      if (document.hidden) return;
      setExtra((x) => {
        const n = x + 1;
        save("dos-count-extra", n);
        return n;
      });
    }, 4000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);
  const l = LANGUAGES[k];
  return (
    <button
      className={`wg wg-count ${className}`}
      style={v(i)}
      aria-label={`I love you in ${l.lang}: ${l.text}. Open Translate`}
      onClick={(e) => {
        sfx.tap();
        os.open("translate", { lang: l.lang }, e.currentTarget);
      }}
    >
      <span className="wg-c-n">
        <small>I love you</small>
        <b>{(us.total + extra).toLocaleString("en-US")}</b>
        <span>times and counting</span>
      </span>
      <span className="wg-c-say" key={k}>
        <b>{l.text}</b>
        <em>{l.lang}</em>
      </span>
    </button>
  );
}

export function WeatherWidget({ className = "", i }: WP) {
  const os = useOS();
  return (
    <button
      className={`wg wg-weather ${className}`}
      style={v(i)}
      aria-label="Weather: 100% chance of hugs. Open Weather"
      onClick={(e) => {
        sfx.tap();
        os.open("weather", undefined, e.currentTarget);
      }}
    >
      <span className="wg-w-loc">
        Wherever you are <G n="pin" />
      </span>
      <span className="wg-w-big">100%</span>
      <svg className="wg-w-ic" viewBox="0 0 40 40" aria-hidden>
        <circle cx="16" cy="16" r="8" fill="#ffd14d" />
        <path d="M20 33.5S9.5 27.3 9.5 20.6a5.3 5.3 0 0 1 10.5-1.2 5.3 5.3 0 0 1 10.5 1.2c0 6.7-10.5 12.9-10.5 12.9z" fill="#ff6b8b" stroke="#fff" strokeWidth="1.6" />
      </svg>
      <span className="wg-w-say">
        <b>Hugs all day</b>
        <small>H: forever · L: never</small>
      </span>
    </button>
  );
}

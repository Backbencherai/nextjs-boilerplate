"use client";

import { useEffect, useState } from "react";
import { useOS } from "./store";
import { G } from "./icons";
import { useMusic, audible, toggle } from "./music";
import { captions, facePos, thumb, music as M, us } from "../content";
import { LANGUAGES } from "../data/languages";
import { load, save } from "../lib/store";
import { reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";

type WP = { className?: string; i?: number };
const v = (i?: number) => ({ "--i": i ?? 0 }) as React.CSSProperties;

/* the photos that take turns in the Memories widget, with a few words for under each */
const PICKS: [string, string][] = [
  ["014", "home ♡"], ["038", "our night out"], ["042", "prettiest pair"], ["053", "festival kisses"], ["049", "just us"], ["040", "garba: we ate"],
  ["059", "peace, love, us"], ["039", "same smile"], ["054", "hold me like that"], ["044", "late drives"], ["064", "us, as always"], ["015", "my favourite place"],
];

export function PhotoWidget({ className = "", i }: WP) {
  const os = useOS();
  const [s, setS] = useState({ k: 0, prev: -1 });
  useEffect(() => {
    if (reduced()) return;
    const t = window.setInterval(() => !document.hidden && setS((o) => ({ prev: o.k, k: (o.k + 1) % PICKS.length })), 6000);
    return () => clearInterval(t);
  }, []);
  const [id, note] = PICKS[s.k];
  const shown = s.prev >= 0 ? [PICKS[s.prev][0], id] : [id];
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
      <span className="wg-frame">
        {shown.map((p) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p} className={`wg-ph ${p === id ? "cur" : "prev"}`} src={thumb(p)} alt="" style={{ objectPosition: facePos(p, 1.18) }} />
        ))}
      </span>
      {/* the note is written under the photo, like on a polaroid, never across their faces */}
      <span className="wg-cap hand" key={id}>
        {note}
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
      <img className="wg-art" src={thumb(M.art)} alt="" style={{ objectPosition: facePos(M.art) }} />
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

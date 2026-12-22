"use client";

import { useMemo } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { us } from "../content";
import { useNow } from "../os/time";

type Sky = "sun" | "part" | "drizzle" | "moon" | "stars" | "rainbow";

function Icon({ k, size = 28 }: { k: Sky; size?: number }) {
  return (
    <svg className="wx-ic" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      {k === "sun" && (
        <g>
          <circle cx="16" cy="16" r="6.5" fill="#ffd14d" />
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x="15" y="2.5" width="2" height="4.5" rx="1" fill="#ffd14d" transform={`rotate(${i * 45} 16 16)`} />
          ))}
        </g>
      )}
      {k === "part" && (
        <g>
          <circle cx="12" cy="12" r="6" fill="#ffd14d" />
          <path d="M10 26h13a5 5 0 0 0 .6-10 7 7 0 0 0-13.2 1.8A4.2 4.2 0 0 0 10 26z" fill="#fff" />
        </g>
      )}
      {k === "drizzle" && (
        <g>
          <path d="M8 18h15a5 5 0 0 0 .6-10 7 7 0 0 0-13.2 1.8A4.2 4.2 0 0 0 8 18z" fill="#fff" />
          {[9, 16, 23].map((x, i) => (
            <path key={x} d={`M${x} ${22 + (i % 2) * 2}c-.7-1-2.2-.5-2 .6.1.8 2 1.9 2 1.9s1.9-1.1 2-1.9c.2-1.1-1.3-1.6-2-.6z`} fill="#ff8fab" />
          ))}
        </g>
      )}
      {k === "moon" && <path d="M20.5 25.5A10 10 0 0 1 13 7a10 10 0 1 0 12 12.4 10 10 0 0 1-4.5 6.1z" fill="#f4f1ff" />}
      {k === "stars" && (
        <g fill="#fff">
          <path d="M19 6.5A8.5 8.5 0 1 0 25.5 20 7 7 0 0 1 19 6.5z" fill="#f4f1ff" />
          <path d="M8 6l.8 2 2 .8-2 .8L8 11.6l-.8-2-2-.8 2-.8z" />
          <path d="M26 4l.6 1.4 1.4.6-1.4.6L26 8l-.6-1.4L24 6l1.4-.6z" />
        </g>
      )}
      {k === "rainbow" && (
        <g fill="none" strokeWidth="2.6" strokeLinecap="round">
          <path d="M4 24a12 12 0 0 1 24 0" stroke="#ff6b8b" />
          <path d="M7.5 24a8.5 8.5 0 0 1 17 0" stroke="#ffd14d" />
          <path d="M11 24a5 5 0 0 1 10 0" stroke="#7ad3ff" />
        </g>
      )}
    </svg>
  );
}

const DAYS = [
  { note: "Heart drizzle", k: "drizzle", lo: 19, hi: 25 },
  { note: "Sunny with a chance of me", k: "sun", lo: 20, hi: 27 },
  { note: "Cuddle weather", k: "part", lo: 17, hi: 23 },
  { note: "Clear skies, clear heart", k: "sun", lo: 21, hi: 28 },
  { note: "Butterfly breeze", k: "part", lo: 19, hi: 25 },
  { note: "Date night likely", k: "stars", lo: 18, hi: 24 },
  { note: "Warm all day", k: "sun", lo: 22, hi: 29 },
  { note: "Rainbows after the rain", k: "rainbow", lo: 18, hi: 24 },
  { note: "Golden hour, all day", k: "sun", lo: 21, hi: 27 },
  { note: "Forever: sunny", k: "sun", lo: 22, hi: 30 },
] as const;

const NOTES: Record<number, string> = { 7: "good morning text", 9: "thinking of you", 13: "lunch call", 17: "golden hour", 21: "goodnight call", 23: "dreams of us", 2: "dreams of us" };

const TILES = [
  { t: "UV index", ic: "sun", v: "Very high", s: "Your smile. Wear sunscreen around it." },
  { t: "Wind", ic: "wind", v: "12 km/h", s: "Butterflies, mostly in my stomach." },
  { t: "Humidity", ic: "drop", v: "40%", s: "Happy tears when you laugh at my jokes." },
  { t: "Visibility", ic: "eye", v: "Only you", s: "Everyone else is a little blurry." },
  { t: "Feels like", ic: "temp", v: "Home", s: "Whenever you are next to me." },
  { t: "Air quality", ic: "leaf", v: "100", s: "Perfect. You’re breathing, that’s all I need." },
] as const;

function TileIcon({ k }: { k: (typeof TILES)[number]["ic"] }) {
  const p: Record<string, React.ReactNode> = {
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
    wind: <path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8" />,
    drop: <path d="M12 3.5s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" />,
    eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
    temp: <><path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0z" /></>,
    leaf: <path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19l7-7" />,
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {p[k]}
    </svg>
  );
}

/* Weather: 100% chance of hugs, everywhere she goes */
export default function Weather(_: AppProps) {
  const now = useNow(60_000) ?? new Date();
  const h = now.getHours();
  const sky = h < 6 || h >= 20 ? "night" : h < 8 ? "dawn" : h < 17 ? "day" : "dusk";

  const hours = useMemo(
    () =>
      Array.from({ length: 24 }, (_, k) => {
        const hr = (h + k) % 24;
        const night = hr < 6 || hr >= 20;
        const k2: Sky = night ? (hr % 3 === 0 ? "stars" : "moon") : hr === 16 || hr === 11 ? "drizzle" : hr % 4 === 0 ? "part" : "sun";
        const temp = Math.round(22 + 4 * Math.sin(((hr - 9) / 24) * Math.PI * 2));
        return { hr, k: k2, temp, note: NOTES[hr] };
      }),
    [h]
  );
  const min = Math.min(...DAYS.map((d) => d.lo));
  const max = Math.max(...DAYS.map((d) => d.hi));
  const label = (hr: number) => (hr === 0 ? "12 AM" : hr < 12 ? `${hr} AM` : hr === 12 ? "12 PM" : `${hr - 12} PM`);
  const day = (k: number) => (k === 0 ? "Today" : new Date(now.getTime() + k * 86400000).toLocaleDateString([], { weekday: "short" }));

  return (
    <div className={`app wx-app sky-${sky}`}>
      <div className="wx-sky" aria-hidden="true">
        {sky === "night" && <i className="wx-stars" />}
        <i className="wx-orb" />
        <i className="wx-cloud c1" />
        <i className="wx-cloud c2" />
        <i className="wx-cloud c3" />
      </div>
      <div className="app-body wx-body">
        <header className="wx-hero">
          <div className="wx-rain" aria-hidden="true">
            {Array.from({ length: 12 }, (_, k) => (
              <i key={k} style={{ "--x": `${(k % 2 ? 80 : 3) + ((k * 7) % 16)}%`, "--d": `${-(k % 7) * 0.8}s`, "--t": `${4.4 + (k % 5) * 0.6}s`, "--s": `${0.8 + (k % 3) * 0.3}` } as React.CSSProperties}>
                ♥
              </i>
            ))}
          </div>
          <p className="wx-loc">
            <G n="pin" /> Wherever you are
          </p>
          <p className="wx-big">
            100<span>%</span>
          </p>
          <p className="wx-cond">chance of hugs</p>
          <p className="wx-hl">H: forever · L: never</p>
        </header>

        <section className="wx-card wx-now">
          <p className="wx-card-say">
            Heart drizzle around 4 PM, then clear skies with {us.from} all evening. Hugs expected to continue indefinitely.
          </p>
          <div className="wx-hours" role="list">
            {hours.map((x, k) => (
              <div className="wx-hour" role="listitem" key={x.hr}>
                <small>{k === 0 ? "Now" : label(x.hr)}</small>
                <Icon k={x.k} />
                <b>{x.temp}°</b>
                {x.note && <em>{x.note}</em>}
              </div>
            ))}
          </div>
        </section>

        <section className="wx-card wx-ten">
          <p className="wx-card-t">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="4" y="5" width="16" height="15" rx="2.5" />
              <path d="M4 10h16M9 3v4M15 3v4" />
            </svg>
            10-day forecast
          </p>
          <ul className="wx-days">
            {DAYS.map((d, k) => (
              <li key={k}>
                <span className="wx-day">{day(k)}</span>
                <Icon k={d.k} size={26} />
                <span className="wx-lo">{d.lo}°</span>
                <span className="wx-bar" style={{ "--a": (d.lo - min) / (max - min), "--b": (d.hi - min) / (max - min) } as React.CSSProperties}>
                  <i />
                  {k === 0 && <b style={{ "--n": (Math.min(d.hi, Math.max(d.lo, hours[0].temp)) - min) / (max - min) } as React.CSSProperties} />}
                </span>
                <span className="wx-hi">{d.hi}°</span>
                <small className="wx-note">{d.note}</small>
              </li>
            ))}
          </ul>
        </section>

        <div className="wx-tiles">
          {TILES.map((t) => (
            <section className="wx-card wx-tile" key={t.t}>
              <p className="wx-card-t">
                <TileIcon k={t.ic} />
                {t.t}
              </p>
              <b>{t.v}</b>
              <small>{t.s}</small>
            </section>
          ))}
        </div>
        <p className="wx-foot">Forecast by {us.from}. Accuracy: 100%.</p>
      </div>
    </div>
  );
}

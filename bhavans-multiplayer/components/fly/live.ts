"use client";
/*
 * Real-time data that shapes the sky: the actual weather at the couple's city (Open-Meteo, free, no key),
 * live news headlines (our /api/news), and today's festivals. Everything degrades gracefully offline.
 */
import type { Loc } from "@/lib/couple/types";
import { festivalsNow, upcomingFestivals, type Festival } from "@/lib/game/festivals";

export interface Weather {
  temp: number;
  wind: number; // km/h
  windDir: number; // degrees the wind comes FROM (0 = north)
  gust: number;
  cloud: number; // 0..1
  code: number; // WMO weather code
  rain: number; // mm/h
  live: boolean;
  at: number;
}
export type WxKind = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "storm" | "snow";

export const wxKind = (code: number): WxKind =>
  code >= 95 ? "storm" : code >= 71 && code <= 77 ? "snow" : code >= 85 && code <= 86 ? "snow" : code >= 61 || (code >= 80 && code <= 82) ? "rain" : code >= 51 ? "drizzle" : code === 45 || code === 48 ? "fog" : code === 3 ? "cloudy" : code >= 1 ? "partly" : "clear";
export const WX_META: Record<WxKind, { icon: string; name: string }> = {
  clear: { icon: "☀️", name: "Clear" },
  partly: { icon: "🌤️", name: "Partly cloudy" },
  cloudy: { icon: "☁️", name: "Overcast" },
  fog: { icon: "🌫️", name: "Fog" },
  drizzle: { icon: "🌦️", name: "Drizzle" },
  rain: { icon: "🌧️", name: "Rain" },
  storm: { icon: "⛈️", name: "Thunderstorm" },
  snow: { icon: "🌨️", name: "Snow" },
};
export const compass = (deg: number) => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round((((deg % 360) + 360) % 360) / 45) % 8];

/** A gentle, plausible default if the weather service can't be reached. */
export const CALM: Weather = { temp: 24, wind: 11, windDir: 250, gust: 18, cloud: 0.25, code: 1, rain: 0, live: false, at: 0 };

export async function fetchWeather(loc: Loc): Promise<Weather> {
  const key = `sky2:wx:${loc.lat.toFixed(1)},${loc.lon.toFixed(1)}`;
  try {
    const c = JSON.parse(sessionStorage.getItem(key) || "null") as Weather | null;
    if (c && Date.now() - c.at < 10 * 60_000) return c;
  } catch {}
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat.toFixed(2)}&longitude=${loc.lon.toFixed(2)}&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,weather_code,precipitation&timezone=auto`;
    const r = await fetch(u, { signal: AbortSignal.timeout(7000) });
    const j = (await r.json()) as { current?: Record<string, number> };
    const c = j.current;
    if (!c) throw new Error("no data");
    const w: Weather = {
      temp: c.temperature_2m ?? CALM.temp,
      wind: c.wind_speed_10m ?? CALM.wind,
      windDir: c.wind_direction_10m ?? CALM.windDir,
      gust: c.wind_gusts_10m ?? c.wind_speed_10m ?? CALM.gust,
      cloud: Math.min(1, Math.max(0, (c.cloud_cover ?? 25) / 100)),
      code: c.weather_code ?? 1,
      rain: c.precipitation ?? 0,
      live: true,
      at: Date.now(),
    };
    try {
      sessionStorage.setItem(key, JSON.stringify(w));
    } catch {}
    return w;
  } catch {
    return { ...CALM, at: Date.now() };
  }
}

export type News = { title: string; link: string; src: string; at: number };
export const NEWS_FALLBACK: News[] = [
  { title: "Live headlines appear here when you're online", link: "", src: "Sky for Two", at: 0 },
  { title: "Fly through the heart rings together to fill your love meter", link: "", src: "Tip", at: 0 },
  { title: "Release a sky lantern together at night and make a wish", link: "", src: "Tip", at: 0 },
];
export async function fetchNews(): Promise<News[]> {
  try {
    const r = await fetch("/api/news/", { signal: AbortSignal.timeout(9000) });
    const j = (await r.json()) as { items?: News[] };
    if (j.items?.length) return j.items;
  } catch {}
  return NEWS_FALLBACK;
}

export interface FestivalInfo {
  now: Festival[];
  next: (Festival & { inDays: number })[];
}
export function festivalInfo(country: string, ms = Date.now()): FestivalInfo {
  const now = festivalsNow(country || "India", ms);
  const next = upcomingFestivals(ms, 75)
    .filter((f) => f.inDays > 0 && (f.countries === "all" || f.countries.includes(country || "India")))
    .slice(0, 3);
  return { now, next };
}

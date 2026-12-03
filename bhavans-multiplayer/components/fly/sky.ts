/*
 * The real sky: where the sun and moon are right now for the couple's city (from the clock and the
 * location), the moon's phase, and what colour the sky, light and haze are for that sun height and weather.
 */
import * as THREE from "three";
import type { Loc, TimeMode } from "@/lib/couple/types";

const RAD = Math.PI / 180;

/** Days since J2000.0 (1 Jan 2000, 12:00 UTC). */
const j2000 = (ms: number) => ms / 86_400_000 - 10957.5;

function altAz(ra: number, dec: number, d: number, lat: number, lon: number) {
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const H = (gmst * 15 + lon) * RAD - ra;
  const la = lat * RAD;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H)); // from north, east positive
  return { alt, az };
}

/** Sun position (about 0.01° accurate, plenty for a sky). Altitude/azimuth in radians. */
export function sunPos(ms: number, lat: number, lon: number) {
  const d = j2000(ms);
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  return altAz(ra, dec, d, lat, lon);
}

/** Moon position (about 1° accurate) and how much of it is lit. */
export function moonPos(ms: number, lat: number, lon: number) {
  const d = j2000(ms);
  const L = (218.316 + 13.176396 * d) * RAD;
  const M = (134.963 + 13.064993 * d) * RAD;
  const F = (93.272 + 13.22935 * d) * RAD;
  const l = L + 6.289 * RAD * Math.sin(M);
  const b = 5.128 * RAD * Math.sin(F);
  const e = 23.4397 * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  // phase from the synodic month (new moon reference: 6 Jan 2000 18:14 UTC)
  const age = ((((ms / 86_400_000 - 10962.76) % 29.530588) + 29.530588) % 29.530588) / 29.530588;
  return { ...altAz(ra, dec, d, lat, lon), age, lit: (1 - Math.cos(age * 2 * Math.PI)) / 2 };
}

/** Altitude/azimuth → a direction in the world (+x east, -z north, +y up). */
export const dirOf = (alt: number, az: number, out = new THREE.Vector3()) => out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));

export const MOON_NAMES = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
export const moonName = (age: number) => MOON_NAMES[Math.round(age * 8) % 8];
export const moonIcon = (age: number) => ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"][Math.round(age * 8) % 8];

/** Fixed skies for when the couple picks a time instead of "live". */
const FIXED: Record<Exclude<TimeMode, "live">, { alt: number; az: number }> = {
  dawn: { alt: 4 * RAD, az: 100 * RAD },
  day: { alt: 52 * RAD, az: 165 * RAD },
  sunset: { alt: 2.5 * RAD, az: 258 * RAD },
  night: { alt: -28 * RAD, az: 300 * RAD },
};

export interface Celestial {
  sun: THREE.Vector3;
  sunAlt: number;
  moon: THREE.Vector3;
  moonAlt: number;
  moonAge: number;
  moonLit: number;
  local: Date;
}
export function celestial(ms: number, loc: Loc, mode: TimeMode): Celestial {
  const s = mode === "live" ? sunPos(ms, loc.lat, loc.lon) : FIXED[mode];
  const m = moonPos(ms, loc.lat, loc.lon);
  // with a picked night sky, hang a bright moon high up so it's never pitch black
  const moon = mode === "live" ? m : mode === "night" ? { alt: 48 * RAD, az: 140 * RAD, age: 0.5, lit: 1 } : { alt: -30 * RAD, az: 0, age: m.age, lit: m.lit };
  return { sun: dirOf(s.alt, s.az), sunAlt: s.alt / RAD, moon: dirOf(moon.alt, moon.az), moonAlt: moon.alt / RAD, moonAge: moon.age, moonLit: moon.lit, local: new Date(ms) };
}

/* ───────── what the sky looks like for a sun height (degrees) ───────── */
type Key = { a: number; zen: string; hor: string; horSun: string; sun: string; sunI: number; hemi: number; amb: string; ground: string };
const KEYS: Key[] = [
  { a: -90, zen: "#01030a", hor: "#060c1d", horSun: "#060c1d", sun: "#000000", sunI: 0, hemi: 0.1, amb: "#1b2a4a", ground: "#06080c" },
  { a: -16, zen: "#020611", hor: "#0b1530", horSun: "#101a38", sun: "#000000", sunI: 0, hemi: 0.12, amb: "#203156", ground: "#07090e" },
  { a: -8, zen: "#071232", hor: "#26305a", horSun: "#4c3a62", sun: "#000000", sunI: 0, hemi: 0.2, amb: "#34437a", ground: "#0b0d14" },
  { a: -3, zen: "#13265a", hor: "#4f4a78", horSun: "#d9744d", sun: "#ff7a3a", sunI: 0.05, hemi: 0.35, amb: "#5a5f9a", ground: "#14141a" },
  { a: 1, zen: "#26457f", hor: "#9a8aa6", horSun: "#ff9a52", sun: "#ff8a45", sunI: 0.8, hemi: 0.55, amb: "#8a8fbf", ground: "#2a241f" },
  { a: 6, zen: "#3466ad", hor: "#d7b9a8", horSun: "#ffc48a", sun: "#ffb46e", sunI: 1.9, hemi: 0.8, amb: "#a9b6d8", ground: "#3d3a2c" },
  { a: 15, zen: "#2f6dc4", hor: "#bcd3ea", horSun: "#f3dcc0", sun: "#ffe2bd", sunI: 2.8, hemi: 1.0, amb: "#bcd0ec", ground: "#4b4a36" },
  { a: 35, zen: "#2565c7", hor: "#acd0ef", horSun: "#d6e6f5", sun: "#fff3e2", sunI: 3.3, hemi: 1.1, amb: "#c4d8f2", ground: "#55553c" },
  { a: 90, zen: "#1d5cc4", hor: "#a5cbee", horSun: "#c8def3", sun: "#ffffff", sunI: 3.5, hemi: 1.15, amb: "#c8dcf4", ground: "#5a5a40" },
];

export interface Palette {
  zenith: THREE.Color;
  horizon: THREE.Color;
  horizonSun: THREE.Color;
  sun: THREE.Color;
  sunI: number;
  hemi: number;
  amb: THREE.Color;
  ground: THREE.Color;
  fog: THREE.Color;
  night: number; // 0 day … 1 full night
  stars: number;
}

const tmp = new THREE.Color();
const lerpHex = (a: string, b: string, t: number, out: THREE.Color) => out.set(a).lerp(tmp.set(b), t);

/**
 * Sky colours for this sun height, greyed and darkened by real cloud cover, rain or fog.
 * `cloud` 0..1, `wet` 0..1 (rain/storm), `murk` 0..1 (fog/haze).
 */
export function palette(sunAlt: number, cloud: number, wet: number, murk: number): Palette {
  let i = 0;
  while (i < KEYS.length - 2 && sunAlt > KEYS[i + 1].a) i++;
  const A = KEYS[i];
  const B = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (sunAlt - A.a) / (B.a - A.a)));
  const p: Palette = {
    zenith: lerpHex(A.zen, B.zen, t, new THREE.Color()),
    horizon: lerpHex(A.hor, B.hor, t, new THREE.Color()),
    horizonSun: lerpHex(A.horSun, B.horSun, t, new THREE.Color()),
    sun: lerpHex(A.sun, B.sun, t, new THREE.Color()),
    sunI: A.sunI + (B.sunI - A.sunI) * t,
    hemi: A.hemi + (B.hemi - A.hemi) * t,
    amb: lerpHex(A.amb, B.amb, t, new THREE.Color()),
    ground: lerpHex(A.ground, B.ground, t, new THREE.Color()),
    fog: new THREE.Color(),
    night: 1 - Math.min(1, Math.max(0, (sunAlt + 8) / 10)),
    stars: 1 - Math.min(1, Math.max(0, (sunAlt + 12) / 9)),
  };
  // overcast: a grey lid, flatter light, the sun dimmed behind it
  const grey = Math.min(1, cloud * 0.75 + wet * 0.5);
  if (grey > 0) {
    const lum = (c: THREE.Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
    for (const c of [p.zenith, p.horizon, p.horizonSun]) {
      const l = lum(c) * (1 - wet * 0.35);
      c.lerp(tmp.setRGB(l * 1.02, l * 1.04, l * 1.08), grey * 0.85);
    }
    p.sunI *= 1 - grey * 0.75;
    p.hemi *= 1 + grey * 0.25;
    p.stars *= 1 - cloud;
  }
  p.fog.copy(p.horizon).lerp(p.horizonSun, 0.25);
  if (murk > 0) p.fog.lerp(tmp.setRGB(0.55, 0.57, 0.6).multiplyScalar(0.2 + (1 - p.night) * 0.8), murk * 0.6);
  return p;
}

/* ───────── where the couple is: guessed from the time zone (no permission prompt needed) ───────── */
const TZ: Record<string, [number, number, string, string]> = {
  "Asia/Kolkata": [28.61, 77.21, "New Delhi", "India"],
  "Asia/Calcutta": [28.61, 77.21, "New Delhi", "India"],
  "Asia/Kathmandu": [27.72, 85.32, "Kathmandu", "Nepal"],
  "Asia/Dubai": [25.2, 55.27, "Dubai", "United Arab Emirates"],
  "Asia/Singapore": [1.35, 103.82, "Singapore", "Singapore"],
  "Asia/Tokyo": [35.68, 139.69, "Tokyo", "Japan"],
  "Asia/Shanghai": [31.23, 121.47, "Shanghai", "China"],
  "Asia/Hong_Kong": [22.32, 114.17, "Hong Kong", "China"],
  "Asia/Dhaka": [23.81, 90.41, "Dhaka", "Bangladesh"],
  "Asia/Karachi": [24.86, 67.0, "Karachi", "Pakistan"],
  "Asia/Colombo": [6.93, 79.86, "Colombo", "Sri Lanka"],
  "Asia/Bangkok": [13.76, 100.5, "Bangkok", "Thailand"],
  "Asia/Jakarta": [-6.2, 106.85, "Jakarta", "Indonesia"],
  "Asia/Riyadh": [24.71, 46.68, "Riyadh", "Saudi Arabia"],
  "Asia/Qatar": [25.29, 51.53, "Doha", "Qatar"],
  "Europe/London": [51.51, -0.13, "London", "United Kingdom"],
  "Europe/Paris": [48.86, 2.35, "Paris", "France"],
  "Europe/Berlin": [52.52, 13.4, "Berlin", "Germany"],
  "Europe/Rome": [41.9, 12.5, "Rome", "Italy"],
  "Europe/Madrid": [40.42, -3.7, "Madrid", "Spain"],
  "America/New_York": [40.71, -74.01, "New York", "United States"],
  "America/Chicago": [41.88, -87.63, "Chicago", "United States"],
  "America/Denver": [39.74, -104.99, "Denver", "United States"],
  "America/Los_Angeles": [34.05, -118.24, "Los Angeles", "United States"],
  "America/Toronto": [43.65, -79.38, "Toronto", "Canada"],
  "America/Sao_Paulo": [-23.55, -46.63, "São Paulo", "Brazil"],
  "America/Mexico_City": [19.43, -99.13, "Mexico City", "Mexico"],
  "Australia/Sydney": [-33.87, 151.21, "Sydney", "Australia"],
  "Australia/Melbourne": [-37.81, 144.96, "Melbourne", "Australia"],
  "Pacific/Auckland": [-36.85, 174.76, "Auckland", "New Zealand"],
  "Africa/Johannesburg": [-26.2, 28.05, "Johannesburg", "South Africa"],
  "Africa/Nairobi": [-1.29, 36.82, "Nairobi", "Kenya"],
  "Africa/Cairo": [30.04, 31.24, "Cairo", "Egypt"],
};
export function guessLoc(): Loc {
  let tz = "Asia/Kolkata";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz;
  } catch {}
  const hit = TZ[tz];
  if (hit) return { lat: hit[0], lon: hit[1], place: hit[2], country: hit[3], tz };
  // unknown zone: longitude from the UTC offset, a mid latitude, named after the zone's city
  const off = -new Date().getTimezoneOffset() / 60;
  const city = tz.split("/").pop()?.replace(/_/g, " ") || "Your city";
  return { lat: 25, lon: Math.max(-179, Math.min(179, off * 15)), place: city, country: "", tz };
}

/** Local clock at the couple's place. */
export function clockAt(ms: number, tz: string) {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(ms);
  } catch {
    return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}
export function localHour(ms: number, tz: string) {
  try {
    const p = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "numeric", hourCycle: "h23", timeZone: tz }).formatToParts(ms);
    return Number(p.find((x) => x.type === "hour")?.value ?? 12) + Number(p.find((x) => x.type === "minute")?.value ?? 0) / 60;
  } catch {
    return new Date(ms).getHours();
  }
}

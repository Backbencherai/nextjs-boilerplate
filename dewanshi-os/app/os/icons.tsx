import type { AppId } from "./store";

/* App icons: an original glyph on a gradient tile (the tile itself is CSS: .ic-<id>). */

const heart = (x: number, y: number, s: number, fill: string) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 6.2S-6.4 2.3-6.4-1.9a3.4 3.4 0 0 1 6.4-1.7 3.4 3.4 0 0 1 6.4 1.7C6.4 2.3 0 6.2 0 6.2z"
    fill={fill}
  />
);

function gear(cx: number, cy: number, r1: number, r2: number, n: number) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a0 = (i / (n * 2)) * Math.PI * 2 - Math.PI / (n * 2);
    const a1 = ((i + 1) / (n * 2)) * Math.PI * 2 - Math.PI / (n * 2);
    const r = i % 2 === 0 ? r1 : r2;
    const k = 0.18;
    pts.push(`${(cx + Math.cos(a0 + k / n) * r).toFixed(2)},${(cy + Math.sin(a0 + k / n) * r).toFixed(2)}`);
    pts.push(`${(cx + Math.cos(a1 - k / n) * r).toFixed(2)},${(cy + Math.sin(a1 - k / n) * r).toFixed(2)}`);
  }
  return "M" + pts.join("L") + "Z";
}
const GEAR = gear(30, 30, 18, 14.2, 9);

const GLYPHS: Partial<Record<AppId, React.ReactNode>> = {
  messages: (
    <>
      <path d="M30 12.5c-10.8 0-19.5 7-19.5 15.8 0 4.9 2.8 9.3 7.2 12.2-.4 2.8-1.8 5.4-4 7.3 4.1.3 7.9-1 10.7-3.3 1.8.4 3.7.6 5.6.6 10.8 0 19.5-7 19.5-15.8S40.8 12.5 30 12.5z" fill="#fff" />
      {heart(30, 28.6, 1.05, "#ec3b62")}
    </>
  ),
  photos: (
    <>
      <rect x="12.5" y="12" width="24" height="29" rx="2.5" fill="#fff" opacity=".62" transform="rotate(-11 24 26)" />
      <g transform="rotate(7 33 31)">
        <rect x="21" y="15.5" width="25" height="31" rx="2.5" fill="#fff" />
        <rect x="24" y="18.5" width="19" height="19" rx="1.5" fill="#ff8f5e" />
        {heart(33.5, 28, 0.85, "#fff")}
      </g>
    </>
  ),
  camera: (
    <>
      <path d="M22.2 19.5l2.5-4.2h10.6l2.5 4.2H44a4.5 4.5 0 0 1 4.5 4.5v15.5A4.5 4.5 0 0 1 44 44H16a4.5 4.5 0 0 1-4.5-4.5V24a4.5 4.5 0 0 1 4.5-4.5z" fill="#fff" />
      <circle cx="30" cy="31.5" r="8.8" fill="#24242b" />
      <circle cx="30" cy="31.5" r="5.6" fill="#3b3b47" />
      {heart(30, 31, 0.52, "#ff6b8b")}
      <circle cx="42.2" cy="24.6" r="1.7" fill="#ffb84d" />
    </>
  ),
  music: (
    <>
      <circle cx="30" cy="30" r="18" fill="#1d1418" />
      <circle cx="30" cy="30" r="14.5" fill="none" stroke="#3b2a31" strokeWidth=".9" />
      <circle cx="30" cy="30" r="11.2" fill="none" stroke="#3b2a31" strokeWidth=".9" />
      <path d="M17.5 21a15 15 0 0 1 9-7" stroke="#ffffff" strokeOpacity=".28" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="30" cy="30" r="7" fill="#ff6b8b" />
      {heart(30, 29.6, 0.6, "#fff")}
    </>
  ),
  translate: (
    <>
      <path d="M15 12h17a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9l-6 5v-5h-2a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5z" fill="#fff" />
      <text className="ic-text" x="23.5" y="26.6" textAnchor="middle" fontSize="13" fontWeight="800" fill="#3a6dff">
        A
      </text>
      <path d="M45 26H30a5 5 0 0 0-5 5v8a5 5 0 0 0 5 5h8l6 5v-5h1a5 5 0 0 0 5-5v-8a5 5 0 0 0-5-5z" fill="#ffd36e" />
      <text className="ic-text ic-deva" x="37.6" y="40.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#7a4300">
        अ
      </text>
    </>
  ),
  notes: (
    <>
      <rect x="14.5" y="11" width="31" height="38" rx="4.5" fill="#fff" />
      <path d="M14.5 15.5a4.5 4.5 0 0 1 4.5-4.5h22a4.5 4.5 0 0 1 4.5 4.5V19h-31z" fill="#ffae2e" />
      <path d="M20 25.5h20M20 31h20M20 36.5h12" stroke="#eadfbd" strokeWidth="2.2" strokeLinecap="round" />
      {heart(38.5, 41.5, 0.7, "#ec3b62")}
    </>
  ),
  mail: (
    <>
      <rect x="10.5" y="16.5" width="39" height="28" rx="4.5" fill="#fff" />
      <path d="M12.5 19.5L30 32.2l17.5-12.7" fill="none" stroke="#cfe2ff" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="30" cy="32" r="6" fill="#ec3b62" />
      {heart(30, 31.6, 0.48, "#fff")}
    </>
  ),
  wallet: (
    <>
      <rect x="12" y="13" width="36" height="13" rx="3.5" fill="#ff6b8b" />
      <rect x="12" y="19" width="36" height="13" rx="3.5" fill="#ffc84a" />
      <rect x="12" y="25" width="36" height="13" rx="3.5" fill="#5db4ff" />
      <rect x="10" y="30" width="40" height="18" rx="4.5" fill="#f3efe8" />
      <rect x="35" y="35.5" width="15" height="7" rx="3.5" fill="#d9d2c6" />
      <circle cx="40" cy="39" r="1.9" fill="#26262c" />
    </>
  ),
  games: (
    <>
      <rect x="12.5" y="14.5" width="20" height="29" rx="3.5" fill="#fff" opacity=".7" transform="rotate(-13 22.5 29)" />
      <g transform="rotate(9 36 30)">
        <rect x="26" y="15" width="20.5" height="29.5" rx="3.5" fill="#fff" />
        {heart(36.2, 29.4, 1, "#ec3b62")}
        <text className="ic-text" x="29.6" y="21.6" fontSize="6" fontWeight="800" fill="#ec3b62">
          A
        </text>
      </g>
    </>
  ),
  health: (
    <>
      <path d="M30 47.5S11.5 36.4 11.5 24a8.8 8.8 0 0 1 18.5-5.4A8.8 8.8 0 0 1 48.5 24C48.5 36.4 30 47.5 30 47.5z" fill="#ff4f74" />
      <path d="M13.5 30.5h8.2l3-6.4 4.4 11.6 3.3-7.6h14.2" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  weather: (
    <>
      <circle cx="24" cy="22.5" r="8.5" fill="#ffd14d" />
      <path d="M21.5 44a7.5 7.5 0 0 1 .4-15 9.6 9.6 0 0 1 18.3 2.6A6.3 6.3 0 0 1 39.4 44z" fill="#fff" />
      {heart(31, 49.6, 0.42, "#ff6b8b")}
    </>
  ),
  flowers: (
    <>
      <path d="M30 49V31" stroke="#2f8f5b" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M30 42c-5.6-.8-9-4.3-10-8.6 4.6.1 8.8 3.4 10 8.6zM30 39.5c5.6-.8 9-4.3 10-8.6-4.6.1-8.8 3.4-10 8.6z" fill="#3fae6f" />
      <path d="M30 31.5c-6.6 0-10-5.4-10-12l5 3.3 5-6.6 5 6.6 5-3.3c0 6.6-3.4 12-10 12z" fill="#ff4f74" />
      <path d="M25 22.8l5-6.6 5 6.6c-1.4 3.2-3 4.6-5 4.6s-3.6-1.4-5-4.6z" fill="#ff7d96" />
    </>
  ),
  settings: (
    <>
      <path d={GEAR} fill="#fff" />
      <circle cx="30" cy="30" r="9.6" fill="#7d7d86" />
      {heart(30, 29.4, 0.95, "#fff")}
    </>
  ),
  update: (
    <>
      <path d="M17 30c0-4.3 3.2-7 6.7-7 6.1 0 8.5 14 15 14 3.5 0 6.3-2.7 6.3-7s-2.8-7-6.3-7c-6.5 0-8.9 14-15 14-3.5 0-6.7-2.7-6.7-7z" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      {heart(30, 16, 0.8, "#fff")}
    </>
  ),
  trash: (
    <>
      <path d="M18 21h24l-2.2 23.2a3.5 3.5 0 0 1-3.5 3.3H23.7a3.5 3.5 0 0 1-3.5-3.3z" fill="#fff" />
      <rect x="15" y="16" width="30" height="4.6" rx="2.3" fill="#fff" />
      <rect x="25.5" y="12.5" width="9" height="4" rx="2" fill="#fff" />
      {heart(30, 33, 0.8, "#ff6b8b")}
    </>
  ),
};

Object.assign(GLYPHS, {
  story: (
    <>
      <rect x="11" y="17" width="38" height="26" rx="3.5" fill="#fff" />
      <path d="M11 22.4h38M11 37.6h38" stroke="#7c1f3f" strokeWidth="1" opacity=".18" />
      {[15, 21.4, 27.8, 34.2, 40.6].map((x) => (
        <g key={x} fill="#8e2448">
          <rect x={x} y="18.4" width="3.4" height="2.5" rx=".8" />
          <rect x={x} y="39.1" width="3.4" height="2.5" rx=".8" />
        </g>
      ))}
      {heart(30, 29.6, 1.05, "#ec3b62")}
    </>
  ),
  words: (
    <>
      <path d="M30 50V33" stroke="#7fd9a4" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M30 45c5-.7 8.2-3.6 9.4-7.8-4.5 0-8.2 2.8-9.4 7.8z" fill="#7fd9a4" />
      <circle cx="30" cy="22.5" r="13.5" fill="#ff7d9b" />
      <path d="M17 20c3 9.500 9.500 14 18 14.200M20 13.500c1 8.500 8 14.500 19.500 14.800M27.500 9.400c-1.500 7 3 12.500 15 13.600" stroke="#fff" strokeOpacity=".88" strokeWidth="1.7" strokeDasharray="3.400 1.700" fill="none" />
      {heart(30, 21.6, 0.62, "#a8123f")}
    </>
  ),
  prints: (
    <>
      <rect x="11" y="16" width="38" height="17" rx="4.5" fill="#fff" />
      <rect x="16" y="27" width="28" height="3.600" rx="1.800" fill="#2d6a63" />
      <circle cx="43" cy="21.400" r="1.700" fill="#ffb84d" />
      <path d="M19 29.400h22V48a2 2 0 0 1-2 2H21a2 2 0 0 1-2-2z" fill="#fffaf2" />
      <rect x="21.600" y="31" width="16.800" height="12.600" rx="1" fill="#ff8da0" />
      {heart(30, 37, 0.7, "#fff")}
    </>
  ),
  maker: (
    <>
      <rect x="12" y="12" width="24" height="31" rx="4" fill="#fff" opacity=".7" transform="rotate(-9 24 27)" />
      <g transform="rotate(6 34 32)">
        <rect x="21" y="15" width="25" height="32" rx="4" fill="#fff" />
        <rect x="25" y="19.500" width="17" height="13" rx="2" fill="#ffd0a8" />
        {heart(33.5, 26, 0.72, "#ec3b62")}
        <path d="M25.500 37h16M25.500 41.200h10" stroke="#f0cdd5" strokeWidth="2.200" strokeLinecap="round" />
      </g>
      <path d="M46.500 9.500l1.300 3.700 3.700 1.300-3.700 1.300-1.300 3.700-1.300-3.700-3.700-1.300 3.700-1.300z" fill="#fff" />
    </>
  ),
  phone: (
    <>
      <path d="M21.700 12.800l4.700 7.900a2.700 2.700 0 0 1-.6 3.500l-3 2.400c1.900 4.300 5.300 7.700 9.700 9.700l2.400-3a2.700 2.700 0 0 1 3.500-.6l7.900 4.700a2.700 2.700 0 0 1 1.100 3.400c-1.500 3.600-4.600 5.700-8.200 5.400C25.500 45.100 14.900 34.500 13.800 20.800c-.3-3.600 1.800-6.700 5.400-8.200a2.700 2.700 0 0 1 2.500.2z" fill="#fff" />
      {heart(39, 19.600, 0.95, "#ff5c7e")}
    </>
  ),
} satisfies Partial<Record<AppId, React.ReactNode>>);

export function AppIcon({ id, className = "" }: { id: AppId; className?: string }) {
  return (
    <span className={`ic ic-${id} ${className}`} aria-hidden>
      <svg viewBox="0 0 60 60">{GLYPHS[id]}</svg>
    </span>
  );
}

/* Small interface glyphs (24px grid, drawn with the current text colour) */
const P: Record<string, React.ReactNode> = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" />
    </>
  ),
  back: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  next: <path d="M9.5 5.5L16 12l-6.5 6.5" />,
  close: <path d="M6.5 6.5l11 11m0-11l-11 11" />,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
  heartFill: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor" />,
  share: (
    <>
      <path d="M12 3.5v11M8 7.5l4-4 4 4" />
      <path d="M7 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-1" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
    </>
  ),
  send: <path d="M12 19V5m-6 6l6-6 6 6" />,
  check: <path d="M5.5 12.5l4 4 9-9" />,
  replay: (
    <>
      <path d="M5 12a7 7 0 1 0 2.1-5" />
      <path d="M5 4.5V8h3.5" />
    </>
  ),
  shuffle: (
    <>
      <path d="M4 7h3c4 0 6 10 10 10h3M4 17h3c1.5 0 2.7-1.4 3.7-3.2M13.3 10.2C14.3 8.4 15.5 7 17 7h3" />
      <path d="M18 4.5L20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  speaker: (
    <>
      <path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" fill="currentColor" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  mute: (
    <>
      <path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" fill="currentColor" />
      <path d="M16 9.5l5 5m0-5l-5 5" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  print: (
    <>
      <path d="M7 9V4.5h10V9" />
      <rect x="4.5" y="9" width="15" height="7.5" rx="2" />
      <path d="M7.5 14h9v6h-9z" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  grid: (
    <>
      <rect x="4.5" y="4.5" width="6" height="6" rx="1.5" />
      <rect x="13.5" y="4.5" width="6" height="6" rx="1.5" />
      <rect x="4.5" y="13.5" width="6" height="6" rx="1.5" />
      <rect x="13.5" y="13.5" width="6" height="6" rx="1.5" />
    </>
  ),
  flip: (
    <>
      <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" />
      <path d="M18.5 3v4h-4M5.5 21v-4h4" />
    </>
  ),
  bolt: <path d="M13 3.5L6 13.5h5.5L10.5 20.5l7.5-10.5h-5.5z" fill="currentColor" stroke="none" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="7" />
      <path d="M12 9.5V13l2.5 2M9.5 3.5h5" />
    </>
  ),
  image: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M5 17.5l4.5-4.5 3.5 3.5 2.5-2.5 3.5 3.5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
    </>
  ),
  moon: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />,
  bell: (
    <>
      <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </>
  ),
  power: (
    <>
      <path d="M12 3.5v8" />
      <path d="M7 6.5a7 7 0 1 0 10 0" />
    </>
  ),
  trash: (
    <>
      <path d="M5 7h14M9.5 7V5h5v2M7 7l1 12.5h8L17 7" />
    </>
  ),
  wand: (
    <>
      <path d="M5 19L15.5 8.5M14 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM18.5 11l.6-1.2 1.2-.6-1.2-.6-.6-1.2-.6 1.2-1.2.6 1.2.6z" />
    </>
  ),
  eye: (
    <>
      <path d="M2.500 12s3.500-6.500 9.500-6.500 9.500 6.500 9.500 6.500-3.500 6.500-9.500 6.500S2.500 12 2.500 12z" />
      <circle cx="12" cy="12" r="2.800" />
    </>
  ),
  copy: (
    <>
      <rect x="8.500" y="8.500" width="11.500" height="12" rx="2.500" />
      <path d="M15.500 8.500V6A2.500 2.500 0 0 0 13 3.500H6.500A2.500 2.500 0 0 0 4 6v7a2.500 2.500 0 0 0 2.500 2.500h2" />
    </>
  ),
  full: <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />,
  /* a heart with a plus: make another one */
  plusheart: (
    <>
      <path d="M12.500 19.300l-.5.300s-8-4.700-8-10.200A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.400c0 .7-.1 1.400-.4 2" />
      <path d="M18 14v6.500M14.750 17.250h6.500" />
    </>
  ),
  phone: <path d="M8.2 4.200l2 3.400a1.200 1.200 0 0 1-.3 1.500L8.600 10.200a11 11 0 0 0 5.200 5.200l1.100-1.300a1.200 1.200 0 0 1 1.500-.3l3.400 2a1.200 1.200 0 0 1 .5 1.500c-.7 1.600-2.100 2.500-3.700 2.400C10.700 19.200 4.800 13.300 4.300 7.400 4.200 5.800 5.100 4.400 6.700 3.700a1.200 1.200 0 0 1 1.500.5z" fill="currentColor" stroke="none" />,
  hang: <path d="M12 9.300c-3.600 0-6.800 1.100-8.700 3-.8.800-.9 2-.4 3l.7 1.300c.4.700 1.200 1 1.900.8l2.600-.9c.6-.2 1-.8 1-1.400v-1.300c.9-.3 1.900-.4 2.900-.4s2 .1 2.900.4v1.300c0 .6.400 1.200 1 1.400l2.600.9c.7.2 1.500-.1 1.900-.8l.7-1.300c.5-1 .4-2.200-.4-3-1.900-1.900-5.100-3-8.700-3z" fill="currentColor" stroke="none" />,
  mic: (
    <>
      <rect x="9" y="3.500" width="6" height="11" rx="3" />
      <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" />
    </>
  ),
  chat: <path d="M12 4.500c-4.700 0-8.500 3-8.500 6.800 0 2.100 1.200 4 3.100 5.300-.2 1.200-.8 2.300-1.700 3.100 1.800.1 3.400-.4 4.600-1.400.8.200 1.600.3 2.500.3 4.700 0 8.500-3 8.500-6.800s-3.800-7.300-8.500-7.300z" />,
  forever: <path d="M12 12c1.9-2.6 3.4-4.2 5.4-4.2a4.2 4.2 0 1 1 0 8.4c-2 0-3.5-1.6-5.4-4.2s-3.4-4.2-5.4-4.2a4.2 4.2 0 1 0 0 8.4c2 0 3.5-1.6 5.4-4.2z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M3.500 12h17M12 3.500c2.500 2.400 3.700 5.300 3.700 8.500s-1.200 6.100-3.700 8.500c-2.500-2.400-3.700-5.300-3.700-8.500S9.500 5.900 12 3.500z" />
    </>
  ),
  rose: (
    <>
      <path d="M12 14.500V21M12 18.500c2.300-.2 3.700-1.300 4.300-3" />
      <path d="M12 14.500c-3.300 0-5.500-2.300-5.500-5.300 0-1.500.5-2.900 1.300-4l2.200 1.500L12 3.500l2 3.200 2.200-1.500c.8 1.100 1.300 2.500 1.300 4 0 3-2.200 5.300-5.500 5.300z" />
    </>
  ),
  film: (
    <>
      <rect x="3.500" y="5.500" width="17" height="13" rx="2.500" />
      <path d="M8 5.500v13M16 5.500v13M3.500 10H8M3.500 14H8M16 10h4.500M16 14h4.500" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1" />
    </>
  ),
  code: (
    <>
      <rect x="4.5" y="4.5" width="5.5" height="5.5" rx="1" />
      <rect x="14" y="4.5" width="5.5" height="5.5" rx="1" />
      <rect x="4.5" y="14" width="5.5" height="5.5" rx="1" />
      <path d="M14 14h2v2M19.5 14v.1M14 19.5v.1M17 19.5h2.500V17" />
    </>
  ),
  pen: (
    <>
      <path d="M4.500 19.500l1-4.200L16 4.800a1.800 1.800 0 0 1 2.600 0l.6.6a1.800 1.800 0 0 1 0 2.600L8.700 18.500z" />
      <path d="M14 7l3 3" />
    </>
  ),
  home: <path d="M4.500 11L12 4.500 19.500 11v7a1.500 1.500 0 0 1-1.500 1.500h-4V14h-4v5.500H6A1.500 1.500 0 0 1 4.500 18z" />,
  pin: (
    <>
      <path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
};

export function G({ n, className = "" }: { n: keyof typeof P | string; className?: string }) {
  return (
    <svg className={`g ${className}`} viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {P[n]}
    </svg>
  );
}

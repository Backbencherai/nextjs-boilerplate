/* The empty picture before anybody has sat down: two helmets, one universe behind them. */
const r = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
const STARS = Array.from({ length: 90 }, () => [r() * 400, r() * 400, .35 + Math.pow(r(), 5) * 1.5, .35 + r() * .65]);
const STONES = Array.from({ length: 26 }, () => { const y = r(); return [r() * 400, 424 + y * 76, 1.5 + y * 5 * r(), y]; });

const Helmet = ({ x, y, s, turn, flip }: { x: number; y: number; s: number; turn: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -s : s} ${s})`}>
    <path d="M-86 84Q-128 104 -142 190L142 190Q128 104 86 84Z" fill="url(#h-suit)" /><path d="M-60 104Q-74 150 -72 190M60 104Q74 150 72 190" stroke="#8d89a8" stroke-width="2.4" fill="none" opacity=".55" />
    <rect x="-76" y="76" width="152" height="25" rx="12.500" fill="url(#h-ring)" /><rect x="-76" y="85" width="152" height="4" fill="#5a566f" opacity=".45" />
    <path d="M0 -108C64 -108 107 -62 107 -4C107 46 82 84 60 90L-60 90C-82 84 -107 46 -107 -4C-107 -62 -64 -108 0 -108Z" fill="url(#h-shell)" />
    <path d="M-107 -4a14 24 0 010 34M107 -4a14 24 0 000 34" stroke="#7d7994" stroke-width="3" fill="none" /><rect x="-117" y="-6" width="17" height="42" rx="8" fill="#b9b5cb" /><rect x="100" y="-6" width="17" height="42" rx="8" fill="#8d89a6" />
    <path d="M0 -74C52 -74 84 -46 84 -6C84 40 48 66 0 66C-48 66 -84 40 -84 -6C-84 -46 -52 -74 0 -74Z" fill="#2a2438" /><g clip-path="url(#h-clip)">
      <rect x="-80" y="-72" width="160" height="136" fill="url(#h-gold)" /><path d="M-90 26Q0 -4 90 26L90 80L-90 80Z" fill="#4a2a12" opacity=".62" /><path d="M-90 26Q0 -4 90 26" stroke="#ffe9b8" stroke-width="2.200" fill="none" opacity=".85" />
      <ellipse cx="0" cy="-18" rx="62" ry="34" fill="url(#h-glow)" /><path d="M22 -14s-13-7.800-13-17A7.400 7.400 0 0122 -35.800a7.400 7.400 0 0113 4.800c0 9.200-13 17-13 17z" fill="#fff6e4" opacity=".96" />
      <path d="M-66 -30C-56 -56 -30 -66 -8 -67C-34 -58 -52 -42 -58 -18Z" fill="#fff" opacity=".78" /><ellipse cx="-57" cy="-2" rx="4.500" ry="9" fill="#fff" opacity=".55" />
      <path d="M78 -20C80 20 56 54 18 62C50 48 68 20 66 -14Z" fill="#fff3cf" opacity=".34" /></g>
    <path d="M-74 -72C-52 -96 -20 -102 8 -100" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".85" />
  </g>
);
export function Helmets() {
  return (
    <svg class="hel" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="h-shell" cx=".34" cy=".24" r=".92"><stop offset="0" stop-color="#ffffff" /><stop offset=".42" stop-color="#eceaf4" /><stop offset=".72" stop-color="#b6b2cc" /><stop offset="1" stop-color="#5f5a7c" /></radialGradient>
        <linearGradient id="h-suit" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#f4f2fa" /><stop offset=".55" stop-color="#cdc9de" /><stop offset="1" stop-color="#7f7a9b" /></linearGradient>
        <linearGradient id="h-ring" x1="0" x2="1"><stop offset="0" stop-color="#ff9c86" /><stop offset=".35" stop-color="#ffd3c4" /><stop offset=".6" stop-color="#f0705f" /><stop offset="1" stop-color="#8d2f38" /></linearGradient>
        <linearGradient id="h-gold" x1="0" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="#ffe6a8" /><stop offset=".24" stop-color="#e8a83e" /><stop offset=".52" stop-color="#a45f1c" /><stop offset=".78" stop-color="#d9913a" /><stop offset="1" stop-color="#5b2f10" /></linearGradient>
        <radialGradient id="h-glow"><stop offset="0" stop-color="#fff4d0" stop-opacity=".75" /><stop offset="1" stop-color="#ffd684" stop-opacity="0" /></radialGradient>
        <radialGradient id="h-sky" cx=".5" cy="1" r="1.100"><stop offset="0" stop-color="#2a2358" /><stop offset=".6" stop-color="#0d0d2b" /><stop offset="1" stop-color="#05060f" /></radialGradient>
        <radialGradient id="h-earth" cx=".3" cy=".3" r=".8"><stop offset="0" stop-color="#bfe4ff" /><stop offset=".35" stop-color="#4c93e0" /><stop offset=".7" stop-color="#17418f" /><stop offset="1" stop-color="#050a24" /></radialGradient>
        <linearGradient id="h-moon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9d5e4" /><stop offset="1" stop-color="#8a859f" /></linearGradient>
        <clipPath id="h-clip"><path d="M0 -70C49 -70 79 -44 79 -6C79 37 46 61 0 61C-46 61 -79 37 -79 -6C-79 -44 -49 -70 0 -70Z" /></clipPath><clipPath id="h-ec"><circle cx="318" cy="82" r="44" /></clipPath>
      </defs>
      <rect width="400" height="500" fill="url(#h-sky)" />{STARS.map(([x, y, s, o], i) => <circle key={i} cx={x} cy={y} r={s} fill={i % 3 ? "#e8ecff" : "#ffd9b0"} opacity={o} />)}
      <circle cx="318" cy="82" r="54" fill="#6fb2ff" opacity=".16" /><circle cx="318" cy="82" r="44" fill="url(#h-earth)" /><g clip-path="url(#h-ec)" stroke="#fff" stroke-linecap="round" fill="none"><path d="M278 66Q300 52 322 62T352 58" stroke-width="6" opacity=".7" /><path d="M280 92Q304 80 326 92" stroke-width="5" opacity=".6" /><path d="M296 112Q314 104 334 110" stroke-width="4" opacity=".42" /></g>
      <path d="M0 418Q200 392 400 420L400 500L0 500Z" fill="url(#h-moon)" />{STONES.map(([x, y, s], i) => <g key={i}><ellipse cx={x} cy={y} rx={s * 1.7} ry={s * .62} fill="#5f5a78" opacity=".5" /><ellipse cx={x + s * .2} cy={y + s * .22} rx={s * 1.6} ry={s * .5} fill="#efecf6" opacity=".55" /></g>)}
      <Helmet x={262} y={286} s={.93} turn={-9} flip /><Helmet x={140} y={302} s={1} turn={9} />
    </svg>
  );
}

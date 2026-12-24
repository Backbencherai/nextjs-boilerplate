import { museum, works } from "../content";
import { inside, show } from "./director";
import { guest } from "./make/become";
import { play } from "./sound";

/* The floor plan, drawn the way old guide books did it. Every room and every picture is a door. */
const X = 200, HALL = { top: 404, bay: 37, half: 62 }, HALL_END = HALL.top + HALL.bay * 10;
const DOME = { y: 322, r: 66 }, CAB = { top: 178, bot: 240, half: 44 };

const eight = (r: number, y = DOME.y) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return `${(X + Math.sin(a) * r).toFixed(1)},${(y - Math.cos(a) * r).toFixed(1)}`; }).join(" L");
const wave = (y: number, x0: number, x1: number, n: number) => { let d = `M${x0} ${y}`; const w = (x1 - x0) / n; for (let i = 0; i < n; i++) d += `q${w / 4} -4 ${w / 2} 0t${w / 2} 0`; return d; };
const side = (i: number) => (i % 2 ? 1 : -1);
/** the way through the building: from picture to picture, round the dome, through the frame and out on the lake */
const path = (n: number, dome: boolean) => {
  let d = `M${X} 826 L${X} ${HALL_END + 4}`;
  for (let i = 0; i < n; i++) { const y = HALL_END - (i + 0.5) * HALL.bay, x = X + side(i) * 24; d += ` S${x} ${y + 15} ${x} ${y}`; }
  if (!dome) return `${d} S${X} ${HALL_END - (n + 1) * HALL.bay} ${X} ${HALL_END - (n + 1.4) * HALL.bay} L${X} ${CAB.top - 6} C${X} 140 ${X - 58} 142 ${X - 50} 112 S${X - 8} 100 ${X} 92`;
  return `${d} S${X} ${HALL.top + 8} ${X} ${HALL.top - 14} C${X} ${DOME.y + 40} ${X + 44} ${DOME.y + 26} ${X + 38} ${DOME.y - 6} S${X - 40} ${DOME.y - 48} ${X - 38} ${DOME.y + 2} S${X} ${DOME.y - 30} ${X} ${CAB.bot + 6} L${X} ${CAB.top - 6} C${X} 140 ${X - 58} 142 ${X - 50} 112 S${X - 8} 100 ${X} 92`;
};

/** goes to picture number bay in the long hall */
export function toBay(bay: number) {
  const s = show.value; if (!s) return;
  if (s.w.ready) s.parts[1].plan();      // she may never have been in there
  const stop = s.parts[1].stops.find((q) => q.bay === bay);
  inside(1, stop ? Math.max(0, stop.from - 1.7) : 0);
}

export function Plan() {
  const go = (part: number, t = 0) => () => { play("page"); inside(part, t); };
  const key = (f: () => void) => (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } };
  const door = (name: string, f: () => void) => ({ class: "pl-door", role: "button" as const, tabindex: 0, "aria-label": name, onClick: f, onKeyDown: key(f) });
  return (
    <svg class="plan" viewBox="0 0 400 862" role="group" aria-label="Floor plan of the museum">
      <defs>
        <pattern id="ph" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V4" stroke="#2a1c12" stroke-width="1.700" /></pattern>
        <pattern id="pt" width="12.400" height="12.400" patternUnits="userSpaceOnUse" x="138"><path d="M0 0h12.400v12.400H0z" fill="none" stroke="#0d3327" stroke-width=".35" opacity=".5" /></pattern>
        <radialGradient id="pw" cx="50%" cy="58%" r="62%"><stop offset="0" stop-color="#2f6f94" stop-opacity=".62" /><stop offset=".72" stop-color="#2f6f94" stop-opacity=".34" /><stop offset="1" stop-color="#2f6f94" stop-opacity="0" /></radialGradient>
        <path id="walk" d={path(works.length, !guest)} />
      </defs>

      <g {...door("The lake", go(3, 13.4))}>
        <rect x="0" y="0" width="400" height="172" fill="transparent" />
        <ellipse cx={X} cy="92" rx="196" ry="86" fill="url(#pw)" />
        <g fill="none" stroke="#1d4e6c" stroke-width="1" opacity=".75">{[[40, 110, 292, 5], [58, 62, 340, 8], [78, 34, 158, 4], [78, 246, 368, 4], [100, 28, 142, 4], [100, 256, 374, 4], [122, 48, 348, 9], [144, 92, 306, 6]].map(([y, a, b, n]) => <path key={`${y}${a}`} d={wave(y, a, b, n)} />)}</g>
        <g fill="#c18a34">{[[84, 52], [128, 66], [286, 56], [330, 88], [70, 96], [112, 128], [262, 134], [306, 116], [168, 48], [236, 44]].map(([x, y]) => <path key={x} d={`M${x - 3.2} ${y + 4}l-1.200-6.500q0-3.500 4.400-3.500t4.400 3.500l-1.200 6.500z`} />)}</g>
        <path class="pl-heart" d={`M${X} 100s-17-10.400-17-23.200a9.600 9.600 0 0117-6.200 9.600 9.600 0 0117 6.200C${X + 17} 89.600 ${X} 100 ${X} 100z`} fill="#a81f38" />
      </g>

      <g {...door("The next one, an empty frame", go(3))}>
        <path d={`M${X - CAB.half - 9} ${CAB.top - 9}H${X + CAB.half + 9}V${CAB.bot + 14}H${X - CAB.half - 9}zM${X - CAB.half} ${CAB.top}V${CAB.bot + 14}H${X + CAB.half}V${CAB.top}z`} fill="url(#ph)" stroke="#2a1c12" stroke-width="1.200" fill-rule="evenodd" />
        <rect x={X - CAB.half} y={CAB.top} width={CAB.half * 2} height={CAB.bot - CAB.top + 14} fill="#7a1b2e" opacity=".16" />
        <rect x={X - 21} y={CAB.top - 11} width="42" height="13" fill="#c18a34" stroke="#2a1c12" stroke-width="1" /><rect x={X - 15} y={CAB.top - 9} width="30" height="9" fill="#cfdde0" />
      </g>

      {guest ? <g fill="none" stroke="#2a1c12" stroke-width="1.200" stroke-dasharray="5 4">
        <path d={`M${eight(DOME.r + 12)}z`} opacity=".7" /><path d={`M${X - 17} ${CAB.bot + 14}V${HALL.top - 12}M${X + 17} ${CAB.bot + 14}V${HALL.top - 12}`} />
        <text x={X + DOME.r + 22} y={DOME.y - 4} class="pl-soon" stroke="none" fill="#2a1c12"><tspan x={X + DOME.r + 22}>A dome,</tspan><tspan x={X + DOME.r + 22} dy="17">one day</tspan></text>
      </g> : <g {...door("The domed room", go(2))}>
        <path d={`M${eight(DOME.r + 20)}zM${eight(DOME.r)}z`} fill="url(#ph)" stroke="#2a1c12" stroke-width="1.200" fill-rule="evenodd" />
        <path d={`M${eight(DOME.r)}z`} fill="#c18a34" fill-opacity=".20" />
        <path d={`M${eight(DOME.r * 0.62)}z`} fill="none" stroke="#2a1c12" stroke-width=".7" stroke-dasharray="3 3" />
        <g fill="none" stroke="#2a1c12" stroke-width=".7">{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, b = a + Math.PI / 8, c = a - Math.PI / 8; const q = (t: number, r: number) => `${(X + Math.sin(t) * r).toFixed(1)} ${(DOME.y - Math.cos(t) * r).toFixed(1)}`; return <path key={i} d={`M${q(a, 32)}L${q(b, 13)}L${X} ${DOME.y}L${q(c, 13)}z`} fill={i % 2 ? "#7a1b2e30" : "#0d332730"} />; })}</g>
        <g fill="#c18a34" stroke="#2a1c12" stroke-width=".8">{[0, 1, 2, 3, 5, 6, 7].map((i) => <rect key={i} x={X - 13} y={DOME.y - DOME.r * 0.924 - 4} width="26" height="5.500" transform={`rotate(${i * 45} ${X} ${DOME.y})`} />)}</g>
        <rect x={X - 13} y={DOME.y - DOME.r - 13} width="26" height="22" fill="#f1e5cd" /><rect x={X - 17} y={DOME.y + DOME.r * 0.9} width="34" height="26" fill="#f1e5cd" />
      </g>}

      <g {...door("The long hall", go(1))}>
        <path d={`M${X - HALL.half - 12} ${HALL.top - 12}H${X + HALL.half + 12}V${HALL_END + 34}H${X - HALL.half - 12}zM${X - HALL.half} ${HALL.top}V${HALL_END + 34}H${X + HALL.half}V${HALL.top}z`} fill="url(#ph)" stroke="#2a1c12" stroke-width="1.200" fill-rule="evenodd" />
        <rect x={X - HALL.half} y={HALL.top} width={HALL.half * 2} height={HALL.bay * 10 + 34} fill="#1d6a50" opacity=".20" /><rect x={X - HALL.half} y={HALL.top} width={HALL.half * 2} height={HALL.bay * 10} fill="url(#pt)" />
        <rect x={X - 17} y={HALL.top - 13} width="34" height="14" fill="#f1e5cd" /><path d={`M${X - 17} ${HALL.top - 6}q4 4 8.500 0t8.500 0 8.500 0 8.500 0`} fill="none" stroke="#7a1b2e" stroke-width="2.200" />
        {Array.from({ length: 11 }, (_, i) => [-1, 1].map((k) => <g key={`${i}${k}`}><circle cx={X + k * (HALL.half - 5)} cy={HALL.top + i * HALL.bay} r="4.200" fill="#f7efdf" stroke="#2a1c12" stroke-width="1.100" /><circle cx={X + k * (HALL.half - 5)} cy={HALL.top + i * HALL.bay} r="1.700" fill="#2a1c12" /></g>))}
      </g>
      <use href="#walk" class="pl-way" />
      <g {...door("The golden letters at the entrance", go(0))}>
        <rect x={X - HALL.half - 12} y={HALL_END + 6} width={HALL.half * 2 + 24} height="60" fill="transparent" />
        <g fill="none" stroke="#2a1c12">{[0, 1, 2, 3].map((i) => <path key={i} d={`M${X - HALL.half - 12 - i * 5} ${HALL_END + 36 + i * 6.5}H${X + HALL.half + 12 + i * 5}`} stroke-width={1.4 - i * 0.2} />)}</g>
        <text x={X} y={HALL_END + 27} text-anchor="middle" class="pl-name" style={{ fontSize: `${Math.min(25, 150 / museum.word.length)}px` }}>{museum.word}</text>
      </g>

      <g class="pl-us"><circle r="4.600" cx="-4.500" fill="#0d3327" /><circle r="4.600" cx="4.500" fill="#a81f38" /><animateMotion dur="46s" repeatCount="indefinite" calcMode="linear"><mpath href="#walk" /></animateMotion></g>

      {works.map((w, i) => {
        const k = side(i), y = HALL_END - (i + 0.5) * HALL.bay, f = () => { play("tap"); toBay(i); };
        return (
          <g key={w.no} {...door(`Work ${w.no}: ${w.title}`, f)}>
            <rect x={k < 0 ? 60 : X + 24} y={y - HALL.bay} width="116" height={HALL.bay * 2} fill="transparent" />
            <rect x={X + k * (HALL.half + 1) - 3.5} y={y - 11} width="7" height="22" fill="#c18a34" stroke="#2a1c12" stroke-width=".9" />
            <circle cx={X + k * 98} cy={y} r="14.500" class="pl-no" /><text x={X + k * 98} y={y + 5.200} text-anchor="middle" class="pl-nt">{w.no}</text>
          </g>
        );
      })}
      <text x={X} y="856" text-anchor="middle" class="pl-in">The only entrance</text>
    </svg>
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { count, home } from "../app/director";
import { I } from "../app/icons";
import { Art, Inks, ROOMS } from "../app/rooms";
import { play } from "../app/sound";
import { calm, go, page, shiver } from "../app/state";
import { feast, us } from "../content";
import { desert, pair, ready } from "../pages/draw";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { Count, Loud, Words } from "../story/Screen";
import { chosen, clock, newYear } from "./home";

/* Home. Up there the two of them in her own hour, down here eight tiles. Whoever pushes one opens a door. */
const N = new Intl.NumberFormat("en-US"), LINES = ["One more since yesterday.", "Tap the water and I'll say it again.", "Give your name a little push. We'll hold.", "The lamp is yours, on and off."];
function hello() {
  const y = newYear(), h = chosen.value ?? clock(), pet = us.pet; if (feast.hello) return feast.hello; if (y) return `Happy ${y}, ${pet}.`;
  return h >= 22.5 || h < 4.5 ? `Still awake, ${pet}?` : `Good ${h < 11.8 ? "morning" : h < 16.8 ? "afternoon" : "evening"}, ${pet}.`;
}
const say = (h: number) => { const m = Math.round(h * 60) % 1440, H = Math.floor(m / 60); return `${H % 12 || 12}:${String(m % 60).padStart(2, "0")} ${H < 12 ? "am" : "pm"}`; };

/** the groove of a domino is the day, and its pin is the sun */
export function Day() {
  const [now, tick] = useState(clock); useEffect(() => { const t = setInterval(() => tick(clock()), 20000); return () => clearInterval(t); }, []);
  const h = chosen.value ?? now, dark = h < 5.4 || h > 19.6;
  return <div class={`day${dark ? " dark" : ""}`}><button type="button" class={`day-n${chosen.value === null ? "" : " on"}`} tabIndex={chosen.value === null ? -1 : 0} aria-hidden={chosen.value === null} onClick={() => { play("switch"); chosen.value = null; }}>Now</button><label><span class="sr">The time of day in the desert</span><i style={{ "--p": h / 24 }} /><input type="range" min={0} max={23.95} step={.05} value={h} aria-valuetext={say(h)} onInput={(e) => (chosen.value = Number(e.currentTarget.value))} /></label><b>{say(h)}</b></div>;
}

/** how often by now, the sound, and what can be set */
const Bar = () => <header class="hd in"><Count n={N.format(count.value)} unit="times by now" /><span class="hd-b"><Loud /><button type="button" class="tl rd" aria-label="Settings" onClick={() => { play("tap"); go({ id: "menu" }); }}><I n="menu" /></button></span></header>;
/** eight tiles. The one that is pushed takes the others with it, and behind them there is a room */
function Eight({ open }: { open: boolean }) {
  const [fall, setFall] = useState<number | null>(null), was = useRef(false);
  // she is back: everything stands up again
  useEffect(() => { if (was.current && !open && fall !== null) { play("up", .5); setFall(null); } was.current = open; }, [open]);
  const push = (i: number) => {
    if (fall !== null) return; const r = ROOMS[i]; if (calm.value) { play("tap"); go(r.page); return; } setFall(i); const mates = ROOMS.map((_, j) => Math.abs(j - i)).sort((a, b) => a - b).slice(0, 6); mates.forEach((d, n) => play("hit", 3.6 + .3 * (n % 3), d * .075)); if (shiver.value) buzz([12, 50, 6, 60, 5]); setTimeout(() => go(r.page), 430);
  };
  return <div class={`dms${fall === null ? "" : " down"}`}>{ROOMS.map((r, i) => <button type="button" key={r.id} class="tl dm" style={{ "--d": Math.abs(i - (fall ?? 3)), "--i": i }} aria-label={r.name} onClick={() => push(i)}><Art n={r.id} /><i class="pin" /><b>{r.name}</b></button>)}</div>;
}
export function HomeScreen() {
  const h = home.value!, top = useRef<HTMLDivElement>(null), low = useRef<HTMLDivElement>(null), open = page.value !== null, told = h.told.value, [line] = useState(() => { const n = load("eh-line", -1) + 1; save("eh-line", n); return LINES[n % LINES.length]; });
  // so much of the screen is taken; the two of them get the rest
  useLayoutEffect(() => {
    const look = () => { const a = top.current, b = low.current; if (!a || !b) return; const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), W = innerWidth, H = innerHeight, side = B.left > W * .4 || B.right < W * .6; h.free = side ? [18, 46, B.right < W * .6 ? B.right + 10 : 0, B.left > W * .4 ? W - B.left + 10 : 0] : H < 470 ? [16, H - B.top + 22, W * .36, W * .05] : W / H >= .9 ? [Math.max(34, H * .065), H - B.top + Math.min(84, H * .09), 0, 0] : [Math.min(A.bottom + 14, H * .4), H - B.top + Math.min(74, H * .075), 0, 0]; };
    look(); const o = new ResizeObserver(look); o.observe(top.current!); o.observe(low.current!); addEventListener("resize", look); void document.fonts?.ready.then(look); return () => { o.disconnect(); removeEventListener("resize", look); };
  }, []);
  return (
    <div class={`hm${open ? " away" : ""}`} data-air="1" inert={open}>
      <Inks /><div class="hm-mist" />
      <div class={`hm-top${h.ivory.value ? " hm-lt" : ""}`} ref={top}>
        <Bar />
        <div class={`hm-say say${told ? " told" : ""}`} role="status" key={told?.key ?? 0}><p dir="auto"><Words text={told?.text ?? hello()} /></p><small dir="auto">{told ? told.sub : line}</small></div>
      </div>
      <nav class="hm-low" ref={low} aria-label="Rooms">
        <Day />
        <Eight open={open} />
      </nav>
    </div>
  );
}
/** when this browser has no depth: the same place, only drawn */
export function FlatHome() {
  const cv = useRef<HTMLCanvasElement>(null), top = useRef<HTMLDivElement>(null), low = useRef<HTMLDivElement>(null), open = page.value !== null, [names, setNames] = useState(false);
  useLayoutEffect(() => {
    const draw = () => { const c = cv.current, a = top.current?.getBoundingClientRect(), b = low.current?.getBoundingClientRect(); if (!c || !a || !b) return; const W = innerWidth, H = innerHeight, k = Math.min(2, devicePixelRatio || 1), wide = W / H >= .9, up = wide ? H * .07 : a.bottom + 10, free = b.top - up - 26, tall = Math.max(60, Math.min(free * .80, W * .76)), foot = up + free * .52 + tall * .5, hor = foot - tall * .27, h = clock(), sky: [string, string, string] = h < 9 || h >= 21 ? ["#8fa3cf", "#f6b9a0", "#ffd58c"] : h < 16.5 ? ["#5f9fdc", "#a9cfee", "#e9f1f3"] : ["#7d86bd", "#f2a58a", "#ffcf7d"]; c.width = W * k; c.height = H * k; const g = c.getContext("2d")!; g.scale(k, k); desert(g, 0, 0, W, H, hor, [W / 2, hor - tall * .19, tall * .23], sky); if (names) pair(g, W / 2, foot, tall, { a: us.from, b: us.her }, .42); };
    draw(); if (!names) void ready().then(() => setNames(true)); addEventListener("resize", draw); return () => removeEventListener("resize", draw);
  }, [names]);
  return (
    <div class={`hm pap${open ? " away" : ""}`} inert={open}>
      <Inks /><canvas ref={cv} aria-hidden="true" /><div class="hm-mist" />
      <div class="hm-top" ref={top}><Bar /><div class="hm-say say"><p dir="auto"><Words text={hello()} /></p><small dir="auto">Give one of the tiles a little push.</small></div></div>
      <nav class="hm-low" ref={low} aria-label="Rooms"><Eight open={open} /></nav>
    </div>
  );
}

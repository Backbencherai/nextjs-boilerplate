import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { home } from "../app/director";
import { I } from "../app/icons";
import { pageOf, R, ROOMS } from "../app/rooms";
import { play } from "../app/sound";
import { calm, go, page, shiver } from "../app/state";
import { days, feast, minutes, us, waits } from "../content";
import { url } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { builder, change } from "../pages/yours/become";
import { drops as fits, place } from "../photos";
import { Loud, Words } from "../story/Screen";
import { clock, minute } from "./when";

/* What stands on the leaf: a greeting, a name below each drop, and how long the next one still needs. */
export function hello(d = new Date()) {
  const { pet } = us, h = clock(), y = d.getFullYear(); if (feast.hello) return feast.hello; if (d.getMonth() === 0 && d.getDate() === 1) return `Happy ${y}, ${pet}.`; if (d.getMonth() === 11 && d.getDate() === 31 && h >= 17) return `One last evening of ${y}, ${pet}.`;
  return h >= 22.5 || h < 4.5 ? `Still awake, ${pet}?` : `Good ${h < 11.8 ? "morning" : h < 16.8 ? "afternoon" : "evening"}, ${pet}.`;
}
export const today = (d = new Date()) => days[Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5) % days.length];
const Bar = () => <span class="hm-b"><Loud /><button type="button" class="dr" aria-label="Settings" onClick={() => { play("tap"); go({ id: "menu" }); }}><I n="menu" /></button></span>;
/** the next one falls in so many seconds, here and wherever the other one is */
function Next() { const [n, set] = useState(() => Math.ceil(minute().left)); useEffect(() => { let id = 0; const tick = () => { const { left } = minute(); set(Math.ceil(left)); id = window.setTimeout(tick, (left % 1) * 1000 + 12); }; tick(); return () => clearTimeout(id); }, []); return <><b>{n === 60 ? "There it goes" : `Falls in ${n} s`}</b><small>on both our phones</small></>; }

let falls = 0, asked = 0;
export function HomeScreen() {
  const made = builder();
  const h = home.value!, top = useRef<HTMLElement>(null), nav = useRef<HTMLElement>(null), tip = useRef<HTMLButtonElement>(null), open = page.value !== null, told = h.told.value, was = useRef(open), [into, dive] = useState(false);
  // so much of the screen is taken by words; the leaf gets the rest
  useLayoutEffect(() => {
    const look = () => { const a = top.current; if (!a) return; const W = innerWidth, H = innerHeight, q = a.getBoundingClientRect(), wide = W / H >= .9; h.free = wide ? [H < 470 ? 6 : Math.max(14, H * .035), H < 470 ? 0 : Math.max(10, H * .02), Math.max(q.right + 12, W * .40), H < 470 ? 128 : Math.max(20, Math.min(150, W * .10))] : [q.bottom + 8, 8, 0, 0]; };
    look(); const o = new ResizeObserver(look); o.observe(top.current!); addEventListener("resize", look); void document.fonts?.ready.then(look); return () => { o.disconnect(); removeEventListener("resize", look); };
  }, []);
  // the names go where the drops are
  useEffect(() => {
    let on = true, size = 0; const l = nav.current!, all = [...l.querySelectorAll<HTMLElement>(".hm-r")]; const put = () => { if (!on) return; requestAnimationFrame(put); if (page.value) return; h.see(); const r = Math.round(h.unit * R); if (r !== size) { size = r; l.style.setProperty("--r", `${r}px`); } all.forEach((e, i) => { const [x, y] = h.marks[i]; e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; }); const [x, y, k] = h.marks[ROOMS.length], t = tip.current; if (t) { const far = y > innerHeight - 6; t.style.visibility = far ? "hidden" : ""; t.style.transform = `translate3d(${(x + Math.max(k, h.unit * .085) + 12).toFixed(1)}px,${Math.min(innerHeight - 30, Math.max(y, 0)).toFixed(1)}px,0)`; } }; put();
    h.falls = () => { play("drop", .9); if (shiver.value) buzz([10, 40, 6]); h.say(minutes[falls++ % minutes.length]); }; h.touched = (i) => { play("harp", i % 6, 0); if (shiver.value) buzz(4); }; return () => { on = false; h.falls = h.touched = null; };
  }, []);
  // she is back from a room: out of the drop again
  useEffect(() => { if (was.current && !open) { h.out(); dive(false); play("up", .5); } was.current = open; }, [open]);
  const enter = (i: number) => { if (into) return; dive(true); play("plink", 1); play("in", .7, .10); if (shiver.value) buzz([8, 40, 14]); h.dive(i); setTimeout(() => go(pageOf(ROOMS[i])), calm.value ? 30 : 600); };
  return (
    <div class={`hm${open ? " away" : ""}${into ? " into" : ""}`} data-air="1" inert={open}>
      <div class="hm-mist" />
      <header class="hm-top" ref={top}><div class="hm-say say" role="status" key={told?.key ?? 0}><p dir="auto"><Words text={told?.text ?? hello()} /></p>{!told && <small dir="auto">{made ? `This is what ${us.pet} will come home to.` : today()}</small>}</div>{made && <button type="button" class="dr t hm-m" onClick={() => { play("tap"); change(); }}><I n="pen" s={19} />Change it, or send it</button>}</header><Bar />
      <nav class="hm-d" ref={nav} aria-label="Rooms">{ROOMS.map((r, i) => <button type="button" key={r.id} class="hm-r" onClick={() => enter(i)}><i /><b style={{ "--i": i }}>{r.name}</b></button>)}</nav>
      <button type="button" class="hm-n" ref={tip} onClick={() => { play("plink", .8); h.tapTip(); h.say(waits[asked++ % waits.length]); }}><Next /></button>
    </div>
  );
}
/** when this browser has no depth: the same leaf, only flat */
export function FlatHome() {
  const [bg, set] = useState(""), [art, setArt] = useState<string[]>([]), open = page.value !== null, id = fits()[0]; useEffect(() => { void url("/first.webp").then(set).catch(() => {}); void Promise.all(ROOMS.map((r) => url(r.art ? `/art/in-${r.art}.webp` : `/photos/${id}.webp`))).then(setArt).catch(() => {}); }, []);
  return <div class={`hm pap${open ? " away" : ""}`} inert={open} style={bg ? { backgroundImage: `url("${bg}")` } : {}}><div class="hm-mist" /><header class="hm-top"><div class="hm-say say"><p dir="auto"><Words text={hello()} /></p><small dir="auto">{today()}</small></div></header><Bar /><nav class="hm-g" aria-label="Rooms">{ROOMS.map((r, i) => <button type="button" key={r.id} class="hm-f" onClick={() => { play("plink"); go(pageOf(r)); }}><i style={art[i] ? { backgroundImage: `url("${art[i]}")`, backgroundPosition: r.art ? "50% 50%" : place(id) } : {}} /><b>{r.name}</b></button>)}</nav></div>;
}

import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { home } from "../app/director";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { pageOf, ROOMS } from "../app/rooms";
import { play } from "../app/sound";
import { calm, go, page, shiver } from "../app/state";
import { days, feast, us, waits } from "../content";
import { url } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { builder, change } from "../pages/yours/become";
import { photos } from "../photos";
import { Loud, Words } from "../story/Screen";
import { PATH, STEP, chosen } from "./home";
import { clock, moonSays, whenIs } from "./when";

/* What stands on the wall: a greeting, and a name on every plate. */

/** what time it is in the hall: outside's, or the one that was picked in the settings */
const hour = () => (chosen.value ? { night: 23.2, dawn: 5.5, rise: 8, day: 12.6, gold: 17.4, lights: 19.8 }[chosen.value] : clock());
export function hello(d = new Date()) {
  const { pet } = us, h = hour(), y = d.getFullYear(); if (feast.hello) return feast.hello; if (d.getMonth() === 0 && d.getDate() === 1) return `Happy ${y}, ${pet}.`; if (d.getMonth() === 11 && d.getDate() === 31 && h >= 17) return `One last evening of ${y}, ${pet}.`;
  return h >= 22.5 || h < 4.5 ? `Still awake, ${pet}?` : `Good ${h < 11.8 ? "morning" : h < 16.8 ? "afternoon" : "evening"}, ${pet}.`;
}
export const today = (d = new Date()) => (whenIs(hour()) === "night" ? moonSays() : days[Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5) % days.length]);
const Bar = () => <span class="hm-b"><Loud /><button type="button" class="mi" aria-label="Settings" onClick={() => { play("tap"); go({ id: "menu" }); }}><I n="menu" /></button></span>;

/** whoever made this hall for somebody else is only looking around in it */
const Mine = () => <button type="button" class="hm-mk" onClick={() => { play("tap"); change(); }}><I n="pen" s={18} />Change it, or send it</button>;

let asked = 0;
export function HomeScreen() {
  const h = home.value!, top = useRef<HTMLElement>(null), nav = useRef<HTMLElement>(null), open = page.value !== null, told = h.told.value, was = useRef(open), made = builder(), [into, dive] = useState(false); void chosen.value;
  // so much of the screen is taken by words; the wall gets the rest
  useLayoutEffect(() => { const look = () => { const a = top.current; if (!a) return; h.room(Math.ceil(a.getBoundingClientRect().bottom), innerHeight < 470 ? 2 : 8); }; look(); const o = new ResizeObserver(look); o.observe(top.current!); addEventListener("resize", look); void document.fonts?.ready.then(look); return () => { o.disconnect(); removeEventListener("resize", look); }; }, []);
  // the names go where the plates are
  useEffect(() => {
    let on = true, size = 0; const l = nav.current!, all = [...l.querySelectorAll<HTMLElement>("button")]; const put = () => { if (!on) return; requestAnimationFrame(put); if (page.value) return; h.see(); const c = Math.round(h.marks[0][2] * 10) / 10; if (c !== size) { size = c; l.style.setProperty("--c", `${c}px`); l.style.setProperty("--a", `${h.marks[8][2].toFixed(1)}px`); } all.forEach((e, i) => { const [x, y] = h.marks[i]; e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; }); }; put();
    h.kindled = (i) => { play("flare", .55); play("harp", i, .03); if (shiver.value) buzz(6); }; h.turned = () => play("turn", .35); return () => { on = false; h.kindled = h.turned = null; };
  }, []);
  // she is back from a room: out of the niche again
  useEffect(() => { if (was.current && !open) { h.out(); dive(false); play("up", .5); } was.current = open; }, [open]);
  const enter = (i: number) => { if (into) return; dive(true); play("plink", 1); play("in", .7, .10); if (shiver.value) buzz([8, 40, 14]); h.dive(i); setTimeout(() => go(i === 8 ? { id: "photos" } : pageOf(ROOMS[i])), calm.value ? 30 : 560); };
  const wait = (n: number) => ({ "--d": `${calm.value ? 0 : (h.first + n * STEP).toFixed(2)}s` });
  return (
    <div class={`hm${open ? " away" : ""}${into ? " into" : ""}`} data-air="1" inert={open} style={{ "--in": `${Math.max(0, h.first - .15).toFixed(2)}s` }} onClick={(e) => { if (e.target === e.currentTarget && !into) h.say(waits[asked++ % waits.length]); }}>
      <div class="hm-mist" />
      <header class="hm-top" ref={top}><div class="hm-say say" role="status" key={told?.key ?? 0}><p dir="auto"><Words text={told?.text ?? hello()} /></p>{!told && <small dir="auto">{made ? `This is what ${us.pet} will come home to.` : today()}</small>}</div>{made && <Mine />}</header><Bar />
      <nav class="hm-d" ref={nav} aria-label="Rooms">{ROOMS.map((r, i) => <button type="button" key={r.id} class="hm-r" style={wait(PATH.indexOf(i) + .6)} onClick={() => enter(i)}><i /><b>{r.name}</b></button>)}<button type="button" class="hm-a" style={wait(0)} onClick={() => enter(8)}><i /><b>Photos</b></button></nav>
    </div>
  );
}
/** when this browser has no depth: the same niches, only flat */
export function FlatHome() {
  const [bg, set] = useState(""), open = page.value !== null, pic = photos.find((p) => p.id === "014") ?? photos.find((p) => !p.said); useEffect(() => { void url("/art/niche-a.webp").then(set).catch(() => {}); }, []);
  return <div class={`hm flat${open ? " away" : ""}`} inert={open}><header class="hm-top"><div class="hm-say say"><p dir="auto"><Words text={hello()} /></p><small dir="auto">{builder() ? `This is what ${us.pet} will come home to.` : today()}</small></div>{builder() && <Mine />}</header><Bar /><button type="button" class="hm-f0" onClick={() => { play("plink"); go({ id: "photos" }); }}><i>{pic && <Pic id={pic.id} h={900} now />}</i><b>Photos</b></button><nav class="hm-g" aria-label="Rooms">{ROOMS.map((r, i) => <button type="button" key={r.id} class="hm-f" onClick={() => { play("plink"); go(pageOf(r)); }}><i style={bg ? { backgroundImage: `url("${bg}")`, backgroundPosition: `${((i % 4) / 3) * 100}% ${i > 3 ? 100 : 0}%` } : {}} /><b>{r.name}</b></button>)}</nav></div>;
}

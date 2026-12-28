import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { useEffect } from "preact/hooks";
import { strip } from "../app/camera";
import { again, count, home } from "../app/director";
import { I } from "../app/icons";
import { Art, ROOMS, type Room } from "../app/rooms";
import { play } from "../app/sound";
import { go, page } from "../app/state";
import { feast, us } from "../content";
import { builder, change } from "../pages/yours/become";
import { url } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { useArt } from "../pages/parts";
import { load, save } from "../lib/store";
import { Loud, Speaking } from "../story/Screen";
import { chosen, clock, moodNow, newYear, today, type Free4 } from "./home";

const greet = (h: number) => (h < 4.5 ? "Still awake" : h < 11.5 ? "Good morning" : h < 16.5 ? "Good afternoon" : h < 21.5 ? "Good evening" : "Good night"), time = (h: number) => { const m = Math.round(h * 60) % 1440, H = Math.floor(m / 60); return `${H % 12 || 12}:${String(m % 60).padStart(2, "0")} ${H < 12 ? "am" : "pm"}`; };
/** a strip of sky with the sun on it: wherever she puts the sun, that is the time up there */
function Sky() {
  const mine = chosen.value, [now, tick] = useState(clock()); useEffect(() => { const t = setInterval(() => tick(clock()), 20000); return () => clearInterval(t); }, []); const v = mine ?? now, sun = v > 5.4 && v < 19;
  return <div class="sk"><div class="sk-b" style={{ "--v": v / 24 }}><i class={sun ? "sun" : "moon"} /><input type="range" min="0" max="23.95" step=".05" value={v} aria-label="The time of day in the sky" aria-valuetext={time(v)} onInput={(e) => { chosen.value = Number(e.currentTarget.value); save("hm-sun", 1); }} /></div>{mine === null ? <p>{time(v)}</p> : <button type="button" onClick={() => { play("tap"); chosen.value = null; tick(clock()); }} aria-label="Back to the real time"><I n="again" s={13} />{time(v)}</button>}</div>;
}
function Bell({ r, i }: { r: Room; i: number }) {
  const [on, set] = useState(false), mine = r.id === "yours" && builder(), ring = () => { if (on) return; set(true); play("ding"); buzz(12); setTimeout(() => { set(false); if (mine) change(); else if (r.page) go(r.page); else again(); }, 300); };
  return <button type="button" class={`bl${on ? " on" : ""}`} style={{ "--i": i }} onClick={ring}><span><Art n={r.id} /></span><b>{mine ? "Change it" : r.name}</b></button>;
}
export function HomeScreen() {
  const h = home.value!; return <Rooms told={h.told.value} n={count.value} free={(q) => (h.free = q)} />;
}
/** the same without 3D: the palace is a picture that sways a little, in the sky of her hour */
export function FlatHome() {
  const now = moodNow(), art = useArt({ "--sky": () => strip(now) }, now), [src, set] = useState(""); useEffect(() => { void url("/art/house.webp").then(set); }, []); return <><div class={`fl ${now}`} style={art}>{src && <img src={src} alt="A small pink palace under a heart of balloons" />}</div><Rooms told={null} n={today()} still /></>;
}
function Rooms({ told, n, free, still }: { told: { text: string; sub?: string; key: number } | null; n: number; free?: (q: Free4) => void; still?: boolean }) {
  const low = useRef<HTMLDivElement>(null), year = newYear(), [hi, say] = useState(true), sun = load("hm-sun", 0);
  useLayoutEffect(() => { const look = () => { const b = low.current?.offsetHeight; if (b) { free?.([innerWidth / innerHeight < .9 ? 84 : 22, b + 4, 0, 0]); document.documentElement.style.setProperty("--low", `${b}px`); } }; look(); const o = new ResizeObserver(look); o.observe(low.current!); addEventListener("resize", look); return () => { o.disconnect(); removeEventListener("resize", look); }; }, []);
  useEffect(() => { const t = setTimeout(() => say(false), 6500); return () => clearTimeout(t); }, []);
  const name = us.pet || us.her, text = year ? `Happy New Year, ${name}.` : `${feast.hello || greet(clock())}, ${name}.`;
  return (
    <div class={`hm${page.value ? " back" : ""}`} data-air="1" inert={!!page.value}>
      <header class="hd"><Speaking n={n} id={told ? told.key : 0} text={told ? told.text : hi ? text : undefined} sub={told ? told.sub : still ? "One more balloon since yesterday." : year ? `${year} is already up there. Look.` : feast.hello ? "Move the sun down. There are fireworks." : sun ? "One more balloon since yesterday." : "Tap anything, or move the sun."} /><span class="hd-b"><Loud /><button type="button" class="rd" aria-label="Settings" onClick={() => { play("tap"); go({ id: "menu" }); }}><I n="menu" /></button></span></header>
      <div class="hm-low" ref={low}><nav class={still ? "bells seven" : "bells"} aria-label="The rooms of the house"><s /><s /><s /><s /><Sky /><div>{ROOMS.filter((r) => r.page || !still).map((r, i) => <Bell key={r.id} r={r} i={i} />)}</div></nav></div>
    </div>
  );
}

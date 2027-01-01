import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { cue, home } from "../app/director";
import { I } from "../app/icons";
import { pageOf, ROOMS } from "../app/rooms";
import { play } from "../app/sound";
import { go, page } from "../app/state";
import { days, feast, us, waits } from "../content";
import { builder, change } from "../pages/yours/become";
import { Loud, Words } from "../story/Screen";
import { chosen } from "./home";
import { clock } from "./when";

/* What stands above the board: a greeting, one small line, and two knobs. The names are painted on the wood itself. */

/** what time it is on the table: outside's, or the one that was picked in the settings */
const hour = () => (chosen.value ? { night: 23.2, dawn: 5.5, rise: 8, day: 12.6, gold: 17.4, lights: 19.8 }[chosen.value] : clock());
export function hello(d = new Date()) {
  const { pet } = us, h = hour(), y = d.getFullYear(); if (feast.hello) return feast.hello; if (d.getMonth() === 0 && d.getDate() === 1) return `Happy ${y}, ${pet}.`; if (d.getMonth() === 11 && d.getDate() === 31 && h >= 17) return `One last evening of ${y}, ${pet}.`;
  return h >= 22.5 || h < 4.5 ? `Still awake, ${pet}?` : `Good ${h < 11.8 ? "morning" : h < 16.8 ? "afternoon" : "evening"}, ${pet}.`;
}
export const today = (d = new Date()) => days[Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5) % days.length];
const Bar = () => <div class="hd"><Loud /><button type="button" class="kn" aria-label="Settings" onClick={() => { play("tap"); go({ id: "menu" }); }}><I n="menu" /></button></div>;
/** whoever made this board for somebody else is only looking around on it */
const Mine = () => <button type="button" class="hm-mk" onClick={() => { play("tap"); change(); }}><I n="pen" s={18} />Change it, or send it</button>;
const Said = ({ text, small, n }: { text: string; small?: string; n: number }) => <div class="hm-say" role="status" key={n}><p dir="auto"><Words text={text} /></p>{small && <small dir="auto">{small}</small>}</div>;

let asked = 0;
export function HomeScreen() {
  const h = home.value!, top = useRef<HTMLElement>(null), nav = useRef<HTMLElement>(null), open = page.value !== null, told = h.told.value, was = useRef(open), made = builder(), [into, dive] = useState(false), dark = (void chosen.value, h.dark);
  // so much of the screen is taken by words; the board gets the rest
  useLayoutEffect(() => { const look = () => { const a = top.current; if (!a) return; h.room(Math.ceil(a.getBoundingClientRect().bottom) + (innerHeight < 520 ? 2 : 6), innerHeight < 520 ? 4 : 10); }; look(); const o = new ResizeObserver(look); o.observe(top.current!); addEventListener("resize", look); void document.fonts?.ready.then(look); return () => { o.disconnect(); removeEventListener("resize", look); }; }, []);
  // every piece is a button as well, for everybody who can't or doesn't want to point at it
  useEffect(() => {
    let on = true; const all = [...nav.current!.querySelectorAll<HTMLElement>("button")], put = () => { if (!on) return; requestAnimationFrame(put); if (page.value) return; h.see().forEach(([x, y, w, k], i) => { const e = all[i]; if (!e) return; e.style.transform = `translate(${(x - w).toFixed(1)}px,${(y - k).toFixed(1)}px)`; e.style.width = `${(w * 2).toFixed(1)}px`; e.style.height = `${(k * 2).toFixed(1)}px`; }); }; put();
    h.cue = cue; h.onOpen = (i) => enter.current(i); h.onWoodTap = () => { play("tock", 1); h.say(waits[asked++ % waits.length]); }; return () => { on = false; h.onOpen = h.onWoodTap = null; };
  }, []);
  useEffect(() => { if (was.current && !open) { h.back(); dive(false); } was.current = open; }, [open]);
  const enter = useRef((_: number) => {}); enter.current = (i) => { if (into || open) return; dive(true); play("tap"); setTimeout(() => go(pageOf(ROOMS[i].id)), h.lift(i) * 1000); };
  return (
    <div class={`hm${open ? " away" : ""}${into ? " into" : ""}${dark ? " dark" : ""}`} data-air="1" inert={open}>
      <header class="hm-top" ref={top}>{told ? <Said n={told.key} text={told.text} /> : <Said n={0} text={hello()} small={made ? `This is what ${us.pet} will come home to.` : today()} />}{made && <Mine />}</header><Bar />
      <nav ref={nav} aria-label="Rooms">{ROOMS.map((r, i) => <button type="button" key={r.id} class="hm-r" aria-label={r.name} onClick={(e) => { if (e.detail === 0) enter.current(i); }} />)}</nav>
    </div>
  );
}
/** when this browser has no depth: the same pieces, only flat */
export function FlatHome() { const open = page.value !== null; return <div class={`hm flat${open ? " away" : ""}`} inert={open}><header class="hm-top"><Said n={0} text={hello()} small={builder() ? `This is what ${us.pet} will come home to.` : today()} />{builder() && <Mine />}</header><Bar /></div>; }

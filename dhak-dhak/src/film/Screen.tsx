import { useEffect, useRef } from "preact/hooks";
import { inAir, rooms } from "../content";
import { beatSay, clock, film, frozen, heart, played, skip } from "../app/director";
import { I } from "../app/icons";
import { lost } from "../app/phone";
import { mode, quiet } from "../app/state";
import { GAP } from "./film";

/* What stands on the film: a sentence, a stopwatch, and the line of a heartbeat with its two peaks. The way goes from the first to the second one. */
const A = 78, B = 922, bump = (x: number, m: number, w: number, h: number) => h * Math.exp(-(((x - m) / w) ** 2));
const beat = (x: number, m: number) => bump(x, m - 46, 11, 3.2) - bump(x, m - 9, 3.4, 4) + bump(x, m, 3.6, 25) - bump(x, m + 9, 3.6, 8) + bump(x, m + 52, 15, 5), Y = (x: number) => 30 - beat(x, A) - beat(x, B);
const PATH = Array.from({ length: 501 }, (_, i) => `${i ? "L" : "M"}${i * 2} ${Y(i * 2).toFixed(1)}`).join("");

export const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} style={{ "--i": i }}>{w} </span>)}</>;

export function Line() {
  const bar = useRef<HTMLDivElement>(null), num = useRef<HTMLSpanElement>(null);
  useEffect(() => { let on = true, was = -1; const go = () => { if (!on) return; requestAnimationFrame(go); if (clock === was) return; was = clock; const x = A + (B - A) * Math.min(1, clock / GAP), b = bar.current; if (b) { b.style.setProperty("--x", `${x / 10}%`); b.style.setProperty("--y", `${(Y(x) / 40) * 100}%`); } if (num.current) num.current.textContent = clock.toFixed(3); }; go(); return () => { on = false; }; }, []);
  return <>
    <p class="fm-clock" aria-hidden="true"><span ref={num}>0.000</span> s</p>
    <div class="fm-line" ref={bar} aria-hidden="true"><svg viewBox="0 0 1000 40" preserveAspectRatio="none"><path d={PATH} class="a" /><path d={PATH} class="b" /></svg><i /></div>
  </>;
}
export function FilmScreen() {
  const f = film.value!, m = mode.value, told = m === "film" ? f.told.value : null, s = told ?? (m === "film" ? f.say.value : null), b = beatSay.value, tip = m === "film" ? f.tip.value : m === "burst" && frozen.value && !played.value ? inAir : null, tipped = useRef(inAir), room = m === "film" ? rooms[f.chapter.value] : undefined, hint = (m === "burst" && frozen.value && !b) || (m === "film" && f.i === 0 && !f.moved.value && !s && f.p < .03);
  const text = b?.text ?? s?.text.replace("{n}", String(heart.j.rig.parts.length)) ?? "", key = b?.key ?? s?.key ?? "none";
  if (tip) tipped.current = tip;
  return (
    <div class={`fm ${m}`} data-film="1">
      <Line />
      <div class="fm-top"><button type="button" onClick={() => (quiet.value = !quiet.value)} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button><button type="button" class="t" onClick={skip}>Skip</button></div>
      <p class={`fm-room${room && f.fresh.value ? " on" : ""}`} aria-hidden={!room}>{room && <><b>{room[0]}</b><span>{room[1]}</span></>}</p>
      <p class={`fm-tip${tip ? " on" : ""}${tipped.current.low ? " low" : ""}`} aria-hidden={!tip}><i />{tipped.current.text}</p>
      <div class={`fm-say${b?.big ? " big" : ""}${text ? " on" : ""}`} role="status" key={key}>{text && <p dir="auto"><Words text={text} /></p>}{s?.sub && <small>{s.sub}</small>}</div>
      <p class={`fm-hint${hint ? " on" : ""}`}><i /><span>Scroll, and time moves again</span></p>
      {m === "film" && f.waiting.value && <p class="fm-wait">Winding up the next room</p>}{lost.value && <p class="fm-wait">The lights went out for a moment</p>}
    </div>
  );
}

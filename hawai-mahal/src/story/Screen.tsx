import { useEffect, useRef } from "preact/hooks";
import { I } from "../app/icons";
import { count, late, said, sign, skip, veil, way } from "../app/director";
import { lost } from "../app/phone";
import { mode, quiet } from "../app/state";
import { AT } from "./opening";
import { LEGS, START, TOTAL } from "./flight";

/* What stands on the picture while she flies: how many balloons there are, a sentence in the mist, and the sign of the house. */
export const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} style={{ "--i": i }}>{w} </span>)}</>;
const N = new Intl.NumberFormat("en-US");
/** the number of the house: how many balloons hold it up */
export const Plate = ({ n, big }: { n: number; big?: boolean }) => <p class={`en num${big ? " big" : ""}`} aria-label={`${n} balloons`}><b>{N.format(n)}</b><small>{n === 1 ? "balloon" : "balloons"}</small></p>;
/** at home the plate can also turn around and say something */
export const Speaking = ({ n, text, sub, id }: { n: number; text?: string; sub?: string; id: number }) => <div class={`en spk${text ? " on" : ""}`}><p class="num" aria-label={`${n} balloons`} aria-hidden={!!text}><b>{N.format(n)}</b><small>balloons</small></p><p class="msg" role="status" key={id}>{text && <><b dir="auto" /* a long sentence still fits into one line */ style={text.length < 27 ? { "--fs": `calc((100vw - 166px) / ${(text.length * .57).toFixed(2)})` } : undefined}>{text}</b>{sub && <small dir="auto">{sub}</small>}</>}</p></div>;
export const Loud = () => <button type="button" class="rd" onClick={() => (quiet.value = !quiet.value)} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button>;
/** the sign of the house */
export const Sign = () => <div class="sg" aria-label="Hawai Mahal, a castle in the air, for two"><div class="en"><i /><i /><i /><i /><p lang="hi">हवाई महल</p><h1>Hawai Mahal</h1><span>a castle in the air, for two</span><em>No. 22000</em></div></div>;

/** a thread, and on it the balloon that shows how far she is */
function Thread() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { let on = true, was = -1; const go = () => { if (!on) return; requestAnimationFrame(go); const p = (way.value?.pos ?? 0) / TOTAL; if (Math.abs(p - was) < 2e-4) return; was = p; el.current?.style.setProperty("--p", String(p)); }; go(); return () => { on = false; }; }, []);
  return <div class="th" ref={el} aria-hidden="true">{START.slice(1).map((s) => <u key={s} style={{ left: `${(s / TOTAL) * 100}%` }} />)}<i /><b><svg width="15" height="24" viewBox="0 0 15 24"><path d="M7.500 17.500l-1.700 2.300h3.400z" fill="#a50d28" /><ellipse cx="7.500" cy="8.800" rx="7" ry="8.500" fill="#e1122f" /><ellipse cx="5" cy="5.500" rx="1.900" ry="2.700" fill="#fff" opacity=".6" transform="rotate(24 5 5.500)" /></svg></b></div>;
}
/** nothing of ours lies on a photo: the number and the hints leave for a moment when one comes past */
function useManners(on: boolean) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return; let live = true, n = 0; const go = () => {
      if (!live) return; requestAnimationFrame(go); if (++n % 6) return; const A = way.value?.areas ?? [], W = innerWidth, H = innerHeight, m = 14;
      el.current?.querySelectorAll(".num,.tip").forEach((e) => { const r = e.getBoundingClientRect(); e.toggleAttribute("data-off", A.some(([a, b, c, d]) => (a + 1) / 2 * W < r.right + m && (c + 1) / 2 * W > r.left - m && (1 - d) / 2 * H < r.bottom + m && (1 - b) / 2 * H > r.top - m)); });
    }; go(); return () => { live = false; el.current?.querySelectorAll("[data-off]").forEach((e) => e.removeAttribute("data-off")); };
  }, [on]); return el;
}
export function AirScreen() {
  const polite = useManners(mode.value === "fly"); const w = way.value!, m = mode.value, fly = m === "fly", told = fly ? w.told.value : null, s = told ?? (fly ? w.say.value : said.value), wait = m === "open" && late.value ? "The other 21,999 are on their way." : null, tip = fly && !told ? w.tip.value : null, was = useRef(""), n = count.value, big = m === "open" && n > 1 && n < 22000 || (m === "open" && said.value?.key === String(2.7)), hint = fly && w.i === 0 && !w.moved.value && w.p < .05, house = sign.value, text = wait ?? s?.text ?? "", key = wait ? "wait" : s?.key ?? "none";
  if (tip) was.current = tip; void AT;
  return (
    <div class={`ar ${m}${text ? " words" : ""}${house ? " house" : ""}${fly ? ` l-${LEGS[w.i].id}` : ""}`} data-air="1" ref={polite}>
      <div class="ar-mist" />
      <header class="hd"><Plate n={n} big={big} /><span class="hd-b"><Loud /><button type="button" class="rd t" onClick={skip}>Skip</button></span></header>
      {house && <Sign />}
      <div class="ar-low">
        <div class={`say${text ? " on" : ""}${told ? " told" : ""}`} role="status" key={key}>{text && <p dir="auto"><Words text={text} /></p>}{s && "sub" in s && s.sub && !wait && <small dir="auto">{s.sub}</small>}</div>
        <p class={`tip${tip ? " on" : ""}`} aria-hidden={!tip}><I n="finger" s={18} />{was.current}</p>
        <p class={`hint${hint ? " on" : ""}`}><i /><span>Scroll, and we fly</span></p>
        {fly && w.waiting.value && <p class="wait">Waiting for a good wind</p>}{lost.value && <p class="wait">One moment, the wind has turned</p>}
      </div>
      {fly && <Thread />}
    </div>
  );
}
export const Veil = () => { const v = veil.value; return <div class={`veil${v.on ? " on" : ""}`} style={{ transitionDuration: `${v.s}s` }} aria-hidden="true" />; };

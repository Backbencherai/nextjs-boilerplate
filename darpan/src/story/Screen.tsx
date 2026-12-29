import { useRef } from "preact/hooks";
import { clock, late, place, skip, veil, way } from "../app/director";
import { I } from "../app/icons";
import { lost } from "../app/phone";
import { mode, quiet } from "../app/state";
import { opening } from "../content";
import { TOTAL } from "./film";
import { named } from "./way";

/* What stands on the picture while the film runs: a sentence, and how far she is. */
/** every word comes the wrong way round, as in a mirror, and turns towards her */
export const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} style={{ "--i": i }}>{w} </span>)}</>;
export const Loud = () => <button type="button" class="mi" onClick={() => (quiet.value = !quiet.value)} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button>;
/** a wick that burns down while she goes on */
function Far() { const w = way.value; const el = useRef<HTMLElement>(null); if (w) requestAnimationFrame(function go() { if (!el.current) return; el.current.style.setProperty("--p", (w.pos / TOTAL).toFixed(4)); requestAnimationFrame(go); }); return <i class="far" ref={el as never} aria-hidden="true"><b /></i>; }
export function FilmScreen() {
  const w = way.value, m = mode.value, fly = m === "fly" && !!w, q = clock.value, o = m === "open" ? opening.find((x) => q >= x.from && q < x.to) : null, s = fly ? w!.say.value : o ? { ...o, text: named(o.text), key: `o${o.from}` } : null, tip = fly ? w!.tip.value : null, was = useRef(""), id = fly ? w!.leg.value : "open"; if (tip) was.current = tip; const hint = fly && id === "names" && w!.pos < .5 && !w!.moved.value && !s;
  return (
    <div class={`fm ${m} l-${id} at-${place.value}${s ? " words" : ""}`} data-air="1">
      <div class="fm-dim" />
      <header class="hd"><Loud /><button type="button" class="mi t" onClick={skip}>Skip</button></header>
      <div class="fm-say"><div class={`say${(s?.text.length ?? 0) < 16 ? " big" : ""}`} role="status" key={s?.key ?? "none"}>{s && <p><Words text={s.text} /></p>}{s?.sub && <small>{named(s.sub)}</small>}</div>{!hint && <p class={`tip${tip ? " on" : ""}`} aria-hidden={!tip}><I n="finger" s={18} />{was.current}</p>}{hint && <p class="hint"><i />Scroll, and carry the light</p>}</div>
      {fly && w!.waiting.value && <p class="wait">One moment, somebody is polishing the next mirror</p>}{lost.value && <p class="wait">One moment, the wind was at the door</p>}{late.value && <p class="wait">One moment</p>}
      {fly && <Far />}
    </div>
  );
}
export const Veil = () => { const v = veil.value; return <div class={`veil${v.on ? " on" : ""}`} style={{ transitionDuration: `${v.s}s` }} aria-hidden="true" />; };

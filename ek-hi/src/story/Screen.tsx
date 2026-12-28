import { signal, type ReadonlySignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { late, skip, veil, way } from "../app/director";
import { I } from "../app/icons";
import { lost } from "../app/phone";
import { mode, quiet } from "../app/state";
import { LEGS, START, TOTAL, type Place, type Tag } from "./film";

/* What stands on the picture while the film runs: a sentence on the salt, what is being counted, and how far she is. */
/** every word stands up like a tile */
export const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} style={{ "--i": i }}>{w} </span>)}</>;
export const N = new Intl.NumberFormat("en-US");
/** where the words go, and what is counted; the director writes it down for every picture */
export const place = signal<Place>("below"), tagN = signal(""), tagU = signal(""), dark = signal(false);
export function tell(p: Place, t: Tag | null) { if (place.value !== p) place.value = p; const n = t ? N.format(t.n) : ""; if (t && tagN.value !== n) tagN.value = n; const u = t ? t.unit : ""; if (tagU.value !== u) tagU.value = u; }
/** a tile that lies on its side: a number on one half, what it counts on the other */
export const Count = ({ n, unit, on = true }: { n: ReadonlySignal<string> | string; unit: string; on?: boolean }) => <p class={`tl ct${on ? "" : " off"}`} aria-hidden={!on}><b>{n}</b><i /><small>{unit}</small></p>;
export const Loud = () => <button type="button" class="tl rd" onClick={() => (quiet.value = !quiet.value)} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button>;

/** a row of tiles that falls while she goes on */
const ROW = 44;
function Row() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { let on = true, was = -1; const go = () => { if (!on) return; requestAnimationFrame(go); const p = Math.floor(((way.value?.pos ?? 0) / TOTAL) * (ROW + .999)); if (p === was) return; const c = el.current?.children; if (c) for (let i = 0; i < c.length; i++) c[i].classList.toggle("on", i < p); was = p; }; go(); return () => { on = false; }; }, []);
  const marks = START.slice(1).map((s) => Math.round((s / TOTAL) * ROW)); return <div class="rw" ref={el} aria-hidden="true">{Array.from({ length: ROW }, (_, i) => <i key={i} class={marks.includes(i) ? "m" : ""} />)}</div>;
}
export function FilmScreen() {
  const w = way.value, m = mode.value, fly = m === "fly" && !!w, told = fly ? w!.told.value : null, s = told ?? (fly ? w!.say.value : null), id = fly ? w!.leg.value : "title", tip = fly && !told ? w!.tip.value : null, was = useRef(""), unit = tagU.value, last = useRef(""), hint = fly && id === "title" && !w!.moved.value && w!.say.value?.from === -1, text = s?.text ?? "", key = s?.key ?? "none", where = told ? (place.value === "above" ? "above" : "below") : place.value;
  if (tip) was.current = tip; if (unit) last.current = unit; void LEGS;
  return (
    <div class={`fm ${m} l-${id} at-${where}${text ? " words" : ""}`} data-air="1">
      <div class="fm-mist" />
      <header class="hd"><Count n={tagN} unit={last.current} on={fly && !!unit} /><span class="hd-b"><Loud /><button type="button" class="tl rd t" onClick={skip}>Skip</button></span></header>
      <div class="fm-say">
        <div class={`say${told ? " told" : ""}${text.length < 6 ? " big" : ""}`} role="status" key={key}>{text && <p dir="auto"><Words text={text} /></p>}{s?.sub && <small dir="auto">{s.sub}</small>}</div>
        <p class={`tip${tip ? " on" : ""}`} aria-hidden={!tip}><I n="finger" s={18} />{was.current}</p>
        {hint && <p class="hint"><i />Scroll</p>}
        {fly && w!.waiting.value && <p class="wait">One moment, more tiles are coming</p>}{lost.value && <p class="wait">One moment, everything stands up again</p>}
      </div>
      {fly && <Row />}{late.value && <p class="wait mid">One moment</p>}
    </div>
  );
}
export const Veil = () => { const v = veil.value; return <div class={`veil${v.on ? " on" : ""}`} style={{ transitionDuration: `${v.s}s` }} aria-hidden="true" />; };

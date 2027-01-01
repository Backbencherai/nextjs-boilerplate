import { useEffect, useRef, useState } from "preact/hooks";
import { dark, film, flick, late, place, skip, veil, visit, waiting, words } from "../app/director";
import { I } from "../app/icons";
import { lost } from "../app/phone";
import { play } from "../app/sound";
import { flicked } from "../app/touch";
import { mouse, quiet } from "../app/state";
import type { Words as W } from "./opening";

/* What stands on the picture while the film runs: one sentence at a time. Every word drops in and gives way a little, like
   everything else in here. */
export const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} style={{ "--i": i }}>{w} </span>)}</>;
export const Loud = () => <button type="button" class="kn" onClick={() => { quiet.value = !quiet.value; }} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button>;
/** the name of the film is written without the dot on its i: that one is still on its way */
const Title = () => <p class="ttl" aria-label="Bindu"><span aria-hidden="true">B<i class="io">ı</i>ndu</span></p>;
function Line({ w, out }: { w: W; out?: boolean }) { return <div class={`say${w.big ? " big" : ""}${out ? " out" : ""}`} aria-hidden={out}>{w.big ? (w.line === "Bindu" ? <Title /> : <p class="ttl"><Words text={w.line} /></p>) : <p><Words text={w.line} /></p>}{w.under && <small>{w.under}</small>}</div>; }
type Said = W & { id: number };
/** the colours of the pieces, one for every place */
const PEGS = ["#22408f", "#1f7f45", "#e8701a", "#0f8480", "#f08fa6", "#6fb4dc", "#6c2c5e", "#8ccba4", "#f0a60c"], NAMES = ["the book", "the crossing", "the carrom board", "the record player", "the house", "the sea", "the garba", "the rain", "her name"];
export function FilmScreen() {
  const w = words.value, [was, gone] = useState<Said | null>(null), now = useRef<Said | null>(null), n = place.value, wait = waiting.value, [hint, tell] = useState(false);
  useEffect(() => { const q = now.current; now.current = w; if (q && q.id !== w?.id) { gone(q); const t = setTimeout(() => gone((x) => (x?.id === q.id ? null : x)), 420); return () => clearTimeout(t); } }, [w?.id]);
  useEffect(() => { tell(false); if (!wait || flicked.times > 1) return; const t = setTimeout(() => tell(true), 900); return () => clearTimeout(t); }, [wait]);
  return (
    <div class={`fm${dark.value ? " dark" : ""}${n < 0 ? " t" : ""}`} data-air="1">
      <header class="hd"><Loud /><button type="button" class="kn t" onClick={skip}>Skip</button></header>
      <div class="fm-say" role="status">{was && was.id !== w?.id && <Line key={was.id} w={was} out />}{w && <Line key={w.id} w={w} />}</div>
      <button type="button" class={`hint${hint ? " on" : ""}`} tabIndex={hint ? 0 : -1} aria-hidden={!hint} onClick={() => { flicked.times++; flick(); }}><i /><span>{mouse ? "Click the dot, or press the space bar" : "Flick the dot"}</span></button>
      {n >= 0 && <nav class={`pegs${hint ? " off" : ""}`} aria-label="Places">{film.places.map((_, i) => <button type="button" key={i} class={i < n ? "past" : i === n ? "now" : ""} aria-label={`To ${NAMES[i]}`} aria-current={i === n} style={{ "--c": PEGS[i] }} onClick={() => { if (i !== n) { play("tap"); visit(i); } }}><i /></button>)}</nav>}
      {lost.value ? <p class="wait">One moment, somebody bumped into the table</p> : late.value && <p class="wait">One moment, the paint is still wet</p>}
    </div>
  );
}
export const Veil = () => { const v = veil.value; return <div class={`veil${v.on ? " on" : ""}${dark.value ? " dark" : ""}`} style={{ transitionDuration: `${v.s}s` }} aria-hidden="true" />; };

import { useEffect, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { calm } from "../app/state";
import { letters, us } from "../content";
import { instant } from "../photos";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { Sheet } from "./parts";

const TONE = ["#8f1222", "#1f3487", "#0f5f42", "#5f2374", "#b0601b", "#b22a57"];
const Seal = () => <svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 4c7-1 11 3 17 5s12 5 14 12 1 11 3 18-1 13-6 18-7 12-15 14-11 1-18 3-13-2-18-7S6 58 5 50s2-11 1-18 3-12 8-16 9-7 14-9 7-3 12-3z" fill="url(#wax)" /><circle cx="40" cy="39.500" r="25" fill="none" stroke="#7a4710" stroke-opacity=".55" stroke-width="2.200" /><circle cx="40" cy="40.800" r="25" fill="none" stroke="#fff3d2" stroke-opacity=".6" stroke-width="1.100" /><path d="M40 55.500S27 47 27 37.300a7.200 7.200 0 0113-4.300 7.200 7.200 0 0113 4.300C53 47 40 55.500 40 55.500z" fill="#c98d3c" stroke="#7a4710" stroke-width="1.300" /><path d="M31.500 38.500c-.6-3.500 2.500-6.200 5.500-4.200" fill="none" stroke="#fff3d2" stroke-width="2" stroke-linecap="round" /><path d="M13 24c5-9 14-14 25-14" fill="none" stroke="#fffbe8" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" /></svg>;
/** an envelope of silk, closed with gold wax */
const Env = ({ i }: { i: number }) => <span class="ev" style={{ "--c": TONE[i % 6] }} aria-hidden="true">
  <svg class="ev-b" viewBox="0 0 300 204"><rect x="1" y="1" width="298" height="202" rx="9" fill="var(--c)" /><rect x="1" y="1" width="298" height="202" rx="9" fill="#0007" /><path d="M10 8h280L150 118z" fill="url(#line)" /></svg><b class="ev-p" />
  <svg class="ev-f" viewBox="0 0 300 204"><path d="M1 10L142 110q8 6 16 0L299 10v185q0 8-8 8H9q-8 0-8-8z" fill="var(--c)" /><path d="M1 10L142 110q8 6 16 0L299 10v185q0 8-8 8H9q-8 0-8-8z" fill="url(#silk)" /><path d="M5 201L128 101M295 201L172 101" stroke="#0004" stroke-width="2" /><path d="M5 202.500L128 102.500M295 202.500L172 102.500" stroke="#fff2" stroke-width="1" /></svg>
  <span class="ev-t"><svg viewBox="0 0 300 204"><path d="M9 1h282q9 0 4 7L160 122q-10 8-20 0L5 8Q0 1 9 1z" fill="var(--c)" /><path d="M9 1h282q9 0 4 7L160 122q-10 8-20 0L5 8Q0 1 9 1z" fill="url(#flap)" /><path d="M5 8L140 122q10 8 20 0L295 8" fill="none" stroke="#f1cb84" stroke-width="1.600" stroke-opacity=".85" /></svg><svg class="in" viewBox="0 0 300 204"><g transform="matrix(1 0 0 -1 0 204)"><path d="M9 1h282q9 0 4 7L160 122q-10 8-20 0L5 8Q0 1 9 1z" fill="var(--c)" /><path d="M22 1h256L156 107q-6 5-12 0z" fill="url(#line)" /></g></svg></span>
  <i class="ev-s l"><Seal /></i><i class="ev-s r"><Seal /></i></span>;
/** six letters for six moments, and maybe one that somebody wrote by hand */
export function LettersPage({ n }: { n?: number }) {
  const [open, setOpen] = useState<number | null>(n ?? null), [step, setStep] = useState(0), [read, setRead] = useState<number[]>(() => load("dd-read", [])), top = useRef<HTMLDivElement>(null), l = open === null ? null : letters[open];
  useEffect(() => {
    if (open === null) return; if (calm.value) { setStep(5); return; } setStep(0); const at: [number, number, string?][] = [[40, 1], [620, 2, "lock"], [980, 3, "fold"], [1500, 4, "page"], [2150, 5]]; const t = at.map(([ms, s, sound]) => setTimeout(() => { setStep(s); if (sound) play(sound, .8); if (s === 2) buzz([18, 30, 12]); if (s === 5) top.current?.focus({ preventScroll: true }); }, ms)); return () => t.forEach(clearTimeout);
  }, [open]);
  const take = (i: number) => { play("tap"); setOpen(i); const r = [...new Set([...read, i])]; setRead(r); save("dd-read", r); }, put = () => { play("page"); setStep(0); setOpen(null); };
  return (
    <Sheet name="Letters" class="ls">
      <svg width="0" height="0" class="defs" aria-hidden="true"><defs><radialGradient id="wax" cx=".34" cy=".24" r=".95"><stop offset="0" stop-color="#fff0c4" /><stop offset=".35" stop-color="#e8b65e" /><stop offset=".78" stop-color="#b9782a" /><stop offset="1" stop-color="#744209" /></radialGradient><linearGradient id="silk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff2e" /><stop offset=".35" stop-color="#ffffff05" /><stop offset=".6" stop-color="#ffffff1c" /><stop offset="1" stop-color="#00000059" /></linearGradient><linearGradient id="flap" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#ffffff30" /><stop offset=".6" stop-color="#ffffff08" /><stop offset="1" stop-color="#00000047" /></linearGradient><pattern id="line" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="15" height="15" fill="#c8923f" /><path d="M7.500 1.500L13.500 7.500L7.500 13.500L1.500 7.500z" fill="none" stroke="#f6d796" stroke-width="1.100" /><circle cx="7.500" cy="7.500" r="1.500" fill="#8f1222" /></pattern></defs></svg>
      <div class="ls-g" inert={open !== null}><p class="ls-h">Open one when it's true.</p><ul>{letters.map((q, i) => <li key={q.when} class={q.own ? "own" : ""}><button type="button" class={read.includes(i) ? "was" : ""} onClick={() => take(i)}><Env i={i} /><span>{q.own ? `from ${us.from}, for right now` : `when ${q.when}`}</span></button></li>)}</ul></div>
      {l && open !== null && <div class={`lt s${step}`}>
        <div class="lt-e"><Env i={open} /></div>
        <div class="lt-p" tabIndex={-1} ref={top} role="document" aria-label={l.own ? `A letter from ${us.from}` : `Open when ${l.when}`}><div class="lt-i">{step >= 5 && <><p class="lt-w">{l.own ? `Dear ${us.her},` : `For when ${l.when}`}</p>{l.text.map((q, i) => <p key={i} style={{ "--i": i }}>{q.replaceAll("{pet}", us.pet)}</p>)}<p class="lt-s" style={{ "--i": l.text.length }}>{us.from}</p>{l.photo && <figure class="lt-f" style={{ "--i": l.text.length + 1 }}><Pic id={l.photo} box={instant(l.photo)} h={760} now /></figure>}</>}</div></div>
        <button type="button" class="go two lt-x" onClick={put}><I n="letter" s={20} />Put it back</button>
      </div>}
    </Sheet>
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, calm, go, shiver } from "../app/state";
import { letters, us, type Letter } from "../content";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { ratio } from "../photos";
import { Band } from "../world/band";
import { CLOTH, Room, useDialog, type Hue } from "./parts";

const HUES: Hue[] = ["red", "green", "gold", "pink", "blue", "leaf"];
/** where the dots of a tile are, for every number */
const PIPS: number[][] = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const Pips = ({ n }: { n: number }) => <svg class="pp" viewBox="0 0 90 90" aria-hidden="true">{PIPS[n].map((k) => { const x = 18 + (k % 3) * 27, y = 18 + Math.floor(k / 3) * 27; return <g key={k}><circle cx={x} cy={y} r="10.400" class="pp-r" /><circle cx={x} cy={y} r="8.800" class="pp-i" /><ellipse cx={x - 2.300} cy={y - 3} rx="3.600" ry="2.200" class="pp-g" /></g>; })}</svg>;
const Seal = () => <svg class="pp" viewBox="0 0 90 90" aria-hidden="true"><path d="M45 74S14 55 14 34a16.500 16.500 0 0131-8 16.500 16.500 0 0131 8c0 21-31 40-31 40z" class="pp-i" stroke-width="2.400" /></svg>;
/** the face of a tile: how many, and when to open it */
function Front({ l, i, was }: { l: Letter; i: number; was?: boolean }) { return <><span class="lb-a">{l.own ? <Seal /> : <Pips n={i % 6 + 1} />}</span><i class="pin" /><span class="lb-b"><small>{l.own ? `From ${us.from}` : was ? "Still true when" : "Open when"}</small><b>{l.own ? "right now" : l.when}</b></span></>; }
/** a narrow strip of woven tiles */
export function Weave({ hue, n = 5 }: { hue: Hue; /** how many rows */ n?: number }) {
  const cv = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = cv.current!, make = () => { const W = c.clientWidth, H = c.clientHeight, k = Math.min(3, devicePixelRatio || 1); if (W) new Band(c, Math.round(W * k), Math.round(H * k), (H * k) / n / .923, CLOTH[hue], "", { mid: 0, px: 10, wide: 1 }).draw(1e9); }; make(); const o = new ResizeObserver(make); o.observe(c); return () => o.disconnect(); }, [hue]); return <canvas class="wv" ref={cv} aria-hidden="true" />;
}
/** it stands up in front of her, opens at the groove, and there it is */
function Reading({ n, i }: { n: number; i: number }) {
  const l = letters[n], el = useDialog<HTMLElement>(), [step, setStep] = useState(calm.value ? 3 : 0), sheet = useRef<HTMLDivElement>(null), hue = HUES[i % 6];
  useEffect(() => {
    if (calm.value) return; const at: [number, number, string?, number?][] = [[820, 1, "lift", .9], [1300, 2, "paper", .9], [2000, 3]];
    const t = at.map(([ms, s, sound, k]) => setTimeout(() => { setStep((v) => Math.max(v, s)); if (sound) play(sound, k); if (s === 1 && shiver.value) buzz([12, 40, 8]); if (s === 3) sheet.current?.focus({ preventScroll: true }); }, ms)); const first = setTimeout(() => play("knock", .8), 330); return () => { t.forEach(clearTimeout); clearTimeout(first); };
  }, []);
  return <section class={`lt s${step}`} role="dialog" aria-modal="true" aria-label={l.own ? `A letter from ${us.from}` : `Open when ${l.when}`} tabIndex={-1} ref={el} onClick={() => { if (step < 2) { setStep(2); setTimeout(() => setStep(3), 500); } }}>
    {step < 3 && <div class="lt-b" aria-hidden="true"><div class={`lb ${hue}`}><i class="lt-in" /><span class="lt-l a"><span class="lb"><Front l={l} i={i} /></span></span><span class="lt-l b"><span class="lb"><Front l={l} i={i} /></span></span></div></div>}
    {step >= 2 && <div class="lt-g"><div class="lt-p" tabIndex={-1} ref={sheet}><Weave hue={hue} />
      <div class="lt-t"><h2>{l.own ? `Dear ${us.her},` : `For when ${l.when}`}</h2>{l.text.map((q, k) => <p key={k} style={{ "--i": k }}>{q.replaceAll("{pet}", us.pet || us.her)}</p>)}<p class="lt-s" style={{ "--i": l.text.length }}>{us.from}</p>
      {l.photo && <figure class={`tl${ratio(l.photo) > 1 ? " w" : ""}`} style={{ "--i": l.text.length + 1 }}><Pic id={l.photo} h={900} now /></figure>}</div><Weave hue={hue} />
    </div><button type="button" class="tl bt" onClick={() => { play("page"); back(); }}><I n="letter" s={20} />Put it back</button></div>}
  </section>;
}
/** six letters for six moments, and maybe one that somebody wrote by hand */
export function LettersPage({ n }: { n?: number }) {
  const own = letters.findIndex((l) => l.own), no = (i: number) => (own >= 0 && i > own ? i - 1 : i), [read, set] = useState<number[]>(() => load("eh-read", []));
  const take = (i: number) => { play("topple", .9); if (shiver.value) buzz(8); const r = [...new Set([...read, i])]; set(r); save("eh-read", r); go({ id: "letters", n: i }); };
  return <><div inert={n !== undefined}><Room name="Letters" hue="gold" class="ls"><p class="lead">There's a letter in each of these. Open one when it's true.</p>
    <ul class="lbs">{letters.map((l, i) => <li key={l.when}><button type="button" class={`lb ${HUES[no(i) % 6]}${read.includes(i) ? " was" : ""}`} style={{ "--i": i }} onClick={() => take(i)}><Front l={l} i={no(i)} was={read.includes(i)} /></button></li>)}</ul>
  </Room></div>{n !== undefined && letters[n] && <Reading key={n} n={n} i={no(n)} />}</>;
}

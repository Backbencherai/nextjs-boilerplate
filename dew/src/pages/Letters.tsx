import { useEffect, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, calm, go, shiver } from "../app/state";
import { letters, us, type Letter } from "../content";
import { url } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { ratio } from "../photos";
import { Room, useDialog } from "./parts";

/* Envelopes that lay in the grass over night: every one is closed with one drop of dew. A finger is enough to open it. */
/** pictures of paper; they come out of the file like every other picture */
export function useArt(names: string[]) { const [all, set] = useState<Record<string, string>>({}); useEffect(() => { let here = true; void Promise.all(names.map(async (n) => [n, await url(`/art/${n}.webp`)] as const)).then((l) => { if (here) set(Object.fromEntries(l)); }).catch(() => {}); return () => { here = false; }; }, []); return all; }
const Caption = ({ l, was }: { l: Letter; was?: boolean }) => <span class="ev-t"><small>{l.own ? `From ${us.from}` : was ? "Still true when" : "Open when"}</small><b>{l.own ? "right now" : l.when}</b></span>;
/** the drop lets go, the flap goes up, the paper comes out, and there it is */
function Reading({ n, i, art }: { n: number; i: number; art: Record<string, string> }) {
  const l = letters[n], el = useDialog<HTMLElement>(), [step, setStep] = useState(calm.value ? 5 : 0), sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm.value) return; const at: [number, number, string?, number?][] = [[620, 1, "drop", 1], [1080, 2, "paper", .8], [1620, 3, "paper", 1], [2250, 4], [2900, 5]];
    const t = at.map(([ms, s, sound, k]) => setTimeout(() => { setStep((v) => Math.max(v, s)); if (sound) play(sound, k); if (s === 1 && shiver.value) buzz([7, 34, 12]); if (s === 5) sheet.current?.focus({ preventScroll: true }); }, ms)); return () => t.forEach(clearTimeout);
  }, []);
  const hurry = () => { if (step < 4) { setStep(4); setTimeout(() => setStep(5), 520); } };
  return <section class={`lt s${step}`} role="dialog" aria-modal="true" aria-label={l.own ? `A letter from ${us.from}` : `Open when ${l.when}`} tabIndex={-1} ref={el} onClick={hurry}>
    {step < 5 && <div class="lt-b" aria-hidden="true"><div class="lt-e"><img class="e-k" src={art["env-back"]} alt="" /><i class="e-i"><img src={art["env-inside"]} alt="" /></i><i class="e-p"><b>{l.own ? `Dear ${us.her},` : `For when ${l.when}`}</b></i><img class="e-f" src={art["env-pocket"]} alt="" /><i class="e-l"><img src={art["env-flap"]} alt="" /></i><img class="e-c" src={art[`env-${i % 6}`]} alt="" /><img class="e-d" src={art[`env-${i % 6}`]} alt="" />{[0, 1, 2, 3, 4, 5, 6].map((k) => <i key={k} class="e-s" style={{ "--k": k }} />)}</div></div>}
    {step >= 4 && <div class="lt-g"><div class="lt-p" tabIndex={-1} ref={sheet}>
      <div class="lt-t"><h2>{l.own ? `Dear ${us.her},` : `For when ${l.when}`}</h2>{l.text.map((q, k) => <p key={k} style={{ "--i": k }}>{q.replaceAll("{pet}", us.pet || us.her)}</p>)}<p class="lt-s" style={{ "--i": l.text.length }}>{us.from}</p>
      {l.photo && <figure class={ratio(l.photo) > 1 ? "w" : ""} style={{ "--i": l.text.length + 1 }}><Pic id={l.photo} h={900} now /></figure>}</div>
    </div><button type="button" class="bt" onClick={() => { play("page"); back(); }}><I n="letter" s={20} />Put it back</button></div>}
  </section>;
}
/** six letters for six moments, and maybe one that somebody wrote by hand */
export function LettersPage({ n }: { n?: number }) {
  const own = letters.findIndex((l) => l.own), no = (i: number) => (own >= 0 && i > own ? i - 1 : i), [read, set] = useState<number[]>(() => load("dew-read", [])), art = useArt(["env-0", "env-1", "env-2", "env-3", "env-4", "env-5", "env-back", "env-pocket", "env-flap", "env-inside"]);
  const take = (i: number) => { play("in", .6); if (shiver.value) buzz(8); const r = [...new Set([...read, i])]; set(r); save("dew-read", r); go({ id: "letters", n: i }); }, open = n !== undefined && !!letters[n];
  return <><div class={open ? "under" : ""} inert={open}><Room name="Letters" class="ls"><p class="lead">They were out all night, so each one is closed with a drop. Open one when it's true.</p>
    <ul class="evs">{letters.map((l, i) => <li key={l.when} style={{ "--i": i }}><button type="button" class={`ev${read.includes(i) ? " was" : ""}`} onClick={() => take(i)}><span class="ev-e">{art["env-0"] && <img src={art[`env-${no(i) % 6}`]} alt="" />}</span><Caption l={l} was={read.includes(i)} /></button></li>)}</ul>
  </Room></div>{open && <Reading key={n} n={n!} i={no(n!)} art={art} />}</>;
}

import { useEffect, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, calm, go } from "../app/state";
import { letters, us, type Letter } from "../content";
import { instant } from "../photos";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { Room, skyNow, Stamp, useArt, useDialog } from "./parts";

const TINT = ["#fdf5e4", "#fde8ec", "#e6f1fb", "#fdf0cd"];
/** the round mark of the post office up here */
const Mark = () => <svg class="ml-m" viewBox="0 0 150 80" aria-hidden="true"><defs><path id="ring" d="M40 40m-26 0a26 26 0 1 1 52 0a26 26 0 1 1 -52 0" /></defs><g fill="none" stroke="#1d2f66" stroke-width="1.700"><circle cx="40" cy="40" r="35" /><circle cx="40" cy="40" r="21" stroke-width="1.100" />{[20, 32, 44, 56].map((y) => <path key={y} d={`M74 ${y}q9-7 18 0t18 0t18 0t18 0`} />)}</g><text font-family="Laila" font-weight="600" font-size="9.200" fill="#1d2f66" letter-spacing="1.100"><textPath href="#ring" startOffset="3">HAWAI MAHAL · ABOVE</textPath></text><text x="40" y="38" text-anchor="middle" font-family="Yatra" font-size="11" fill="#1d2f66">22000</text><path d="M40 53s-7-4.300-7-9a3.900 3.900 0 017-2.300 3.900 3.900 0 017 2.300c0 4.700-7 9-7 9z" fill="#1d2f66" /></svg>;
/** a letter that came by balloon */
function Front({ l, i, was }: { l: Letter; i: number; was?: boolean }) {
  return <span class="ml-f" style={{ "--p": TINT[i % 4] }}><span class="ml-l"><b>हवाई डाक</b>By balloon</span><Mark /><Stamp class="ml-s" /><span class="ml-a"><b>{us.pet || us.her}</b>{l.own ? <em>from {us.from}, for right now</em> : <><small>{was ? "Still true when" : "Open when"}</small><em>{l.when}</em></>}</span></span>;
}
function Back({ i }: { i: number }) {
  return <span class="ml-b" style={{ "--p": TINT[i % 4] }}><i class="ml-in" /><i class="ml-pp" /><i class="ml-pk" /><i class="ml-fl" /><svg class="ml-se" viewBox="0 0 60 60"><path d="M30 54S6 39 6 22A13 13 0 0130 13a13 13 0 0124 9c0 17-24 32-24 32z" fill="#d4123f" stroke="#fffaf0" stroke-width="4" /><path d="M14 23c-1-6 4-10 9-8" fill="none" stroke="#ff9db4" stroke-width="3" stroke-linecap="round" /></svg></span>;
}
/** it comes closer, turns around, opens, and there it is */
function Reading({ n }: { n: number }) {
  const l = letters[n], el = useDialog<HTMLElement>(), art = useArt({ "--sky": skyNow }), [step, setStep] = useState(calm.value ? 5 : 0), sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm.value) return; const at: [number, number, string?, number?][] = [[650, 1, "page", .8], [1350, 2, "pop", .35], [1850, 3, "paper", .9], [2500, 4, "page", .8], [3050, 5]];
    const t = at.map(([ms, s, sound, k]) => setTimeout(() => { setStep(s); if (sound) play(sound, k); if (s === 2) buzz([14, 30, 10]); if (s === 5) sheet.current?.focus({ preventScroll: true }); }, ms)); return () => t.forEach(clearTimeout);
  }, []);
  return <section class={`cr lt s${step}`} role="dialog" aria-modal="true" aria-label={l.own ? `A letter from ${us.from}` : `Open when ${l.when}`} tabIndex={-1} ref={el} style={art} onClick={() => { if (step < 4) setStep(4), setTimeout(() => setStep(5), 380); }}>
    {step < 5 && <div class="lt-e" aria-hidden="true"><div><Front l={l} i={n} /><Back i={n} /></div></div>}
    {step >= 4 && <div class="lt-g"><div class="lt-p" tabIndex={-1} ref={sheet} style={{ "--p": TINT[n % 4] }}>
      <header><Stamp /><p><b>हवाई महल</b>No. 22000, above the clouds</p></header>
      <h2>{l.own ? `Dear ${us.her},` : `For when ${l.when}`}</h2>{l.text.map((q, i) => <p key={i} style={{ "--i": i }}>{q.replaceAll("{pet}", us.pet || us.her)}</p>)}<p class="lt-s" style={{ "--i": l.text.length }}>{us.from}</p>
      {l.photo && <figure style={{ "--i": l.text.length + 1 }}><svg viewBox="0 0 24 60" aria-hidden="true"><path d="M7 18V44a5 5 0 0010 0V12a7.500 7.500 0 00-15 0v34" fill="none" stroke="#7d8796" stroke-width="2.400" stroke-linecap="round" transform="translate(2.500)" /></svg><Pic id={l.photo} box={instant(l.photo)} h={760} now /></figure>}
    </div><button type="button" class="go two" onClick={() => { play("page"); back(); }}><I n="letter" s={20} />Put it back</button></div>}
  </section>;
}
/** six letters for six moments, and maybe one that somebody wrote by hand */
export function LettersPage({ n }: { n?: number }) {
  const [read, set] = useState<number[]>(() => load("eh-read", []));
  const take = (i: number) => { play("tap"); buzz(8); const r = [...new Set([...read, i])]; set(r); save("eh-read", r); go({ id: "letters", n: i }); };
  return <><div inert={n !== undefined}><Room name="Letters" hue="sand" class="ls"><p class="ph-h">There's post for you. Open one when it's true.</p>
    <ul class="ml">{letters.map((l, i) => <li key={l.when} style={{ "--t": `${[-1.2, .9, -.6, 1.3, -.9, .7][i % 6]}deg` }}><button type="button" onClick={() => take(i)}><Front l={l} i={i} was={read.includes(i)} /></button></li>)}</ul>
  </Room></div>{n !== undefined && letters[n] && <Reading key={n} n={n} />}</>;
}

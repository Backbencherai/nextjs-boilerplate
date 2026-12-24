import { useEffect, useState } from "preact/hooks";
import { dance, film as says, home as words, moments, order, plot, sunLetter, universe, worlds, type WorldId } from "../content";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { landed } from "../app/director";
import { back, calm, go, nav, quiet } from "../app/state";
import { CODES, hush, speak, voiceFor } from "../app/voice";
import { play } from "../app/sound";
import { buzz } from "../lib/haptic";
import { LANGUAGES } from "../lib/languages";
import { photos } from "../photos";
import { Top } from "../pages/parts";
import { guest } from "../pages/yours/become";

/* For phones that cannot draw in three dimensions: the same story and the same worlds, made of light, photos and words. */

const upright = (id: string) => (id === "046" ? "046-up" : id);
/** a sky full of stars, painted once */
export function sky() {
  const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 620; c.height = 760; let q = 7; const r = () => (q = (q * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) { const s = .4 + Math.pow(r(), 7) * 1.7; g.globalAlpha = .25 + r() * .7; g.fillStyle = r() > .72 ? "#ffd9b0" : "#dce6ff"; g.beginPath(); g.arc(r() * 620, r() * 760, s, 0, 7); g.fill(); }
  document.documentElement.style.setProperty("--sky", `url(${c.toDataURL("image/png")})`);
}
export const Ball = ({ id, big }: { id: string; big?: boolean }) => <span class={`ball ${id}${big ? " big" : ""}`} aria-hidden="true">{id === "moments" && <Pic id={plot.dancers[0]} h={big ? 640 : 300} now />}<i /></span>;

/** what one sees while a sentence is said */
type Shot = [art: string, text: string, seconds: number];
const shots = (): Shot[] => [
  ["light", says.dawn[1].text, 4.6], ["pair", says.galaxies[0].text, 5], ["hole", says.hole[0].text, 4.6], ["halls", says.hall[0].text, 9.5], ["sun", `${says.birth[0].text} ${says.birth[1].text}`, 4.6], ["rings", says.birth[4].text, 4.8], ["earth", `${says.birth[5].text} ${says.birth[6].text}`, 4.8],
  ...(says.landing[2] ? [["cloth", says.landing[2].text, 6.5] as Shot] : []), ["stars", [says.landing[3]?.text, ...says.away.map((s) => s.text)].filter(Boolean).join(" "), 6.5],
];
export function FlatFilm() {
  const [all] = useState(shots), [i, set] = useState(0), [art, text, long] = all[i];
  useEffect(() => { play(["bang", "flare", "fall", "pass", "flare", "chime", "heart", "bang", "chime"][i] ?? "chime", .7); const t = setTimeout(() => (i + 1 < all.length ? set(i + 1) : landed()), long * 1000); return () => clearTimeout(t); }, [i]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") landed(); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  return (
    <main class="ff">
      <div class={`ff-a ${art}`} key={i} style={{ "--t": `${long}s` }}>
        {art === "pair" && <><i /><i /></>} {art === "hole" && <i />} {art === "light" && <i />} {(art === "sun" || art === "rings" || art === "earth") && <Ball id={art} big />}
        {art === "halls" && plot.hall.slice(0, 6).map((id, k) => <figure key={id} style={{ "--k": k }}><Pic id={upright(id)} h={620} now /></figure>)}
        {art === "cloth" && <figure><Pic id={sunLetter.photo} h={760} now /></figure>}
      </div>
      <p class="ff-t" key={`t${i}`} role="status" style={{ "--t": `${long}s` }}>{text}</p>
      <div class="ff-b"><button type="button" class="round" onClick={() => { quiet.value = !quiet.value; }} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button><button type="button" class="go two" onClick={() => landed()}>Skip</button></div>
    </main>
  );
}

const visit = (id: WorldId) => { play("tap"); go({ at: id, page: { id } as never }); };
export function FlatHome() {
  // two lights that blink are no page
  const all = order.filter((id) => !(guest && id === "earth"));
  return (
    <main class={`fl${nav.value.page ? " away" : ""}`} inert={!!nav.value.page}>
      <header class="tp"><h1 class="hm-n">{universe.name}</h1><button type="button" class="round" aria-label="Menu" onClick={() => { play("tap"); go({ page: { id: "menu" } }); }}><I n="menu" /></button></header>
      <h2>{words.title}</h2>
      <ol>{all.map((id) => <li key={id}><button type="button" onClick={() => visit(id)}><Ball id={id} /><span><b>{worlds[id].name}</b>{worlds[id].line}</span></button></li>)}</ol>
    </main>
  );
}

/** every photo with its sentence, one after another. The roof shows them on its cloth */
export function FlatPhotos({ roof }: { roof?: boolean }) {
  const [list] = useState(() => photos.filter((id) => moments[id])), [i, set] = useState(() => (roof ? Math.max(0, list.indexOf(sunLetter.photo)) : 0)), id = list[i], n = list.length, step = (d: number) => { play("pass", .6); set((i + d + n) % n); };
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); if (e.key === "Escape") back(); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [i]);
  return (
    <section class={`im moments${roof ? " cloth" : ""}`}>
      <Top name={roof ? worlds.earth.name : worlds.moments.name} />
      <figure class="fl-p" key={id}><Pic id={upright(id)} h={900} now alt={moments[id].title} /></figure>
      <div class="im-b" key={`t${id}`}><h2>{moments[id].title}</h2><p class="mo-t">{moments[id].text}</p></div>
      <div class="mo-n"><button type="button" class="round" aria-label="The photo before" onClick={() => step(-1)}><I n="prev" /></button><p>{i + 1} of {n}</p><button type="button" class="round" aria-label="The next photo" onClick={() => step(1)}><I n="next" /></button></div>
    </section>
  );
}

export function FlatDance() {
  const [r, set] = useState(0); let line = 0; dance.forEach(([n], k) => { if (r >= n) line = k; });
  return (
    <section class="im garba">
      <Top name={worlds.garba.name} />
      <figure class="fl-r"><span style={{ transform: `rotate(${r * 360}deg)` }} class={calm.value ? "" : "on"} /><Pic id={plot.dancers[r % plot.dancers.length]} h={760} box={1} now /></figure>
      <div class="im-b"><p class="sun-r" key={line} aria-live="polite">{dance[line][1]}</p><p class="im-s">Rounds danced: <b>{r}</b></p><div class="im-a"><button type="button" class="go" onClick={() => { set(r + 1); play("chime", r % 6); buzz(12); }}>One more round</button></div></div>
    </section>
  );
}

export function FlatRings() {
  const [q, find] = useState(""), [at, set] = useState(0), l = LANGUAGES[at], can = voiceFor(CODES[l.lang]); useEffect(() => hush, []);
  return (
    <section class="im rings">
      <Top name={worlds.rings.name} />
      <div class="ri-all">
        <div class="ri-w" key={at}><p class="ri-l" dir="auto">{l.text}</p><p class="im-s">{l.lang}. Number {at + 1} of 22,000</p>{can && <button type="button" class="go two" onClick={() => { play("tap"); speak(l.text, can, { rate: .84 }); }}><I n="sound" />Hear it</button>}</div>
        <label class="ri-q"><span class="sr">Search</span><input value={q} onInput={(e) => find(e.currentTarget.value)} placeholder="Search a language" /></label>
        <ul>{LANGUAGES.map((x, i) => [x, i] as const).filter(([x]) => `${x.lang} ${x.text}`.toLowerCase().includes(q.trim().toLowerCase())).map(([x, i]) => <li key={x.lang}><button type="button" class={i === at ? "on" : ""} onClick={(e) => { set(i); play("chime", i % 7); e.currentTarget.closest(".ri-all")?.scrollTo({ top: 0 }); }}><b dir="auto">{x.text}</b><span>{x.lang}</span></button></li>)}</ul>
      </div>
    </section>
  );
}

import { cases, curator, museum, rules, us } from "../content";
import { LANGUAGES } from "../lib/languages";
import { inside, show, toDoor } from "./director";
import { Hero } from "./Hero";
import { I } from "./icons";
import { Plan } from "./Plan";
import { play } from "./sound";
import { broken, open, quiet, type Screen } from "./state";
import { Wall } from "./Wall";
import { MiniDeed, MiniGuide, MiniPoster, MiniStudio } from "./Minis";

/* Outside again. The lake is still there, and she gets the map of the building: a folded leaflet
   that opens while she scrolls. */

/** the long wall with the whole collection: columns with one big picture or two small ones */
const WALL: [string, number][][] = [
  [["042", 0.8]], [["040", 0.42], ["041", 0.38]], [["038", 0.42], ["039", 0.36]], [["053", 0.8]], [["044", 0.30], ["043", 0.48]], [["054", 0.8]],
  [["059", 0.44], ["058", 0.38]], [["061", 0.76]], [["062", 0.38], ["060", 0.44]], [["063", 0.44], ["064", 0.38]], [["046", 0.74]], [["050", 0.42], ["051", 0.40]], [["052", 0.7]],
  [["049", 0.36], ["048", 0.40]], [["016", 0.8]], [["069", 0.44], ["015", 0.38]], [["047", 0.44], ["056", 0.40]], [["014", 0.8]], [["057", 0.46], ["055", 0.36]],
];

function Cases() {
  return (
    <div class="cs">
      {cases.map((c, i) => { const done = broken.value.includes(i); return (
        <button type="button" class={`cs-b ${done ? "broke" : ""}`} key={c.short} onClick={() => { play("tap"); open({ id: "case", n: i }); }}>
          <span class="cs-g" aria-hidden="true"><span class="cs-e"><i /></span>{done && <svg class="cs-h" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0H100V100H0zM52 20L41 27L33 22L30 38L18 44L27 55L20 70L36 69L43 84L55 73L68 82L70 64L84 58L73 46L79 31L63 33z" fill-rule="evenodd" /></svg>}</span>
          <span class="cs-t"><small>{done ? "Open. Read it again when" : "Break glass when"}</small>{c.when}</span>
        </button>
      ); })}
    </div>
  );
}

/** a strip of the 22,000 */
function Tiles() {
  const row = (from: number, dir: string) => <div class={`tl-r ${dir}`} key={from}>{[0, 1].map((k) => <span key={k}>{LANGUAGES.slice(from, from + 12).map((l) => <i key={l.lang}>{l.text}</i>)}</span>)}</div>;
  return <div class="tl" aria-hidden="true">{[0, 12, 24, 36, 48].map((f, i) => row(f, i % 2 ? "b" : ""))}</div>;
}

const Go = ({ to, children }: { to: Screen; children: string }) => <button class="btn gold" type="button" onClick={() => { play("page"); open(to); }}>{children}</button>;

export function Home() {
  const s = show.value;
  return (
    <main class="hm">
      <Hero />

      <div class="leaf">
        <section class="pn pn-map fold" id="map">
          <div class="toran" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i}><b /><b /><b /></i>)}</div>
          <header class="mast">
            <div class="mast-e" role="img" aria-label="An engraving of the museum" />
            <p>Visitor map and guide</p>
            <h2>{museum.name}</h2>
            <ul>{rules.map((r) => <li key={r}>{r}</li>)}</ul>
          </header>
          {s ? <div class="mapp">
            <Plan />
            <div class="mapp-l">
              <h3>Choose a room and you are standing in it</h3>
              <ol>
                {([["The golden letters", "Where it begins, in the dark", 0, 0], ["The long hall", "Works 1 to 10. Garba night, two gods, seven selfies", 1, 0], ["Carved in Light", "Works 11 to 17, seven slabs of marble", 2, 0], ["The Hall of 22,000 Mirrors", "Work 18. Bring one flame", 2, 34.6], ["The Next One", "A frame that waits for us", 3, 0], ["The lake", "Thirty lanterns, then 22,000", 3, 13.4]] as [string, string, number, number][]).map(([a, b, p, t]) => <li key={a}><button type="button" onClick={() => { play("page"); inside(p, t); }}><strong>{a}</strong><span>{b}</span></button></li>)}
              </ol>
            </div>
          </div> : <p class="mapp-no">This device cannot draw the palace itself, so the walk stays closed here. Everything else in the building is open. For the walk, open the museum on another device.</p>}
        </section>

        <section class="pn pn-wall fold" aria-labelledby="h-wall">
          <header><h2 id="h-wall">The collection</h2><p>Thirty works, one subject. Walk along the wall and touch a picture to come closer.</p></header>
          <Wall cols={WALL} />
        </section>

        <section class="pn pn-cases fold" aria-labelledby="h-cases">
          <header><h2 id="h-cases">In an emergency, break the glass</h2><p>Six letters for six kinds of days. You only need to break it once.</p></header>
          <Cases />
        </section>

        <section class="pn pn-word fold" aria-labelledby="h-word">
          <div class="word">
            <h2 id="h-word">{curator.title}</h2>
            {curator.text.map((t, i) => <p key={i} class={i ? "" : "first"}>{t}</p>)}
            <p class="word-s">{curator.sign}<small>{curator.under}</small></p>
          </div>
          <div class="word-f" aria-hidden="true" />
        </section>

        <section class="rooms" aria-label="More rooms">
          <article class="rm rm-studio fold"><MiniStudio /><div><h2>The portrait studio</h2><p>One frame in the building is still empty. Take the next picture right here and watch it being hung.</p><Go to={{ id: "studio" }}>Sit for a portrait</Go></div></article>
          <article class="rm rm-shop fold"><MiniPoster /><div><h2>The gift shop</h2><p>Exhibition posters, postcards, polaroids. Order a print and {us.from} brings it to you, personally.</p><Go to={{ id: "shop" }}>Look around</Go></div></article>
          <article class="rm rm-deed fold"><MiniDeed /><div><h2>The deed</h2><p>The building belongs to both of us, so it needs two signatures. They can come from two phones.</p><Go to={{ id: "deed" }}>Read and sign</Go></div></article>
          <article class="rm rm-guide fold"><MiniGuide /><div><h2>The audio guide</h2><p>Type the number next to a picture and it talks to you. Type 22000 and it plays our song.</p><Go to={{ id: "guide" }}>Pick one up</Go></div></article>
          <article class="rm rm-arch fold"><Tiles /><div><h2>The archive</h2><p>All 22,000 of them, one by one, in {LANGUAGES.length} languages. From far away they are a picture of us.</p><Go to={{ id: "archive" }}>Open the archive</Go></div></article>
        </section>

        <section class="pn pn-blue fold" aria-labelledby="h-blue">
          <div class="blue-e" aria-hidden="true" />
          <div class="blue-t"><h2 id="h-blue">You know somebody who deserves a museum too</h2><p>Two names, a few photos, a few words. The same palace builds itself for them, with their name in golden letters, and you get a link to send.</p><Go to={{ id: "make" }}>Build one for your person</Go></div>
        </section>

        <footer class="ft">
          <div class="ft-e" aria-hidden="true" />
          <dl><div><dt>Monday to Sunday</dt><dd>all night</dd></div><div><dt>Closed on</dt><dd>never</dd></div><div><dt>Lost and found</dt><dd>my heart, since the first day</dd></div></dl>
          <nav aria-label="Museum">
            {s && <button type="button" onClick={() => { play("page"); toDoor(); }}><I n="door" />Back to the entrance</button>}
            <button type="button" onClick={() => (quiet.value = !quiet.value)}><I n={quiet.value ? "mute" : "sound"} />{quiet.value ? "Turn the sound on" : "Turn the sound off"}</button>
            <button type="button" onClick={() => open({ id: "settings" })}><I n="gear" />Settings</button>
          </nav>
          <p>Built for {us.her}, by {us.from}, with 22,000 reasons.</p>
        </footer>
      </div>
    </main>
  );
}

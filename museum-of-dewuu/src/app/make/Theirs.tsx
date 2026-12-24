import { useState } from "preact/hooks";
import { curator, museum, rules, us, works } from "../../content";
import { copyText, shareLink } from "../../lib/share";
import { home, signs, way } from "../deed/keep";
import { inside, show, toDoor } from "../director";
import { Hero } from "../Hero";
import { I } from "../icons";
import { MiniDeed, MiniStudio } from "../Minis";
import { Plan } from "../Plan";
import { play } from "../sound";
import { open, quiet, type Screen } from "../state";
import { Wall } from "../Wall";
import { builder, guest } from "./become";
import { siteLink } from "./site";

const Go = ({ to, children }: { to: Screen; children: string }) => <button class="btn gold" type="button" onClick={() => { play("page"); open(to); }}>{children}</button>;

/** only for the person who built it and is looking whether it is right */
function Own() {
  const [note, setNote] = useState(""), h = home(), s = signs.value, url = h && (s.a || s.b ? way.sign(h, s) : siteLink(guest!.code));
  const send = async () => { if (!url) return; play("tap"); const r = await shareLink(`${us.from} built a museum for you, ${us.her}. It is open tonight:`, url); setNote(r === "shared" ? "It is on its way." : r === "copied" ? `Copied. Paste it in your chat with ${us.her}.` : ""); };
  return (
    <section class="pn-own" aria-label="Before you send it">
      <div><h2>Is everything right?</h2><p role="status">{note || (url ? `Then send it to ${us.her}. ${s.a ? "Your name is on the deed already." : "If you sign the deed first, it arrives with your name on it."}` : "Put the website online first, then this museum can travel as a link.")}</p></div>
      <div class="own-b">{url && <button class="btn wine" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {us.her}</button>}{url && <button class="btn line" type="button" onClick={async () => { play("tap"); setNote((await copyText(url)) ? "The link is copied." : "Could not copy it here, sorry."); }}><I n="link" s={19} />Copy the link</button>}<button class="btn line" type="button" onClick={() => { play("tap"); location.hash = "make"; }}><I n="pen" s={19} />Change something</button></div>
    </section>
  );
}

/* The map of a museum that somebody built for somebody else: the same palace with fewer rooms. */
export function Theirs() {
  const s = show.value, n = works.length - 1;
  return (
    <main class="hm theirs">
      <Hero />
      <div class="leaf">
        {builder() && <Own />}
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
                {([["The golden letters", "Where it begins, in the dark", 0, 0], ["The long hall", `Works 1 to ${n}, and one free hook`, 1, 0], ["The Next One", "A frame that waits for the two of you", 3, 0], ["The lake", "One lantern for every thought of you", 3, 13.4]] as [string, string, number, number][]).map(([a, b, p, t]) => <li key={a}><button type="button" onClick={() => { play("page"); inside(p, t); }}><strong>{a}</strong><span>{b}</span></button></li>)}
              </ol>
            </div>
          </div> : <p class="mapp-no">This device cannot draw the palace itself, so the walk stays closed here. Everything else in the building is open. For the walk, open the museum on another device.</p>}
        </section>

        <section class="pn pn-wall fold" aria-labelledby="h-wall">
          <header><h2 id="h-wall">The collection</h2><p>Touch a picture to come closer.</p></header>
          <Wall cols={works.slice(0, n).map((w) => [[w.hang[0].photo, 0.8]])} />
        </section>

        {curator.text.length > 1 && <section class="pn pn-word fold" aria-labelledby="h-word">
          <div class="word">
            <h2 id="h-word">{curator.title}</h2>
            {curator.text.map((t, i) => <p key={i} class={i ? "" : "first"}>{t}</p>)}
            <p class="word-s">{curator.sign}<small>{curator.under}</small></p>
          </div>
          <div class="word-f" aria-hidden="true" />
        </section>}

        <section class="rooms" aria-label="More rooms">
          <article class="rm rm-deed fold"><MiniDeed /><div><h2>The deed</h2><p>The building belongs to both of you, so it needs two signatures. They can come from two phones.</p><Go to={{ id: "deed" }}>Read and sign</Go></div></article>
          <article class="rm rm-studio fold"><MiniStudio /><div><h2>The portrait studio</h2><p>One frame in the building is still empty. Take the next picture right here and watch it being hung.</p><Go to={{ id: "studio" }}>Sit for a portrait</Go></div></article>
        </section>

        <section class="pn pn-blue fold" aria-labelledby="h-blue">
          <div class="blue-e" aria-hidden="true" />
          <div class="blue-t"><h2 id="h-blue">You know somebody who deserves a museum too</h2><p>Two names, a few photos, a few words. The same palace builds itself for them, and you get a link to send.</p><Go to={{ id: "make" }}>Build one for your person</Go></div>
        </section>

        <footer class="ft">
          <div class="ft-e" aria-hidden="true" />
          <dl><div><dt>Monday to Sunday</dt><dd>all night</dd></div><div><dt>Closed on</dt><dd>never</dd></div><div><dt>Lost and found</dt><dd>one heart, not going back</dd></div></dl>
          <nav aria-label="Museum">
            {s && <button type="button" onClick={() => { play("page"); toDoor(); }}><I n="door" />Back to the entrance</button>}
            <button type="button" onClick={() => (quiet.value = !quiet.value)}><I n={quiet.value ? "mute" : "sound"} />{quiet.value ? "Turn the sound on" : "Turn the sound off"}</button>
            <button type="button" onClick={() => open({ id: "settings" })}><I n="gear" />Settings</button>
          </nav>
          <p>Built for {us.her}, by {us.from}.</p>
        </footer>
      </div>
    </main>
  );
}

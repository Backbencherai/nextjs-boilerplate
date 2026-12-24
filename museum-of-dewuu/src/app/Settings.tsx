import { useState } from "preact/hooks";
import { song, us } from "../content";
import { room, save } from "../lib/store";
import { toDoor, show } from "./director";
import { I } from "./icons";
import * as music from "./music";
import { Scr } from "./Scr";
import { play } from "./sound";
import { calm, device, open, quiet, say } from "./state";
import { CUPBOARD } from "./studio/keep";

function Switch({ on, set, label, note }: { on: boolean; set: (v: boolean) => void; label: string; note: string }) {
  return <button type="button" role="switch" aria-checked={on} class="sw" onClick={() => { play("tap"); set(!on); }}><span><b>{label}</b><small>{note}</small></span><i aria-hidden="true" /></button>;
}
/** forgets everything this museum has written down on this phone */
async function forget() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(`mu-${room}`)) localStorage.removeItem(k);
  await new Promise<void>((ok) => { const r = indexedDB.deleteDatabase(CUPBOARD); r.onsuccess = r.onerror = r.onblocked = () => ok(); });
}

export function Settings() {
  const [sure, setSure] = useState(false), from = music.source.value;
  return (
    <Scr title="Settings" tone="t-set">
      <div class="se">
        <Switch on={!quiet.value} set={(v) => (quiet.value = !v)} label="Sound" note={from === "file" || from === "youtube" ? `${song.title}, footsteps, small bells` : "Music box, footsteps, small bells"} />
        <Switch on={calm.value} set={(v) => (calm.value = v)} label="Less movement" note="Pages and pictures change without animation" />
        {show.value && <button type="button" class="go" onClick={() => { play("page"); toDoor(); }}><span><b>Play the opening again</b><small>From the first light in the dark</small></span><I n="door" /></button>}
        <button type="button" class="go" onClick={() => { play("tap"); save("mu-hints", []); say("The guard will explain everything again."); }}><span><b>Show the hints again</b><small>How to walk, look closer and light the flame</small></span><I n="lens" /></button>
        <button type="button" class="go" onClick={() => { play("page"); open({ id: "make" }); }}><span><b>Build a museum for your person</b><small>Two names, a few photos, one link</small></span><I n="heart" /></button>
        <section><h2>What this museum knows</h2><p>Nothing. There is no account and no server behind it. Portraits, orders, signatures and wishes stay on this {device}, and they only travel when you send a link or a picture yourself.</p>
          {sure ? <div class="two"><button class="btn line" type="button" onClick={() => setSure(false)}>Keep it</button><button class="btn wine" type="button" onClick={() => void forget().then(() => location.reload())}>Yes, forget it all</button></div> : <button class="btn line" type="button" onClick={() => { play("tap"); setSure(true); }}>Forget everything on this {device}</button>}
          {sure && <p role="status">Your portraits, orders, the broken glass and the signatures on this {device} would be gone.</p>}
        </section>
        <p class="se-f">Made by {us.from}, for exactly one visitor.</p>
      </div>
    </Scr>
  );
}

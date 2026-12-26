import { useState } from "preact/hooks";
import { again } from "../app/director";
import { I, type Icon } from "../app/icons";
import * as music from "../app/music";
import { play } from "../app/sound";
import { back, calm, device, go, quiet, shiver, swap, type Page } from "../app/state";
import { song, us } from "../content";
import { buzz } from "../lib/haptic";
import { load, save, wipe } from "../lib/store";
import { Sheet } from "./parts";
import { builder, change } from "./yours/become";

const Switch = ({ on, set, children, hint }: { on: boolean; set: (v: boolean) => void; children: string; hint?: string }) => <button type="button" class="sw" role="switch" aria-checked={on} onClick={() => { set(!on); play("tap"); }}><span>{children}{hint && <small>{hint}</small>}</span><i /></button>;
export function MenuPage() {
  const [loud, set] = useState(load("dd-loud", 70)), [sure, ask] = useState(false), mine = builder();
  const Big = ({ n, t, children, to }: { n: Icon; t: string; children: string; to: () => void }) => <button type="button" class="mn-g" onClick={() => { play("tap"); to(); }}><i><I n={n} s={26} /></i><span><b>{t}</b>{children}</span></button>, open = (p: Page) => () => swap(p);
  return (
    <Sheet name="Menu" class="mn">
      <div class="mn-2">
        <div>
          <Big n="again" t="Once more" to={() => { back(); setTimeout(again, 320); }}>The whole heartbeat, from the first dhak to the second</Big>
          {mine ? <Big n="gem" t="Change it, or send it" to={change}>{`This is how ${us.her} will see it`}</Big> : <Big n="gem" t="Make one for your partner" to={open({ id: "yours" })}>Your names, your photos, your words, one link</Big>}
          <Big n="bag" t="Prints and orders" to={() => { go({ id: "prints" }); }}>Posters, postcards and polaroids of us</Big>
        </div>
        <div>
          <Switch on={!quiet.value} set={(v) => { quiet.value = !v; }}>Sound and music</Switch>
          <label class="mn-v"><span>How loud the music is</span><input class="rng" type="range" min="0" max="100" value={loud} disabled={quiet.value} onInput={(e) => { const v = Number(e.currentTarget.value); set(v); save("dd-loud", v); music.master(v / 70); }} style={{ "--v": `${loud}%` }} /></label>
          {device === "phone" && <Switch on={shiver.value} set={(v) => { shiver.value = v; if (v) buzz([30, 90, 18]); }} hint="The phone beats along in your hand">Heartbeat you can feel</Switch>}
          <Switch on={calm.value} set={(v) => { calm.value = v; }}>Less movement</Switch>
          <button type="button" class="mn-r" onClick={() => { if (!sure) { ask(true); play("no"); return; } void wipe().then(() => location.reload()); }}><span>{sure ? "Press again to erase names, photos and orders" : `Erase what this ${device} remembers`}</span><I n="trash" s={21} /></button>
        </div>
      </div>
      <p class="mn-s">Made for {us.her} by {us.from}. Photos you take, names you sign and orders stay on this {device}. {song.box ? "The music comes from a small music box." : `The song is ${song.title}.`}</p>
    </Sheet>
  );
}

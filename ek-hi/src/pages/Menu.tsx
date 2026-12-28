import { useState } from "preact/hooks";
import { again } from "../app/director";
import { I } from "../app/icons";
import * as music from "../app/music";
import { Art } from "../app/rooms";
import { play } from "../app/sound";
import { calm, device, quiet, shiver, swap, type Page } from "../app/state";
import { song, us } from "../content";
import { buzz } from "../lib/haptic";
import { load, save, wipe } from "../lib/store";
import { Room } from "./parts";
import { builder, change } from "./yours/become";

const Switch = ({ on, set, children, hint }: { on: boolean; set: (v: boolean) => void; children: string; hint?: string }) => <button type="button" class="sw" role="switch" aria-checked={on} onClick={() => { play("switch"); set(!on); }}><span>{children}{hint && <small>{hint}</small>}</span><i /></button>;
export function MenuPage() {
  const [loud, set] = useState(load("eh-loud", 70)), [sure, ask] = useState(false), to = (p: Page) => () => swap(p);
  const Big = ({ n, t, children, to: f }: { n: string; t: string; children: string; to: () => void }) => <button type="button" class="mn-g" onClick={() => { play("tap"); f(); }}><i><Art n={n} s={32} /></i><span><b>{t}</b>{children}</span><I n="next" s={18} /></button>;
  return <Room name="Settings" hue="white" class="mn">
    <div class="mn-2">
      <div class="mn-c">
        <Big n="again" t="Fly again" to={again}>From the first balloon, all the way up here</Big>
        {builder() ? <Big n="yours" t="Change it, or send it" to={change}>{`This is how ${us.her} will see it`}</Big> : <Big n="yours" t="Make one for your partner" to={to({ id: "yours" })}>Your names, your photos, your words, one link</Big>}
        <Big n="prints" t="Prints and orders" to={to({ id: "prints" })}>Posters, postcards and polaroids of us</Big>
      </div>
      <div class="mn-c">
        <Switch on={!quiet.value} set={(v) => { quiet.value = !v; }}>Sound and music</Switch>
        <label class="mn-v"><span>Music volume</span><input class="rng" type="range" min="0" max="100" value={loud} disabled={quiet.value} onInput={(e) => { const v = Number(e.currentTarget.value); set(v); save("eh-loud", v); music.master(v / 70); }} style={{ "--v": `${loud}%` }} /></label>
        {device === "phone" && <Switch on={shiver.value} set={(v) => { shiver.value = v; if (v) buzz([30, 60, 18]); }} hint="You can feel the thunder in your hand">The phone trembles along</Switch>}
        <Switch on={calm.value} set={(v) => { calm.value = v; }} hint="Goes straight to the palace, without the flight">Less movement</Switch>
        <button type="button" class="mn-r" onClick={() => { if (!sure) { ask(true); play("no"); return; } void wipe().then(() => location.reload()); }}><span>{sure ? "Press again to erase names, photos and orders" : `Erase what this ${device} remembers`}</span><I n="trash" s={21} /></button>
      </div>
    </div>
    <p class="mn-s">Built for {us.her} by {us.from}. Photos you take, names you sign and orders stay on this {device}. {song.box ? "The music comes from a small music box." : `The song is ${song.title}.`}</p>
  </Room>;
}

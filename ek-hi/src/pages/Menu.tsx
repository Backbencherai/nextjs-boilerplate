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
import { Flip, Room } from "./parts";
import { builder, change } from "./yours/become";

export function MenuPage() {
  const [loud, set] = useState(load("eh-loud", 70)), [sure, ask] = useState(false), to = (p: Page) => () => swap(p);
  const Big = ({ n, i, t, children, to: f }: { n: string; i: number; t: string; children: string; to: () => void }) => <li style={{ "--i": i }}><button type="button" class="tl mn-g" onClick={() => { play("tap"); f(); }}><span><Art n={n} s={50} /></span><i class="pin" /><span><b>{t}</b>{children}</span></button></li>;
  return <Room name="Settings" hue="night" class="mn">
    <div class="mn-2">
      <ul class="mn-l">
        <Big n="again" i={0} t="Play it again" to={again}>From the first small hi to the last tile</Big>
        {builder() ? <Big n="yours" i={1} t="Change it, or send it" to={change}>{`This is how ${us.her} will see it`}</Big> : <Big n="yours" i={1} t="Make one for your partner" to={to({ id: "yours" })}>Your names, your words, your photos, one link</Big>}
        <Big n="prints" i={2} t="Prints and orders" to={to({ id: "prints" })}>Posters, postcards and polaroids</Big>
      </ul>
      <div class="tg mn-c">
        <Flip on={!quiet.value} set={(v) => { quiet.value = !v; }}>Sound and music</Flip>
        <label class="mn-v"><span>Music volume</span><input class="rng" type="range" min="0" max="100" value={loud} disabled={quiet.value} onInput={(e) => { const v = Number(e.currentTarget.value); set(v); save("eh-loud", v); music.master(v / 70); }} style={{ "--v": `${loud}%` }} /></label>
        {device === "phone" && <Flip on={shiver.value} set={(v) => { shiver.value = v; if (v) buzz([30, 60, 18]); }} sub="You can feel the big ones fall">The phone trembles along</Flip>}
        <Flip on={calm.value} set={(v) => { calm.value = v; }} sub="Goes straight home, without the film">Less movement</Flip>
        <button type="button" class="mn-r" onClick={() => { if (!sure) { ask(true); play("no"); return; } void wipe().then(() => location.reload()); }}><span>{sure ? "Press again to erase names, photos and orders" : `Erase what this ${device} remembers`}</span><I n="trash" s={21} /></button>
      </div>
    </div>
    <p class="mn-s">Set up for {us.her} by {us.from}, one tile at a time. Photos you take, names you sign and orders stay on this {device}. {song.box ? "The music comes from a small music box." : `The song is ${song.title}.`}</p>
  </Room>;
}

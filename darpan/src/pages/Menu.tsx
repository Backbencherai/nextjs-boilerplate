import { useState } from "preact/hooks";
import { again, flat } from "../app/director";
import { I, type Icon } from "../app/icons";
import * as music from "../app/music";
import { play } from "../app/sound";
import { calm, device, quiet, shiver, swap, type Page } from "../app/state";
import { song, us } from "../content";
import { chosen } from "../home/home";
import { buzz } from "../lib/haptic";
import { load, save, wipe } from "../lib/store";
import { Hours } from "./Hours";
import { Flip, Room } from "./parts";
import { builder, change } from "./yours/become";

/** a row with a small round mirror in front of it */
const Row = ({ i, icon, name, children, to }: { i: number; icon: Icon; name: string; children: string; to: () => void }) => <li style={{ "--i": i }}><button type="button" class="mn-g" onClick={() => { play("tap"); to(); }}><i class="mir"><I n={icon} s={24} /></i><span><b>{name}</b>{children}</span><I n="next" s={20} /></button></li>;
export function MenuPage() {
  const [loud, set] = useState(load("darpan-loud", 70)), [sure, ask] = useState(false), to = (p: Page) => () => swap(p), made = builder();
  return <Room name="Settings" class="mn">
    <div class="mn-2">
      <ul class="mn-l">
        {!flat.value && <Row i={0} icon="flame" name="Play it again" to={again}>From the match to the good morning</Row>}
        {made ? <Row i={1} icon="pen" name="Change it, or send it" to={change}>{`This is how ${us.pet} will see it`}</Row> : <Row i={1} icon="mirror" name="Make one for your partner" to={to({ id: "yours" })}>Your names, your words, your photos, one link</Row>}
        <Row i={2} icon="print" name="Prints and orders" to={to({ id: "prints", orders: true })}>What was ordered, and how far it is</Row>
      </ul>
      <div class="mn-c">
        {!flat.value && <Hours label="In the hall it is" now={chosen.value} pick={(w) => (chosen.value = w)} />}
        <Flip on={!quiet.value} set={(v) => { quiet.value = !v; }}>Sound and music</Flip>
        <label class="mn-v"><span>Music volume</span><input class="rng" type="range" min="0" max="100" value={loud} disabled={quiet.value} onInput={(e) => { const v = Number(e.currentTarget.value); set(v); save("darpan-loud", v); music.master(v / 70); }} style={{ "--v": `${loud}%` }} /></label>
        {device === "phone" && <Flip on={shiver.value} set={(v) => { shiver.value = v; if (v) buzz([30, 60, 18]); }} sub="You can feel every small mirror">The phone trembles along</Flip>}
        <Flip on={calm.value} set={(v) => { calm.value = v; }} sub="Goes straight home, without the film">Less movement</Flip>
        <button type="button" class="mn-r" onClick={() => { if (!sure) { ask(true); play("no"); return; } void wipe().then(() => location.reload()); }}><span>{sure ? "Press again to erase photos, names and orders" : `Erase what this ${device} remembers`}</span><I n="trash" s={21} /></button>
      </div>
    </div>
    <p class="mn-s">Lit for {us.her}, by {us.from}. New photos, signed names and orders stay on this {device}. {song.box ? "The music comes from a small music box." : `The song is ${song.title}.`}</p>
  </Room>;
}

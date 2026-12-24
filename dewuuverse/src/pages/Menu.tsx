import { useState } from "preact/hooks";
import { song, universe, us } from "../content";
import { calm, go, quiet, swap } from "../app/state";
import * as music from "../app/music";
import { play } from "../app/sound";
import { I } from "../app/icons";
import { load, save, wipe } from "../lib/store";
import { Top, useDialog } from "./parts";

const Switch = ({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: string }) => <button type="button" class="sw" role="switch" aria-checked={on} onClick={() => { set(!on); play("tap"); }}><span>{children}</span><i /></button>;
export function MenuPage() {
  const el = useDialog<HTMLElement>(), [loud, set] = useState(load("dv-loud", 70)), [sure, ask] = useState(false);
  return (
    <section class="mn" role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} ref={el}>
      <Top name="Menu" />
      <div class="mn-b">
        <button type="button" class="mn-big" onClick={() => location.reload()}><I n="again" s={26} /><span><b>Start the universe again</b>The whole film, from nothing to us</span></button>
        <button type="button" class="mn-big" onClick={() => { play("tap"); swap({ at: "yours", page: { id: "yours" } }); }}><I n="heart" s={26} /><span><b>Make one for your partner</b>With your names, your photos, your words</span></button>
        <Switch on={!quiet.value} set={(v) => { quiet.value = !v; }}>Sound and song</Switch>
        <label class="mn-v"><span>How loud the song is</span><input type="range" min="0" max="100" value={loud} disabled={quiet.value} onInput={(e) => { const v = Number(e.currentTarget.value); set(v); save("dv-loud", v); music.master(v / 70); }} style={{ "--v": `${loud}%` }} /></label>
        <Switch on={calm.value} set={(v) => { calm.value = v; }}>Less movement</Switch>
        <button type="button" class="mn-row" onClick={() => { play("tap"); go({ page: { id: "prints", orders: true } }); }}><span>Photo prints and orders</span><I n="next" /></button>
        <button type="button" class="mn-row" onClick={() => { if (!sure) { ask(true); play("no"); return; } void wipe().then(() => location.reload()); }}><span>{sure ? "Press again to erase signatures, photos and orders on this device" : "Erase everything this device remembers"}</span><I n="trash" /></button>
        <p class="mn-s">{universe.name}, made for {us.her} by {us.from}. Photos you take, signatures and orders stay on this device. {song.box ? "The music is a small music box." : "The song is Jiya Dhadak Dhadak and plays from YouTube."}</p>
      </div>
    </section>
  );
}

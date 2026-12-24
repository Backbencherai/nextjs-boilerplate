import { signal } from "@preact/signals";
import { useEffect, useState } from "preact/hooks";
import { moments, us } from "../content";
import { theRoof } from "../app/ways";
import { back, go, nav } from "../app/state";
import { play } from "../app/sound";
import { stage } from "../app/director";
import { sendPicture } from "../lib/savepic";
import { I } from "../app/icons";
import { Top } from "./parts";

const hint = signal(true);
export function RoofPage() {
  const r = theRoof(), id = r.film.value, m = moments[id], here = r.seated.value;
  useEffect(() => { const key = (e: KeyboardEvent) => { if (nav.value.page?.id !== "earth") return; if (e.key === "ArrowRight") r.show(1); if (e.key === "ArrowLeft") r.show(-1); if (e.key === "Escape") back(); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []); useEffect(() => { if (id !== "038") hint.value = false; }, [id]);
  return (
    <section class={`im roof${here ? " here" : ""}`}>
      <Top name="Our roof"><button type="button" class={`round${r.dark.value ? " on" : ""}`} aria-pressed={r.dark.value} aria-label={r.dark.value ? "Lamps on" : "Lamps off"} onClick={() => r.light(r.dark.value)}><I n="bulb" /></button></Top>
      <div class="im-b">
        <div class="ro-t" key={id}><h2>{m?.title}</h2><p class="mo-t">{m?.text}</p></div>
        <div class="im-a"><button type="button" class="round" aria-label="The photo before" onClick={() => r.show(-1)}><I n="prev" /></button><button type="button" class="go" onClick={() => { play("tap"); go({ page: { id: "stars" } }); }}><I n="star" />Write in the stars</button><button type="button" class="round" aria-label="The next photo" onClick={() => r.show(1)}><I n="next" /></button></div>
      </div>
    </section>
  );
}
export function SkyPage() {
  const w = theRoof().wish, [text, set] = useState(w.text.value), [done, saved] = useState(""); const TRY = [us.pet, "22,000", "Come here", "Always you"];
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") back(); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  const send = (t: string) => { set(t); saved(""); void w.write(t); (document.activeElement as HTMLElement)?.blur(); };
  const keep = async () => { play("shutter"); const c = document.createElement("canvas"), from = stage.canvas; stage.draw(theRoof(), 1); c.width = from.width; c.height = from.height; const g = c.getContext("2d")!; g.drawImage(from, 0, 0); const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .93)); if (b) saved((await sendPicture(b, "our-sky.jpg")) === "none" ? "" : "Saved"); };
  return (
    <section class="im sky">
      <Top name="Our sky">{w.text.value && <button type="button" class="pill" onClick={() => void keep()}><I n={done ? "check" : "save"} /><span>{done || "Save"}</span></button>}</Top>
      <div class="im-b">
        <form class="sk-f" onSubmit={(e) => { e.preventDefault(); send(text); }}><label class="sr" for="sk">What should the stars say?</label><input id="sk" value={text} maxLength={32} autocomplete="off" onInput={(e) => set(e.currentTarget.value)} placeholder="What should the stars say?" /><button type="submit" class="go">Write it</button></form>
        <div class="sk-t">{TRY.map((t) => <button type="button" key={t} onClick={() => send(t)}>{t}</button>)}</div>
      </div>
    </section>
  );
}

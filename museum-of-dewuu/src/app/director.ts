import { effect, signal } from "@preact/signals";
import { museum, us } from "../content";
import { buzz } from "../lib/haptic";
import { save } from "../lib/store";
import { Show } from "../show/show";
import { file } from "../engine/assets";
import { crop, lanterns } from "../photos";
import { World } from "../show/world";
import * as music from "./music";
import { errand, type Errand } from "./errand";
import { free } from "./Label";
import { guest } from "./make/become";
import { SILK } from "./make/site";
import { awake, lost, remembers, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { play, unlock, mute } from "./sound";
import { lastShot } from "./studio/keep";
import { calm, mode, open, quiet, screen } from "./state";
import { touch } from "./touch";

/* Brings everything together: the ticket, the palace that is loading behind it, the evening
   itself, and the map at the end. */

export const show = signal<Show | null>(null);
/** this device cannot draw the palace: the museum is only a book then */
export const flat = signal(false);
/** the canvas can be seen; when a page lies on top of it nothing has to be drawn */
export const seen = signal(true);

const note = (t: string) => { const n = document.getElementById("note"); if (n) n.textContent = t; };

export async function start(canvas: HTMLCanvasElement, brought: Errand | null = null) {
  let world: World | null = null;
  if (tooHeavy()) flat.value = true;
  else try { world = new World(canvas, undefined, museum.word, museum.sign, !!guest); } catch { flat.value = true; }
  // somebody signed, or ordered something: then the evening can wait
  const job = brought ?? (guest ? null : await errand());
  const back = job || !world ? null : stoodAt();
  if (back) note("The lights went out for a moment. Tear it once more and you stand where you were.");
  if (job) { if (job.note) note(job.note); if (job.now) document.getElementById("tk")?.classList.add("gone"); }
  const host = document.getElementById("yt"); if (host) music.prepare(host);
  whenAway(music.away);
  mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "ticket") { if (q) music.stop(); else music.start(); } });

  let torn = false;
  const enter = () => { torn = true; unlock(); play("tear"); if (!quiet.value) { music.level(0.22, 0.1); music.start(); } };
  window.__tear = enter;
  if (document.documentElement.classList.contains("torn")) enter();

  if (world) {
    const w = world; w.free = free;
    // a new size clears the canvas, so the picture comes back in the same moment
    w.resize(); addEventListener("resize", () => { w.resize(); if (show.value?.playing && seen.value && mode.value !== "ticket") { show.value.tick(0); w.draw(); } });
    // everything arrives in the order in which it is needed
    const first = w.first(), silk = guest && SILK[guest.site.look]; if (silk) w.gallery.silk.set(silk[0], silk[1], silk[2], 1);
    void first.then(async () => { if (job) await w.night(); await w.rest(); if (!w.short) await w.domed(); if (!job) await w.night(); void portrait(w); addEventListener("mu:shots", () => void portrait(w)); }).catch((e) => console.error(e));
    const s = new Show(w, (c) => {
      play(c.sound, c.k ?? 1);
      if (c.sound === "clunk" || c.sound === "thunk") buzz(Math.round(6 + 14 * (c.k ?? 1)));
      if (c.sound === "heart") buzz([22, 90, 18]);
      if (c.sound === "tiles") buzz([4, 60, 4, 50, 5, 40, 6, 40, 7, 40, 8, 50, 6]);
      if (c.sound === "rumble") music.level(0.30, 3);
      if (c.sound === "chain") music.level(0.62, 2.5);
    });
    show.value = s;
    // the screen stays on during the walk, and a picture that got lost comes back at the same place
    effect(() => awake(mode.value === "show" && !s.paused.value));
    watch(canvas, () => { if (mode.value === "show") reopen(s.part.value, Math.max(0, s.t - 1.5)); else if (mode.value === "ticket" && remembers) location.reload(); });
    if (import.meta.env.DEV) Object.assign(window, { __mu: { s, w, seen, mode, screen, open, home, inside, music } });
    touch(canvas, s);
    mode.subscribe((m) => { s.parts[3].home = m === "home" ? 1 : 0; });
    s.over.subscribe((o) => { if (o && mode.value === "show") home(); });
    let last = performance.now();
    const frame = (now: number) => {
      requestAnimationFrame(frame);
      const ms = now - last; last = now;
      if (mode.value === "ticket") return w.stage.idle(ms);
      if (!seen.value || document.hidden || lost.value) return;
      s.tick(ms / 1000);
      // the size first: changing it clears the canvas, and nobody should ever see that
      if (s.playing) { w.stage.pace(ms); w.draw(); }
    };
    requestAnimationFrame(frame);
    if (job) { if (!job.now) { await window.__ticket; if (!torn) enter(); await new Promise((r) => setTimeout(r, 900)); } document.documentElement.classList.add("in", "torn"); home(); job.run(); done(); return; }
    await window.__ticket;
    if (!torn) enter();
    const slow = window.setTimeout(() => note(`One moment, ${us.pet}. The guard is looking for the keys.`), 900);
    await Promise.all([first, new Promise((r) => setTimeout(r, calm.value ? 200 : 1150))]);
    clearTimeout(slow);
    if (lost.value) { mode.value = "home"; done(); return; }
    if (back) { s.go(back.part, back.t); music.level(0.62, 2); } else s.start(0);
    document.documentElement.classList.add("in");
    mode.value = "show";
  } else {
    if (!job?.now) { await window.__ticket; if (!torn) enter(); await new Promise((r) => setTimeout(r, 1000)); }
    document.documentElement.classList.add("torn"); mode.value = "home"; job?.run();
  }
  done();
}
const done = () => { setTimeout(() => document.getElementById("tk")?.classList.add("gone"), 900); };

/** where the page of the map has to open: at the lake, or at the floor plan */
export const landing = signal<"" | "map">("");
/** outside again: the lake, the heart, and the map */
export function home(map = false) {
  const s = show.value;
  if (s && !s.over.value) { s.go(3, s.parts[3].length - 0.01); }
  landing.value = map ? "map" : "";
  mode.value = "home"; seen.value = true; music.level(0.5, 2); save("mu-been", 1);
}
/** the whole evening again, from the first light in the dark */
export function toDoor() { inside(0); }

/** the newest portrait from the studio flies over the lake too, on one of the first lanterns */
const LANTERN = 4; let flown = "";
async function portrait(w: World) {
  const s = await lastShot().catch(() => null); if ((s?.id ?? "") === flown || !w.lake.count) return; flown = s?.id ?? "";
  try {
    const b = await createImageBitmap(s ? s.blob : await file(`/photos/${lanterns[LANTERN]}.webp`)), [u, v, p, q] = s ? (s.kind === "strip" ? [44 / 760, 44 / b.height, 672 / 760, 542 / b.height] : [0, 0, 1, 1]) : [0, 0, 1, 1];
    w.lake.face(LANTERN, (x, W, H) => {
      const sw = p * b.width, sh = q * b.height, k = Math.min(sw / W, sh / H), [cx, cy, cw, ch] = s ? [u * b.width + (sw - W * k) / 2, v * b.height + (sh - H * k) * 0.42, W * k, H * k] : crop(lanterns[LANTERN], W / H).map((n, i) => n * (i % 2 ? b.height : b.width));
      x.drawImage(b, cx, cy, cw, ch, 0, 0, W, H);
    }); b.close();
  } catch { /* then the old picture keeps flying */ }
}

/* While a room of the leaflet is open the palace behind it can rest, and the page stays where it is. */
screen.subscribe((s) => {
  document.documentElement.classList.toggle("held", !!s);
  if (s) seen.value = false; else if (mode.value === "show") seen.value = true; else if (mode.value === "home") { const h = document.querySelector(".hero"); seen.value = !!h && h.getBoundingClientRect().bottom > 12; }
});
/** back inside, at any place */
export function inside(part: number, t = 0) {
  const s = show.value; if (!s) return;
  if (lost.value) return reopen(part, t);
  screen.value = null; mode.value = "show"; seen.value = true; scrollTo(0, 0); music.level(0.62, 2);
  s.go(part, t);
}

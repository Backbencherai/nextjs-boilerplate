import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Texture } from "three";
import { eye, film, flat, repaint, stage } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, mouse, say, shiver } from "../app/state";
import { round, rounds } from "../photos";
import { tex } from "../engine/tex";
import { fromB64, sealed, toB64, unsealed } from "../lib/b64";
import { buzz } from "../lib/haptic";
import { download, canSendPictures, sendPicture } from "../lib/savepic";
import { shareLink } from "../lib/share";
import { Look } from "../story/look";
import { clamp, ease } from "../story/track";
import { Window, type Free } from "./parts";
import { link, NOWHERE } from "./two";

/* Three mirrors and a few broken bangles, for her own hands. Turn it, and everything falls into a new pattern. Hold still, and in
   the middle of it a photo unfolds. A pattern that she likes can be kept, or sent: the link lays every piece where it was. */
const NOT = new Set(["048", "069", "057", "056", "037", "043", "044"]);
type Laid = { bits: Uint8Array; turn: number; photo: number };
const write = (l: Laid) => { const b = new Uint8Array(4 + l.bits.length), t = Math.round((((l.turn % 6.2832) + 6.2832) % 6.2832) / 6.2832 * 65535); b.set([1, t >> 8, t & 255, l.photo & 255]); b.set(l.bits, 4); return sealed(toB64(b)); };
const read = (code?: string): Laid | null => { try { const u = code ? unsealed(code) : null; if (!u || u.length > 700) return null; const b = fromB64(u); return b[0] === 1 && b.length > 60 ? { bits: b.slice(4), turn: ((b[1] << 8) | b[2]) / 65535 * 6.2832, photo: b[3] } : null; } catch { return null; } };
export const isPattern = (code: string | null) => !!read(code ?? undefined);
export function ScopePage({ code }: { code?: string }) {
  const came = useMemo(() => read(code), []), ids = useMemo(() => rounds().filter((id) => !NOT.has(id)), []), [seen, setSeen] = useState(false), [used, setUsed] = useState(false), [busy, setBusy] = useState(false), look = useMemo(() => new Look(), []);
  const L = useRef({ free: [0, 0, 0, 0] as Free, turn: came?.turn ?? 0, spin: 0, quiet: 0, show: 0, on: false, i: came ? came.photo % Math.max(1, ids.length) : Math.floor(Math.random() * ids.length), pics: new Map<number, Texture | null>(), id: -1, x: 0, y: 0, t: 0, far: 0, since: 0, sound: 0, here: true, kept: came as Laid | null, seen: false }).current;
  useEffect(() => { L.here = true; return () => { L.here = false; for (const t of L.pics.values()) t?.dispose(); L.pics.clear(); }; }, []);
  const want = (k: number) => { const i = k % ids.length; if (!ids.length || L.pics.has(i)) return; L.pics.set(i, null); void tex(`/photos/${ids[i]}.webp`, { mips: true, sharp: 4, wide: 900 }).then((t) => { if (!L.here) return t.dispose(); stage.gl.initTexture(t); L.pics.set(i, t); }).catch(() => {}); };
  /** it is being turned: the photo folds up again, and next time it is another one */
  const stir = () => { L.quiet = 0; if (L.kept) { L.kept = null; film.scope.bits.still = false; } if (L.on) { L.on = false; L.seen = false; setSeen(false); L.i = (L.i + 1) % Math.max(1, ids.length); want(L.i); } if (!used) setUsed(true); };
  const make = () => {
    const S = film.scope, was = { photo: S.u.uPhoto.value, part: S.u.uPart.value.clone() }; let drawn = -1; want(L.i); want(L.i + 1); S.turn = L.turn; S.bits.jump(L.turn); if (came) { S.bits.lay(came.bits); S.bits.still = true; }
    return { lay: (f: Free) => { L.free = f; }, tick: (t: number, dt: number, q: number) => {
      const l = look.clean(), [top, low, left, right] = L.free, W = stage.cssW, H = stage.cssH, w = W - left - right, h = H - top - low; if (L.id < 0) { L.turn += L.spin * dt; L.spin *= Math.exp(-dt * 1.7); } const moving = L.id >= 0 && L.far > 6 || Math.abs(L.spin) > .16; L.quiet = moving ? 0 : L.quiet + dt;
      // it is quiet now, and the pieces lie still: there we are
      const p = L.pics.get(L.i); if (!L.on && p && L.quiet > (came && L.kept ? 2.6 : 2.1) && S.bits.stir < .14) { L.on = true; L.seen = true; setSeen(true); play("face", .8); if (shiver.value) buzz([10, 60, 10]); } if (L.show <= 0 && p && drawn !== L.i) { drawn = L.i; S.photo(p, round(ids[L.i])); } const goal = L.on && drawn === L.i ? 1 : 0; L.show = goal > L.show ? Math.min(1, L.show + dt / (calm.value ? .2 : 1.5)) : Math.max(0, L.show - dt / .42);
      if (S.bits.stir > .22 && t - L.sound > .13) { L.sound = t; play("beads", Math.min(.8, S.bits.stir)); } S.turn = L.turn; S.mid = [(left + w / 2) / W, (top + h / 2) / H]; S.side = (Math.min(w * (W < H ? 1 : .80), h * .92) * .495) / Math.min(W, H); S.roll = .03 * Math.sin(t * .35); const u = S.u.uHow.value, on = clamp(q / .7); u.x = 16 * (calm.value ? 1 : ease.both(clamp((q - .15) / 1.7)) ** 1.4); u.y = on; u.z = .86 * ease.both(L.show);
      l.act = S; l.sway = 0; l.deep = 1; l.shot.fov = 40; l.eye(0, 0, 1).on(0, 0, 0); l.focus = 1; l.soft = 0; l.ev = 1.30; l.sat = 1.2; l.con = 1.1; l.glow = .10; l.corners = .34; l.hall = .4; l.burn = 1; l.light = 0; const R = S.side * Math.min(W, H); l.restX = Math.min(.92, (S.mid[0] * W + R * .98) / W * 2 - 1); l.restY = 1 - Math.min(H - low + 4, S.mid[1] * H + R * .98) / H * 2; l.follow = 0; return l;
    }, end: () => { S.bits.still = false; S.u.uHow.value.z = 0; if (was.photo) { S.u.uPhoto.value = was.photo; S.u.uPart.value.copy(was.part); } } };
  };
  const angle = (e: PointerEvent) => { const [top, low, left, right] = L.free, cx = left + (innerWidth - left - right) / 2, cy = top + (innerHeight - top - low) / 2; return Math.atan2(e.clientY - cy, e.clientX - cx); };
  const down = (e: PointerEvent) => { if (e.button > 0 || L.id >= 0 || flat.value) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.x = e.clientX; L.y = e.clientY; L.t = L.since = e.timeStamp; L.far = 0; L.spin = 0; };
  const move = (e: PointerEvent) => { if (e.pointerId !== L.id) return; const dx = e.clientX - L.x, dy = e.clientY - L.y, a = angle(e), s = (-dx * Math.sin(a) + dy * Math.cos(a)) / Math.max(90, Math.hypot(innerWidth, innerHeight) * .16); L.far += Math.hypot(dx, dy); const dt = Math.max(4, e.timeStamp - L.t) / 1000; L.x = e.clientX; L.y = e.clientY; L.t = e.timeStamp; if (L.far < 6) return; stir(); L.turn -= s; L.spin = clamp(L.spin * .6 - (s / dt) * .4, -7, 7); };
  const up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; if (L.far < 7 && e.type === "pointerup" && e.timeStamp - L.since < 600) { stir(); film.scope.bits.shake(); play("beads", 1); play("star", .5, .1); if (shiver.value) buzz([8, 40, 10]); L.spin = 0; } else if (e.timeStamp - L.t > 90) L.spin = 0; };
  useEffect(() => { const key = (e: KeyboardEvent) => { const d = ({ ArrowRight: -1, ArrowLeft: 1, ArrowUp: 1, ArrowDown: -1 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); stir(); L.spin = clamp(L.spin + d * 1.6, -6, 6); } else if (e.key === " " && !(e.target as HTMLElement).closest("button")) { e.preventDefault(); stir(); film.scope.bits.shake(); play("beads", 1); } }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  const keep = async () => { if (busy) return; play("shutter", .7); setBusy(true); try { const S = film.scope, was = [...S.mid], side = S.side, l = look; let n = 0; const b = await stage.still(() => { if (n++) { S.mid = was; S.side = side; S.hold = false; return repaint(); } S.mid = [.5, .5]; S.side = .47; S.hold = true; const f = l.burn; l.burn = 0; eye.draw(l, 0); l.burn = f; }, 1080, 1350); if (!b) throw 0; if (canSendPictures()) { if ((await sendPicture(b, "kaleidoscope.jpg")) === "saved") say("Saved to your pictures."); } else { download(b, "kaleidoscope.jpg"); say("Saved to your pictures."); } } catch { say("That did not work, sorry."); } finally { setBusy(false); } };
  const send = async () => { play("tap"); const url = link("scope", write({ bits: film.scope.bits.lies(), turn: L.turn, photo: L.i })); if (!url) return say(NOWHERE); const r = await shareLink("I turned a kaleidoscope until it looked like us:", url); if (r === "copied") say("Copied. Paste it in your chat."); };
  if (flat.value) return <Window name="Kaleidoscope" class="sc" make={() => null}><p class="lead">This needs a phone that can draw mirrors. This one can't, sorry.</p></Window>;
  return <Window name="Kaleidoscope" class="sc" make={make} over={<div class="ph-o" role="img" aria-label="A kaleidoscope made of broken bangles and beads" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />}>
    <p class="lead" role="status" key={seen ? "s" : used ? "u" : "n"}>{seen ? "Hold still, and it shows what it's about." : used ? "Now hold still for a moment." : came ? "Laid out for you, piece by piece." : mouse ? "Turn it with the mouse. Click to shake it." : "Turn it with your finger. Tap to shake it."}</p>
    <div class="ph-b"><button type="button" class="bt" disabled={busy} onClick={() => void keep()}><I n="save" s={20} />Keep it</button><button type="button" class="bt go" onClick={() => void send()}><I n="share" s={20} />Send this pattern</button></div>
  </Window>;
}

"use client";
/**
 * The link between the two planes.
 *  - Direct: a WebRTC data channel, plane to plane, ~15 updates a second (and voice, if you turn the mic on).
 *  - Relay: if the direct link can't open (strict networks), everything still flows through the server about once a second.
 * The server is only ever asked once a second (every 4 seconds once the direct link is up), so it stays cheap.
 */
import * as THREE from "three";
import type { CEvent, Profile, RoomMeta, Seat, SeatState, Sig, Snap, SyncReply } from "@/lib/couple/types";

/** Shared world clock (server time): the train timetable and the zoo animals run on it. */
export const clock = { skew: 0, best: 1e9, at: 0 };
export const worldNow = () => Date.now() + clock.skew;

export type LinkStatus = "connecting" | "waiting" | "relay" | "direct" | "offline" | "replaced";

let iceCache: RTCIceServer[] | null = null;
async function iceServers(): Promise<RTCIceServer[]> {
  if (iceCache) return iceCache;
  try {
    const r = await fetch("/api/ice/", { cache: "no-store" });
    iceCache = ((await r.json()) as { iceServers: RTCIceServer[] }).iceServers;
  } catch {
    iceCache = [{ urls: ["stun:stun.l.google.com:19302"] }];
  }
  return iceCache;
}
function gathered(pc: RTCPeerConnection, ms = 3000) {
  return new Promise<void>((res) => {
    if (pc.iceGatheringState === "complete") return res();
    const t = setTimeout(res, ms);
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") {
        clearTimeout(t);
        res();
      }
    });
  });
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

type Buffered = { s: Snap; rt: number };

export class CoupleLink {
  status: LinkStatus = "connecting";
  me: Seat = "a";
  meta: RoomMeta | null = null;
  partner: SeatState | null = null;
  partnerSeen = 0;
  micOn = false;
  partnerTalking = false;
  onEvent: (e: CEvent) => void = () => {};
  onChange: () => void = () => {};

  private stopped = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private outbox: CEvent[] = [];
  private seen = new Set<string>();
  private buf: Buffered[] = [];
  private clockOff: number | null = null;
  private lastDirect = 0;
  private fails = 0;

  private pc: RTCPeerConnection | null = null;
  private dcS: RTCDataChannel | null = null;
  private dcE: RTCDataChannel | null = null;
  private offerId = "";
  private offerAt = 0;
  private answered = "";
  private mic: MediaStreamTrack | null = null;
  private audio: HTMLAudioElement | null = null;
  private sendTick = 0;

  constructor(
    private token: string,
    private snap: () => Snap | null,
    private profile: () => Profile
  ) {}

  start() {
    this.stopped = false;
    void this.tick();
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.closePeer();
    this.mic?.stop();
    this.mic = null;
  }

  get direct() {
    return this.dcS?.readyState === "open";
  }

  /** Send something that must arrive (emote, chat, lantern...). */
  send(e: Omit<CEvent, "id" | "t">) {
    const ev: CEvent = { ...e, id: uid(), t: Date.now() };
    if (this.dcE?.readyState === "open") {
      try {
        this.dcE.send(JSON.stringify(ev));
        return ev;
      } catch {}
    }
    this.outbox.push(ev);
    return ev;
  }

  /** Called every frame by the game: streams my plane to my partner over the direct link. */
  frame(now: number) {
    if (!this.direct || now - this.sendTick < 66) return;
    this.sendTick = now;
    const s = this.snap();
    if (!s) return;
    try {
      this.dcS!.send(JSON.stringify(s));
    } catch {}
  }

  /** Where the partner's plane is right now: smoothly interpolated between updates, extrapolated over gaps. */
  pose(now: number, outP: THREE.Vector3, outQ: THREE.Quaternion): Snap | null {
    const b = this.buf;
    if (!b.length) return null;
    const last = b[b.length - 1];
    if (now - last.rt > 20_000) return null;
    const direct = now - this.lastDirect < 1500;
    if (direct && this.clockOff != null && b.length > 1) {
      const target = now - this.clockOff - 110; // render a little in the past, between two real updates
      for (let i = b.length - 1; i > 0; i--) {
        const a0 = b[i - 1].s;
        const a1 = b[i].s;
        if (a0.t <= target && target <= a1.t) {
          const k = (target - a0.t) / Math.max(1, a1.t - a0.t);
          outP.set(a0.p[0] + (a1.p[0] - a0.p[0]) * k, a0.p[1] + (a1.p[1] - a0.p[1]) * k, a0.p[2] + (a1.p[2] - a0.p[2]) * k);
          outQ.set(...a0.q).slerp(_q.set(...a1.q), k);
          return a1;
        }
      }
    }
    // beyond the newest update: keep flying along its velocity for a moment (dead reckoning)
    const dt = Math.min(direct ? 0.4 : 2.5, (now - last.rt) / 1000 + (direct ? 0 : 0.15));
    outP.set(last.s.p[0] + last.s.v[0] * dt, last.s.p[1] + last.s.v[1] * dt, last.s.p[2] + last.s.v[2] * dt);
    outQ.set(...last.s.q);
    return last.s;
  }

  async setMic(on: boolean) {
    if (on && !this.mic) {
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        this.mic = st.getAudioTracks()[0];
      } catch {
        this.micOn = false;
        this.onChange();
        return false;
      }
    }
    if (this.mic) this.mic.enabled = on;
    this.micOn = on;
    await this.attachMic();
    this.onChange();
    return true;
  }

  async meta_(patch: Partial<Pick<RoomMeta, "time" | "wx" | "names" | "hearts" | "loc">>) {
    try {
      const r = await fetch("/api/couple/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ act: "meta", token: this.token, ...patch }) });
      const j = await r.json();
      if (j.ok) {
        this.meta = j.meta;
        this.send({ k: "meta" });
        this.onChange();
      }
    } catch {}
  }

  /* ───────── server heartbeat ───────── */
  private async tick() {
    if (this.stopped) return;
    const ev = this.outbox.splice(0, 12);
    const sent = Date.now();
    try {
      const r = await fetch("/api/couple/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ act: "sync", token: this.token, s: this.snap(), p: this.profile(), ev, pc: this.direct ? "up" : "down" }),
      });
      const j = (await r.json()) as SyncReply | { ok: false; err: string };
      if (!j.ok) {
        if (j.err === "replaced") {
          this.status = "replaced";
          this.onChange();
          this.stop();
          return;
        }
        throw new Error(j.err);
      }
      this.fails = 0;
      // the server's clock, so trains and animals stand in the same place on both phones
      const rtt = Date.now() - sent;
      if (rtt < clock.best * 1.5 || Date.now() - clock.at > 60_000) {
        clock.skew = j.now + rtt / 2 - Date.now();
        clock.best = Math.min(clock.best, rtt);
        clock.at = Date.now();
      }
      this.onReply(j);
    } catch {
      this.outbox.unshift(...ev);
      this.fails++;
      if (this.fails > 2) {
        this.status = "offline";
        this.onChange();
      }
    }
    if (this.stopped) return;
    const wait = this.direct ? 4000 : this.partnerHere() ? 1000 : 2000;
    this.timer = setTimeout(() => void this.tick(), document.visibilityState === "hidden" ? Math.max(wait, 5000) : wait);
  }

  private partnerHere(now = Date.now()) {
    return !!this.partner && now - this.partnerSeen < 12_000;
  }

  private onReply(j: SyncReply) {
    const now = Date.now();
    this.me = j.me;
    this.meta = j.meta;
    if (j.partner) {
      // server time → local time, so "how long ago" is right even if the two clocks differ
      const age = Math.max(0, j.now - j.partner.t);
      this.partner = j.partner;
      this.partnerSeen = now - age;
      if (j.partner.s && now - this.lastDirect > 2000 && age < 8000) this.push(j.partner.s, now - age);
    } else this.partner = null;
    for (const e of j.ev) this.deliver(e);
    this.status = this.direct ? "direct" : this.partnerHere(now) ? "relay" : "waiting";
    void this.handshake(j.off, j.ans);
    this.onChange();
  }

  private push(s: Snap, rt: number) {
    const b = this.buf;
    if (b.length && s.t <= b[b.length - 1].s.t) return;
    b.push({ s, rt });
    if (b.length > 40) b.splice(0, b.length - 40);
    const off = rt - s.t;
    this.clockOff = this.clockOff == null || off < this.clockOff ? off : this.clockOff * 0.98 + off * 0.02;
  }

  private deliver(e: CEvent) {
    if (this.seen.has(e.id)) return;
    this.seen.add(e.id);
    if (this.seen.size > 300) this.seen = new Set([...this.seen].slice(-150));
    this.onEvent(e);
  }

  /* ───────── WebRTC: the direct link ───────── */
  private async handshake(off: Sig | null, ans: Sig | null) {
    if (this.direct) return;
    const now = Date.now();
    if (this.me === "a") {
      if (this.pc && ans && ans.id === this.offerId && this.pc.signalingState === "have-local-offer") {
        try {
          await this.pc.setRemoteDescription({ type: "answer", sdp: ans.sdp });
        } catch {
          this.closePeer();
        }
        return;
      }
      const stale = !this.pc || now - this.offerAt > 15_000;
      if (this.partnerHere(now) && stale && this.pc?.connectionState !== "connecting") await this.offer();
    } else if (off && off.id !== this.answered) {
      this.answered = off.id;
      await this.answer(off);
    }
  }

  private newPeer(ice: RTCIceServer[]) {
    this.closePeer();
    const pc = new RTCPeerConnection({ iceServers: ice });
    this.pc = pc;
    pc.ontrack = (e) => {
      if (!this.audio) {
        this.audio = new Audio();
        this.audio.autoplay = true;
      }
      this.audio.srcObject = e.streams[0] ?? new MediaStream([e.track]);
      this.audio.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (pc !== this.pc) return;
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        this.closePeer();
        this.status = this.partnerHere() ? "relay" : "waiting";
        this.onChange();
      }
    };
    pc.ondatachannel = (e) => this.wire(e.channel);
    return pc;
  }

  private wire(dc: RTCDataChannel) {
    if (dc.label === "s") this.dcS = dc;
    else this.dcE = dc;
    dc.onopen = () => {
      this.status = "direct";
      this.lastDirect = Date.now();
      // anything queued for the relay goes direct now
      if (dc.label === "e") for (const ev of this.outbox.splice(0)) dc.send(JSON.stringify(ev));
      this.onChange();
    };
    dc.onclose = () => {
      if (this.status === "direct") this.status = "relay";
      this.onChange();
    };
    dc.onmessage = (m) => {
      try {
        const j = JSON.parse(String(m.data));
        if (dc.label === "s") {
          this.lastDirect = Date.now();
          this.partnerSeen = this.lastDirect;
          this.push(j as Snap, this.lastDirect);
        } else this.deliver(j as CEvent);
      } catch {}
    };
  }

  private async offer() {
    const pc = this.newPeer(await iceServers());
    this.offerId = uid();
    this.offerAt = Date.now();
    this.wire(pc.createDataChannel("s", { ordered: false, maxRetransmits: 0 }));
    this.wire(pc.createDataChannel("e", { ordered: true }));
    pc.addTransceiver("audio", { direction: "sendrecv" });
    await this.attachMic();
    try {
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc);
      if (pc !== this.pc) return;
      await this.post({ act: "sig", kind: "off", id: this.offerId, sdp: pc.localDescription!.sdp });
    } catch {
      this.closePeer();
    }
  }

  private async answer(off: Sig) {
    const pc = this.newPeer(await iceServers());
    try {
      await pc.setRemoteDescription({ type: "offer", sdp: off.sdp });
      for (const t of pc.getTransceivers()) if (t.receiver.track?.kind === "audio") t.direction = "sendrecv";
      await this.attachMic();
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc);
      if (pc !== this.pc) return;
      await this.post({ act: "sig", kind: "ans", id: off.id, sdp: pc.localDescription!.sdp });
    } catch {
      this.closePeer();
    }
  }

  private async attachMic() {
    const t = this.pc?.getTransceivers().find((x) => x.receiver.track?.kind === "audio");
    if (!t) return;
    try {
      await t.sender.replaceTrack(this.micOn ? this.mic : null);
    } catch {}
  }

  private closePeer() {
    try {
      this.dcS?.close();
      this.dcE?.close();
      this.pc?.close();
    } catch {}
    this.pc = null;
    this.dcS = null;
    this.dcE = null;
  }

  private async post(body: object) {
    try {
      await fetch("/api/couple/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: this.token, ...body }) });
    } catch {}
  }
}
const _q = new THREE.Quaternion();

/* ───────── rooms remembered on this device ───────── */
export type Saved = { code: string; token: string; seat: Seat; names: [string, string] };
const RK = "sky2:rooms";
export function savedRooms(): Record<string, Saved> {
  try {
    return JSON.parse(localStorage.getItem(RK) || "{}");
  } catch {
    return {};
  }
}
export function saveRoom(r: Saved) {
  try {
    localStorage.setItem(RK, JSON.stringify({ ...savedRooms(), [r.code]: r }));
    localStorage.setItem("sky2:last", r.code);
  } catch {}
}
export function lastRoom(): Saved | null {
  try {
    const c = localStorage.getItem("sky2:last");
    return c ? (savedRooms()[c] ?? null) : null;
  } catch {
    return null;
  }
}
export function forgetRoom(code: string) {
  try {
    const all = savedRooms();
    delete all[code];
    localStorage.setItem(RK, JSON.stringify(all));
    if (localStorage.getItem("sky2:last") === code) localStorage.removeItem("sky2:last");
  } catch {}
}

export async function api<T>(body: object): Promise<T & { ok: boolean; err?: string }> {
  try {
    const r = await fetch("/api/couple/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return await r.json();
  } catch {
    return { ok: false, err: "offline" } as T & { ok: boolean; err?: string };
  }
}
export const shareUrl = (code: string) => (typeof location !== "undefined" ? `${location.origin}/fly/?c=${code}` : `/fly/?c=${code}`);

/** Send the sky to your partner: the share sheet on phones, the clipboard elsewhere. */
export async function shareSky(code: string, names: [string, string]) {
  const url = shareUrl(code);
  const text = `Fly with me in our sky ✈️❤️ Code: ${code}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: `${names[0]} ❤ ${names[1]} · Sky for Two`, text, url });
      return "shared";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return "cancelled";
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}

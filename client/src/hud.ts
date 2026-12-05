// DOM HUD: objective, carried species, home direction, stamina, coins, slots, roster, warnings, toasts.
import { PEN_SYMBOLS, SPECIES_DEF, STAMINA_MAX, TRAIN_STEP } from "../../shared/constants";
import type { PlayerSnap, Snapshot } from "../../shared/protocol";
import { F_CONN } from "../../shared/protocol";

const $ = (id: string) => document.getElementById(id)!;

export class Hud {
  root = $("hud");
  private objective = $("objective");
  private carry = $("carry");
  private coins = $("coins");
  private slots = $("slots");
  private train = $("train");
  private roster = $("roster") as HTMLOListElement;
  private rosterBtn = $("btn-roster");
  private rosterCount = $("roster-count");
  private stamina = $("stamina-fill");
  private prompt = $("prompt");
  private warning = $("warning");
  private toasts = $("toasts");
  private marked = $("marked");
  private arrow = $("compass-arrow");
  private conn = $("conn");
  private lastRoster = "";
  private lastCoins = -1;

  constructor() {
    this.rosterBtn.addEventListener("click", () => {
      const open = this.roster.hidden;
      this.roster.hidden = !open;
      this.rosterBtn.setAttribute("aria-expanded", String(open));
    });
  }

  show(v: boolean) { this.root.hidden = !v; }
  setObjective(t: string) { if (this.objective.textContent !== t) this.objective.textContent = t; }
  setPrompt(t: string | null) {
    this.prompt.hidden = !t;
    if (t && this.prompt.textContent !== t) this.prompt.textContent = t;
  }
  setWarning(on: boolean) { this.warning.hidden = !on; }
  setConn(text: string | null) { this.conn.hidden = !text; if (text) this.conn.textContent = text; }

  toast(text: string, kind: "good" | "bad" | "" = "") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = text;
    this.toasts.appendChild(el);
    while (this.toasts.children.length > 4) this.toasts.firstChild!.remove();
    setTimeout(() => el.remove(), 2700);
  }

  update(me: PlayerSnap, snap: Snapshot, stamina: number, homeAngle: number, serverNow: number) {
    this.stamina.style.width = `${Math.max(0, Math.min(100, (stamina / STAMINA_MAX) * 100))}%`;
    this.stamina.style.background = stamina < 20 ? "#e0412b" : "";
    if (me.coins !== this.lastCoins) { this.coins.textContent = String(me.coins); this.lastCoins = me.coins; }
    const pen = snap.pens[me.pen];
    const used = pen ? pen.sl.slice(0, pen.cap).filter(Boolean).length : 0;
    this.slots.textContent = pen ? `${pen.cap - used}/${pen.cap} free` : "-";
    this.train.textContent = `+${(me.tl * TRAIN_STEP).toFixed(2)} m/s`;
    if (me.cs) {
      this.carry.hidden = false;
      const t = `Carrying: ${me.cm ? "speckled " : ""}${SPECIES_DEF[me.cs].label} egg`;
      if (this.carry.textContent !== t) this.carry.textContent = t;
    } else this.carry.hidden = true;
    this.arrow.style.transform = `rotate(${homeAngle}rad)`;
    // marked egg event: location + countdown for everyone, including late joiners
    const mk = snap.mk;
    if (mk.egg && mk.until > serverNow) {
      this.marked.hidden = false;
      this.marked.textContent = `★ Speckled ${mk.sp ? SPECIES_DEF[mk.sp].label.toLowerCase() : ""} egg near (${Math.round(mk.x)}, ${Math.round(mk.z)}) — ${Math.ceil((mk.until - serverNow) / 1000)} s`;
    } else if (mk.egg) {
      this.marked.hidden = false; this.marked.textContent = "★ Speckled egg is being carried!";
    } else {
      const s = Math.max(0, Math.ceil((mk.next - serverNow) / 1000));
      this.marked.hidden = false;
      this.marked.textContent = `★ Next speckled egg in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    }
    // roster
    const key = snap.p.map((p) => `${p.id}${p.n}${p.f & F_CONN}${p.coins}`).join("|");
    if (key !== this.lastRoster) {
      this.lastRoster = key;
      this.rosterCount.textContent = `${snap.p.filter((p) => p.f & F_CONN).length}/10`;
      this.roster.replaceChildren(...snap.p.slice(0, 10).map((p) => {
        const li = document.createElement("li");
        if (!(p.f & F_CONN)) li.className = "off";
        const sw = document.createElement("span"); sw.className = "sw"; sw.style.background = p.c;
        li.append(sw, `${PEN_SYMBOLS[p.pen]} ${p.n}${p.id === me.id ? " (you)" : ""}${p.f & F_CONN ? "" : " — reconnecting"} · ${p.coins}c`);
        return li;
      }));
    }
  }
}

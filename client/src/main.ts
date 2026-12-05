// Entry: Create Room / Join Room lobby, invite link, settings, pen dialog, connection messages.
import { GAME_TITLE, PEN_SYMBOLS, SLOT_UPGRADE_COSTS, SPECIES_DEF } from "../../shared/constants";
import type { JoinRes } from "../../shared/protocol";
import { Game, Settings, reasonText } from "./game";
import { Net, forgetSeat } from "./net";
import "./style.css";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const SETTINGS_KEY = "nestrun:settings";
const coarse = matchMedia("(pointer: coarse)").matches;
const defaults: Settings = { sens: 1, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, quality: coarse ? "low" : "high", invert: false, volume: 0.8 };
let settings: Settings = { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };

const net = new Net();
const bootParams = new URLSearchParams(location.search);
let game: Game | null = null;

function roomFromLocation(): string | null {
  const m = location.pathname.match(/^\/r\/([A-Za-z0-9_-]{8,32})\/?$/);
  if (m) return m[1];
  const q = new URLSearchParams(location.search).get("room");
  return q && /^[A-Za-z0-9_-]{8,32}$/.test(q) ? q : null;
}
function parseCode(s: string): string | null {
  s = s.trim();
  const m = s.match(/\/r\/([A-Za-z0-9_-]{8,32})/) || s.match(/[?&]room=([A-Za-z0-9_-]{8,32})/) || s.match(/^([A-Za-z0-9_-]{8,32})$/);
  return m ? m[1] : null;
}
export function inviteUrl(roomId: string) {
  const origin = (import.meta.env.VITE_PUBLIC_ORIGIN as string | undefined) || location.origin;
  return `${origin}/r/${roomId}`;
}

const nameInput = $<HTMLInputElement>("name");
nameInput.value = localStorage.getItem("nestrun:name") || "";
const msg = $("lobby-msg");
const invitedRoom = roomFromLocation();
if (invitedRoom) { $("lobby-main").hidden = true; $("lobby-invite").hidden = false; }

function lobbyError(res: JoinRes | { reason: string }) {
  const r = res.reason;
  msg.textContent =
    r === "room_full" ? "This room is full — ten players are already in. Ask the host to make a new room." :
    r === "not_found" ? "This invite link has expired or the room has closed. Create a new room to play." :
    r === "rate_limited" ? "Slow down a moment, then try again." :
    r === "server_full" ? "The server is busy. Try again shortly." :
    "Could not connect. Check your internet connection and try again.";
}

async function enter(kind: "create" | "join", roomId?: string) {
  const name = nameInput.value.trim() || "Runner";
  localStorage.setItem("nestrun:name", name);
  msg.textContent = "";
  $("loading").hidden = false;
  $("loading-text").textContent = kind === "create" ? "Creating your room…" : "Joining…";
  try {
    if (!net.socket.connected) await new Promise<void>((res, rej) => { const to = setTimeout(() => rej(new Error("timeout")), 8000); net.socket.once("connect", () => { clearTimeout(to); res(); }); });
    const res = kind === "create" ? await net.create(name) : await net.join(roomId!, name);
    if (!res.ok) { $("loading").hidden = true; lobbyError(res); if (res.reason === "not_found" && roomId) forgetSeat(roomId); return; }
    history.replaceState(null, "", `/r/${res.roomId}${location.search}`);
    startGame(kind === "create");
  } catch {
    $("loading").hidden = true;
    lobbyError({ reason: "network" });
  }
}

$("btn-create").addEventListener("click", () => enter("create"));
$("btn-join").addEventListener("click", () => {
  const code = parseCode($<HTMLInputElement>("room-code").value);
  if (!code) { msg.textContent = "Paste the invite link or the room code."; return; }
  enter("join", code);
});
$("btn-join-invite").addEventListener("click", () => enter("join", invitedRoom!));
$("btn-back").addEventListener("click", () => { history.replaceState(null, "", "/"); $("lobby-main").hidden = false; $("lobby-invite").hidden = true; });
nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") (invitedRoom ? $("btn-join-invite") : $("btn-create")).click(); });

// ---------------------------------------------------------------- dialogs
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => (b.closest("dialog") as HTMLDialogElement).close()));
const dlgInvite = $<HTMLDialogElement>("dlg-invite");
function openInvite() {
  if (!net.seat) return;
  const url = inviteUrl(net.seat.roomId);
  $<HTMLInputElement>("invite-url").value = url;
  $<HTMLAnchorElement>("btn-whatsapp").href = `https://wa.me/?text=${encodeURIComponent(`Join my ${GAME_TITLE} room: ${url}`)}`;
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  $("invite-note").textContent = local
    ? "This is a localhost link: it only works on this computer. For phones on the same Wi-Fi, open the game using your computer's LAN address (see README), or host it publicly over HTTPS."
    : "Anyone with this link can join while the room is open.";
  document.exitPointerLock?.();
  dlgInvite.showModal();
}
$("btn-invite").addEventListener("click", openInvite);
$("btn-copy").addEventListener("click", async () => {
  const url = $<HTMLInputElement>("invite-url").value;
  try {
    if (navigator.share && coarse) await navigator.share({ title: GAME_TITLE, text: `Join my ${GAME_TITLE} room`, url });
    else await navigator.clipboard.writeText(url);
    $("btn-copy").textContent = "Copied!";
  } catch {
    const inp = $<HTMLInputElement>("invite-url"); inp.select(); document.execCommand?.("copy");
    $("btn-copy").textContent = "Copied!";
  }
  setTimeout(() => ($("btn-copy").textContent = "Copy Invite"), 1800);
});

const dlgSettings = $<HTMLDialogElement>("dlg-settings");
function syncSettingsUi() {
  $<HTMLInputElement>("set-sens").value = String(settings.sens);
  $<HTMLInputElement>("set-reduced").checked = settings.reduced;
  $<HTMLSelectElement>("set-quality").value = settings.quality;
  $<HTMLInputElement>("set-invert").checked = settings.invert;
  $<HTMLInputElement>("set-vol").value = String(settings.volume);
}
function saveSettings() {
  const prevQ = settings.quality;
  settings = {
    sens: Number($<HTMLInputElement>("set-sens").value), reduced: $<HTMLInputElement>("set-reduced").checked,
    quality: $<HTMLSelectElement>("set-quality").value as "high" | "low", invert: $<HTMLInputElement>("set-invert").checked,
    volume: Number($<HTMLInputElement>("set-vol").value),
  };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  game?.applySettings(settings);
  if (prevQ !== settings.quality && game) game.hud.toast("Foliage density changes on next load; shadows updated now.");
}
["set-sens", "set-reduced", "set-quality", "set-invert", "set-vol"].forEach((id) => $(id).addEventListener("change", saveSettings));
$("btn-settings").addEventListener("click", () => { syncSettingsUi(); document.exitPointerLock?.(); dlgSettings.showModal(); });
$("btn-leave").addEventListener("click", () => { net.leave(); location.href = "/"; });

// pen dialog: incubators, release with confirmation, expand
const dlgPen = $<HTMLDialogElement>("dlg-pen");
function renderPen(fullNotice: boolean) {
  if (!game?.latest) return;
  const me = game.me()!;
  const pen = game.latest.pens[me.pen];
  $("pen-title").textContent = `Your pen ${PEN_SYMBOLS[me.pen]}`;
  $("pen-msg").textContent = fullNotice ? "Your pen is full. Release one bird or egg to make room — your carried egg is safe until you choose." : `${pen.cap} incubator slots · ${me.coins} coins`;
  const ul = $("pen-slots");
  ul.replaceChildren();
  for (let i = 0; i < pen.cap; i++) {
    const s = pen.sl[i];
    const li = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = s ? `${s.m ? "★ speckled " : ""}${SPECIES_DEF[s.sp].label} ${s.b ? `bird · ${SPECIES_DEF[s.sp].income * (s.m ? 2 : 1)} coins/10 s` : "egg · hatching"}` : "Empty incubator";
    li.append(label);
    if (s) {
      const b = document.createElement("button");
      b.className = "big"; b.textContent = "Release";
      b.addEventListener("click", async () => {
        if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "Confirm release?"; return; }
        const err = await game!.penAction("release", i);
        if (err) $("pen-msg").textContent = err; else { dlgPen.close(); }
      });
      li.append(b);
    }
    ul.append(li);
  }
  const up = $<HTMLButtonElement>("btn-upgrade");
  if (pen.cap >= 6) { up.textContent = "Pen at maximum (6)"; up.disabled = true; }
  else { const cost = SLOT_UPGRADE_COSTS[pen.cap - 3]; up.textContent = `Expand to ${pen.cap + 1} slots — ${cost} coins`; up.disabled = me.coins < cost; }
}
$("btn-upgrade").addEventListener("click", async () => {
  const err = await game?.penAction("upgrade");
  if (err) $("pen-msg").textContent = err; else renderPen(false);
});

// ---------------------------------------------------------------- game
function startGame(created: boolean) {
  $("lobby").hidden = true;
  $("loading").hidden = true;
  game = new Game($<HTMLCanvasElement>("game"), net, settings);
  game.hud.show(true);
  game.onPenFull = () => { document.exitPointerLock?.(); renderPen(true); dlgPen.showModal(); };
  game.onOpenPen = () => { document.exitPointerLock?.(); renderPen(false); dlgPen.showModal(); };
  game.start();
  if (created) setTimeout(openInvite, 400);
  net.onStatus = (s, detail) => {
    if (!game) return;
    if (s === "reconnecting") game.hud.setConn("Connection lost — reconnecting… Your pen is held for 60 seconds.");
    else if (s === "rejoined") { game.hud.setConn(null); game.hud.toast("Reconnected", "good"); }
    else if (s === "kicked") game.hud.setConn("This seat was opened in another tab or device.");
    else if (s === "lost") game.hud.setConn(detail === "not_found" ? "The room has closed or your seat expired. Reload to start a new room." : "Disconnected. Reload to rejoin.");
  };
  const params = bootParams;
  if (params.has("debug") || import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__nest = { game, net, reasonText };
  }
  if (params.has("perf")) {
    const el = document.createElement("div");
    el.style.cssText = "position:fixed;left:8px;top:50%;color:#fff;font:12px monospace;z-index:50;text-shadow:0 1px 2px #000";
    document.body.append(el);
    setInterval(() => { el.textContent = `median ${game!.medianFrameMs().toFixed(1)} ms (${(1000 / Math.max(1, game!.medianFrameMs())).toFixed(0)} fps)`; }, 500);
  }
}

if ("serviceWorker" in navigator === false) { /* no offline mode; the game is live-only */ }

"use client";
/* Controls: keyboard, game controller and the on-screen stick + throttle, merged into one Input each frame. */
import { noInput, type Input } from "./flight";

export const keys = new Set<string>();
export const touch = { x: 0, y: 0, active: false, throttle: null as number | null, rudder: 0, brake: false };
export const prefs = { invert: false, assist: true };

const PREF = "sky2:prefs";
export function loadPrefs() {
  try {
    Object.assign(prefs, JSON.parse(localStorage.getItem(PREF) || "{}"));
  } catch {}
}
export function savePrefs() {
  try {
    localStorage.setItem(PREF, JSON.stringify(prefs));
  } catch {}
}

const GAME_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "KeyR", "KeyF", "KeyB", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "Space"]);

export function bindKeys(onKey: (code: string) => void) {
  const typing = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
  };
  const down = (e: KeyboardEvent) => {
    if (typing(e)) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!keys.has(e.code)) onKey(e.code);
    keys.add(e.code);
  };
  const up = (e: KeyboardEvent) => keys.delete(e.code);
  const blur = () => keys.clear();
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  return () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", blur);
  };
}

const k = (...c: string[]) => (c.some((x) => keys.has(x)) ? 1 : 0);
const dz = (v: number, d = 0.12) => (Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d));

export function readInput(): Input {
  const i = noInput();
  const inv = prefs.invert ? -1 : 1;
  i.pitch = (k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown")) * inv;
  i.roll = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft");
  i.yaw = k("KeyE") - k("KeyQ");
  i.throttleDelta = (k("ShiftLeft", "ShiftRight", "KeyR") - k("ControlLeft", "ControlRight", "KeyF")) * 0.55;
  i.brake = !!k("KeyB");
  if (touch.active) {
    i.pitch = clamp1(i.pitch + -touch.y * inv * 1.15);
    i.roll = clamp1(i.roll + touch.x * 1.15);
  }
  i.yaw = clamp1(i.yaw + touch.rudder);
  if (touch.throttle != null) i.throttle = touch.throttle;
  if (touch.brake) i.brake = true;
  // game controller: left stick flies, triggers are throttle, bumpers are rudder
  const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of pads) {
    if (!g || !g.connected) continue;
    i.roll = clamp1(i.roll + dz(g.axes[0] ?? 0));
    i.pitch = clamp1(i.pitch + -dz(g.axes[1] ?? 0) * inv);
    const rt = g.buttons[7]?.value ?? 0;
    const lt = g.buttons[6]?.value ?? 0;
    i.throttleDelta += (rt - lt) * 0.6;
    i.yaw = clamp1(i.yaw + (g.buttons[5]?.pressed ? 1 : 0) - (g.buttons[4]?.pressed ? 1 : 0));
    if (g.buttons[1]?.pressed) i.brake = true;
    break;
  }
  return i;
}
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

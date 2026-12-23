import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { Flip } from "gsap/Flip";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { Physics2DPlugin } from "gsap/Physics2DPlugin";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin, DrawSVGPlugin, Flip, MotionPathPlugin, Physics2DPlugin);
  gsap.config({ nullTargetWarn: false });
}

/** Less movement: what the phone asks for, until somebody chooses here. "Tap to open" on the first page means all of it,
    the small button under it means less, and there is a switch in Settings. layout.tsx sets the mark before anything is drawn. */
export const calm = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-calm");
export function setCalm(on: boolean) {
  document.documentElement.toggleAttribute("data-calm", on);
  try {
    localStorage.setItem("dos-motion", on ? "less" : "full");
  } catch {}
}
let playing = false;
/** while the opening film plays, everybody gets to see it; with "less movement" it only starts when she taps */
export const curtain = (up: boolean) => {
  playing = up;
};
export const reduced = () => !playing && calm();
export const touch = () => typeof window !== "undefined" && window.matchMedia("(hover: none), (pointer: coarse)").matches;

/** may this page feel how the phone is held? (not where it has to be asked for first, nor inside somebody else's frame) */
export function canTilt() {
  const D = window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & { requestPermission?: unknown }) | undefined;
  if (!D || D.requestPermission) return false;
  const p = (document as Document & { featurePolicy?: { allowsFeature(name: string): boolean } }).featurePolicy;
  return !p || (p.allowsFeature("accelerometer") && p.allowsFeature("gyroscope"));
}

/** the same "random" numbers on the server and in the browser */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export { gsap, ScrollTrigger, SplitText, Draggable, InertiaPlugin, DrawSVGPlugin, Flip, MotionPathPlugin, Physics2DPlugin };

// lets the tests slow time down; not part of the built site
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as unknown as { __gsap?: typeof gsap }).__gsap = gsap;

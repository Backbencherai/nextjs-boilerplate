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

/** the phone or computer asks for less movement */
export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let playing = false;
/** while the opening film plays, everybody gets to see it; with "less movement" it only starts when she taps */
export const curtain = (up: boolean) => {
  playing = up;
};
export const reduced = () => !playing && calm();
export const touch = () => typeof window !== "undefined" && window.matchMedia("(hover: none), (pointer: coarse)").matches;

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

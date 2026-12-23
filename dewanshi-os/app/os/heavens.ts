import { gsap } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import type { Flower } from "../lib/flower";
import { GODS, type Heaven } from "../lib/heaven";
import type { Score } from "../lib/score";

/* The first act, in one take: a golden gate opens, 22,000 words come out of it, and on the way up through the clouds
   they become the gods. We fall into Vishnu's eyes, a tear runs down his cheek, everybody's tears become one, and it
   falls through the universe into a garden. */

type C = {
  score: () => Score | null;
  /** the lines of text, one after the other */
  say: (i: number) => HTMLElement | null;
  /** it hangs above the garden and waits */
  done: () => void;
};

/** when we are through the gate */
const IN = 4.05;

export function descend(h: Heaven, f: Flower, c: C) {
  const s = h.s;
  const g = h.ground!.s;
  const tall = f.w < f.h;
  const tl = gsap.timeline({ defaults: { ease: "sine.inOut" } });
  const show = (i: number, at: number, sec: number) => {
    const el = c.say(i);
    if (el) tl.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, at).to(el, { opacity: 0, duration: 0.45, ease: "power1.in" }, at + sec);
  };
  const sound = (at: number, play: (x: NonNullable<Score>) => void) =>
    tl.call(
      () => {
        const x = c.score();
        if (x) play(x);
      },
      undefined,
      at
    );
  const beat = () => gsap.fromTo([s, g], { beat: 1 }, { beat: 0, duration: 0.6, ease: "power2.out", overwrite: "auto" });

  /* 1. the doors open, the words come out, and we fly in */
  tl.set(s, { sky: 1 }, 0)
    .to(s, { open: 1, duration: 3.3, ease: "power2.inOut" }, 0.1)
    .to(s, { shine: 1.25, duration: 2.6 }, 0.1)
    .to(s, { go: 1, duration: IN - 1.0, ease: "power2.in" }, 1.0)
    .to(s, { swarm: 1, duration: 1.2 }, 1.0)
    .fromTo(s, { tun: 0 }, { tun: 62, duration: 5.0, ease: "sine.inOut" }, 0.5)
    .to(s, { swarm: 0, duration: 1.1 }, IN + 0.1)
    .set(s, { gate: 0 }, IN);
  sound(0.02, (x) => x.gate(3.1));
  sound(1.7, (x) => x.rush(3.2));

  /* 2. up through the clouds, close past one god after the other, and each is written while we come: Ganesha first */
  const U = IN + 1.55;
  const L = 8.6;
  // it sets off gently, keeps its pace so everybody gets as long as the others, and comes to rest at the top
  const [a, b] = [0.2, 0.32];
  const v = 1 / (1 - (a + b) / 2);
  const climb = (p: number) => (p < a ? (v * p * p) / (2 * a) : p < 1 - b ? v * (p - a / 2) : 1 - (v * (1 - p) * (1 - p)) / (2 * b));
  // the moment on the way up when that much of it is behind us
  const when = (k: number) => U + L * (k < (v * a) / 2 ? Math.sqrt((2 * a * Math.max(0, k)) / v) : k < 1 - (v * b) / 2 ? k / v + a / 2 : 1 - Math.sqrt((2 * b * Math.max(0, 1 - k)) / v));
  tl.to(s, { first: 1, duration: 2.1, ease: "none" }, IN - 0.3).to(s, { rise: 1, duration: L, ease: climb }, U);
  GODS.forEach((g, i) => {
    const k = h.written(g);
    if (k !== null) sound(g === "ganesha" ? IN + 1.8 : when(k), (x) => (x.note(i), g === "ganesha" && x.temple(0.7)));
  });
  // only now: on the way up somebody's face would pass behind it
  show(0, U + L - 1.0, 3.3);

  /* 3. at the top they all sit together */
  const A = when(0.60);
  const B = U + L + 0.75 - A;
  tl.to(s, { build: 1, duration: B, ease: "none" }, A)
    .to(s, { aura: 1, duration: 2.4 }, A + B * 0.42)
    .to(s, { bless: 1, duration: 1.6 }, A + B * 0.5);
  sound(A + B * 0.45, (x) => x.swell(2.6));
  const [from, long, fly] = h.when(GODS.length - 1);
  sound(A + B * (from + long * 0.7 + fly), (x) => (x.temple(1), x.conch(2.6, 0.7), buzz(12)));

  /* 4. down to Vishnu, through the words, until he is alive; and in his eyes: us */
  const Z = A + B + 0.55;
  tl.to(s, { zoom: 1, duration: 4.0, ease: "power2.inOut" }, Z).to(s, { alive: 1, duration: 1.7 }, Z + 1.35).to(s, { photo: 1, duration: 1.3 }, Z + 2.75);
  sound(Z + 0.1, (x) => x.rush(3.4));
  sound(Z + 3.1, (x) => (x.spark(5), x.heart(beat, 1000)));
  show(1, Z + 2.9, 2.5);

  /* 5. his eyes fill, and one tear with the two of them in it runs down his cheek */
  const W = Z + 4.5;
  tl.to(s, { wet: 1, duration: 1.2 }, W - 0.5).to(s, { tear: 1, duration: 1.5, ease: "power1.inOut" }, W);
  const R = W + 1.45;
  tl.to(s, { run: 1, duration: 2.5, ease: "power1.in" }, R)
    .to(s, { trail: 1, duration: 0.5 }, R)
    .to(s, { zoom: 0.8, duration: 2.3, ease: "sine.inOut" }, R - 0.2);
  sound(R + 0.1, (x) => (x.calm(), x.drip()));
  show(2, R + 0.1, 2.6);

  /* 6. then all of them cry; every tear carries us, and together they are one drop */
  const O = R + 1.9;
  tl.to(s, { zoom: 0, duration: 2.5, ease: "power2.inOut" }, O)
    .to(s, { alive: 0, duration: 1.3 }, O + 0.75)
    .to(s, { photo: 0, duration: 0.8 }, O + 1.2)
    .to(s, { all: 1, duration: 0.8 }, O + 0.9)
    .to(s, { cry: 1, duration: 1.5, ease: "power1.out" }, O + 1.2);
  const F = O + 2.55;
  tl.set(s, { dropX: 0, dropY: 0.02, point: 1.1, shake: 0.6, pic: 1, heart: 0 }, F - 0.05)
    .to(s, { flow: 1, duration: 3.3, ease: "none" }, F)
    .to(s, { drop: 1, duration: 0.8 }, F + 1.2)
    .fromTo(s, { dropS: 0.05 }, { dropS: tall ? 0.52 : 0.4, duration: 2.3, ease: "power1.out", immediateRender: false }, F + 1.2)
    .to(s, { all: 0, duration: 1 }, F + 1.5);
  for (let i = 0; i < 9; i++) sound(F + 0.5 + i * 0.27, (x) => x.drip(0.4 + 0.12 * (i % 3)));
  sound(F + 3.3, (x) => (x.temple(0.8), buzz(14)));
  show(3, F + 0.6, 2.6);

  /* 7. it falls through the whole universe, and the two of them become a heart in it */
  const D = F + 3.7;
  tl.to(s, { down: 11, duration: 1.6, ease: "power2.in" }, D)
    .to(s, { court: 0, duration: 0.7 }, D + 0.95)
    .to(s, { heaven: 0, duration: 1.25, ease: "sine.in" }, D + 0.35)
    .to(s, { bless: 0, duration: 0.6 }, D)
    .to(s, { speed: 1, duration: 1.2, ease: "power2.in" }, D + 0.1)
    .to(s, { fall: 4.3, duration: 5.4 }, D)
    .to(s, { pic: 0, duration: 1.3 }, D + 2.9)
    .to(s, { heart: 1, duration: 1.3 }, D + 2.5)
    .to(s, { dropS: tall ? 0.32 : 0.26, duration: 2.6 }, D + 2.4);
  sound(D, (x) => x.fall(8));
  sound(D + 2.8, (x) => x.heart(beat, 940));
  show(4, D + 1.5, 2.8);

  /* 8. the Earth, India, its lights, the clouds, and one garden */
  const E = D + 3.5;
  tl.to(s, { earth: 0.62, duration: 2.0, ease: "sine.out" }, E)
    .to(s, { speed: 0.15, duration: 1.4 }, E)
    .to(s, { earth: 0.995, duration: 1.7, ease: "power2.in" }, E + 1.8)
    .to(s, { land: 1, duration: 0.55 }, E + 2.75)
    .to(s, { landZ: 1, duration: 1.9, ease: "power1.in" }, E + 2.6)
    .to(s, { air: 1, duration: 0.85, ease: "power1.in" }, E + 2.95)
    .fromTo(s, { airY: 0 }, { airY: 3.1, duration: 3.0, ease: "sine.out", immediateRender: false }, E + 2.85);
  const G = E + 3.85;
  tl.set(s, { earth: 0, land: 0, speed: 0 }, G)
    .set(g, { seen: 1 }, G)
    .fromTo(g, { up: 0 }, { up: 1, duration: 2.6, ease: "power3.out", immediateRender: false }, G)
    .to(g, { lit: 1, duration: 1.6 }, G + 0.9)
    .to(s, { air: 0, duration: 1.5 }, G)
    .to(s, { fall: "+=0.12", duration: 3, ease: "power2.out" }, G)
    .to(s, { home: 1, duration: 2.5, ease: "none" }, G + 0.1)
    .to(s, { shake: 0.25, duration: 1.2 }, G + 1)
    .to(s, { seed: 1, duration: 1.3 }, G + 1.35);
  sound(G + 1.6, (x) => (x.spark(6), buzz(10)));
  tl.call(c.done, undefined, G + 2.3);
  return tl;
}

/** straight to the garden, for whoever has seen the rest */
export function skipTo(h: Heaven, done: () => void) {
  const s = h.s;
  const g = h.ground!.s;
  gsap.killTweensOf([s, g]);
  return gsap
    .timeline({ defaults: { ease: "sine.inOut" } })
    .to(s, { court: 0, heaven: 0, gate: 0, swarm: 0, earth: 0, land: 0, air: 0, cry: 0, tear: 0, speed: 0, drop: 0, duration: 0.4 })
    .set(s, { zoom: 0, flow: 1, sky: 1, rise: 1, pic: 0, heart: 1, shake: 0.25, home: 1, seed: 1, dark: 0, beat: 0 })
    .set(g, { seen: 0, up: 1, lit: 1, beat: 0 })
    .to(g, { seen: 1, duration: 0.7 })
    .to(s, { drop: 1, duration: 0.7 }, "<")
    .call(done, undefined, "-=0.3");
}

/** she touched it: it rises a little, falls, and its light goes into the ground */
export function plant(h: Heaven, c: { touch: () => void; done: () => void }) {
  const s = h.s;
  const g = h.ground!.s;
  gsap.killTweensOf([s, g], "beat,shake,seed,home,lit,up,fall");
  Object.assign(s, { home: 1, seed: 1 });
  return gsap
    .timeline()
    .set(g, { up: 1, lit: 1 }, 0)
    .to(s, { shake: 0.9, duration: 0.2 }, 0)
    .to(s, { drip: -0.16, duration: 0.3, ease: "power2.out" }, 0)
    .to(s, { drip: 1, duration: 0.5, ease: "power2.in" }, 0.3)
    .call(c.touch, undefined, 0.78)
    .to(s, { drop: 0, duration: 0.14, ease: "power1.in" }, 0.8)
    .fromTo(g, { r1: 0.001 }, { r1: 1, duration: 1.7, ease: "none" }, 0.79)
    .fromTo(g, { r2: 0 }, { r2: 1, duration: 1.7, ease: "none" }, 0.97)
    .to(g, { seed: 1.5, duration: 0.16, ease: "power2.out" }, 0.79)
    .to(g, { seed: 0.62, duration: 1.1, ease: "power2.inOut" }, 0.97)
    .to(g, { lit: 0.25, moon: 0.34, duration: 1.1, ease: "sine.inOut" }, 0.85)
    .to(s, { dark: 1, duration: 1.3, ease: "sine.inOut" }, 0.7)
    .call(c.done, undefined, 2.05);
}

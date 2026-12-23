import { gsap } from "../lib/gsap";
import type { Flower } from "../lib/flower";
import type { Heaven } from "../lib/heaven";
import type { Score } from "../lib/score";
import { buzz } from "../lib/haptic";

/* The first act, in two parts: the gods take their seats, and then their tears become one and fall all the way down. */

/** the words fly in and become them, one after the other */
export function gather(h: Heaven, then: () => void) {
  const s = h.s;
  return gsap
    .timeline({ defaults: { ease: "sine.inOut" }, onComplete: then })
    .to(s, { sky: 1, duration: 0.9, ease: "power1.out" }, 0)
    .to(s, { build: 1, duration: 5.2 }, 0.3)
    .to(s, { aura: 1, duration: 2 }, 3.6);
}

/** his eye, the two of them, a tear from everybody, the universe, the Earth */
export function descend(h: Heaven, f: Flower, c: { score: () => Score; say: (i: number) => HTMLElement | null; done: () => void }) {
  const s = h.s;
  const tall = f.w < f.h;
  const tl = gsap.timeline({ defaults: { ease: "sine.inOut" } });
  const show = (i: number, at: number, sec: number) => {
    const el = c.say(i);
    if (el) tl.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, at).to(el, { opacity: 0, duration: 0.4, ease: "power1.in" }, at + sec);
  };
  const beat = () => gsap.fromTo(s, { beat: 1 }, { beat: 0, duration: 0.55, ease: "power2.out", overwrite: "auto" });

  /* 1. down to Vishnu, through the words, until he is alive; and in his eye: us */
  const A = 0;
  tl.call(() => c.score()?.rush(3.2), undefined, A + 0.1)
    .to(s, { zoom: 1, duration: 3.6, ease: "power2.inOut" }, A)
    .to(s, { alive: 0.5, duration: 1.5 }, A + 1.0)
    .to(s, { photo: 1, duration: 1.4 }, A + 2.5)
    .call(
      () => {
        c.score()?.spark(5);
        c.score()?.heart(beat, 1000);
      },
      undefined,
      A + 2.9
    )
    .to(s, { wet: 1, duration: 1.8 }, A + 3.2);
  show(0, A + 0.4, 2.2);
  show(1, A + 3.1, 2.4);

  /* 2. he cries, and they all do; every tear carries the two of them */
  const C = A + 5.0;
  tl.to(s, { cry: 1, duration: 1.0, ease: "power2.out" }, C)
    .call(
      () => {
        c.score()?.calm();
        c.score()?.drip();
        buzz(10);
      },
      undefined,
      C + 0.2
    )
    .to(s, { zoom: 0, duration: 2.0, ease: "power2.inOut" }, C + 0.45)
    .to(s, { alive: 0, photo: 0, wet: 0, duration: 1.2 }, C + 0.9);
  for (let i = 0; i < 6; i++) tl.call(() => c.score()?.drip(0.5 + 0.1 * (i % 3)), undefined, C + 2.0 + i * 0.27);
  show(2, C + 2.1, 2.5);
  tl.to(s, { flow: 1, duration: 3.1, ease: "none" }, C + 2.2)
    .set(s, { dropX: 0, dropY: 0.02, point: 1.1, shake: 0.6, pic: 1, heart: 0, back: 1 }, C + 2.2)
    .to(s, { drop: 1, duration: 0.8 }, C + 3.3)
    .fromTo(s, { dropS: 0.05 }, { dropS: tall ? 0.46 : 0.36, duration: 2.1, ease: "power1.out", immediateRender: false }, C + 3.3)
    .call(() => (c.score()?.temple(0.8), buzz(14)), undefined, C + 5.2);

  /* 3. one drop now: it falls through the whole universe */
  const D = C + 5.4;
  tl.call(() => c.score()?.fall(7), undefined, D)
    .to(s, { down: 11, duration: 1.5, ease: "power2.in" }, D)
    .to(s, { court: 0, duration: 0.7 }, D + 0.8)
    .to(s, { speed: 1, duration: 1.2, ease: "power2.in" }, D + 0.1)
    .to(s, { fall: 4.3, duration: 5.0 }, D)
    .to(s, { pic: 0, duration: 1.2 }, D + 2.6)
    .to(s, { heart: 1, duration: 1.3 }, D + 2.3)
    .call(() => c.score()?.heart(beat, 940), undefined, D + 2.6)
    .to(s, { dropS: tall ? 0.3 : 0.24, duration: 2.4 }, D + 2.6);
  show(3, D + 0.9, 2.4);

  /* 4. the Earth, India, the lights, the night */
  const E = D + 3.3;
  tl.to(s, { earth: 0.62, duration: 2.0, ease: "sine.out" }, E)
    .to(s, { speed: 0.15, duration: 1.4 }, E)
    .to(s, { earth: 0.995, duration: 1.6, ease: "power2.in" }, E + 1.8)
    .to(s, { air: 1, duration: 0.8, ease: "power1.in" }, E + 2.6)
    .fromTo(s, { airY: 0 }, { airY: 2.2, duration: 2.0, ease: "none", immediateRender: false }, E + 2.5);
  show(4, E + 0.3, 2.3);
  tl.call(c.done, undefined, E + 3.6)
    .set(s, { earth: 0, dark: 0, speed: 0 }, E + 3.6)
    .to(s, { air: 0, duration: 1.0 }, E + 3.6)
    .to(s, { drop: 0, duration: 0.7 }, E + 3.8);
  return tl;
}

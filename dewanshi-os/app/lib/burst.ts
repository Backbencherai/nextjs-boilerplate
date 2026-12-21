import { gsap, reduced } from "./gsap";

// Little bursts of hearts, petals or confetti from one point on the screen.

type Opts = {
  n?: number;
  chars?: string[];
  colors?: string[];
  /** degrees: 270 is straight up */
  angle?: [number, number];
  speed?: [number, number];
  size?: [number, number];
  gravity?: number;
  duration?: number;
};

const COLORS = ["#c8243a", "#f4a6b7", "#ffd37a", "#ffffff", "#9cc6e8"];

export function burst(x: number, y: number, o: Opts = {}) {
  if (typeof document === "undefined") return;
  const n = reduced() ? Math.min(8, o.n ?? 24) : (o.n ?? 24);
  const chars = o.chars ?? ["♥"];
  const colors = o.colors ?? COLORS;
  const [s0, s1] = o.size ?? [12, 26];
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  const bits = Array.from({ length: n }, (_, k) => {
    const s = document.createElement("span");
    s.textContent = chars[k % chars.length];
    s.style.color = colors[k % colors.length];
    s.style.left = x + "px";
    s.style.top = y + "px";
    s.style.fontSize = s0 + Math.random() * (s1 - s0) + "px";
    layer.appendChild(s);
    return s;
  });
  if (reduced()) {
    // no flying: the hearts appear around the point and fade where they are
    bits.forEach((b, k) => {
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.5;
      const r = 26 + Math.random() * 22;
      gsap.set(b, { x: Math.cos(a) * r, y: Math.sin(a) * r, opacity: 0 });
    });
    gsap.to(bits, { opacity: 1, duration: 0.2, stagger: 0.03, yoyo: true, repeat: 1, repeatDelay: 0.5, onComplete: () => layer.remove() });
    return;
  }
  const dur = o.duration ?? 1.6;
  const [a0, a1] = o.angle ?? [200, 340];
  const [v0, v1] = o.speed ?? [220, 560];
  gsap.to(bits, {
    physics2D: { velocity: () => gsap.utils.random(v0, v1), angle: () => gsap.utils.random(a0, a1), gravity: o.gravity ?? 700 },
    rotation: () => gsap.utils.random(-300, 300),
    duration: dur,
    ease: "none",
  });
  gsap.to(bits, { opacity: 0, duration: 0.5, delay: dur - 0.5, onComplete: () => layer.remove() });
}

/** hearts falling from the top of the screen */
export function rain(n = 36) {
  if (typeof document === "undefined") return;
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const still = reduced();
  const count = still ? 12 : n;
  const bits = Array.from({ length: count }, (_, k) => {
    const s = document.createElement("span");
    s.textContent = k % 4 ? "♥" : "✦";
    s.style.color = COLORS[k % COLORS.length];
    s.style.left = Math.random() * w + "px";
    s.style.top = still ? 40 + Math.random() * (h - 80) + "px" : "-30px";
    s.style.fontSize = 14 + Math.random() * 22 + "px";
    layer.appendChild(s);
    return s;
  });
  if (still) {
    // no falling: the hearts fade in where they are and fade away again
    gsap.set(bits, { opacity: 0 });
    gsap.to(bits, { opacity: 1, duration: 0.35, stagger: 0.05, yoyo: true, repeat: 1, repeatDelay: 1.2, onComplete: () => layer.remove() });
    return;
  }
  bits.forEach((s) =>
    gsap.to(s, {
      y: h + 80,
      x: gsap.utils.random(-80, 80),
      rotation: gsap.utils.random(-360, 360),
      duration: gsap.utils.random(2.2, 3.8),
      delay: Math.random() * 1.2,
      ease: "power1.in",
    }),
  );
  gsap.delayedCall(5.2, () => layer.remove());
}

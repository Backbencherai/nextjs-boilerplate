"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { content } from "../content";
import Photo from "./Photo";
import Title from "./Title";

/* A foil card: scratch it with a finger or the mouse to reveal a hidden photo and line */
export default function Scratch() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    let drawing = false;
    let last: [number, number] | null = null;
    let checks = 0;
    let finished = false;

    const paint = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      const g = ctx.createLinearGradient(0, 0, r.width, r.height);
      g.addColorStop(0, "#c9a0aa");
      g.addColorStop(0.45, "#f3dde2");
      g.addColorStop(0.55, "#e7c4cc");
      g.addColorStop(1, "#b88893");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, r.width, r.height);
      // fine foil texture
      for (let i = 0; i < 1400; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.18})`;
        ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 1, 1);
      }
      ctx.fillStyle = "rgba(42,7,17,0.72)";
      ctx.textAlign = "center";
      ctx.font = `italic 400 ${Math.max(22, r.width / 14)}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-serif") || "Georgia"}, Georgia, serif`;
      ctx.fillText("Scratch me", r.width / 2, r.height / 2);
      ctx.font = `500 13px system-ui, sans-serif`;
      ctx.fillText("something is hiding under here", r.width / 2, r.height / 2 + 30);
    };
    paint();

    const pos = (e: PointerEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const scratch = (p: [number, number]) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(36, c.getBoundingClientRect().width / 10);
      ctx.beginPath();
      ctx.moveTo(...(last ?? p));
      ctx.lineTo(...p);
      ctx.stroke();
      last = p;
      if (++checks % 8 === 0) measure();
    };
    const measure = () => {
      const { data } = ctx.getImageData(0, 0, c.width, c.height);
      let clear = 0;
      for (let i = 3; i < data.length; i += 64) if (data[i] === 0) clear++;
      const k = clear / (data.length / 64);
      setProgress(k);
      if (k > 0.5 && !finished) {
        finished = true;
        setDone(true);
        const r = c.getBoundingClientRect();
        confetti({
          particleCount: 120,
          spread: 100,
          origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight },
          colors: ["#f24d72", "#fbe4e7", "#b11f43", "#ffffff"],
        });
      }
    };
    const down = (e: PointerEvent) => {
      drawing = true;
      last = null;
      c.setPointerCapture(e.pointerId);
      scratch(pos(e));
    };
    const move = (e: PointerEvent) => drawing && scratch(pos(e));
    const up = () => {
      drawing = false;
      last = null;
      measure();
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <section className="band wine secret" id="secret">
      <div className="wrap secret-grid">
        <header className="sec-head left">
          <p className="kicker">A secret</p>
          <Title text="Scratch to" accent="reveal" />
          <p className="lede">Use your finger, or click and drag. Keep going until it shows.</p>
          <div className="scratch-meter" aria-hidden>
            <i style={{ transform: `scaleX(${done ? 1 : Math.min(1, progress / 0.5)})` }} />
          </div>
        </header>
        <div className={`scratch ${done ? "done" : ""}`}>
          <div className="scratch-under">
            <Photo src={content.secret.photo} alt="" />
            <p>{content.secret.line}</p>
          </div>
          <canvas ref={canvas} data-cursor="Scratch" aria-label="Scratch card" />
        </div>
      </div>
    </section>
  );
}

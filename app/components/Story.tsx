"use client";

import { useEffect, useState } from "react";
import { content } from "../content";
import Reveal, { useInView } from "./Reveal";

function CountUp({ to, duration = 2200 }: { to: number; duration?: number }) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.5);
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const s = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - s) / duration);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return <span ref={ref}>{v.toLocaleString("en-US")}</span>;
}

export default function Story() {
  const nums = [1, 117, content.total, 1];
  return (
    <section className="section story" id="story">
      <Reveal>
        <p className="eyebrow">how I wrote it</p>
        <h2 className="title">
          From three words to <span className="accent">{content.total.toLocaleString("en-US")}</span>
        </h2>
      </Reveal>
      <div className="timeline">
        {content.story.map((s, i) => (
          <Reveal key={s.n} delay={i * 120} className="tl-item">
            <div className="tl-dot" />
            <div className="tl-num">
              <CountUp to={nums[i] ?? 1} />
            </div>
            <div className="tl-text">
              <span className="tl-n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

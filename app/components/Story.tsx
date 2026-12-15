"use client";

import { useEffect, useState } from "react";
import { content } from "../content";
import { useInView } from "./Reveal";
import Title from "./Title";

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
    <section className="band paper story" id="story">
      <div className="wrap story-grid">
        <header className="story-head">
          <p className="kicker">How it was made</p>
          <Title text="From three small words to" accent={content.total.toLocaleString("en-US")} />
          <p className="lede">It took one feeling, a lot of patience and every language I could find.</p>
        </header>
        <ol className="steps">
          {content.story.map((s, i) => (
            <li key={s.n} className="step">
              <span className="step-num">
                <CountUp to={nums[i] ?? 1} />
              </span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

import type { Mark, Sport } from "@/lib/sports";

function Shape({ m, w, bare }: { m: Mark; w: number; bare?: boolean }) {
  const dash = "dash" in m && m.dash;
  const common = { fill: "none", stroke: "#fff", strokeWidth: w, ...(dash ? { strokeDasharray: `${w * 4} ${w * 4}` } : { pathLength: 1, className: "draw" }) };
  if (m.t === "l") return <path d={`M${m.p[0]} ${m.p[1]}L${m.p[2]} ${m.p[3]}`} {...common} />;
  if (m.t === "dot") return <circle cx={m.c[0]} cy={m.c[1]} r={w * 1.6} fill="#fff" />;
  if (m.t === "r") {
    const [x, y, width, height] = m.p;
    return (
      <>
        {m.fill && !bare && <rect {...{ x, y, width, height }} rx={m.round} fill={m.fill} />}
        {m.line && <rect {...{ x, y, width, height }} rx={m.round} {...common} />}
      </>
    );
  }
  const [a, b] = m.a;
  if (b - a > 6.28) return <circle cx={m.c[0]} cy={m.c[1]} r={m.r} {...common} />;
  // Rounded so the server and the browser print the same path.
  const at = (t: number) => `${(m.c[0] + Math.cos(t) * m.r).toFixed(3)} ${(m.c[1] + Math.sin(t) * m.r).toFixed(3)}`;
  return <path d={`M${at(a)}A${m.r} ${m.r} 0 ${b - a > Math.PI + 1e-6 ? 1 : 0} 1 ${at(b)}`} {...common} />;
}

/** A court drawn to scale from above. `bare` leaves only the lines, like a blueprint. */
export function CourtPlan({ sport, className, bare }: { sport: Sport; className?: string; bare?: boolean }) {
  const [L, W] = sport.total;
  const [l, w] = sport.size;
  const rx = sport.kit === "cricket" ? 65 : sport.kit === "track" ? 46.26 : sport.kit === "skating" ? 10 : 0;
  return (
    <svg className={className} viewBox={`${-L / 2} ${-W / 2} ${L} ${W}`} aria-hidden="true">
      {!bare && <rect x={-L / 2} y={-W / 2} width={L} height={W} fill={sport.colors.apron} />}
      {!bare && <rect x={-l / 2} y={-w / 2} width={l} height={w} rx={rx} fill={sport.colors.court} />}
      {sport.marks.map((m, i) => <Shape key={i} m={m} bare={bare} w={Math.max(sport.lineW, L / 260)} />)}
    </svg>
  );
}

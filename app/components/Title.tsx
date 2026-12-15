/* Section title split into letters, so each one can fly in and assemble on scroll */
export default function Title({ text, accent, after }: { text: string; accent?: string; after?: string }) {
  const words = (s: string, cls = "") =>
    s
      .split(" ")
      .filter(Boolean)
      .flatMap((w, i) => [
        <span className={`w ${cls}`} key={cls + i + w} aria-hidden>
          {Array.from(w).map((ch, k) => (
            <span className="c" key={k}>
              {ch}
            </span>
          ))}
        </span>,
        " ",
      ]);
  const label = [text, accent, after].filter(Boolean).join(" ");
  return (
    <h2 className="title split" aria-label={label}>
      {words(text)}
      {accent && words(accent, "accent")}
      {after && words(after)}
    </h2>
  );
}

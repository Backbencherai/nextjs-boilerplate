/* Section title with each word wrapped so it can rise in on scroll */
export default function Title({ text, accent, after }: { text: string; accent?: string; after?: string }) {
  const words = (s: string, cls = "") =>
    s
      .split(" ")
      .filter(Boolean)
      .flatMap((w, i) => [
        <span className={`w ${cls}`} key={cls + i + w}>
          <span>{w}</span>
        </span>,
        " ",
      ]);
  return (
    <h2 className="title split">
      {words(text)}
      {accent && words(accent, "accent")}
      {after && words(after)}
    </h2>
  );
}

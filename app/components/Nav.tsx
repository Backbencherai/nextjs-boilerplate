"use client";

const LINKS = [
  ["#flower", "flower"],
  ["#story", "story"],
  ["#languages", "117"],
  ["#cards", "cards"],
  ["#bouquet", "bouquet"],
  ["#memories", "memories"],
  ["#heart", "heart"],
  ["#letter", "letter"],
];

export default function Nav() {
  return (
    <nav className="nav">
      <a href="#flower" className="nav-logo">
        ♡
      </a>
      <div className="nav-links">
        {LINKS.map(([h, l]) => (
          <a key={h} href={h}>
            {l}
          </a>
        ))}
      </div>
    </nav>
  );
}

"use client";

import { useState } from "react";

/* Shows the photo, or a soft placeholder until the real photo is added to /public/photos */
export default function Photo({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src)
    return (
      <span className={`photo-ph ${className}`}>
        <span>♡</span>
        <small>photo coming soon</small>
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} loading="lazy" />;
}

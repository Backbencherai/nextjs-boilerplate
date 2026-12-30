import type { Sport } from "@/lib/sports";
import { Shot } from "./Shot";

/** Stands in for the live view while it loads, and wherever 3D is unavailable. */
export function Poster({ sport, eager }: { sport: Sport; eager?: boolean }) {
  return <div className="poster" key={sport.slug}><Shot slug={sport.slug} eager={eager} /></div>;
}

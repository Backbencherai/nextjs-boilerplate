"use client";

import { useEffect, useState } from "react";

/** the time, refreshed on the minute */
export function useNow(every = 1000 * 15) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}

export const hhmm = (d: Date, h12 = true) => d.toLocaleTimeString([], { hour: h12 ? "numeric" : "2-digit", minute: "2-digit", hour12: h12 }).replace(/\s?[AP]M$/i, "");
export const ampm = (d: Date) => (d.getHours() < 12 ? "AM" : "PM");
export const longDate = (d: Date) => d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
export const shortDate = (d: Date) => d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
export const greeting = (d: Date) => {
  const h = d.getHours();
  return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 22 ? "Good evening" : "Good night";
};

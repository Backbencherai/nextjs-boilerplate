"use client";

import { useSyncExternalStore } from "react";
import { useOS } from "./store";

/** follows a media query; false while the page is still being made */
export function useQuery(q: string) {
  return useSyncExternalStore(
    (on) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", on);
      return () => m.removeEventListener("change", on);
    },
    () => window.matchMedia(q).matches,
    () => false
  );
}

/** a tablet, whichever way it is held */
export const useTablet = () => useQuery("(min-width: 700px) and (min-height: 560px)");

/** room for two things side by side: a window on a computer, or an app on a tablet */
export function useWide() {
  const { mode } = useOS();
  const tablet = useTablet();
  return mode === "desktop" || tablet;
}

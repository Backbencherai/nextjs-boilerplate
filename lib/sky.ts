import { useEffect } from "react";

/** Tells the clear header whether it is over a dark sky or a bright one, so its text stays readable. */
export function useSky(dark: boolean) {
  useEffect(() => {
    document.documentElement.dataset.sky = dark ? "night" : "day";
    return () => { delete document.documentElement.dataset.sky; };
  }, [dark]);
}

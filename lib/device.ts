import { useEffect, useState } from "react";

type Device = { deviceMemory?: number; connection?: { saveData?: boolean } };

/** Someone on a costly or slow connection has asked for less. */
export const saveData = () => !!(navigator as Device).connection?.saveData;

let able: boolean | undefined;
/** Asked once per visit: can this device draw the live views at all? */
export function canDraw() {
  if (able === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      able = !!gl && !saveData() && ((navigator as Device).deviceMemory ?? 8) >= 1.5;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      able = false;
    }
  }
  return able;
}
/** From here on, this device gets pictures. */
export const giveUp = () => { able = false; };

/** True while the element is on screen or close to it. Live views are only held in memory for that long. */
export function useNear(ref: React.RefObject<HTMLElement | null>, start = false) {
  const [near, setNear] = useState(start);
  useEffect(() => {
    const small = Math.min(innerWidth, innerHeight) < 700;
    const io = new IntersectionObserver((es) => setNear(es[es.length - 1].isIntersecting), { rootMargin: small ? "70% 0px" : "250% 0px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [ref]);
  return near;
}

/** the first page (Dawn.tsx): "on" while everything is made ready, "live" when the drawing has taken the gate over,
    "go" when its doors open, "off" for the rest of the time */
export function dawn(is: "on" | "live" | "go" | "off") {
  const el = document.getElementById("dawn");
  if (el) el.className = `dw-${is}`;
}
/** the gate on the first page: the drawing stands in the same place */
export const gateOnPage = () => document.querySelector("#dawn .dw-gate");

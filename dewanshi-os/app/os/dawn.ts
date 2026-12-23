/** the first light (Dawn.tsx): "on" while everything is made ready, "go" when it bursts, "off" for the rest of the time */
export function dawn(is: "on" | "go" | "off") {
  const el = document.getElementById("dawn");
  if (el) el.className = `dw-${is}`;
}

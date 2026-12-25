/* The back camera as a doctor: a fingertip on the lens, the little lamp next to it, and the colour of the light that comes through. */
export type Eye = { light: boolean; stop(): void };
export async function eye(see: (t: number, r: number, g: number, b: number) => void): Promise<Eye> {
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 } } }), track = s.getVideoTracks()[0];
  let light = false, over = false; try { const can = track.getCapabilities?.() as { torch?: boolean } | undefined; if (can?.torch) { await track.applyConstraints({ advanced: [{ torch: true } as MediaTrackConstraintSet] }); light = true; } } catch { /* it has to work with the light of the room */ }
  const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.srcObject = s; await v.play().catch(() => {}); const c = document.createElement("canvas"); c.width = 24; c.height = 18; const g = c.getContext("2d", { willReadFrequently: true })!; let last = -1;
  const look = (now: number) => { if (over) return; if (v.readyState >= 2 && v.currentTime !== last) { last = v.currentTime; g.drawImage(v, 0, 0, 24, 18); const d = g.getImageData(0, 0, 24, 18).data; let r = 0, q = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; q += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; see(now / 1000, r / n, q / n, b / n); } next(); };
  const next = () => { if ("requestVideoFrameCallback" in v) v.requestVideoFrameCallback((n) => look(n)); else requestAnimationFrame(look); }; next();
  return { light, stop() { over = true; s.getTracks().forEach((t) => t.stop()); v.srcObject = null; } };
}

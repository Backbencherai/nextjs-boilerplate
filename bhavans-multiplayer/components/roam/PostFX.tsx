"use client";

/**
 * The camera "lens": everything the eye expects from a real photo that a plain WebGL render lacks.
 *  - ambient occlusion: soft contact shadows where walls meet the ground, under cars, in corners
 *  - bloom: street lamps, headlights and sun glints glow at night and on bright metal
 *  - filmic tone mapping: highlights roll off like film instead of clipping
 *  - anti-aliasing and a light vignette
 * "ultra" is for desktops, "high" drops the ambient occlusion for phones, "fast" turns it all off.
 */
import { Bloom, EffectComposer, FXAA, HueSaturation, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

export type Gfx = "ultra" | "high" | "fast";
export const GFX_META: Record<Gfx, { icon: string; name: string; note: string }> = {
  ultra: { icon: "🎬", name: "Ultra", note: "Contact shadows, glow, film colour" },
  high: { icon: "✨", name: "High", note: "Glow and film colour, lighter on phones" },
  fast: { icon: "⚡", name: "Fast", note: "No effects, best battery" },
};

const KEY = "bhv-gfx";
export function loadGfx(mobile: boolean): Gfx {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "ultra" || v === "high" || v === "fast") return v;
  } catch {}
  return mobile ? "high" : "ultra";
}
export function saveGfx(g: Gfx) {
  try {
    localStorage.setItem(KEY, g);
  } catch {}
}

export function PostFX({ gfx, night, dusk, indoor }: { gfx: Gfx; night: boolean; dusk: boolean; indoor: boolean }) {
  if (gfx === "fast") return null;
  const ultra = gfx === "ultra";
  // Before tone mapping a sunlit white wall is already above 1, so only real light sources should glow by day.
  const threshold = indoor ? 1.1 : night ? 0.92 : dusk ? 1.4 : 2.4;
  return (
    <EffectComposer multisampling={0} key={gfx}>
      {ultra ? (
        <N8AO
          halfRes
          quality="medium"
          aoRadius={indoor ? 0.9 : 3}
          distanceFalloff={indoor ? 0.35 : 1}
          intensity={indoor ? 2.4 : night ? 1.6 : 2.8}
          color="#0a0d14"
        />
      ) : (
        <></>
      )}
      <Bloom mipmapBlur luminanceThreshold={threshold} luminanceSmoothing={0.25} intensity={night ? 0.8 : indoor ? 0.35 : 0.5} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation saturation={night ? 0.04 : 0.08} />
      <Vignette offset={0.3} darkness={indoor ? 0.35 : 0.42} />
      {/* anti-aliasing last, in its own pass (it has to sample neighbouring pixels) */}
      {ultra ? <SMAA /> : <FXAA />}
    </EffectComposer>
  );
}

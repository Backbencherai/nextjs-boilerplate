/* Several small shader tweaks on one material (wind sway, leaf alpha, …), each with its own program-cache key. */
import type * as THREE from "three";

type Hook = Parameters<THREE.Material["onBeforeCompile"]>[0];
export function chainShader(m: THREE.Material, key: string, fn: (sh: Hook) => void) {
  const ud = m.userData as { chain?: string };
  if (ud.chain?.split("|").includes(key)) return; // (already applied)
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    fn(sh);
  };
  ud.chain = (ud.chain ?? "") + "|" + key;
  m.customProgramCacheKey = () => "chain" + ud.chain;
  m.needsUpdate = true;
}

/**
 * Leaves that stay leafy far away: alpha-tested foliage thins out as its texture shrinks (the mip-maps average
 * the cut-outs away), so boost alpha by how far down the mip chain we're sampling.
 */
export function leafAlpha(m: THREE.Material) {
  chainShader(m, "leafA", (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
#ifdef USE_MAP
  vec2 lfT = vMapUv * vec2(textureSize(map, 0));
  vec2 lfX = dFdx(lfT);
  vec2 lfY = dFdy(lfT);
  diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(lfX, lfX), dot(lfY, lfY)))) * 0.32;
#endif`
    );
  });
}

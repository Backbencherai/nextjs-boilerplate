/*
 * Aerial perspective for Sky Island: real haze instead of a flat fog.
 *  - Exponential height fog: the air is densest in the valleys and thins with altitude, so mountain tops stay
 *    crisp, low ground goes blue-grey with distance, and the haze thins as you climb.
 *  - Sun glow: looking towards the sun, the haze lights up warm (strongly at dawn and dusk).
 *  - Beer-Lambert falloff, so even nearby hills pick up a little haze, as they do in real air.
 *
 * three.js only uploads a fog's colour plus near/far (linear fog) or density (exp2) to shaders, so SkyFog is a
 * linear fog that carries its density in `near` and the sun's direction packed into `far`. The patched fog chunk
 * tells them apart from an ordinary linear fog by `near` being tiny (an ordinary fog starts metres away),
 * so other pages that use a normal linear fog keep working.
 */
import * as THREE from "three";

let patched = false;
function patchFogChunks() {
  if (patched) return;
  patched = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  C.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogRel;
#endif`;
  C.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogRel = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz; // camera-relative, in world axes
#endif`;
  C.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogRel;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
  C.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
  #else
    if ( fogNear < 0.05 ) {
      // SkyFog: height fog with a sun glow
      float fDist = length( vFogRel );
      vec3 fDir = vFogRel / max( fDist, 0.001 );
      const float fHk = 0.00075; // ~1.3 km scale height
      float fDy = vFogRel.y;
      float fHt = abs( fHk * fDy ) > 0.001 ? ( 1.0 - exp( - fHk * fDy ) ) / ( fHk * fDy ) : 1.0;
      float fX = fogNear * exp( - fHk * max( cameraPosition.y, -20.0 ) ) * fHt * fDist;
      float fogFactor = 1.0 - exp( - ( 0.45 * fX + 0.5 * fX * fX ) );
      float fAzq = floor( fogFar / 1024.0 );
      float fAz = fAzq / 1023.0 * 6.2831853 - 3.1415927;
      float fEl = ( fogFar - fAzq * 1024.0 ) / 1023.0 * 3.1415927 - 1.5707963;
      vec3 fSun = vec3( cos( fEl ) * sin( fAz ), sin( fEl ), cos( fEl ) * cos( fAz ) );
      float fSg = max( dot( fDir, fSun ), 0.0 );
      float fGlow = ( pow( fSg, 8.0 ) * 0.55 + pow( fSg, 48.0 ) * 0.6 ) * smoothstep( -0.08, 0.12, fSun.y );
      gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * ( 1.0 + fGlow * vec3( 0.95, 0.62, 0.28 ) ), fogFactor );
    } else {
      float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
      gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
    }
  #endif
#endif`;
}

patchFogChunks(); // (before anything compiles)

export class SkyFog extends THREE.Fog {
  constructor(color: THREE.ColorRepresentation) {
    patchFogChunks();
    super(color, 0.0001, 1);
  }
  /** Haze density per metre at sea level (clear air is about 0.00008). */
  set density(d: number) {
    this.near = Math.min(0.049, Math.max(1e-6, d));
  }
  get density() {
    return this.near;
  }
  /** The direction to the sun (unit vector), packed for the shader. */
  setSun(d: THREE.Vector3) {
    const az = Math.atan2(d.x, d.z);
    const el = Math.asin(Math.max(-1, Math.min(1, d.y)));
    const a = Math.round(((az + Math.PI) / (Math.PI * 2)) * 1023);
    const e = Math.round(((el + Math.PI / 2) / Math.PI) * 1023);
    this.far = a * 1024 + e;
  }
}

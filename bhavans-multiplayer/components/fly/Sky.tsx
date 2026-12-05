"use client";
/*
 * The sky over Sky Island: a gradient that warms on the sun's side at dawn and dusk, the real sun disc,
 * twinkling stars and the Milky Way at night, the moon lit from the real sun (so its phase is right),
 * sunlight with soft shadows that follow you, moonlight, aerial haze, and reflections baked from this same sky.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SkyFog } from "./atmosphere";
import { S } from "./state";

const SKY_VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FS = /* glsl */ `
uniform vec3 uZen;
uniform vec3 uHor;
uniform vec3 uHorSun;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform float uSunI;
uniform float uStars;
uniform float uTime;
uniform float uCloud;
uniform float uFlash;
varying vec3 vDir;
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec2 a = normalize(d.xz + vec2(1e-4));
  vec2 b = normalize(uSunDir.xz + vec2(1e-4));
  float side = pow(dot(a, b) * 0.5 + 0.5, 2.5);
  float low = 1.0 - smoothstep(-0.05, 0.5, uSunDir.y);
  vec3 hor = mix(uHor, uHorSun, side * (0.25 + 0.75 * low));
  float t = pow(1.0 - clamp(y, 0.0, 1.0), 4.0);
  vec3 col = mix(uZen, hor, t);
  if (y < 0.0) col = mix(hor, hor * 0.6, smoothstep(0.0, 0.3, -y));
  float c = max(dot(d, uSunDir), 0.0);
  float clear = 1.0 - uCloud * 0.7;
  col += uSunCol * (pow(c, 6.0) * 0.16 + pow(c, 40.0) * 0.4 + pow(c, 500.0) * 1.4) * uSunI * 0.3 * clear;
  float disc = smoothstep(0.99986, 0.99994, c) * step(-0.03, uSunDir.y);
  col += uSunCol * disc * 28.0 * (1.0 - uCloud * 0.9);
  if (uStars > 0.01 && y > 0.0) {
    vec3 p = d * 220.0;
    vec3 id = floor(p);
    float h = hash(id);
    if (h > 0.9955) {
      vec3 o = vec3(hash(id + 1.3), hash(id + 2.7), hash(id + 5.1)) - 0.5;
      float dd = length(fract(p) - 0.5 - o * 0.5);
      float tw = 0.6 + 0.4 * sin(uTime * (1.5 + h * 30.0) + h * 300.0);
      float br = smoothstep(0.22, 0.0, dd) * (0.35 + (h - 0.9955) / 0.0045) * tw;
      col += vec3(0.85 + o.x * 0.3, 0.9, 1.0 - o.x * 0.2) * br * 3.0 * uStars * smoothstep(0.0, 0.18, y);
    }
    float band = exp(-pow(dot(d, normalize(vec3(0.35, 0.5, 0.79))) * 3.2, 2.0));
    float dust = hash(floor(d * 120.0)) * 0.5 + hash(floor(d * 40.0)) * 0.5;
    col += vec3(0.3, 0.31, 0.42) * band * (0.04 + dust * 0.05) * uStars * smoothstep(0.0, 0.3, y);
  }
  col += vec3(0.75, 0.8, 1.0) * uFlash * 0.8;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const MOON_VS = /* glsl */ `
varying vec3 vN;
varying vec3 vP;
void main() {
  vN = normal;
  vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const MOON_FS = /* glsl */ `
uniform vec3 uSunDir;
uniform float uVis;
varying vec3 vN;
varying vec3 vP;
float n3(vec3 p) { return sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 2.7 + sin(p.z * 3.7)) * sin(p.z * 2.9 + sin(p.x * 1.9)); }
void main() {
  vec3 n = normalize(vN);
  float l = smoothstep(-0.04, 0.2, dot(n, uSunDir));
  float maria = 0.78 + 0.14 * n3(vP * 2.2) + 0.08 * n3(vP * 7.0);
  vec3 col = vec3(0.98, 0.96, 0.9) * (l * 2.4 * maria + 0.025);
  gl_FragColor = vec4(col * uVis, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

let glowTex: THREE.Texture | null = null;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,0.55)");
  gr.addColorStop(0.25, "rgba(255,255,255,0.18)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

export function SkySystem({ shadows, envKey }: { shadows: boolean; envKey: string }) {
  const { scene, gl, camera } = useThree();
  const dome = useRef<THREE.Mesh>(null);
  const moon = useRef<THREE.Group>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const moonL = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VS,
        fragmentShader: SKY_FS,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: {
          uZen: { value: new THREE.Color() },
          uHor: { value: new THREE.Color() },
          uHorSun: { value: new THREE.Color() },
          uSunDir: { value: new THREE.Vector3(0, 1, 0) },
          uSunCol: { value: new THREE.Color() },
          uSunI: { value: 1 },
          uStars: { value: 0 },
          uTime: { value: 0 },
          uCloud: { value: 0 },
          uFlash: { value: 0 },
        },
      }),
    []
  );
  const moonMat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: MOON_VS, fragmentShader: MOON_FS, depthWrite: false, depthTest: false, fog: false, uniforms: { uSunDir: { value: new THREE.Vector3() }, uVis: { value: 1 } } }),
    []
  );
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: glow(), color: "#c9d6ff", transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }), []);
  const fog = useMemo(() => new SkyFog("#a9c6e6"), []);

  useLayoutEffect(() => {
    scene.fog = fog;
    return () => {
      if (scene.fog === fog) scene.fog = null;
    };
  }, [scene, fog]);

  // reflections: bake this sky into an environment map whenever it changes noticeably
  const envScene = useMemo(() => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
    return s;
  }, [skyMat]);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(envScene, 0.035, 0.1, 1000);
    pm.dispose();
    scene.environment = rt.texture;
    (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.9;
    return () => {
      if (scene.environment === rt.texture) scene.environment = null;
      rt.dispose();
    };
  }, [envKey, gl, scene, envScene]);

  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.shadow.mapSize.set(S.mobile ? 1024 : 2048, S.mobile ? 1024 : 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = c.bottom = -140;
    c.right = c.top = 140;
    c.near = 10;
    c.far = 4000;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.6;
    c.updateProjectionMatrix();
  }, []);

  useFrame((_, dt) => {
    const cel = S.cel;
    const pal = S.pal;
    if (!cel || !pal) return;
    const u = skyMat.uniforms;
    u.uTime.value += dt;
    u.uZen.value.copy(pal.zenith);
    u.uHor.value.copy(pal.horizon);
    u.uHorSun.value.copy(pal.horizonSun);
    u.uSunDir.value.copy(cel.sun);
    u.uSunCol.value.copy(pal.sun);
    u.uSunI.value = pal.sunI;
    u.uStars.value = pal.stars;
    u.uCloud.value = S.cloud;
    u.uFlash.value = S.flash;
    dome.current?.position.copy(camera.position);
    // the moon: 0.9° across, high in the sky, above everything else
    if (moon.current) {
      moon.current.position.copy(camera.position).addScaledVector(cel.moon, 30000);
      moon.current.lookAt(camera.position);
      moon.current.visible = cel.moonAlt > -2;
      moonMat.uniforms.uSunDir.value.copy(cel.sun);
      moonMat.uniforms.uVis.value = (1 - S.cloud * 0.8) * (0.35 + pal.night * 0.65);
      halo.opacity = pal.night * (1 - S.cloud) * (0.25 + cel.moonLit * 0.75);
    }
    fog.color.copy(pal.fog);
    if (S.flash > 0) fog.color.lerp(_c.setRGB(0.6, 0.65, 0.8), S.flash * 0.6);
    fog.density = 0.000075 + S.murk * 0.0011 + S.rain * 0.00018 + S.snow * 0.00025 + S.cloud * 0.00002;
    fog.setSun(cel.sun);
    const up = cel.sun.y > -0.02;
    if (sun.current) {
      const l = sun.current;
      l.color.copy(pal.sun);
      l.intensity = up ? pal.sunI * (1 + S.flash * 2) : 0;
      l.position.copy(S.focus).addScaledVector(cel.sun, 1500);
      l.target.position.copy(S.focus);
      l.target.updateMatrixWorld();
      l.castShadow = shadows && up && pal.sunI > 0.3;
    }
    if (moonL.current) {
      const ml = moonL.current;
      ml.intensity = cel.moonAlt > 0 ? 0.28 * cel.moonLit * pal.night * (1 - S.cloud * 0.7) : 0;
      ml.position.copy(S.focus).addScaledVector(cel.moon, 1500);
      ml.target.position.copy(S.focus);
      ml.target.updateMatrixWorld();
    }
    if (hemi.current) {
      hemi.current.color.copy(pal.amb);
      hemi.current.groundColor.copy(pal.ground);
      hemi.current.intensity = pal.hemi * 0.65 + S.flash * 2;
    }
    (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.25 + (1 - pal.night) * 0.75;
  });

  return (
    <>
      <mesh ref={dome} material={skyMat} renderOrder={-10} frustumCulled={false} scale={40000}>
        <sphereGeometry args={[1, 48, 24]} />
      </mesh>
      <group ref={moon} renderOrder={-9}>
        <mesh material={moonMat} renderOrder={-9} frustumCulled={false}>
          <sphereGeometry args={[240, 32, 16]} />
        </mesh>
        <sprite material={halo} scale={2600} renderOrder={-9} />
      </group>
      <directionalLight ref={sun} castShadow={shadows} />
      <directionalLight ref={moonL} color="#9fb4ff" />
      <hemisphereLight ref={hemi} />
    </>
  );
}
const _c = new THREE.Color();

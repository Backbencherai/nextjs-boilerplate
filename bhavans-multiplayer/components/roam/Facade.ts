/**
 * Building surfaces that behave like real ones under the sky photo:
 *  - apartment and shop walls: painted plaster with relief, recessed windows with real glass that mirrors the sky
 *  - glass towers: curtain walls of tinted, slightly warped panels, aluminium mullions and spandrels
 *  - sidewalks and lawns: scanned paving and grass laid out in world space
 * Every chunk shares these materials, so the city still compiles only a handful of shaders.
 *
 * Each building surface has a packed "ORM" texture: R = how much the building's paint tints it,
 * G = roughness, B = metalness. Three reads roughness from G and metalness from B, and the shader patch
 * below uses R so the paint colour lands on the walls but not on the glass.
 */
import * as THREE from "three";
import { rng } from "@/lib/game/world";
import { groundTex } from "./Real";

type Set4 = { map: THREE.Texture; glow: THREE.Texture; orm: THREE.Texture; nor: THREE.Texture };

const canvas = (n: number) => {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  return [c, c.getContext("2d")!] as const;
};
const toTex = (c: HTMLCanvasElement, srgb: boolean) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
};
const rgb = (r: number, g: number, b: number) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
/** a flat tangent-space normal tilted by (dx, dy) in -1..1 */
const nrm = (dx: number, dy: number) => rgb(128 + dx * 127, 128 + dy * 127, 255 - (Math.abs(dx) + Math.abs(dy)) * 50);

/* ───────── apartments and shops: 8 × 8 windows, one per 4 m × 3.2 m ───────── */
const N = 8;
const S = 64;
let facade: Set4 | null = null;
export function facadeTex(): Set4 {
  if (facade) return facade;
  const [mc, m] = canvas(N * S);
  const [gc, g] = canvas(N * S);
  const [oc, o] = canvas(N * S);
  const [nc, n] = canvas(N * S);
  m.fillStyle = "#ffffff";
  m.fillRect(0, 0, N * S, N * S);
  g.fillStyle = "#000";
  g.fillRect(0, 0, N * S, N * S);
  o.fillStyle = rgb(255, 0.86 * 255, 0);
  o.fillRect(0, 0, N * S, N * S);
  n.fillStyle = nrm(0, 0);
  n.fillRect(0, 0, N * S, N * S);
  // plaster: faint stains, grime and trowel marks so no wall is a perfect flat colour
  const pr = rng("plaster");
  for (let k = 0; k < 2600; k++) {
    const x = pr() * N * S;
    const y = pr() * N * S;
    const s = 1 + pr() * 3;
    const v = pr();
    m.fillStyle = v < 0.5 ? `rgba(120,110,95,${0.03 + pr() * 0.05})` : `rgba(255,255,255,${0.05 + pr() * 0.06})`;
    m.fillRect(x, y, s * 2, s);
    n.fillStyle = nrm((pr() - 0.5) * 0.35, (pr() - 0.5) * 0.35);
    n.fillRect(x, y, s, s);
    o.fillStyle = rgb(255, (0.78 + pr() * 0.18) * 255, 0);
    o.fillRect(x, y, s, s);
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const r = rng(`window:${i}:${j}`); // same flat by day and by night
      const x = i * S + 12;
      const y = j * S + 14;
      const ww = S - 24;
      const wh = S - 26;
      const kind = r();
      const lit = r() < 0.45;
      const curtain = ["#c9a27a", "#e8d6b8", "#9fb7c9", "#d8a7a7", "#b7c9a2", "#f2e6c9"][Math.floor(r() * 6)];
      const warm = r() < 0.6;

      // rain streaks and soot under each sill
      const dirt = m.createLinearGradient(0, y + wh + 5, 0, y + wh + 26);
      dirt.addColorStop(0, "rgba(70,62,52,0.22)");
      dirt.addColorStop(1, "rgba(70,62,52,0)");
      m.fillStyle = dirt;
      m.fillRect(x + 2, y + wh + 5, ww - 4, 21);
      // a floor-slab line between storeys
      m.fillStyle = "rgba(90,82,70,0.18)";
      m.fillRect(i * S, j * S + 2, S, 2);
      n.fillStyle = nrm(0, -0.6);
      n.fillRect(i * S, j * S + 2, S, 1);
      n.fillStyle = nrm(0, 0.6);
      n.fillRect(i * S, j * S + 3, S, 1);

      /* day: what you see through the glass. Real sky reflections come from the material, so it stays dark. */
      const gl = m.createLinearGradient(x, y, x, y + wh);
      gl.addColorStop(0, "#4a5867");
      gl.addColorStop(1, "#27303b");
      m.fillStyle = gl;
      m.fillRect(x, y, ww, wh);
      if (kind < 0.35) {
        m.fillStyle = curtain;
        m.globalAlpha = 0.85;
        m.fillRect(x, y, ww * 0.22, wh);
        m.fillRect(x + ww * 0.78, y, ww * 0.22, wh);
        m.globalAlpha = 1;
        m.fillStyle = "rgba(0,0,0,0.15)";
        for (let k = 0; k < 4; k++) m.fillRect(x + k * 3 + 2, y, 1, wh);
      } else if (kind < 0.55) {
        m.fillStyle = "rgba(225,220,208,0.85)";
        for (let k = 0; k < 6; k++) m.fillRect(x, y + k * (wh / 6), ww, wh / 12);
      } else if (kind < 0.7) {
        m.fillStyle = "#2f5f2c";
        m.beginPath();
        m.arc(x + ww * 0.3, y + wh - 12, 9, 0, Math.PI * 2);
        m.arc(x + ww * 0.3 + 8, y + wh - 16, 7, 0, Math.PI * 2);
        m.fill();
        m.fillStyle = "#8f4f30";
        m.fillRect(x + ww * 0.3 - 6, y + wh - 8, 12, 8);
      } else if (kind < 0.8) {
        m.fillStyle = "#e9cf98";
        m.beginPath();
        m.arc(x + ww * 0.7, y + wh * 0.45, 5, 0, Math.PI * 2);
        m.fill();
      }
      // frame, centre mullion and sill
      m.strokeStyle = "#ece7de";
      m.lineWidth = 3;
      m.strokeRect(x, y, ww, wh);
      m.fillStyle = "#ece7de";
      m.fillRect(x + ww / 2 - 1, y, 2, wh);
      m.fillStyle = "#d9d2c4";
      m.fillRect(x - 4, y + wh, ww + 8, 5);

      /* surface: glass is smooth and part-metallic (coated), frames satin, sill rough */
      o.fillStyle = rgb(0, 0.04 * 255, 0.55 * 255);
      o.fillRect(x, y, ww, wh);
      o.strokeStyle = rgb(0, 0.42 * 255, 0);
      o.lineWidth = 3;
      o.strokeRect(x, y, ww, wh);
      o.fillStyle = rgb(0, 0.42 * 255, 0);
      o.fillRect(x + ww / 2 - 1, y, 2, wh);
      o.fillStyle = rgb(255, 0.7 * 255, 0);
      o.fillRect(x - 4, y + wh, ww + 8, 5);

      /* relief: the opening is recessed, so its reveals face inwards; the sill sticks out */
      const rv = 4;
      n.fillStyle = nrm(0.75, 0);
      n.fillRect(x - 2, y - 2, rv, wh + 4); // left reveal faces right
      n.fillStyle = nrm(-0.75, 0);
      n.fillRect(x + ww - rv + 2, y - 2, rv, wh + 4);
      n.fillStyle = nrm(0, -0.75);
      n.fillRect(x - 2, y - 2, ww + 4, rv); // head faces down
      n.fillStyle = nrm(0, 0);
      n.fillRect(x + rv - 2, y + rv - 2, ww - 2 * rv + 4, wh - rv);
      n.fillStyle = nrm(0, 0.8);
      n.fillRect(x - 4, y + wh, ww + 8, 2); // sill top faces up
      n.fillStyle = nrm(0, -0.8);
      n.fillRect(x - 4, y + wh + 4, ww + 8, 2); // its underside faces down
      // a slightly warped pane, so reflections break up like real float glass
      n.fillStyle = nrm((r() - 0.5) * 0.06, (r() - 0.5) * 0.06);
      n.fillRect(x + rv, y + rv, ww / 2 - rv - 1, wh - rv - 1);
      n.fillStyle = nrm((r() - 0.5) * 0.06, (r() - 0.5) * 0.06);
      n.fillRect(x + ww / 2 + 1, y + rv, ww / 2 - rv - 1, wh - rv - 1);

      /* night: warm or cool rooms, with silhouettes against the light */
      if (lit) {
        const gr = g.createRadialGradient(x + ww / 2, y + wh * 0.35, 2, x + ww / 2, y + wh / 2, ww);
        gr.addColorStop(0, warm ? "#ffe6a8" : "#e8f0ff");
        gr.addColorStop(1, warm ? "#d9902f" : "#7f95c9");
        g.fillStyle = gr;
        g.fillRect(x, y, ww, wh);
        g.fillStyle = "rgba(40,25,10,0.55)";
        if (kind < 0.3) g.fillRect(x + 4, y + wh - 12, ww * 0.6, 12);
        else if (kind < 0.5) {
          g.beginPath();
          g.arc(x + ww - 10, y + wh - 14, 8, 0, Math.PI * 2);
          g.fill();
          g.fillRect(x + ww - 12, y + wh - 8, 4, 8);
        } else if (kind < 0.62) {
          g.beginPath();
          g.arc(x + ww * 0.4, y + wh * 0.45, 4, 0, Math.PI * 2);
          g.fill();
          g.fillRect(x + ww * 0.4 - 4, y + wh * 0.5, 8, wh * 0.5);
        }
        g.fillStyle = "rgba(60,35,15,0.45)";
        g.fillRect(x, y, 7, wh);
        g.fillRect(x + ww - 7, y, 7, wh);
        g.fillStyle = "#000";
        g.fillRect(x + ww / 2 - 1, y, 2, wh);
      }
    }
  // keep the corner that untextured parts (roofs, awnings, balconies) sample perfectly clean
  m.fillStyle = "#ffffff";
  m.fillRect(0, N * S - 6, 6, 6);
  o.fillStyle = rgb(255, 0.88 * 255, 0);
  o.fillRect(0, N * S - 6, 6, 6);
  n.fillStyle = nrm(0, 0);
  n.fillRect(0, N * S - 6, 6, 6);
  facade = { map: toTex(mc, true), glow: toTex(gc, true), orm: toTex(oc, false), nor: toTex(nc, false) };
  return facade;
}

/* ───────── glass towers: 4 × 4 curtain-wall panels, 1.6 m wide, one storey tall ───────── */
const TN = 4;
const TS = 64;
let tower: Set4 | null = null;
export function towerTex(): Set4 {
  if (tower) return tower;
  const W = TN * TS;
  const [mc, m] = canvas(W);
  const [gc, g] = canvas(W);
  const [oc, o] = canvas(W);
  const [nc, n] = canvas(W);
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, W);
  const r = rng("curtainwall");
  const spand = 12; // the opaque band that hides each floor slab
  for (let j = 0; j < TN; j++) {
    const busy = r() < 0.5; // a floor where most people are still at work
    const cool = r() < 0.7;
    for (let i = 0; i < TN; i++) {
      const x = i * TS;
      const y = j * TS;
      // tinted glass, every pane a touch different
      const v = 0.9 + r() * 0.16;
      m.fillStyle = rgb(170 * v, 182 * v, 196 * v);
      m.fillRect(x, y, TS, TS);
      m.fillStyle = "#3a434e";
      m.fillRect(x, y + TS - spand, TS, spand);
      o.fillStyle = rgb(255, 0.035 * 255, 0.88 * 255);
      o.fillRect(x, y, TS, TS);
      o.fillStyle = rgb(160, 0.25 * 255, 0.6 * 255);
      o.fillRect(x, y + TS - spand, TS, spand);
      // panels are never perfectly flat: each tilts a hair, so the sky they mirror breaks into a grid
      n.fillStyle = nrm((r() - 0.5) * 0.09, (r() - 0.5) * 0.09);
      n.fillRect(x, y, TS, TS);
      n.fillStyle = nrm(0, 0);
      n.fillRect(x, y + TS - spand, TS, spand);
      // offices after dark: ceiling panels glow evenly behind the glass, some desks empty and dark
      if (r() < (busy ? 0.7 : 0.18)) {
        const k = 0.55 + r() * 0.35;
        g.fillStyle = cool ? rgb(205 * k, 218 * k, 240 * k) : rgb(240 * k, 214 * k, 168 * k);
        g.fillRect(x + 3, y + 3, TS - 6, TS - spand - 5);
        // a brighter strip where the ceiling lights are, and furniture against the light
        g.fillStyle = cool ? rgb(225 * k, 235 * k, 250 * k) : rgb(250 * k, 228 * k, 185 * k);
        g.fillRect(x + 3, y + 3, TS - 6, 6);
        g.fillStyle = "rgba(0,0,0,0.45)";
        g.fillRect(x + 6 + r() * 24, y + TS - spand - 16, 18 + r() * 10, 13);
      }
    }
  }
  // aluminium mullions and transoms with bevels
  for (let k = 0; k <= TN; k++) {
    const p = k * TS;
    for (const [ctx, style] of [
      [m, "#c9ced4"],
      [o, rgb(0, 0.3 * 255, 0.9 * 255)],
      [g, "#000"],
    ] as const) {
      ctx.fillStyle = style;
      ctx.fillRect(p - 2, 0, 4, W);
      ctx.fillRect(0, p - 2, W, 4);
    }
    n.fillStyle = nrm(-0.7, 0);
    n.fillRect(p - 2, 0, 2, W);
    n.fillStyle = nrm(0.7, 0);
    n.fillRect(p, 0, 2, W);
    n.fillStyle = nrm(0, 0.7);
    n.fillRect(0, p - 2, W, 2);
    n.fillStyle = nrm(0, -0.7);
    n.fillRect(0, p, W, 2);
  }
  tower = { map: toTex(mc, true), glow: toTex(gc, true), orm: toTex(oc, false), nor: toTex(nc, false) };
  return tower;
}

/** Paint (vertex colour) only where the ORM red channel says so. */
const paintByMask = (s: { fragmentShader: string }) => {
  s.fragmentShader = s.fragmentShader.replace(
    "#include <color_fragment>",
    `#if defined( USE_COLOR )
      diffuseColor.rgb *= mix( vec3( 1.0 ), vColor.rgb, texture2D( roughnessMap, vRoughnessMapUv ).r );
    #endif`
  );
};

const mats = new Map<string, THREE.MeshStandardMaterial>();
/** Shared building materials. Night only changes the window glow, so flipping it never recompiles. */
export function buildingMat(kind: "facade" | "tower", night: boolean) {
  let mat = mats.get(kind);
  if (!mat) {
    const t = kind === "facade" ? facadeTex() : towerTex();
    mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: t.map,
      roughnessMap: t.orm,
      metalnessMap: t.orm,
      roughness: 1,
      metalness: 1,
      normalMap: t.nor,
      normalScale: new THREE.Vector2(0.9, 0.9),
      emissiveMap: t.glow,
      emissive: new THREE.Color(kind === "facade" ? "#ffcf7a" : "#e4ecff"),
    });
    mat.onBeforeCompile = paintByMask;
    mat.customProgramCacheKey = () => "bhv-" + kind;
    mats.set(kind, mat);
  }
  mat.emissiveIntensity = night ? (kind === "facade" ? 1.1 : 0.7) : 0;
  return mat;
}

/* ───────── paving and grass laid out in world space (no UVs needed on the merged slabs) ───────── */
const worldUV = (scale: number) => (s: { vertexShader: string }) => {
  s.vertexShader = s.vertexShader.replace(
    "#include <uv_vertex>",
    `#include <uv_vertex>
    // box-projected world-space UVs: tops take x/z, walls take whichever side they face
    vec3 wpUV = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
    vec3 wnUV = abs( normalize( mat3( modelMatrix ) * normal ) );
    vec2 wUV = ( wnUV.y > max( wnUV.x, wnUV.z ) ? wpUV.xz : wnUV.x > wnUV.z ? wpUV.zy : wpUV.xy ) * ${scale.toFixed(4)};
    #ifdef USE_MAP
      vMapUv = wUV;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv = wUV;
    #endif`
  );
};
export function groundMat(kind: "walk" | "lawn" | "paint", wet: boolean, snow: boolean) {
  const key = `${kind}|${wet}|${snow}`;
  let mat = mats.get(key);
  if (mat) return mat;
  if (kind === "paint" || snow) {
    // road paint is a little glossy, and in snow everything is just white
    mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: wet ? 0.3 : kind === "paint" ? 0.6 : 0.9 });
  } else {
    const tex = kind === "walk" ? "paving" : "grass";
    mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: groundTex(tex, "diff", 1),
      normalMap: groundTex(tex, "nor", 1),
      normalScale: new THREE.Vector2(kind === "walk" ? 1 : 0.7, kind === "walk" ? 1 : 0.7),
      roughness: wet ? (kind === "walk" ? 0.35 : 0.6) : 0.95,
      metalness: wet && kind === "walk" ? 0.15 : 0,
    });
    mat.onBeforeCompile = worldUV(kind === "walk" ? 1 / 3 : 1 / 4);
    mat.customProgramCacheKey = () => "bhv-ground-" + kind;
  }
  mats.set(key, mat);
  return mat;
}

/** Real stone for monuments: scanned sandstone blocks or white marble, box-projected so any shape takes it. */
export function stoneProps(kind: "sandstone" | "marble") {
  const scale = kind === "marble" ? 1 / 4 : 1 / 2.4;
  return {
    map: groundTex(kind, "diff", 1),
    normalMap: groundTex(kind, "nor", 1),
    normalScale: new THREE.Vector2(1.5, 1.5),
    onBeforeCompile: worldUV(scale),
    customProgramCacheKey: () => "bhv-stone-" + kind,
  };
}

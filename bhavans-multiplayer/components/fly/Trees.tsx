"use client";
/*
 * Forests: tens of thousands of trees, swaying in the real wind.
 * Near you they're real models (pine, oak and palm, Sketchfab CC-BY); further out, Blender-baked impostors of
 * the same trees take over, and the hand-over happens in the shader so nothing is uploaded per frame.
 * Far trees are split into chunks so the ones behind you are skipped.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SF, useRealParts } from "@/components/roam/Real";
import { chainShader } from "@/components/roam/shaderChain";
import { addWind, timeU, windU } from "@/components/roam/Weather";
import { HALF, trees, type Grid, type Tree } from "./world";

const H = { 0: 19, 1: 12, 2: 11 } as const; // base heights (m) for conifer, broadleaf, palm
// where the real models are standing (per kind), so the stand-ins step aside exactly there
const nearU = [0, 1, 2].map(() => ({ c: { value: new THREE.Vector3(1e9, 0, 1e9) }, r: { value: 0 } }));
const MODEL = { 0: "pine", 1: "oak", 2: "palm" } as const;

/*
 * Far trees are impostors: each real tree model was rendered in Blender (Cycles) from 8 directions at 4 heights,
 * as colour (with baked ambient occlusion) and as normals. Every far tree is one camera-facing card that shows
 * the view closest to yours and is lit by the game's sun, so distant forests look like the real trees, not cones.
 * (Bake: R is the frame's half-size and cy its centre height, both as a fraction of the tree's height.)
 */
const IMP = {
  0: { name: "pine", R: 0.5325, cy: 0.5 },
  1: { name: "oak", R: 0.6389, cy: 0.5 },
  2: { name: "palm", R: 0.6354, cy: 0.5 },
} as const;
const IMP_ELS = "el < 10.0 ? 0.0 : el < 31.0 ? 1.0 : el < 55.0 ? 2.0 : 3.0"; // nearest of the 0/20/42/68° rows
const impTex = new Map<string, THREE.Texture>();
function impTexture(url: string, srgb: boolean) {
  let t = impTex.get(url);
  if (!t) {
    t = new THREE.TextureLoader().load(url);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4;
    impTex.set(url, t);
  }
  return t;
}

function proxyGeo() {
  return new THREE.PlaneGeometry(1, 1);
}

function proxyMat(kind: 0 | 1 | 2) {
  const info = IMP[kind];
  const m = new THREE.MeshStandardMaterial({ map: impTexture(`/models/imp/${info.name}_c.webp`, true), alphaTest: 0.42, roughness: 0.9, metalness: 0 });
  const nmap = impTexture(`/models/imp/${info.name}_n.webp`, false);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNearC = nearU[kind].c;
    sh.uniforms.uNearR = nearU[kind].r;
    sh.uniforms.uTime = timeU;
    sh.uniforms.uWind = windU;
    sh.uniforms.uNorm = { value: nmap };
    sh.vertexShader =
      `uniform vec3 uNearC;\nuniform float uNearR;\nuniform float uTime;\nuniform float uWind;\nvarying vec2 vImpUv;\nvarying vec3 vImpR;\nvarying vec3 vImpU;\nvarying vec3 vImpF;\n` +
      sh.vertexShader
        .replace(
          "#include <begin_vertex>",
          `vec3 iP = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 iX = (instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
          float iH = length((instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          if (distance(iP.xz, uNearC.xz) < uNearR) iH = 0.0; // the real model stands here
          vec3 ax = normalize(iX);
          vec3 az = vec3(-ax.z, 0.0, ax.x);
          vec3 C = iP + vec3(0.0, ${info.cy.toFixed(4)} * iH, 0.0);
          vec3 f = normalize(cameraPosition - C);
          // which baked view: azimuth and height of the camera in the tree's own frame
          vec3 lv = vec3(dot(f, ax), f.y, dot(f, az));
          float ai = mod(floor(atan(lv.x, lv.z) / 0.7853982 + 0.5), 8.0);
          float el = degrees(asin(clamp(lv.y, -1.0, 1.0)));
          float ei = ${IMP_ELS};
          vImpUv = (vec2(ai, ei) + uv) / vec2(8.0, 4.0);
          vec3 fb = normalize(vec3(f.x, clamp(f.y, -0.97, 0.97), f.z));
          vec3 rr = normalize(cross(vec3(0.0, 1.0, 0.0), fb));
          vec3 uu = cross(fb, rr);
          vImpR = rr;
          vImpU = uu;
          vImpF = f;
          float sway = sin(uTime * 1.3 + iP.x * 0.05 + iP.z * 0.03) * (0.004 + uWind * 0.018) * (uv.y);
          vec3 transformed = C + (rr * (position.x + sway) + uu * position.y) * ${(info.R * 2).toFixed(4)} * iH;`
        )
        .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);\ngl_Position = projectionMatrix * mvPosition;")
        .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(transformed, 1.0);");
    sh.fragmentShader =
      `uniform sampler2D uNorm;\nvarying vec2 vImpUv;\nvarying vec3 vImpR;\nvarying vec3 vImpU;\nvarying vec3 vImpF;\n` +
      sh.fragmentShader
        .replace(
          "#include <map_fragment>",
          `vec4 impC = texture2D(map, vImpUv);
          vec2 impT = vImpUv * vec2(textureSize(map, 0));
          vec2 impX = dFdx(impT);
          vec2 impY = dFdy(impT);
          impC.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(impX, impX), dot(impY, impY)))) * 0.3; // keep crowns full in the distance
          diffuseColor *= impC;`
        )
        .replace(
          "#include <normal_fragment_maps>",
          `vec3 impN = texture2D(uNorm, vImpUv).xyz * 2.0 - 1.0;
          // (lean a little toward the viewer, so leaves whose normals averaged away in the mip-maps never give a zero vector)
          vec3 impW = vImpR * impN.x + vImpU * impN.y + vImpF * (impN.z + 0.12);
          normal = normalize((viewMatrix * vec4(normalize(impW + vec3(0.0, 1e-4, 0.0)), 0.0)).xyz);`
        );
  };
  m.customProgramCacheKey = () => "sky2-tree-imp" + kind;
  return m;
}

const CH = 4;
function FarTrees({ list, kind }: { list: Tree[]; kind: 0 | 1 | 2 }) {
  const geo = useMemo(() => proxyGeo(), []);
  const mat = useMemo(() => proxyMat(kind), [kind]);
  const chunks = useMemo(() => {
    const out: Tree[][] = Array.from({ length: CH * CH }, () => []);
    const size = (HALF * 2) / CH;
    for (const t of list) {
      if (t.kind !== kind) continue;
      const i = Math.min(CH - 1, Math.max(0, Math.floor((t.x + HALF) / size)));
      const j = Math.min(CH - 1, Math.max(0, Math.floor((t.z + HALF) / size)));
      out[j * CH + i].push(t);
    }
    return out.filter((c) => c.length);
  }, [list, kind]);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  return (
    <>
      {chunks.map((c, i) => (
        <FarChunk key={i} trees={c} geo={geo} mat={mat} kind={kind} />
      ))}
    </>
  );
}

// gentle per-tree variation on top of the real colours
const PALETTE: Record<0 | 1 | 2, string[]> = {
  0: ["#ffffff", "#e6eedf", "#f3f1e2", "#dce6d6", "#eef4e8"],
  1: ["#ffffff", "#f4eed6", "#e4ecd4", "#fff3dc", "#e9f0dc", "#f7f0cf"],
  2: ["#ffffff", "#f2efd8", "#e8eedc"],
};
function FarChunk({ trees, geo, mat, kind }: { trees: Tree[]; geo: THREE.BufferGeometry; mat: THREE.Material; kind: 0 | 1 | 2 }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const pal = PALETTE[kind];
    trees.forEach((t, i) => {
      const h = H[t.kind] * t.s;
      m.compose(new THREE.Vector3(t.x, t.y - 0.3, t.z), q.setFromAxisAngle(_Y, t.r), new THREE.Vector3(h, h, h));
      im.setMatrixAt(i, m);
      im.setColorAt(i, c.set(pal[Math.floor((t.r / 6.29) * pal.length) % pal.length]).multiplyScalar(0.9 + (t.s % 0.2)));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    if (im.boundingSphere) im.boundingSphere.radius += 40; // (cards reach a little past the plane they're drawn from)
  }, [trees, kind]);
  return <instancedMesh ref={ref} args={[geo, mat, trees.length]} />;
}
const _Y = new THREE.Vector3(0, 1, 0);

/*
 * Leaf cards in a tree model face every which way, so half of a crown faces away from the sun and goes black.
 * Foliage artists bend leaf normals outward from the crown's centre so the whole crown shades like one soft ball;
 * this does the same, keeping a little of each card's own normal for texture.
 */
function crownNormals(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position");
  const nor = geo.getAttribute("normal");
  if (!pos || !nor) return;
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const c = bb.getCenter(new THREE.Vector3());
  const size = bb.getSize(new THREE.Vector3());
  c.y -= size.y * 0.12; // (a crown's light falls from above, so centre the ball a little low)
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).sub(c);
    v.set(v.x / Math.max(size.x, 1e-3), v.y / Math.max(size.y, 1e-3), v.z / Math.max(size.z, 1e-3)).normalize();
    n.fromBufferAttribute(nor, i).multiplyScalar(0.25).addScaledVector(v, 0.75).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  nor.needsUpdate = true;
  geo.userData.crownNormals = true;
}

/** Real models near the camera, refilled whenever you've moved a little. */
function NearTrees({ list, kind, cap, radius }: { list: Tree[]; kind: 0 | 1 | 2; cap: number; radius: number }) {
  const parts = useRealParts(SF(MODEL[kind]), { height: 1 });
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const mine = useMemo(() => list.filter((t) => t.kind === kind), [list, kind]);
  const last = useRef(new THREE.Vector3(1e9, 0, 1e9));
  const { camera } = useThree();
  useEffect(() => {
    for (const p of parts) {
      const m = p.mat as THREE.MeshStandardMaterial;
      if (m.emissiveMap) {
        // (the oak's leaves carry a baked glow we don't want; its albedo is dark without it, so lift it to match the impostors)
        m.emissiveMap = null;
        m.emissive.set(0);
      }
      if (kind === 1 && !m.userData.lifted) {
        // (leaves lifted greener, bark a little brighter, to match the impostors in the distance)
        if (p.leaves) m.color.multiply(new THREE.Color(1.9, 2.4, 1.5));
        else m.color.multiplyScalar(1.5);
        m.userData.lifted = true;
      }
      if (kind === 1 && p.leaves) {
        if (!p.geo.userData.crownNormals) crownNormals(p.geo);
        // (and no flipping on the back of a card: the crown's normal is the same from either side)
        chainShader(p.mat, "crownN", (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replaceAll("normal *= faceDirection;", ""));
        });
      }
      addWind(p.mat, 0.35);
    }
  }, [parts, kind]);
  useEffect(
    () => () => {
      // let the far stand-ins show everywhere again if the real ones go away
      nearU[kind].r.value = 0;
    },
    [kind]
  );
  useFrame(() => {
    const cp = camera.position;
    if (Math.hypot(cp.x - last.current.x, cp.z - last.current.z) < 40) return;
    last.current.copy(cp);
    const near: [Tree, number][] = [];
    const r2 = radius * radius;
    for (const t of mine) {
      const d = (t.x - cp.x) ** 2 + (t.z - cp.z) ** 2;
      if (d < r2) near.push([t, d]);
    }
    let R = radius;
    if (near.length > cap) {
      near.sort((a, b) => a[1] - b[1]);
      R = Math.sqrt(near[cap][1]) - 0.01;
      near.length = cap;
    }
    // the stand-ins step aside exactly where the real trees appear
    nearU[kind].c.value.set(cp.x, 0, cp.z);
    nearU[kind].r.value = R;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    near.forEach(([t], i) => {
      const h = H[t.kind] * t.s;
      m.compose(new THREE.Vector3(t.x, t.y - 0.3, t.z), q.setFromAxisAngle(_Y, t.r), new THREE.Vector3(h, h, h));
      for (const im of refs.current) im?.setMatrixAt(i, m);
    });
    for (const im of refs.current) {
      if (!im) continue;
      im.count = near.length;
      im.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      {parts.map((p, i) => (
        <instancedMesh key={p.name} ref={(el) => void (refs.current[i] = el)} args={[p.geo, p.mat, cap]} castShadow frustumCulled={false} />
      ))}
    </>
  );
}

export function Forest({ g, mobile }: { g: Grid; mobile: boolean }) {
  const list = useMemo(() => trees(g, mobile ? 31 : 24), [g, mobile]);
  const radius = mobile ? 280 : 520;
  return (
    <>
      <FarTrees list={list} kind={0} />
      <FarTrees list={list} kind={1} />
      <FarTrees list={list} kind={2} />
      <Suspense fallback={null}>
        <NearTrees list={list} kind={0} cap={mobile ? 260 : 900} radius={radius} />
        <NearTrees list={list} kind={1} cap={mobile ? 50 : 180} radius={radius} />
        <NearTrees list={list} kind={2} cap={mobile ? 60 : 160} radius={radius} />
      </Suspense>
    </>
  );
}

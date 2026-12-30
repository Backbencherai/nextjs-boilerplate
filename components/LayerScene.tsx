"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { SurfaceKey } from "@/lib/sports";
import { surfaces } from "@/lib/sports";
import { layerTexture, rng } from "@/lib/textures";

const X = 6.4, Z = 4.4;

/** A block cut out of the ground. `open` (0 to 1) lifts its layers apart. */
export function LayerScene({ surface, open, active, className }: {
  surface: SurfaceKey; open: React.RefObject<number>; active: number; className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const set = useRef<((k: SurfaceKey) => void) | null>(null);
  const first = useRef(surface);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // The written list beside the model carries the same information.
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04);
    pm.dispose();
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    const camera = new THREE.PerspectiveCamera(26, 1, 1, 80);
    const sun = new THREE.DirectionalLight("#fff1dc", 2.9);
    sun.position.set(-6, 12, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(2048);
    sun.shadow.radius = 6;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -7 });
    scene.add(sun);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.22 }));
    floor.receiveShadow = true;
    scene.add(floor);

    let stack = new THREE.Group();
    let born = 0;
    const clear = () => {
      scene.remove(stack);
      stack.traverse((n) => {
        const m = n as THREE.Mesh;
        m.geometry?.dispose();
        for (const k of [m.material].flat()) if (k) { (k as THREE.MeshStandardMaterial).map?.dispose(); k.dispose(); }
      });
    };
    const build = (key: SurfaceKey) => {
      clear();
      stack = new THREE.Group();
      let y = 0;
      surfaces[key].layers.forEach((l) => {
        const g = new THREE.Group();
        const side = (w: number, h: number) => {
          const t = layerTexture(l.tex, l.color);
          t.repeat.set(w / 2.2, h / 2.2);
          return new THREE.MeshStandardMaterial({
            map: t, bumpMap: t, bumpScale: l.tex === "coat" || l.tex === "film" ? 0.2 : 2.5,
            roughness: l.tex === "film" ? 0.25 : l.tex === "plank" ? 0.35 : 0.88,
          });
        };
        const sx = side(Z, l.h), sz = side(X, l.h), top = side(X, Z);
        const b = new THREE.Mesh(new THREE.BoxGeometry(X, l.h, Z), [sx, sx, top, top, sz, sz]);
        b.position.y = l.h / 2;
        b.castShadow = b.receiveShadow = true;
        g.add(b);
        if (l.tex === "turf") {
          const n = 26000, r = rng(5), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.Float32BufferAttribute([-0.013, 0, 0, 0.013, 0, 0, 0.004, 0.34, 0.05], 3));
          geo.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0.8, 0.6, 0, 0.8, 0.6, 0, 1, 0], 3));
          const grass = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 }), n);
          for (let i = 0; i < n; i++) {
            e.set((r() - 0.5) * 0.7, r() * 6.28, (r() - 0.5) * 0.7);
            const x = (r() - 0.5) * X, z = (r() - 0.5) * Z;
            m.compose(new THREE.Vector3(x, l.h, z), q.setFromEuler(e), new THREE.Vector3(1, 0.65 + r() * 0.5, 1));
            grass.setMatrixAt(i, m);
            grass.setColorAt(i, Math.abs(z - 0.7) < 0.28 ? c.set("#f0f2ea") : c.setHSL(0.27 + r() * 0.035, 0.5, 0.2 + r() * 0.14));
          }
          grass.receiveShadow = true;
          g.add(grass);
        }
        g.userData = { y, tint: [sx, sz, top], glow: 0 };
        y += l.h;
        stack.add(g);
      });
      // Painted lines on the finished surface.
      if (key !== "turf") {
        const line = new THREE.Mesh(new THREE.BoxGeometry(X, 0.012, 0.34), new THREE.MeshStandardMaterial({ color: "#f5f6f2", roughness: 0.6 }));
        line.position.set(0, surfaces[key].layers.at(-1)!.h + 0.005, 0.7);
        stack.children.at(-1)!.add(line);
      }
      stack.userData.h = y;
      scene.add(stack);
      born = 0;
      invalidate();
    };

    let raf = 0, last = 0, visible = true, k = 0, t = 0;
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      t += dt;
      born += dt;
      k += (open.current - k) * (still ? 1 : 1 - Math.exp(-dt * 6));
      const n = stack.children.length;
      const gap = 0.02 + k * 0.62;
      stack.children.forEach((g, i) => {
        const drop = still ? 1 : THREE.MathUtils.clamp((born - i * 0.08) / 0.55, 0, 1);
        g.position.y = g.userData.y + i * gap + (1 - drop) ** 3 * 3;
        g.visible = drop > 0;
        const want = activeRef.current === i ? 1 : 0;
        g.userData.glow += (want - g.userData.glow) * (still ? 1 : 0.14);
        for (const m of g.userData.tint as THREE.MeshStandardMaterial[]) m.emissive.setRGB(0.07, 0.08, 0.09).multiplyScalar(g.userData.glow);
        g.position.x = g.userData.glow * 0.5;
      });
      stack.rotation.y = -0.62 + Math.sin(t * 0.22) * 0.1;
      const H = stack.userData.h + (n - 1) * gap;
      const fit = Math.max(H + 4.4, 9.4 / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(13)));
      camera.position.set(0, H / 2 + fit * 0.42, fit * 0.93);
      camera.lookAt(0, H / 2, 0);
      renderer.render(scene, camera);
      if (!still) invalidate();
    };
    const invalidate = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
    const ro = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      invalidate();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; invalidate(); });
    io.observe(el);
    if (still) addEventListener("scroll", invalidate, { passive: true });
    set.current = build;
    build(first.current);

    return () => {
      set.current = null;
      visible = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      removeEventListener("scroll", invalidate);
      clear();
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [open]);

  useEffect(() => {
    if (first.current === surface) return;
    first.current = surface;
    set.current?.(surface);
  }, [surface]);
  useEffect(() => { activeRef.current = active; }, [active]);

  return <div ref={host} className={className} />;
}

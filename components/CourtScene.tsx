"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Sport } from "@/lib/sports";
import { buildKit } from "@/lib/kit";
import { buildPlayers } from "@/lib/players";
import { bumpTexture, paintCourt, rng, toTexture } from "@/lib/textures";
import { CourtPlan } from "./CourtPlan";

/** Every court is shown this long, whatever its real size. */
const SPAN = 26;

type Court = { root: THREE.Group; ball: THREE.Mesh | null; trail: THREE.Mesh[]; sport: Sport; s: number; tick: (t: number, dt: number) => void };

function disposeTree(o: THREE.Object3D) {
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    m.geometry?.dispose();
    for (const k of [m.material].flat()) {
      if (!k) continue;
      for (const v of Object.values(k)) if (v instanceof THREE.Texture) v.dispose();
      k.dispose();
    }
  });
}

function buildCourt(sport: Sport, texWidth: number, blades: number): Court {
  const root = new THREE.Group();
  const [L, W] = sport.total;
  const s = Math.min(SPAN / L, 17 / W, 1.6);
  const w = L * s, d = W * s;
  const canvas = paintCourt(sport, texWidth);
  const gloss = { wood: 0.46, vinyl: 0.68, acrylic: 0.78, turf: 1, track: 0.95 }[sport.finish];
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.12, d),
    new THREE.MeshStandardMaterial({ color: sport.colors.apron, roughness: 0.9 }),
  );
  slab.position.y = -0.061;
  slab.receiveShadow = true;
  root.add(slab);
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map: toTexture(canvas, 16), roughness: gloss, envMapIntensity: sport.finish === "wood" ? 0.9 : 0.5,
      bumpMap: bumpTexture([w / 1.6, d / 1.6]), bumpScale: sport.finish === "wood" || sport.finish === "vinyl" ? 0.15 : 1.1,
    }),
  );
  top.receiveShadow = true;
  root.add(top);

  if (sport.finish === "turf" || sport.kit === "track") {
    // Blades are drawn from both sides but always lit from above, which avoids dark specks.
    // Each blade takes the colour painted beneath it, so lines and mowing bands stay crisp.
    const g = canvas.getContext("2d")!;
    const { data } = g.getImageData(0, 0, canvas.width, canvas.height);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-0.013, 0, 0, 0.013, 0, 0, 0.006, 0.085, 0.012, 0.013, 0, 0, -0.013, 0, 0, 0.006, 0.085, 0.012], 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
    const grass = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.4 }), blades);
    const r = rng(3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
    let n = 0;
    for (let i = 0; i < blades; i++) {
      const u = r(), v = r();
      const k = (Math.floor(v * canvas.height) * canvas.width + Math.floor(u * canvas.width)) * 4;
      if (data[k + 1] < data[k] * 0.96) continue;
      e.set((r() - 0.5) * 0.9, r() * Math.PI * 2, (r() - 0.5) * 0.9);
      const h = 0.55 + r() * 0.75;
      m.compose(p.set((u - 0.5) * w, 0, (v - 0.5) * d), q.setFromEuler(e), sc.set(1, h, 1));
      grass.setMatrixAt(n, m);
      const b = 0.82 + r() * 0.42;
      c.setRGB((data[k] / 255) * b, (data[k + 1] / 255) * b, (data[k + 2] / 255) * b, THREE.SRGBColorSpace);
      grass.setColorAt(n++, c);
    }
    grass.count = n;
    grass.receiveShadow = true;
    root.add(grass);
  }

  const kit = buildKit(sport, s);
  kit.scale.setScalar(s);
  root.add(kit);

  let ball: THREE.Mesh | null = null;
  const trail: THREE.Mesh[] = [];
  if (sport.ball.hops.length) {
    const r = Math.max(sport.ball.r * s, 0.085);
    const geo = new THREE.SphereGeometry(r, 24, 16);
    ball = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: sport.ball.color, roughness: 0.6 }));
    ball.castShadow = true;
    root.add(ball);
    for (let i = 1; i <= 8; i++) {
      const t = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: sport.ball.color, transparent: true, opacity: 0.24 * (1 - i / 9), depthWrite: false }));
      t.scale.setScalar(1 - i * 0.09);
      root.add(t);
      trail.push(t);
    }
  }
  const court: Court = { root, ball, trail, sport, s, tick: () => {} };
  const metres = new THREE.Vector3();
  const players = buildPlayers(sport, s, (t) => {
    if (!ball) return null;
    ballAt(court, t, metres);
    return metres.divideScalar(s);
  });
  root.add(players.group);
  court.tick = players.tick;
  return court;
}

function ballAt(c: Court, time: number, out: THREE.Vector3) {
  const hops = c.sport.ball.hops;
  const total = hops.reduce((a, h) => a + h.s, 0);
  let t = ((time % total) + total) % total;
  let i = 0;
  while (t > hops[i].s) t -= hops[i++].s;
  const a = hops[(i + hops.length - 1) % hops.length].at, b = hops[i].at, f = t / hops[i].s;
  const r = Math.max(c.sport.ball.r, 0.085 / c.s);
  out.set(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f + 4 * hops[i].peak * f * (1 - f) + r, a[1] + (b[1] - a[1]) * f).multiplyScalar(c.s);
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.15, "rgba(235,244,255,.55)");
  grad.addColorStop(0.5, "rgba(190,215,255,.1)");
  grad.addColorStop(1, "rgba(190,215,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export type CourtSceneProps = {
  sport: Sport;
  night: boolean;
  /** 0 is the spectator's view, 1 is straight down. Read every frame, so it can follow the scroll. */
  overhead?: React.RefObject<number>;
  className?: string;
};

export function CourtScene({ sport, night, overhead, className }: CourtSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ setSport: (s: Sport) => void; setNight: (n: boolean) => void } | null>(null);
  const initial = useRef({ sport, night });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = Math.min(innerWidth, innerHeight) < 700;
    const texWidth = Math.min(renderer.capabilities.maxTextureSize, small ? 2048 : 4096);
    const blades = small ? 45000 : 130000;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.localClippingEnabled = true;
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    pm.dispose();
    const bg = new THREE.Color();
    scene.background = bg;
    const fog = new THREE.Fog(bg, 34, 95);
    scene.fog = fog;
    const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);

    const groundMat = new THREE.MeshStandardMaterial({ roughness: 0.95, bumpMap: bumpTexture([140, 140]), bumpScale: 1.4, envMapIntensity: 0.3 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), groundMat);
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    scene.add(ground);

    const sun = new THREE.DirectionalLight("#fff3dc", 3);
    sun.position.set(-14, 20, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, near: 1, far: 60 });
    sun.shadow.normalBias = 0.03;
    const sky = new THREE.HemisphereLight("#dcecff", "#7d8570", 1);
    scene.add(sun, sky);

    // Four masts, each a bank of lamps with its own beam.
    const glow = glowTexture();
    const masts: { spot: THREE.SpotLight; lamp: THREE.MeshStandardMaterial; halo: THREE.SpriteMaterial; beam: THREE.ShaderMaterial }[] = [];
    const mastMat = new THREE.MeshStandardMaterial({ color: "#77828a", metalness: 0.7, roughness: 0.4 });
    for (const [x, z] of [[-15.5, -10.5], [15.5, -10.5], [-15.5, 10.5], [15.5, 10.5]]) {
      const H = 10.5, head = new THREE.Vector3(x, H, z), aim = new THREE.Vector3(x * 0.25, 0, z * 0.1);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, H, 14), mastMat);
      pole.position.set(x, H / 2 - 0.12, z);
      pole.castShadow = true;
      const bank = new THREE.Group();
      bank.position.copy(head);
      bank.lookAt(aim);
      bank.add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 1, 0.12), mastMat));
      const lamp = new THREE.MeshStandardMaterial({ color: "#dfe6ea", emissive: "#f2f7ff", emissiveIntensity: 0 });
      for (let i = 0; i < 8; i++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 20).rotateX(Math.PI / 2), lamp);
        l.position.set(((i % 4) - 1.5) * 0.49, i < 4 ? 0.24 : -0.24, 0.1);
        bank.add(l);
      }
      const spot = new THREE.SpotLight("#eaf2ff", 0, 0, 0.75, 0.7, 0);
      spot.position.copy(head);
      spot.target.position.copy(aim);
      if (z > 0) {
        spot.castShadow = !small || x > 0;
        spot.shadow.mapSize.setScalar(1024);
        spot.shadow.normalBias = 0.04;
      }
      const halo = new THREE.SpriteMaterial({ map: glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const sp = new THREE.Sprite(halo);
      sp.position.copy(head);
      sp.scale.setScalar(6);
      const len = head.distanceTo(aim);
      const beam = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { power: { value: 0 } },
        vertexShader: "varying float d;varying vec3 n;varying vec3 v;void main(){d=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
        fragmentShader: "uniform float power;varying float d;varying vec3 n;varying vec3 v;void main(){float e=pow(abs(dot(n,v)),2.);gl_FragColor=vec4(.8,.9,1.,e*pow(d,2.6)*.13*power);}",
      });
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 6.5, len, 40, 1, true), beam);
      cone.position.copy(head).lerp(aim, 0.5);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), head.clone().sub(aim).normalize());
      scene.add(pole, bank, spot, spot.target, sp, cone);
      masts.push({ spot, lamp, halo, beam });
    }

    // Tiered seating on the far side.
    const stand = new THREE.Group();
    const rows = 7, cols = 58, r = rng(21);
    const seat = mergeGeometries([
      new THREE.BoxGeometry(0.31, 0.045, 0.27).translate(0, 0.02, 0.04),
      new THREE.BoxGeometry(0.31, 0.27, 0.045).rotateX(-0.16).translate(0, 0.15, -0.12),
    ]);
    const seats = new THREE.InstancedMesh(seat, new THREE.MeshStandardMaterial({ roughness: 0.55 }), rows * cols);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < rows; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(24, 0.34 * (i + 1), 0.62), new THREE.MeshStandardMaterial({ color: "#8b9296", roughness: 0.9 }));
      step.position.set(0, 0.17 * (i + 1) - 0.12, -11.2 - i * 0.62);
      step.castShadow = step.receiveShadow = true;
      stand.add(step);
      for (let j = 0; j < cols; j++) {
        const aisle = j % 15 === 14 ? 0 : 1;
        m4.makeScale(aisle, aisle, aisle).setPosition((j - cols / 2 + 0.5) * 0.41, 0.34 * (i + 1) + 0.02, -11.25 - i * 0.62);
        seats.setMatrixAt(i * cols + j, m4);
        seats.setColorAt(i * cols + j, col.set(r() > 0.12 ? "#2b5d92" : "#e8ebe8").multiplyScalar(0.85 + r() * 0.25));
      }
    }
    seats.castShadow = seats.receiveShadow = true;
    stand.add(seats);
    scene.add(stand);

    let current = buildCourt(initial.current.sport, texWidth, blades);
    let old: Court | null = null;
    let sweep = 1;
    const keepNew = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 99);
    const keepOld = new THREE.Plane(new THREE.Vector3(1, 0, 0), 99);
    const clip = (c: Court, p: THREE.Plane | null) => c.root.traverse((n) => {
      for (const k of [(n as THREE.Mesh).material].flat()) if (k) { k.clippingPlanes = p ? [p] : null; k.clipShadows = true; k.needsUpdate = true; }
    });
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 17.5), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    edge.visible = false;
    scene.add(current.root, edge);
    stand.visible = initial.current.sport.kit !== "squash";

    let lit = 0;
    let nightTo = initial.current.night ? 1 : 0;
    let dark = nightTo;
    const day = { bg: new THREE.Color("#cfe0ea"), ground: new THREE.Color("#a7aeac") };
    const dusk = { bg: new THREE.Color("#0a1b33"), ground: new THREE.Color("#39434a") };

    let az = 0.5, azTo = 0.5, drag: { x: number; az: number } | null = null, idle = 0;
    const down = (e: PointerEvent) => { drag = { x: e.clientX, az: azTo }; };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      azTo = drag.az - (e.clientX - drag.x) * 0.005;
      idle = -4;
      invalidate();
    };
    const up = () => { drag = null; };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);

    const target = new THREE.Vector3(), size = new THREE.Vector2(1, 1);
    let raf = 0, last = 0, prev = 0, clock = 0, visible = true, up01 = 0, drawn = false;
    let follow = 0, slow = 0, quality = 0;
    const focus = new THREE.Vector3();

    const frame = (now: number) => {
      raf = 0;
      // Behind the opening ball, draw once and wait: the lights should strike as the site appears.
      if (drawn && document.documentElement.dataset.intro !== "off" && document.querySelector(".kickoff")) {
        last = 0;
        lit = 0;
        return invalidate();
      }
      drawn = true;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      clock += dt;
      idle += dt;
      const ease = (k: number) => (still ? 1 : 1 - Math.exp(-dt * k));

      dark += (nightTo - dark) * ease(2.6);
      lit = still ? 9 : nightTo ? lit + dt : 0;
      bg.lerpColors(day.bg, dusk.bg, dark);
      fog.color.copy(bg);
      groundMat.color.lerpColors(day.ground, dusk.ground, dark);
      sun.intensity = 3 * (1 - dark) + 0.05;
      sky.intensity = 1.1 * (1 - dark) + 0.16;
      scene.environmentIntensity = 0.55 - dark * 0.4;
      renderer.toneMappingExposure = 0.78 + dark * 0.4;
      masts.forEach((m, i) => {
        // Lamps strike one mast at a time, with the short flicker of a real ballast.
        const t = lit - 0.35 - i * 0.38;
        const on = nightTo && t > 0 ? (t < 0.3 ? (Math.sin(t * 70) > 0 ? 0.55 : 0.12) : Math.min(1, 0.55 + (t - 0.3) * 0.9)) : 0;
        m.spot.intensity = on * 1.75;
        m.lamp.emissiveIntensity = on * 7;
        m.halo.opacity = on * 0.85;
        m.beam.uniforms.power.value = on;
      });

      if (sweep < 1) {
        sweep = Math.min(1, sweep + dt / (still ? 0.01 : 1.15));
        const k = sweep < 0.5 ? 4 * sweep ** 3 : 1 - (-2 * sweep + 2) ** 3 / 2;
        const x = -13.6 + k * 27.2;
        keepNew.constant = x;
        keepOld.constant = -x;
        edge.position.set(x, 0.02, 0);
        if (sweep === 1) {
          edge.visible = false;
          if (old) { scene.remove(old.root); disposeTree(old.root); old = null; }
          clip(current, null);
        }
      }

      for (const c of old ? [current, old] : [current]) {
        c.tick(still ? 0.4 : clock, dt);
        if (!c.ball) continue;
        ballAt(c, still ? 0.4 : clock, c.ball.position);
        c.ball.rotation.x += dt * 9;
        c.trail.forEach((t, i) => ballAt(c, (still ? 0.4 : clock) - (i + 1) * 0.022, t.position));
      }

      const want = THREE.MathUtils.clamp(overhead?.current ?? 0, 0, 1);
      up01 += (want - up01) * ease(7);
      const u = THREE.MathUtils.smoothstep(up01, 0, 1);
      if (!still && !drag && idle > 0) azTo += dt * 0.045 * Math.cos(clock * 0.13);
      az += (azTo - az) * ease(5);
      const portrait = camera.aspect < 1;
      const yaw = az * (1 - u);
      const elev = THREE.MathUtils.lerp(portrait ? 0.42 : 0.25, Math.PI / 2 - 0.001, u);
      // Like a broadcast: a wide shot, then a slow push in that tracks the ball.
      const beat = clock % 17;
      const closeUp = !still && !drag && current.ball && !old && beat > 7 && beat < 15 ? 1 - u : 0;
      follow += (closeUp - follow) * ease(1.1);
      if (current.ball) focus.lerp(current.ball.position, ease(1.6));
      const near = THREE.MathUtils.lerp(portrait ? 38 : 28, portrait ? 21 : 15, follow);
      const flat = Math.max(20 / Math.tan(THREE.MathUtils.degToRad(16)), 30 / (2 * Math.tan(THREE.MathUtils.degToRad(16)) * camera.aspect)) * (portrait ? 1 : 0.7);
      const dist = THREE.MathUtils.lerp(near, flat, u);
      target.set(0, THREE.MathUtils.lerp(portrait ? 4.6 : 3.3, 0, u), 0);
      target.x += focus.x * 0.85 * follow;
      target.z += focus.z * 0.85 * follow;
      target.y -= (portrait ? 1.6 : 1.5) * follow;
      camera.position.set(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev)).multiplyScalar(dist).add(target);
      if (u < 0.001) camera.position.y = Math.max(camera.position.y - 1.6, 2);
      else camera.position.y -= 1.6 * (1 - u);
      fog.near = 34 + u * 60;
      fog.far = 95 + u * 90;
      camera.lookAt(target);
      stand.position.z = -u * (portrait ? 60 : 12);
      if (!portrait) {
        // Leaves the left of the frame to the words.
        const { x: vw, y: vh } = size;
        camera.setViewOffset(vw, vh, -vw * THREE.MathUtils.lerp(0.17, 0.12, u), -vh * 0.07 * (1 - u), vw, vh);
      } else {
        camera.setViewOffset(size.x, size.y, 0, -size.y * 0.1 * u, size.x, size.y);
      }
      renderer.render(scene, camera);
      // Trades sharpness, then shadows, for smoothness on devices that can't keep up.
      const took = now - prev;
      prev = now;
      slow = took > 30 && took < 400 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 45 && quality < 3) {
        slow = 0;
        quality++;
        if (quality < 3) renderer.setPixelRatio(quality === 1 ? Math.min(1.25, renderer.getPixelRatio()) : 0.9);
        else masts.forEach((m) => { m.spot.castShadow = false; });
      }
      if (!still || Math.abs(want - up01) > 0.002) invalidate();
    };
    const invalidate = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      size.set(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      invalidate();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = 0;
      invalidate();
    });
    io.observe(el);
    if (still) addEventListener("scroll", invalidate, { passive: true });
    resize();

    api.current = {
      setSport(next) {
        if (next.slug === current.sport.slug) return;
        if (old) { scene.remove(old.root); disposeTree(old.root); }
        old = current;
        current = buildCourt(next, texWidth, blades);
        sweep = 0;
        keepNew.constant = -14;
        keepOld.constant = 14;
        clip(old, keepOld);
        clip(current, keepNew);
        scene.add(current.root);
        edge.visible = true;
        stand.visible = next.kit !== "squash";
        invalidate();
      },
      setNight(n) {
        nightTo = n ? 1 : 0;
        lit = 0;
        invalidate();
      },
    };

    return () => {
      api.current = null;
      cancelAnimationFrame(raf);
      visible = false;
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      removeEventListener("scroll", invalidate);
      disposeTree(scene);
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [overhead]);

  useEffect(() => api.current?.setSport(sport), [sport]);
  useEffect(() => api.current?.setNight(night), [night]);

  return (
    <div ref={host} className={className} role="img" aria-label={`3D model of a ${sport.name.toLowerCase()} facility`}>
      {failed && <CourtPlan sport={sport} className="scene-fallback" />}
    </div>
  );
}

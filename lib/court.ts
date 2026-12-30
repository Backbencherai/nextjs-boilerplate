import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadBody, type Body } from "./athlete";
import { buildKit } from "./kit";
import { smooth } from "./moves";
import { Show } from "./show";
import { painted, type Sport } from "./sports";
import { bumpTexture, fibreTexture, paintCourt, toTexture } from "./textures";
import { buildVenue, settingOf, type Venue } from "./venue";

export type Paint = { court: string; apron: string };
type Art = { bodies: { m: Body; f: Body }; crowd: THREE.Texture; trees: THREE.Texture };
type World = { sport: Sport; root: THREE.Group; show: Show; venue: Venue; court: THREE.MeshStandardMaterial; halos: THREE.SpriteMaterial; S: number };

const rally = new Set(["tennis", "pickleball", "padel", "badminton", "squash", "volleyball"]);
const lerp = THREE.MathUtils.lerp;

function disposeTree(o: THREE.Object3D) {
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    m.geometry?.dispose();
    for (const k of [m.material].flat()) {
      if (!k) continue;
      for (const v of Object.values(k)) if (v instanceof THREE.Texture && !v.userData.shared) v.dispose();
      for (const u of Object.values((k as THREE.ShaderMaterial).uniforms ?? {})) if (u?.value instanceof THREE.Texture && !u.value.userData.shared) u.value.dispose();
      k.dispose();
    }
  });
}

const art = new Map<boolean, Promise<Art>>();
/** People, crowd and trees: fetched once, then shared by every sport. */
function loadArt(low: boolean) {
  let p = art.get(low);
  if (!p) {
    const load = new THREE.TextureLoader(), d = low ? "low" : "mid";
    const pic = (u: string, srgb: boolean) => load.loadAsync(u).then((t) => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.userData.shared = true;
      t.anisotropy = 4;
      return t;
    });
    p = Promise.all([loadBody("m", d), loadBody("f", d), pic("/models/crowd.webp", false), pic("/models/trees.webp", true)])
      .then(([m, f, crowd, trees]) => ({ bodies: { m, f }, crowd, trees }));
    p.catch(() => art.delete(low));
    art.set(low, p);
  }
  return p;
}

let glow: THREE.CanvasTexture | null = null;
function glowTexture() {
  if (glow) return glow;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!, grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.12, "rgba(235,244,255,.5)");
  grad.addColorStop(0.45, "rgba(190,215,255,.09)");
  grad.addColorStop(1, "rgba(190,215,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  glow = new THREE.CanvasTexture(c);
  glow.userData.shared = true;
  return glow;
}

function buildWorld(sport: Sport, a: Art, small: boolean, texWidth: number, folds: boolean, clear: boolean): World {
  const root = new THREE.Group(), [L, W] = sport.total, show = new Show(sport, a.bodies, folds), S = show.director.play.view.span / 26;
  const turf = sport.finish === "turf" || sport.kit === "track";
  const court = new THREE.MeshStandardMaterial({
    map: toTexture(paintCourt(sport, texWidth), 16), envMapIntensity: sport.finish === "wood" ? 1 : 0.5,
    roughness: { wood: 0.34, vinyl: 0.52, acrylic: 0.78, turf: 1, track: 0.95 }[sport.finish],
    bumpMap: bumpTexture([L / 1.6, W / 1.6]), bumpScale: sport.finish === "wood" || sport.finish === "vinyl" ? 0.12 : 1,
  });
  if (turf) {
    // Blades and thatch, too fine to paint across a whole pitch, are layered on up close.
    const fibre = fibreTexture(), size = new THREE.Vector2(L / 2.1, W / 2.1);
    court.onBeforeCompile = (sh) => {
      sh.uniforms.fibre = { value: fibre };
      sh.uniforms.times = { value: size };
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D fibre;uniform vec2 times;")
        .replace("#include <map_fragment>", "#include <map_fragment>\nfloat blade=texture2D(fibre,vMapUv*times).g*.62+texture2D(fibre,vMapUv.yx*times.yx*.37).g*.38;diffuseColor.rgb*=.52+.96*blade;");
    };
    court.customProgramCacheKey = () => "turf";
  }
  const top = new THREE.Mesh(new THREE.PlaneGeometry(L, W).rotateX(-Math.PI / 2), court);
  top.receiveShadow = true;
  const venue = buildVenue(sport, small, a, clear);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), venue.ground);
  ground.position.y = -0.03;
  ground.receiveShadow = true;
  root.add(ground, top, buildKit(sport, 1 / S), venue.root, show.root);
  const halos = new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const wide = { bowl: 15, arena: 3.4, club: 7 }[settingOf[sport.kit]];
  for (const h of venue.heads) {
    const s = new THREE.Sprite(halos);
    s.position.copy(h);
    s.scale.setScalar(wide);
    root.add(s);
  }
  return { sport, root, show, venue, court, halos, S };
}

/** How far back a camera has to stand to get a whole court in, seen from this angle. */
function whole([L, W]: [number, number], yaw: number, el: number, tan: number, aspect: number) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), se = Math.sin(el), ce = Math.cos(el);
  let d = 0;
  for (const x of [-L / 2, L / 2]) for (const z of [-W / 2, W / 2]) {
    const across = Math.abs(x * cy - z * sy), away = x * sy + z * cy;
    d = Math.max(d, away * ce + across / (tan * aspect * 0.95), away * ce + Math.abs(away * se) / (tan * 0.8));
  }
  return d;
}

/** What the page around the scene may change while it runs. */
export type Live = { sport: Sport; night: boolean; paint?: Paint; onPlayed?: () => void };
export type Stinger = { name: string; out: boolean } | null;
export type CourtView = { setSport: (s: Sport, p?: Paint) => void; setNight: (n: boolean) => void; stop: () => void };
type Options = {
  /** 0 is the spectator's view, 1 is straight down. Read every frame, so it can follow the scroll. */
  overhead?: { current: number };
  /** Keeps the subject to the right, clear of words on the left. */
  aside: boolean;
};
type Events = {
  live: () => void;
  /** This device can't show the scene, or not smoothly enough to be worth watching. */
  fail: (why: unknown) => void;
  /** The browser took the graphics memory back. The scene has to be opened again. */
  lost: () => void;
  stinger: (s: Stinger) => void;
};

/** Builds the stadium inside `el` and plays the match in it. Throws where 3D is unavailable. */
export function openCourt(el: HTMLElement, now: { current: Live }, { overhead, aside }: Options, on: Events): CourtView {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = Math.min(innerWidth, innerHeight) < 700 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 3;
  const texWidth = Math.min(renderer.capabilities.maxTextureSize, small ? 2048 : 4096);
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  pm.dispose();
  const fog = new THREE.Fog("#fff", 60, 500);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.3, 1600);

  // One lamp is the sun by day. At night they become the banks of floodlights, so every player throws several shadows.
  const N = small ? 2 : 4, sky = new THREE.HemisphereLight("#dcecff", "#7d8570", 1);
  const suns = Array.from({ length: N }, (_, i) => {
    const l = new THREE.DirectionalLight("#fff", 0);
    l.castShadow = i === 0 || !small;
    l.shadow.mapSize.setScalar(small ? 1024 : i ? 1024 : 2048);
    l.shadow.radius = 1.6;
    scene.add(l, l.target);
    return l;
  });
  scene.add(sky);
  const haze = { day: new THREE.Color("#c3d2da"), night: new THREE.Color("#0c1730"), hallDay: new THREE.Color("#59636c"), hallNight: new THREE.Color("#090e17") };
  const tone = new THREE.Color(), cold = new THREE.Color("#e9f1ff"), warm = new THREE.Color("#fff0d6");

  let world: World | null = null, assets: Art | null = null, gone = false;
  let nightTo = now.current.night ? 1 : 0, dark = nightTo, lamps = still ? 1 : 0, strike = 0;
  let az = 0, azTo = 0, drag: { x: number; az: number } | null = null, held = 0;
  let raf = 0, last = 0, prev = 0, clock = 0, time = 0, visible = false, up01 = 0, slow = 0, quality = 0, drawn = 0;
  const target = new THREE.Vector3(), eye = new THREE.Vector3(), focus = new THREE.Vector3(), size = new THREE.Vector2(1, 1);
  let cut = true, played = false, busy = false;

  const fit = (w: World) => {
    const { S } = w, r = 19 * S;
    for (const l of suns) { Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 110 * S }); l.shadow.camera.updateProjectionMatrix(); l.shadow.normalBias = 0.012 * S + 0.008; }
  };
  const put = (s: Sport) => {
    const next = buildWorld(s, assets!, small, texWidth, !small, !!now.current.paint);
    if (world) { scene.remove(world.root); world.show.dispose(); disposeTree(world.root); }
    world = next;
    scene.add(next.root);
    fit(next);
    time = still ? (next.show.director.play.score?.t ?? 4) - 0.35 : 0;
    cut = true;
    played = false;
  };

  const v = { x: 0, z: 0, yaw: 0, k: 1 };
  const frame = (stamp: number) => {
    raf = 0;
    try { draw(stamp); } catch (e) { fail(e); }
  };
  const draw = (stamp: number) => {
    if (!world) return;
    // Behind the opening ball, draw once and wait: the match should start as the site appears.
    if (drawn > 1 && document.documentElement.dataset.intro === "on") {
      last = 0;
      return invalidate();
    }
    drawn++;
    const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016);
    last = stamp;
    clock += dt;
    held = Math.max(0, held - dt);
    const { show, venue, S, sport: s } = world, dir = show.director, { view, len, score } = dir.play;
    const ease = (k: number) => (still || cut ? 1 : 1 - Math.exp(-dt * k));
    if (!still && !busy) time += dt;
    if (time >= len - 0.08) {
      if (!played) { played = true; now.current.onPlayed?.(); }
      if (!busy) { time = 0; cut = true; played = false; }
    }

    const setting = settingOf[s.kit], hall = setting === "arena";
    dark += (nightTo - dark) * ease(2.6);
    strike = nightTo ? strike + dt : 0;
    lamps = still ? nightTo : nightTo ? Math.min(1, lamps + dt * 0.9) : Math.max(0, lamps - dt * 2);
    fog.color.lerpColors(hall ? haze.hallDay : haze.day, hall ? haze.hallNight : haze.night, dark);
    fog.near = hall ? 40 : 60 * Math.max(1, S);
    fog.far = hall ? 160 : lerp(430, 620, dark);
    const since = score && time >= score.t ? time - score.t : -1;
    const b = show.ball, chance = score && since < 0 ? smooth((time - score.t + 2.4) / 2.4) * 0.45 : 0;
    const cheer = since >= 0 ? (since < 5 ? 1 : Math.max(0.12, 1 - (since - 5) / 2)) : 0.1 + chance;

    // Lighting
    suns.forEach((l, i) => {
      const t = strike - i * 0.34, on = !nightTo || still ? 1 : t <= 0 ? 0 : t < 0.3 ? (Math.sin(t * 70) > 0 ? 0.55 : 0.12) : Math.min(1, 0.55 + (t - 0.3) * 0.9);
      const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1;
      const flood = (small ? 1.6 : 0.86) * on * (hall ? 1.08 : 1);
      const day = hall ? (small ? 1.3 : 0.8) : i ? 0 : 3.3;
      l.intensity = lerp(day, flood, dark);
      l.color.lerpColors(hall ? cold : warm, cold, dark);
      const ex = lerp(hall ? sx * 7 : i ? sx * 15 : -15, hall ? sx * 7 : sx * 16, dark), ey = lerp(hall ? 22 : 21, hall ? 22 : 17, dark), ez = lerp(hall ? sz * 8 : i ? sz * 9 : 10, hall ? sz * 8 : sz * 11, dark);
      // Snapped to whole shadow pixels, so edges do not crawl as the camera follows play.
      const px = (38 * S) / l.shadow.mapSize.x, cx = Math.round(target.x / px) * px, cz = Math.round(target.z / px) * px;
      l.position.set(cx + ex * S * 1.6, ey * S * 1.6, cz + ez * S * 1.6);
      l.target.position.set(cx, 0, cz);
      l.target.updateMatrixWorld();
    });
    sky.intensity = lerp(hall ? 0.9 : 1.15, hall ? 0.26 : 0.2, dark);
    sky.color.set(hall ? "#e6eef6" : "#dcecff");
    scene.environmentIntensity = lerp(hall ? 0.5 : 0.55, 0.16, dark);
    renderer.toneMappingExposure = lerp(0.78, 1.02, dark);
    world.halos.opacity = lamps * dark * 0.8 + (hall ? 0.12 : 0);
    tone.set("#ffffff").lerp(new THREE.Color("#3c4654"), dark * (hall ? 0.6 : 0.75));
    venue.tick({ clock, dark, lamps: Math.max(lamps, hall ? 0.35 : 0), cheer, since, eye: camera.position.y });

    // Camera: a sweeping opening, then the match, then the celebration and the crowd.
    const portrait = camera.aspect < 0.85;
    const want = THREE.MathUtils.clamp(overhead?.current ?? 0, 0, 1);
    up01 += (want - up01) * ease(7);
    const u = THREE.MathUtils.smoothstep(up01, 0, 1), plan = u > 0.02;
    show.tick(time, dt, camera.position);
    const deep = portrait ? (rally.has(s.kit) ? 0.92 : s.kit === "cricket" ? 0.24 : s.kit === "box" ? 0.92 : -0.95) : 0;
    let shot = 0, span = 1, elev = view.el, turn = 0, tx = view.at?.[0] ?? 0, tz = view.at?.[1] ?? 0, ty = view.y;
    const painting = !!now.current.paint, follow = portrait ? Math.max(view.follow, 0.8) : view.follow;
    // A six flies further than any one view can hold, so past the bat the camera stays with the batter until it cuts to the ball.
    const stroke = s.kit === "cricket" ? dir.play.touches.find((q) => q.clip === "drive") : undefined, away = stroke && time > stroke.t ? stroke : null, by = away ? away.at : b;
    tx += (by[0] - tx) * (s.kit === "track" ? 0 : follow); tz += (by[2] - tz) * follow * 0.75;
    if (s.kit === "kabaddi") { dir.spot(0, time, v); tx = v.x * 0.4 + 0.6; tz = v.z * 0.4; }
    if (s.kit === "track") { let sum = 0; for (let i = 0; i < 8; i++) sum += dir.spot(i, time, v).x; tx = Math.min(44, sum / 8 + 4); tz = view.at![1]; }
    // While someone is painting the court, all of it stays in view.
    if (painting) { elev += 0.16; tx = tz = 0; ty = 0.4; }
    const afar = 28 * S * (portrait ? (setting === "bowl" ? 0.86 : 1.12) : 1);
    const around = (yaw: number, drift: number, last: number) => dir.clear(time, time + last, view.az + deep + yaw + az, drift, afar * span, [s.total[0] / 2 + 3, s.total[1] / 2 + 3]);
    if (!still && !plan && !held && !drag) {
      const open = 1 - smooth(time / 2.6);
      span += open * 0.55; elev += open * 0.16; turn += open * -0.4; ty += open * 1.5 * S;
      if (painting) { /* no close-ups */ } else if (away && time > away.t + 0.95 && since < 0.35) {
        // Behind the ball, all the way into the crowd.
        shot = 3; tx = b[0]; ty = Math.max(1.6, b[1]); tz = b[2]; span = (portrait ? 13 : 11) / view.span; elev = 0.015;
        turn = Math.atan2(away.at[0] - 50, away.at[2] + 54) - view.az - deep + 0.16;
      } else if (away && since >= 0.35 && since < 3.9) {
        // A step ahead, which makes up for the camera's own lag.
        dir.spot(dir.hero, time + 0.2, v);
        shot = 1; tx = v.x; tz = v.z; ty = 1.25; span = (portrait ? 7.5 : 8.5) / view.span; elev = 0.09;
        if (lastShot !== 1) swing = around(-0.5, 0.08, 3.9 - since);
        turn = -0.5 + (since - 0.35) * 0.08 + swing;
      } else if (score && since > 1.15 && since < 4.6 && dir.party && s.kit !== "track" && s.kit !== "cricket") {
        dir.spot(dir.hero, time + 0.2, v);
        shot = 1; tx = v.x; tz = v.z; ty = 1.25; span = (portrait ? 7 : 7.5) / view.span; elev = 0.1;
        if (lastShot !== 1) swing = around(-0.42, 0.07, 4.6 - since);
        turn = -0.42 + (since - 1.15) * 0.07 + swing;
      } else if (score && since >= (away ? 3.9 : 4.6)) {
        const k = since - (away ? 3.9 : 4.6);
        shot = 2; tx = lerp(tx, 0, 0.5); tz = lerp(tz, 0, 0.5); span = 1.25 + k * 0.07; elev = view.el + 0.1 + k * 0.012; turn = 0.5 + k * 0.05; ty = view.y + 1.4 * S;
      }
    }
    if (shot !== lastShot) { cut = true; lastShot = shot; }
    const quick = cut ? 1 : 1 - Math.exp(-dt * (shot === 3 ? 14 : shot === 1 ? 5 : 2.2));
    focus.x += (tx - focus.x) * quick; focus.y += (ty - focus.y) * quick; focus.z += (tz - focus.z) * quick;
    if (!still && !drag && !held) azTo += (Math.sin(clock * 0.11) * 0.1 - azTo) * (1 - Math.exp(-dt * 0.5));
    az += (azTo - az) * ease(5);
    const yaw = (view.az + deep + turn + az) * (1 - u), el2 = lerp(elev * (portrait ? 1.35 : 1), Math.PI / 2 - 0.0005, u);
    const tan = Math.tan(THREE.MathUtils.degToRad(16)), [CL, CW] = s.total;
    const flat = Math.max((CW * 1.35) / (2 * tan), (CL * (portrait ? 1.06 : 1.45)) / (2 * tan * camera.aspect));
    const near = painting ? whole(s.total, yaw, el2, tan, camera.aspect) * span : afar * span;
    const dist = lerp(near, flat, u);
    target.set(lerp(focus.x, 0, u), lerp(focus.y, 0, u), lerp(focus.z, 0, u));
    eye.set(Math.sin(yaw) * Math.cos(el2), Math.sin(el2), Math.cos(yaw) * Math.cos(el2)).multiplyScalar(dist).add(target);
    if (eye.y < 0.9) eye.y = 0.9;
    camera.position.copy(eye);
    camera.lookAt(target);
    const { x: vw, y: vh } = size;
    if (!aside) camera.clearViewOffset();
    else if (!portrait) camera.setViewOffset(vw, vh, -vw * lerp(shot === 1 ? 0.2 : 0.14, 0.12, u), -vh * lerp(0.05, 0, u), vw, vh);
    else camera.setViewOffset(vw, vh, 0, -vh * lerp(shot === 1 ? 0.205 : 0.15, 0.13, u), vw, vh);
    cut = false;
    renderer.render(scene, camera);

    // Trades sharpness, then shadows, for smoothness on devices that can't keep up.
    const took = stamp - prev;
    prev = stamp;
    // The worse it is, the sooner it reacts. If even the lightest version crawls, the picture is the better view.
    // (Phones saving battery are held to 30 frames a second on purpose. That is fine, and no reason to blur the picture.)
    slow = took > (quality ? 40 : 28) && took < 1500 ? slow + Math.min(took / 28, 12) : Math.max(0, slow - 0.5);
    if (quality === 4) { if (slow > 160 && took > 90 && !still) fail("too slow"); }
    else if (slow > 45) {
      slow = 0;
      quality++;
      if (quality === 1) renderer.setPixelRatio(Math.min(1.25, renderer.getPixelRatio()));
      else if (quality === 2) suns.forEach((l, i) => { if (i) l.castShadow = false; });
      else if (quality === 3) renderer.setPixelRatio(0.9);
      else renderer.setPixelRatio(0.65);
    }
    if (!still || Math.abs(want - up01) > 0.002) invalidate();
  };
  let lastShot = 0, swing = 0;
  const fail = (e: unknown) => { if (!gone) on.fail(e); };
  const invalidate = () => { if (!raf && visible && !document.hidden && world) raf = requestAnimationFrame(frame); };

  const down = (e: PointerEvent) => { drag = { x: e.clientX, az: azTo }; };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) < 6 && !held) return;
    azTo = drag.az - dx * 0.006;
    held = 7;
    invalidate();
  };
  const up = () => { drag = null; };
  el.addEventListener("pointerdown", down);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    renderer.setSize(w, h);
    size.set(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    last = 0;
    if (world && visible) { cancelAnimationFrame(raf); raf = 0; frame(performance.now()); }
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  const wake = () => { last = 0; prev = 0; invalidate(); };
  document.addEventListener("visibilitychange", wake);
  if (still) addEventListener("scroll", invalidate, { passive: true });

  const start = () => {
    const crowded = new Set(["football", "hockey"]).has(now.current.sport.kit);
    loadArt(small || (crowded && navigator.hardwareConcurrency <= 4)).then(async (a) => {
      while (document.documentElement.dataset.fly) await new Promise(requestAnimationFrame);
      if (gone) return;
      assets = a;
      const { sport: s, paint: p } = now.current;
      put(p ? painted(s, p) : s);
      resize();
      await renderer.compileAsync(scene, camera).catch(() => {});
      if (gone) return;
      el.appendChild(renderer.domElement);
      visible = true;
      frame(performance.now());
      io.observe(el);
      on.live();
    }).catch(fail);
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
  start();

  const lost = (e: Event) => { e.preventDefault(); if (!gone) on.lost(); };
  renderer.domElement.addEventListener("webglcontextlost", lost);

  let timer: ReturnType<typeof setTimeout>[] = [];
  const stop = () => {
    gone = true;
    timer.forEach(clearTimeout);
    cancelAnimationFrame(raf);
    visible = false;
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", wake);
    el.removeEventListener("pointerdown", down);
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    removeEventListener("scroll", invalidate);
    renderer.domElement.removeEventListener("webglcontextlost", lost);
    if (world) { world.show.dispose(); disposeTree(world.root); }
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };

  return {
    setSport(next, p) {
      if (!world) return;
      const s = p ? painted(next, p) : next;
      if (next.slug === world.sport.slug) {
        // Same court, new colours: repaint it where it stands.
        world.court.map?.dispose();
        world.court.map = toTexture(paintCourt(s, Math.min(texWidth, 2048)), 16);
        world.sport = s;
        invalidate();
        return;
      }
      timer.forEach(clearTimeout);
      if (still) { put(s); cut = true; frame(performance.now()); return; }
      // Coloured bars sweep across, the ground changes behind them, and they sweep off again.
      busy = true;
      on.stinger({ name: next.name, out: false });
      timer = [setTimeout(() => {
        const live = now.current;
        put(live.paint ? painted(live.sport, live.paint) : live.sport);
        renderer.compileAsync(scene, camera).catch(() => {}).then(() => {
          if (gone) return;
          busy = false;
          last = 0;
          cancelAnimationFrame(raf);
          frame(performance.now());
          on.stinger({ name: next.name, out: true });
          timer.push(setTimeout(() => on.stinger(null), 900));
        });
      }, 620)];
    },
    setNight(n) {
      nightTo = n ? 1 : 0;
      strike = 0;
      invalidate();
    },
    stop,
  };
}

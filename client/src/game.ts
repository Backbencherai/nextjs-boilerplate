// Client game: rendering loop, local prediction + reconciliation, remote interpolation, interactions.
import * as THREE from "three";
import {
  CLAIM_RANGE, INTERP_DELAY_MS, PEN_SYMBOLS, SLOT_UPGRADE_COSTS, SPECIES_DEF, STAMINA_MAX, Species, TICK_DT, TICK_MS, TRAIN_COSTS, TRAIN_MAX_LEVEL,
} from "../../shared/constants";
import { BARN, MAP, POND, REED_BEDS, canReachPoint, onTreadmill, penZoneContains, terrainAt } from "../../shared/map";
import { MotionMods, MotionState, MoveInput, stepMotion } from "../../shared/movement";
import type { EggSnap, GameEvent, GuardianSnap, PlayerSnap, Snapshot } from "../../shared/protocol";
import { F_CONN, F_CROUCH, F_IMMUNE, F_SPRINT, F_STUN, F_TRAIN } from "../../shared/protocol";
import { Audio } from "./audio";
import { ShoulderCamera } from "./camera";
import { Hud } from "./hud";
import { Input } from "./input";
import { Net } from "./net";
import { Avatar, makeAvatar } from "./render/avatars";
import { BirdRig, makeBird, makeChick } from "./render/birds";
import { EGG_HEIGHT, makeEgg } from "./render/eggs";
import { labelTexture, radialTex } from "./render/textures";
import { WorldHandles, buildWorld } from "./render/world";

export interface Settings { sens: number; reduced: boolean; quality: "high" | "low"; invert: boolean; volume: number }

type Ctx =
  | { kind: "claim"; egg: EggSnap }
  | { kind: "deposit"; own: boolean; owner: string | null }
  | { kind: "train" }
  | { kind: "pen" }
  | { kind: "settling" }
  | null;

interface SlotVis { key: string; obj: THREE.Object3D; hatched: boolean; seed: number; hatchAt: number }

const lerpAngle = (a: number, b: number, t: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

export class Game {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
  cam = new ShoulderCamera(this.camera);
  world: WorldHandles;
  sun: THREE.DirectionalLight;
  hud = new Hud();
  input: Input;
  audio = new Audio();
  myId: string;
  snaps: Snapshot[] = [];
  latest: Snapshot | null = null;
  private offset: number | null = null;
  private pred: MotionState = { x: 0, z: 0, stamina: STAMINA_MAX, sinceSprint: 5, yaw: 0, moving: false, sprinting: false };
  private prev = { x: 0, z: 0 };
  private smooth = { x: 0, z: 0 };
  private pending: { seq: number; input: MoveInput }[] = [];
  private seq = 0;
  private acc = 0;
  private havePred = false;
  private avatars = new Map<string, { av: Avatar; x: number; z: number; speed: number; carry: string }>();
  private birds = new Map<string, { rig: BirdRig; x: number; z: number; speed: number; lastState: string }>();
  private eggs = new Map<string, THREE.Object3D>();
  private markers: THREE.Sprite[] = [];
  private markerTex = labelTexture("▼", "#ffffff", "rgba(47,111,214,0.85)", 54);
  private markerTexHot = labelTexture("E ▼", "#1f2a1c", "rgba(255,214,90,0.95)", 54);
  private beam: THREE.Mesh;
  private slotVis: (SlotVis | null)[][] = MAP.pens.map(() => Array(6).fill(null));
  private shells: { obj: THREE.Object3D; v: THREE.Vector3; t: number }[] = [];
  private ctx: Ctx = null;
  private busy = false;
  private lastT = performance.now();
  private elapsed = 0;
  private introT = 0;
  private everDeposited = false;
  private everHatched = false;
  private warnedBy = new Set<string>();
  frameTimes: number[] = [];
  debugCam: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  private running = true;
  private raycaster = new THREE.Raycaster();
  onLeave: () => void = () => {};
  onPenFull: () => void = () => {};
  onOpenPen: () => void = () => {};

  constructor(private canvas: HTMLCanvasElement, public net: Net, public settings: Settings) {
    this.myId = net.seat!.seatId;
    const mobile = matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.quality === "high", powerPreference: "high-performance" });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyPixelRatio(mobile);

    // daylight at first light: low warm sun from the east, one shadow-casting light
    const s = this.scene;
    s.fog = new THREE.Fog(0xd3d6c8, 70, 210);
    const hemi = new THREE.HemisphereLight(0xc4d6e6, 0x56653f, 1.15);
    s.add(hemi);
    this.sun = new THREE.DirectionalLight(0xffe0b0, 2.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(settings.quality === "high" ? 2048 : 1024, settings.quality === "high" ? 2048 : 1024);
    const sc = this.sun.shadow.camera;
    sc.left = -36; sc.right = 36; sc.top = 36; sc.bottom = -36; sc.near = 1; sc.far = 160;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    s.add(this.sun, this.sun.target);
    s.add(this.makeSky());
    if (settings.quality === "high") {
      for (const x of [-24, -8, 8, 24]) { const l = new THREE.PointLight(0xffc690, 40, 24, 1.3); l.position.set(x, 4.2, 40); s.add(l); }
    }
    // environment reflections for the water from the sky gradient
    const pm = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.add(this.skyMesh());
    const env = pm.fromScene(envScene, 0.02).texture;
    this.world = buildWorld(s, { level: settings.quality }, env);

    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd257, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 30, 16, 1, true), beamMat);
    this.beam.visible = false; s.add(this.beam);

    this.input = new Input(canvas);
    this.input.touchMode = mobile;
    this.input.onFirstGesture = () => this.audio.enable();
    this.input.onTap = (x, y) => this.tap(x, y);
    this.applySettings(settings);

    net.onSnap = (snap) => this.onSnap(snap);
    net.onEvent = (e) => this.onEvent(e);
    window.addEventListener("resize", () => this.resize());
    this.resize();
    if (net.socket.connected) this.hud.setConn(null);
  }

  applyPixelRatio(mobile = matchMedia("(pointer: coarse)").matches) {
    const cap = this.settings.quality === "low" ? (mobile ? 1 : 1.25) : mobile ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  }

  applySettings(s: Settings) {
    this.settings = s;
    this.cam.sensitivity = s.sens;
    this.cam.reducedMotion = s.reduced;
    this.cam.invert = s.invert;
    this.audio.setVolume(s.volume);
    this.applyPixelRatio();
    const size = s.quality === "high" ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) { this.sun.shadow.mapSize.set(size, size); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null as unknown as THREE.WebGLRenderTarget; }
    document.getElementById("touch")!.hidden = !this.input.touchMode;
  }

  private makeSky() {
    const m = this.skyMesh();
    m.renderOrder = -1;
    this.camera.add(m); // sky follows the camera
    this.scene.add(this.camera);
    return new THREE.Group();
  }

  private skyMesh() {
    const geo = new THREE.SphereGeometry(380, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { sunDir: { value: new THREE.Vector3(0.82, 0.3, 0.25).normalize() } },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 sunDir; varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y, -0.1, 1.0);
          vec3 zen = vec3(0.50,0.66,0.84), hor = vec3(0.93,0.88,0.78);
          vec3 col = mix(hor, zen, pow(max(h,0.0), 0.55));
          float s = max(dot(normalize(vDir), sunDir), 0.0);
          col += vec3(1.0,0.78,0.5) * pow(s, 24.0) * 0.6 + vec3(1.0,0.9,0.7) * pow(s, 600.0) * 2.0;
          col = mix(col, vec3(0.62,0.66,0.55), smoothstep(0.02,-0.1,vDir.y));
          gl_FragColor = vec4(col,1.0);
        }`,
    });
    return new THREE.Mesh(geo, mat);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    document.getElementById("rotate-hint")!.hidden = !(this.input.touchMode && h > w);
  }

  get serverNow() { return performance.now() + (this.offset ?? 0); }
  me(): PlayerSnap | undefined { return this.latest?.p.find((p) => p.id === this.myId); }

  // ------------------------------------------------------------------ network
  private onSnap(snap: Snapshot) {
    const sample = snap.t - performance.now();
    if (this.offset === null || sample > this.offset) this.offset = sample;
    else this.offset += (sample - this.offset) * 0.02;
    this.snaps.push(snap);
    while (this.snaps.length > 30) this.snaps.shift();
    this.latest = snap;
    const me = snap.p.find((p) => p.id === this.myId);
    if (!me) return;
    if (!this.havePred) {
      this.havePred = true;
      Object.assign(this.pred, { x: me.x, z: me.z, stamina: me.st, sinceSprint: me.ss, yaw: me.yw });
      this.prev = { x: me.x, z: me.z };
      const pen = MAP.pens[me.pen];
      this.cam.yaw = Math.atan2(me.x - pen.gateX, me.z - (pen.gateZ - 2)); // look at your pen first
      this.introT = this.settings.reduced ? 0.01 : 3.2;
      return;
    }
    // reconcile: server state + replay unacknowledged inputs
    const bx = this.pred.x, bz = this.pred.z;
    Object.assign(this.pred, { x: me.x, z: me.z, stamina: me.st, sinceSprint: me.ss });
    this.pending = this.pending.filter((p) => p.seq > me.seq);
    const mods = this.mods(me);
    for (const p of this.pending) stepMotion(this.pred, p.input, TICK_DT, mods);
    const ex = bx - this.pred.x, ez = bz - this.pred.z;
    if (Math.hypot(ex, ez) > 4) { this.smooth = { x: 0, z: 0 }; this.prev = { x: this.pred.x, z: this.pred.z }; }
    else { this.smooth.x += ex; this.smooth.z += ez; this.prev.x -= ex; this.prev.z -= ez; }
  }

  private mods(me: PlayerSnap): MotionMods {
    return { carrying: me.ce !== null, frozen: !!(me.f & (F_STUN | F_TRAIN)), trainLevel: me.tl };
  }

  private onEvent(e: GameEvent) {
    const me = this.myId;
    const nameOf = (id: string) => this.latest?.p.find((p) => p.id === id)?.n ?? "Someone";
    switch (e.type) {
      case "alarm": this.audio.alarm(e.species, e); break;
      case "warn": {
        const g = this.latest?.g.find((x) => x.id === e.guardian);
        this.audio.warn(e.species, g ?? null);
        if (e.target === me) { this.audio.warnBeep(); this.hud.toast(`${SPECIES_DEF[e.species].label} warning! ${e.species === "goose" ? "Neck up — run or break sight." : e.species === "turkey" ? "Tail fanned — use the tree rows." : "Stamping — get behind a feed bin."}`, "bad"); }
        break;
      }
      case "catch":
        this.audio.drop(e);
        if (e.target === me) { this.cam.addShake(0.25); this.hud.toast("Caught! You stumble — 3 s of immunity", "bad"); }
        break;
      case "drop": if (e.by === me && e.reason === "catch") this.hud.toast("Egg fumbled — grab it again!", "bad"); break;
      case "claim": if (e.by !== me) this.audio.pickup(); break;
      case "deposit": break;
      case "hatch":
        this.audio.hatch(MAP.pens[e.pen].slots[0]);
        if (e.by === me) { this.everHatched = true; this.hud.toast(`A ${e.marked ? "speckled " : ""}${e.species === "goose" ? "gosling" : e.species === "turkey" ? "poult" : "ostrich chick"} hatched! +${SPECIES_DEF[e.species].income * (e.marked ? 2 : 1)} coins every 10 s`, "good"); }
        break;
      case "income": if (e.to === me) { this.audio.coin(); this.hud.toast(`+${e.amount} coins`, "good"); } break;
      case "train-done": if (e.by === me) this.hud.toast(`Training done: sprint +${(e.level * 0.25).toFixed(2)} m/s`, "good"); break;
      case "marked-spawn": this.audio.marked(); this.hud.toast("★ A speckled egg appeared! 60 seconds to grab it", "good"); break;
      case "join": if (e.id !== me) this.hud.toast(`${e.name} joined`); break;
      case "leave": if (e.id !== me) this.hud.toast(`${e.name} disconnected — pen held for 60 s`); break;
      case "release-seat": this.hud.toast(`${e.name}'s pen is free again`); break;
    }
  }

  // ------------------------------------------------------------------ loop
  start() {
    const frame = () => {
      if (!this.running) return;
      requestAnimationFrame(frame);
      const now = performance.now();
      const rawDt = (now - this.lastT) / 1000;
      this.lastT = now;
      this.frameTimes.push(rawDt * 1000);
      if (this.frameTimes.length > 600) this.frameTimes.shift();
      this.tick(Math.min(0.1, rawDt));
    };
    requestAnimationFrame(frame);
  }
  stop() { this.running = false; }

  medianFrameMs() {
    const a = [...this.frameTimes].sort((x, y) => x - y);
    return a.length ? a[Math.floor(a.length / 2)] : 0;
  }

  private tick(dt: number) {
    this.elapsed += dt;
    const t = this.elapsed;
    const snap = this.latest;
    const me = this.me();
    this.input.poll();
    const [lx, ly] = this.input.takeLook();
    if (lx || ly) { this.cam.applyLook(lx, ly); this.introT = 0; }

    // ----- fixed-rate input + prediction (20 Hz, same step as the server)
    if (me && this.havePred) {
      this.acc += dt * 1000;
      let n = 0;
      while (this.acc >= TICK_MS && n++ < 4) {
        this.acc -= TICK_MS;
        const { f, r } = this.cam.basis();
        let dx = f.x * this.input.fwd + r.x * this.input.strafe, dz = f.z * this.input.fwd + r.z * this.input.strafe;
        const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; }
        const inp: MoveInput = { dx, dz, sprint: this.input.sprint, crouch: this.input.crouch };
        this.seq++;
        this.net.sendInput(this.seq, dx, dz, inp.sprint, inp.crouch);
        this.prev = { x: this.pred.x, z: this.pred.z };
        stepMotion(this.pred, inp, TICK_DT, this.mods(me));
        this.pending.push({ seq: this.seq, input: inp });
        if (this.pending.length > 100) this.pending.shift();
        this.audio.step(TICK_DT, this.pred.moving ? (this.pred.sprinting ? 6 : inp.crouch ? 2 : 3.6) : 0, terrainAt(this.pred.x, this.pred.z) === "gravel", ["water", "ford"].includes(terrainAt(this.pred.x, this.pred.z)), inp.crouch);
      }
      if (this.acc > TICK_MS * 4) this.acc = 0;
    }
    const alpha = this.acc / TICK_MS;
    const decay = Math.exp(-dt * 10);
    this.smooth.x *= decay; this.smooth.z *= decay;
    const px = this.prev.x + (this.pred.x - this.prev.x) * alpha + this.smooth.x;
    const pz = this.prev.z + (this.pred.z - this.prev.z) * alpha + this.smooth.z;

    if (snap && me) {
      this.renderEntities(dt, t, me, px, pz);
      this.updateContext(me, px, pz);
      if (this.input.takeAction()) this.doAction();
      // HUD
      const pen = MAP.pens[me.pen];
      const toHome = Math.atan2(pen.gateX - px, pen.gateZ - 1.5 - pz);
      const camHeading = Math.atan2(-Math.sin(this.cam.yaw), -Math.cos(this.cam.yaw));
      this.hud.update(me, snap, this.pred.stamina, -(toHome - camHeading), this.serverNow);
      this.hud.setObjective(this.objective(me, snap));
      const threatened = snap.g.some((g) => g.tg === this.myId && (g.s === "notice" || g.s === "warn" || g.s === "chase"));
      this.hud.setWarning(threatened);
      // intro: show your pen, then swing toward the pond
      if (this.introT > 0) {
        this.introT -= dt;
        if (this.introT < 1.6) this.cam.yaw = lerpAngle(this.cam.yaw, Math.atan2(px - POND.x, pz - POND.z), Math.min(1, dt * 2.2));
      }
      this.cam.update(dt, px, pz, !!(me.f & F_CROUCH) || this.input.crouch, this.pred.sprinting);
      const nearPond = Math.max(0, 1 - Math.hypot(px - POND.x, pz - POND.z) / 22);
      const nearReeds = Math.max(0, ...REED_BEDS.map((r) => 1 - Math.hypot(px - (r.minX + r.maxX) / 2, pz - (r.minZ + r.maxZ) / 2) / 10));
      this.audio.update(dt, px, pz, this.cam.yaw, nearPond, nearReeds);
      // shadow light follows the player
      this.sun.target.position.set(px, 0, pz);
      this.sun.position.set(px + 52, 24, pz + 16);
    }
    if (this.debugCam) { this.camera.position.copy(this.debugCam.pos); this.camera.lookAt(this.debugCam.target); }
    const people = [...this.avatars.values()].map((a) => ({ x: a.x, z: a.z }));
    const training = MAP.pens.map((_, i) => !!snap?.p.some((p) => p.pen === i && p.f & F_TRAIN));
    this.world.update(dt, t, people, training);
    this.renderer.render(this.scene, this.camera);
  }

  // ------------------------------------------------------------------ entities
  private interp<T extends { id: string; x: number; z: number }>(pick: (s: Snapshot) => T[], id: string, rt: number): { x: number; z: number; yw?: number; a: T | undefined; b: T | undefined } | null {
    const S = this.snaps;
    if (!S.length) return null;
    let i = S.length - 1;
    while (i > 0 && S[i - 1].t > rt) i--;
    const s1 = S[i], s0 = S[Math.max(0, i - 1)];
    const b = pick(s1).find((e) => e.id === id), a = pick(s0).find((e) => e.id === id) ?? b;
    if (!b || !a) return null;
    const span = s1.t - s0.t;
    const k = span > 0 ? THREE.MathUtils.clamp((rt - s0.t) / span, 0, 1) : 1;
    const ya = (a as unknown as { yw?: number }).yw, yb = (b as unknown as { yw?: number }).yw;
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yw: ya !== undefined && yb !== undefined ? lerpAngle(ya, yb, k) : yb, a, b };
  }

  private renderEntities(dt: number, t: number, me: PlayerSnap, px: number, pz: number) {
    const snap = this.latest!;
    const rt = this.serverNow - INTERP_DELAY_MS;
    // players
    const seen = new Set<string>();
    for (const p of snap.p) {
      seen.add(p.id);
      let A = this.avatars.get(p.id);
      if (!A) {
        const av = makeAvatar(p.n, p.c, p.id === this.myId);
        this.scene.add(av.root);
        A = { av, x: p.x, z: p.z, speed: 0, carry: "" };
        this.avatars.set(p.id, A);
      }
      let x: number, z: number, yaw: number;
      if (p.id === this.myId) {
        x = px; z = pz;
        yaw = this.pred.moving ? this.pred.yaw : A.av.root.rotation.y;
        if (p.f & F_TRAIN) yaw = Math.PI;
      } else {
        const ip = this.interp((s) => s.p, p.id, rt);
        x = ip?.x ?? p.x; z = ip?.z ?? p.z; yaw = ip?.yw ?? p.yw;
      }
      const sp = Math.hypot(x - A.x, z - A.z) / Math.max(dt, 1e-3);
      A.speed += (sp - A.speed) * Math.min(1, dt * 10);
      A.x = x; A.z = z;
      A.av.root.position.set(x, onTreadmillY(p, x, z), z);
      A.av.root.rotation.y = lerpAngle(A.av.root.rotation.y, yaw, Math.min(1, dt * 12));
      A.av.root.visible = !!(p.f & F_CONN) || p.id === this.myId;
      const carryKey = `${p.cs ?? ""}${p.cm}`;
      if (carryKey !== A.carry) { A.carry = carryKey; A.av.setCarry(p.cs, p.cm); }
      A.av.update(dt, t, {
        speed: p.id === this.myId ? (this.pred.moving ? A.speed : 0) : A.speed,
        sprint: !!(p.f & F_SPRINT), crouch: p.id === this.myId ? this.input.crouch : !!(p.f & F_CROUCH),
        stunned: !!(p.f & F_STUN), training: !!(p.f & F_TRAIN), immune: !!(p.f & F_IMMUNE),
      });
    }
    for (const [id, A] of this.avatars) if (!seen.has(id)) { this.scene.remove(A.av.root); A.av.dispose(); this.avatars.delete(id); }

    // guardians
    for (const g of snap.g) {
      let B = this.birds.get(g.id);
      if (!B) { const rig = makeBird(g.sp); this.scene.add(rig.root); B = { rig, x: g.x, z: g.z, speed: 0, lastState: g.s }; this.birds.set(g.id, B); }
      const ip = this.interp((s) => s.g, g.id, rt);
      const x = ip?.x ?? g.x, z = ip?.z ?? g.z;
      const sp = Math.hypot(x - B.x, z - B.z) / Math.max(dt, 1e-3);
      B.speed += (sp - B.speed) * Math.min(1, dt * 8);
      B.x = x; B.z = z;
      B.rig.root.position.set(x, 0, z);
      B.rig.root.rotation.y = lerpAngle(B.rig.root.rotation.y, ip?.yw ?? g.yw, Math.min(1, dt * 10));
      const state = (ip?.b as GuardianSnap | undefined)?.s ?? g.s;
      B.rig.update(dt, t, state, B.speed);
    }

    // eggs on the ground / in nests + interaction markers
    const live = new Set<string>();
    let mi = 0;
    for (const e of snap.e) {
      if (e.s === "held") continue;
      live.add(e.id);
      let o = this.eggs.get(e.id);
      if (!o) {
        o = makeEgg(e.sp, e.m);
        o.userData.eggId = e.id;
        this.scene.add(o); this.eggs.set(e.id, o);
        if (e.s === "nest") o.scale.setScalar(0.01);
      }
      o.scale.setScalar(Math.min(1, o.scale.x + dt * 3));
      if (e.s === "ground") {
        o.position.set(e.x, 0.02, e.z);
        o.rotation.set(0, (e.x * 7) % 6.28, Math.PI / 2 - 0.25 + Math.sin(t * 6 + e.x) * (this.serverNow < e.av ? 0.15 : 0.02));
        o.position.y = EGG_HEIGHT[e.sp] * 0.36;
      } else {
        o.position.set(e.x, 0.07, e.z);
        o.rotation.set(0, 0, 0);
      }
      const d = Math.hypot(e.x - px, e.z - pz);
      if (d < 26 && mi < 24) {
        const m = this.marker(mi++);
        const hot = this.ctx?.kind === "claim" && this.ctx.egg.id === e.id;
        m.material.map = hot ? this.markerTexHot : this.markerTex;
        m.position.set(e.x, 1.35 + Math.sin(t * 3 + e.x) * 0.08 + (e.sp === "ostrich" ? 0.2 : 0), e.z);
        m.material.opacity = Math.min(1, (26 - d) / 6) * (this.serverNow < e.av ? 0.4 : 1);
        m.scale.set(hot ? 1.6 : 1.1, hot ? 0.3 : 0.21, 1);
        m.visible = true;
      }
    }
    for (let i = mi; i < this.markers.length; i++) this.markers[i].visible = false;
    for (const [id, o] of this.eggs) if (!live.has(id)) { this.scene.remove(o); this.eggs.delete(id); }

    // marked egg beam
    const mk = snap.mk;
    this.beam.visible = !!mk.egg;
    if (mk.egg) {
      const carrier = snap.p.find((p) => p.ce === mk.egg);
      const bx = carrier ? (this.avatars.get(carrier.id)?.x ?? mk.x) : mk.x, bz = carrier ? (this.avatars.get(carrier.id)?.z ?? mk.z) : mk.z;
      this.beam.position.set(bx, 15, bz);
      (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(t * 3) * 0.08;
    }

    // pens: owner signs, incubating eggs that rock, hatchlings that potter
    for (const pen of snap.pens) {
      const owner = snap.p.find((p) => p.id === pen.o);
      this.world.setPen(pen.i, pen.o, pen.on ? (pen.res ? `${pen.on} (away)` : pen.on) : null, owner?.c ?? "#888", pen.cap);
      const def = MAP.pens[pen.i];
      for (let k = 0; k < 6; k++) {
        const sl = pen.sl[k];
        const cur = this.slotVis[pen.i][k];
        const key = sl ? `${sl.sp}${sl.m}${sl.h}` : "";
        if (cur && (!sl || cur.key !== key)) { this.scene.remove(cur.obj); this.slotVis[pen.i][k] = null; }
        if (!sl) continue;
        let v = this.slotVis[pen.i][k];
        if (!v) {
          const obj = sl.b ? makeChick(sl.sp, sl.m) : makeEgg(sl.sp, sl.m);
          this.scene.add(obj);
          v = { key, obj, hatched: sl.b, seed: pen.i * 7 + k, hatchAt: sl.h };
          this.slotVis[pen.i][k] = v;
        }
        if (sl.b && !v.hatched) { // shell rocks, then a hatchling emerges
          this.spawnShells(v.obj.position, sl.sp, sl.m);
          this.scene.remove(v.obj);
          v.obj = makeChick(sl.sp, sl.m); v.obj.scale.setScalar(0.2); this.scene.add(v.obj);
          v.hatched = true;
        }
        const slot = def.slots[k];
        if (!v.hatched) {
          const left = (v.hatchAt - this.serverNow) / 1000;
          const rock = left < 3 ? (3 - left) / 3 : 0.1;
          v.obj.position.set(slot.x, 0.06, slot.z);
          v.obj.rotation.set(Math.sin(t * (8 + rock * 10)) * 0.25 * rock, 0, Math.cos(t * 7) * 0.15 * rock);
        } else {
          v.obj.scale.setScalar(Math.min(1, v.obj.scale.x + dt * 2));
          const s = v.seed;
          const wx = def.x - 1.2 + Math.sin(t * 0.3 + s) * 2.2, wz = def.z + 0.4 + Math.cos(t * 0.23 + s * 1.7) * 1.4;
          const ox = v.obj.position.x, oz = v.obj.position.z;
          const nx = ox === 0 && oz === 0 ? wx : ox + (wx - ox) * Math.min(1, dt * 1.5), nz = ox === 0 && oz === 0 ? wz : oz + (wz - oz) * Math.min(1, dt * 1.5);
          v.obj.position.set(nx, Math.abs(Math.sin(t * 9 + s)) * 0.03, nz);
          if (Math.hypot(nx - ox, nz - oz) > 1e-3) v.obj.rotation.y = Math.atan2(nx - ox, nz - oz);
        }
      }
    }
    // shell fragments
    for (const sh of this.shells) {
      sh.t += dt; sh.v.y -= 9.8 * dt;
      sh.obj.position.addScaledVector(sh.v, dt);
      if (sh.obj.position.y < 0.03) { sh.obj.position.y = 0.03; sh.v.set(0, 0, 0); }
      sh.obj.rotation.x += dt * 5;
    }
    this.shells = this.shells.filter((s) => { if (s.t > 3) { this.scene.remove(s.obj); return false; } return true; });
  }

  private spawnShells(p: THREE.Vector3, sp: Species, m: boolean) {
    for (let i = 0; i < 2; i++) {
      const o = makeEgg(sp, m);
      o.scale.set(1, 0.5, 1);
      o.position.copy(p).add(new THREE.Vector3(0, 0.1, 0));
      if (i) o.rotation.x = Math.PI;
      this.scene.add(o);
      this.shells.push({ obj: o, v: new THREE.Vector3((Math.random() - 0.5) * 1.5, 2 + Math.random(), (Math.random() - 0.5) * 1.5), t: 0 });
    }
  }

  private marker(i: number) {
    while (this.markers.length <= i) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.markerTex, depthTest: false, transparent: true }));
      s.renderOrder = 8; this.scene.add(s); this.markers.push(s);
    }
    return this.markers[i];
  }

  // ------------------------------------------------------------------ interaction
  private updateContext(me: PlayerSnap, px: number, pz: number) {
    let ctx: Ctx = null;
    const now = this.serverNow;
    const frozen = me.f & (F_STUN | F_TRAIN);
    if (!frozen) {
      if (me.ce) {
        const here = MAP.pens.find((d) => penZoneContains(d, px, pz));
        if (here) ctx = { kind: "deposit", own: here.index === me.pen, owner: this.latest!.pens[here.index].on };
      } else {
        let best: EggSnap | null = null, bd = CLAIM_RANGE;
        let settling = false;
        for (const e of this.latest!.e) {
          if (e.s === "held") continue;
          const d = Math.hypot(e.x - px, e.z - pz);
          if (d > bd || !canReachPoint(px, pz, e.x, e.z)) continue;
          if (now < e.av) { settling = true; continue; }
          best = e; bd = d;
        }
        if (best) ctx = { kind: "claim", egg: best };
        else if (settling) ctx = { kind: "settling" };
        else if (me.pen >= 0 && onTreadmill(MAP.pens[me.pen], px, pz)) ctx = { kind: "train" };
        else if (penZoneContains(MAP.pens[me.pen], px, pz)) ctx = { kind: "pen" };
      }
    }
    this.ctx = ctx;
    const key = this.input.touchMode ? "Tap" : "E";
    let text: string | null = null;
    if (ctx?.kind === "claim") text = `${key} — Take ${ctx.egg.m ? "speckled " : ""}${SPECIES_DEF[ctx.egg.sp].label.toLowerCase()} egg`;
    else if (ctx?.kind === "settling") text = "Egg is settling…";
    else if (ctx?.kind === "deposit") text = ctx.own ? `${key} — Put egg in your incubator` : `That's ${ctx.owner ?? "a free"} pen — yours is ${PEN_SYMBOLS[me.pen]}`;
    else if (ctx?.kind === "train") text = me.tl >= TRAIN_MAX_LEVEL ? "Treadmill: max level" : `${key} — Treadmill session (${TRAIN_COSTS[me.tl] === 0 ? "free" : `${TRAIN_COSTS[me.tl]} coins`})`;
    else if (ctx?.kind === "pen") text = `${key} — Pen: incubators & expand`;
    if (me.f & F_TRAIN) text = `Training… ${Math.max(0, Math.ceil((me.tu - now) / 1000))} s`;
    if (me.f & F_STUN) text = "Stumbling!";
    this.hud.setPrompt(text);
  }

  async doAction() {
    const me = this.me();
    const c = this.ctx;
    if (!me || !c || this.busy) return;
    this.audio.enable();
    if (c.kind === "pen") { this.onOpenPen(); return; }
    if (c.kind === "settling") return;
    if (c.kind === "deposit" && !c.own) { this.audio.deny(); this.hud.toast(`Not your pen. Follow the arrow to your ${PEN_SYMBOLS[me.pen]} gate.`, "bad"); return; }
    this.busy = true;
    try {
      if (c.kind === "claim") {
        const r = await this.net.action({ type: "claim", egg: c.egg.id });
        if (r.ok) { this.audio.pickup(); this.hud.toast(`Got a ${SPECIES_DEF[c.egg.sp].label.toLowerCase()} egg — run home!`, "good"); }
        else this.audio.deny();
      } else if (c.kind === "deposit" && me.ce) {
        const r = await this.net.action({ type: "deposit", egg: me.ce });
        if (r.ok) { this.everDeposited = true; this.audio.deposit(); this.hud.toast(`Egg incubating — hatches in ${Math.round((Number(r.data?.hatchAt) - this.serverNow) / 1000)} s`, "good"); }
        else if (r.reason === "pen_full") { this.audio.deny(); this.onPenFull(); }
        else { this.audio.deny(); this.hud.toast(reasonText(r.reason), "bad"); }
      } else if (c.kind === "train") {
        const r = await this.net.action({ type: "train" });
        if (r.ok) { this.audio.belt(); this.hud.toast(Number(r.data?.cost) ? `Training session: -${r.data?.cost} coins` : "Free starter session!", "good"); }
        else { this.audio.deny(); this.hud.toast(reasonText(r.reason), "bad"); }
      }
    } finally { this.busy = false; }
  }

  async penAction(kind: "upgrade" | "release", slot = 0): Promise<string | null> {
    const r = kind === "upgrade" ? await this.net.action({ type: "upgrade" }) : await this.net.action({ type: "release", slot, confirm: true });
    if (!r.ok) { this.audio.deny(); return reasonText(r.reason); }
    if (kind === "upgrade") { this.audio.coin(); this.hud.toast(`Pen expanded to ${r.data?.capacity} slots`, "good"); }
    else {
      this.hud.toast("Released to the meadow", "");
      const me = this.me();
      if (me?.ce) { // retry the deposit that was blocked by a full pen
        await new Promise((res) => setTimeout(res, 200));
        const d = await this.net.action({ type: "deposit", egg: me.ce });
        if (d.ok) { this.audio.deposit(); this.hud.toast("Egg incubating", "good"); }
      }
    }
    return null;
  }

  private tap(x: number, y: number) {
    this.audio.enable();
    const ndc = new THREE.Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects([...this.eggs.values()], true);
    if (hits.length) {
      let o: THREE.Object3D | null = hits[0].object;
      while (o && !o.userData.eggId) o = o.parent;
      const id = o?.userData.eggId as string | undefined;
      const e = id ? this.latest?.e.find((x) => x.id === id) : undefined;
      if (e && this.ctx?.kind === "claim" && this.ctx.egg.id === e.id) { this.doAction(); return; }
      if (e) { this.hud.toast("Get closer to take it"); return; }
    }
    if (this.ctx) this.doAction();
  }

  private objective(me: PlayerSnap, snap: Snapshot): string {
    const pen = snap.pens[me.pen];
    const birds = pen.sl.filter((s) => s?.b).length;
    const incub = pen.sl.filter((s) => s && !s.b).length;
    if (me.f & F_STUN) return "Caught! Pick the egg back up.";
    if (me.ce) return `Bring the ${SPECIES_DEF[me.cs!].label.toLowerCase()} egg back to your blue gate ${PEN_SYMBOLS[me.pen]}.`;
    if (!birds && !incub && !this.everDeposited) return "Bring a pond egg back to your blue gate.";
    if (incub && !birds) return "Your egg is hatching in the incubator…";
    if (birds && me.tl === 0) return "Step onto your treadmill and press E for a free training session.";
    if (birds && me.tl === 1 && me.coins < 6) return "Your birds earn coins every 10 s. Grab more eggs while you wait.";
    if (me.tl === 1 && me.coins >= 6) return "6 coins: train again on your treadmill (+0.25 m/s).";
    const free = pen.cap - pen.sl.slice(0, pen.cap).filter(Boolean).length;
    if (free === 0) return pen.cap < 6 ? `Pen full. Expand for ${SLOT_UPGRADE_COSTS[pen.cap - 3]} coins at your pen.` : "Pen full — release a bird to make room.";
    if (me.coins < 20) return "Turkey orchard pays 5 coins per 10 s. Hide in the tree rows.";
    return "Ostrich paddock pays 12 coins per 10 s. Dodge behind the feed bins.";
  }
}

function onTreadmillY(p: PlayerSnap, x: number, z: number) {
  if (p.f & F_TRAIN) return 0.17;
  const d = MAP.pens[p.pen];
  return d && onTreadmill(d, x, z) && Math.abs(x - d.treadmill.x) < 0.55 && Math.abs(z - d.treadmill.z) < 1.25 ? 0.17 : 0;
}

export function reasonText(r?: string) {
  switch (r) {
    case "too_far": return "Too far — get inside your pen's gate area.";
    case "not_your_pen": return "That pen belongs to someone else.";
    case "pen_full": return "Your pen is full.";
    case "not_enough_coins": return "Not enough coins yet.";
    case "max_level": return "Max training reached (+1 m/s).";
    case "max_slots": return "Pen is already at 6 slots.";
    case "not_on_treadmill": return "Stand on your treadmill first.";
    case "hands_full": return "Put the egg down before training.";
    case "busy": return "You can't do that right now.";
    case "cooldown": return "Easy — one thing at a time.";
    case "timeout": return "Server did not answer — check your connection.";
    default: return "That didn't work.";
  }
}

void BARN; void radialTex;

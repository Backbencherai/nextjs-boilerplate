// Desktop (WASD, mouse orbit, Shift, C, E) and mobile landscape touch controls.
export class Input {
  fwd = 0; strafe = 0;
  sprint = false; crouch = false;
  lookDX = 0; lookDY = 0;
  touchMode = false;
  private keys = new Set<string>();
  private actionQueued = false;
  private touchSprint = false;
  private stick = { id: -1, cx: 0, cy: 0, x: 0, y: 0 };
  private look = { id: -1, x: 0, y: 0, t0: 0, sx: 0, sy: 0 };
  onTap: (x: number, y: number) => void = () => {};
  onFirstGesture: () => void = () => {};
  enabled = true;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener("keydown", (e) => {
      if (!this.enabled || (e.target as HTMLElement)?.tagName === "INPUT") return;
      this.keys.add(e.code);
      if (e.code === "KeyE" && !e.repeat) this.actionQueued = true;
      if (e.code === "KeyC" && !e.repeat) this.crouch = !this.crouch;
      if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear());
    const gesture = () => this.onFirstGesture();
    window.addEventListener("pointerdown", gesture);
    window.addEventListener("keydown", gesture);

    canvas.addEventListener("click", () => {
      if (!this.touchMode && this.enabled && document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
    });
    window.addEventListener("mousemove", (e) => {
      if (document.pointerLockElement === canvas) { this.lookDX += e.movementX; this.lookDY += e.movementY; }
      else if (e.buttons & 2) { this.lookDX += e.movementX; this.lookDY += e.movementY; }
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.setupTouch();
  }

  private setupTouch() {
    const zone = document.getElementById("stick-zone")!, base = document.getElementById("stick-base")!, knob = document.getElementById("stick-knob")!;
    const lookZone = document.getElementById("look-zone")!;
    const R = 56;
    zone.addEventListener("pointerdown", (e) => {
      this.touchMode = true;
      this.stick.id = e.pointerId; zone.setPointerCapture(e.pointerId);
      const r = base.getBoundingClientRect();
      this.stick.cx = r.left + r.width / 2; this.stick.cy = r.top + r.height / 2;
      this.moveStick(e.clientX, e.clientY, knob, R);
    });
    zone.addEventListener("pointermove", (e) => { if (e.pointerId === this.stick.id) this.moveStick(e.clientX, e.clientY, knob, R); });
    const endStick = (e: PointerEvent) => { if (e.pointerId === this.stick.id) { this.stick.id = -1; this.stick.x = this.stick.y = 0; knob.style.transform = ""; } };
    zone.addEventListener("pointerup", endStick); zone.addEventListener("pointercancel", endStick);

    lookZone.addEventListener("pointerdown", (e) => {
      this.touchMode = true;
      this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), sx: e.clientX, sy: e.clientY };
      lookZone.setPointerCapture(e.pointerId);
    });
    lookZone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.look.id) return;
      this.lookDX += (e.clientX - this.look.x) * 1.6; this.lookDY += (e.clientY - this.look.y) * 1.6;
      this.look.x = e.clientX; this.look.y = e.clientY;
    });
    const endLook = (e: PointerEvent) => {
      if (e.pointerId !== this.look.id) return;
      if (performance.now() - this.look.t0 < 280 && Math.hypot(e.clientX - this.look.sx, e.clientY - this.look.sy) < 12) this.onTap(e.clientX, e.clientY);
      this.look.id = -1;
    };
    lookZone.addEventListener("pointerup", endLook); lookZone.addEventListener("pointercancel", endLook);

    const btn = (id: string, down: () => void, up?: () => void) => {
      const el = document.getElementById(id)!;
      el.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); this.touchMode = true; down(); el.classList.add("pressed"); });
      el.addEventListener("pointerup", () => { up?.(); el.classList.remove("pressed"); });
      el.addEventListener("pointercancel", () => { up?.(); el.classList.remove("pressed"); });
      return el;
    };
    const sprintEl = btn("t-sprint", () => { this.touchSprint = !this.touchSprint; sprintEl.classList.toggle("on", this.touchSprint); if (this.touchSprint) { this.crouch = false; crouchEl.classList.remove("on"); } });
    const crouchEl = btn("t-crouch", () => { this.crouch = !this.crouch; crouchEl.classList.toggle("on", this.crouch); if (this.crouch) { this.touchSprint = false; sprintEl.classList.remove("on"); } });
    btn("t-action", () => { this.actionQueued = true; });
  }

  private moveStick(x: number, y: number, knob: HTMLElement, R: number) {
    let dx = x - this.stick.cx, dy = y - this.stick.cy;
    const l = Math.hypot(dx, dy);
    if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
    this.stick.x = dx / R; this.stick.y = dy / R;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  queueAction() { this.actionQueued = true; }
  takeAction() { const a = this.actionQueued; this.actionQueued = false; return a; }

  poll() {
    const k = this.keys;
    let f = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    let s = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    if (this.stick.id !== -1 || this.stick.x || this.stick.y) { f = -this.stick.y; s = this.stick.x; }
    if (!this.enabled) { f = 0; s = 0; }
    this.fwd = f; this.strafe = s;
    this.sprint = this.enabled && (k.has("ShiftLeft") || k.has("ShiftRight") || this.touchSprint);
  }

  takeLook() { const r = [this.lookDX, this.lookDY]; this.lookDX = 0; this.lookDY = 0; return r; }
}

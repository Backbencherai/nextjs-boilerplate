"use client";

import { useEffect, useRef } from "react";
import { full, mosaic, thumb, us } from "../content";
import { LANGUAGES } from "../data/languages";
import { loadImage } from "../lib/asset";
import { gsap, seeded, touch } from "../lib/gsap";
import { Kicker } from "./ui";

/* The 22,000. Every "I love you" (in all 117 languages) is drawn as one tiny word,
   22,000 of them, on the GPU. As you scroll they fly in line by line and develop,
   like a print in a darkroom, into a photo of the two of us. A glint of light
   crosses the fresh print and it starts to beat like a heart (dhadak, dhadak).
   The camera zooms in until the words can be read, then the print is clipped
   up to dry, and a magnifying glass tells you which language every word is in. */

const N = us.total;
const CW = 512; // one word per atlas cell
const CH = 72;
const FONT = 44;

const VERT = `#version 300 es
in vec2 aQuad;
in vec2 aTarget;
in vec3 aStart;
in vec2 aSize;
in vec4 aUV;
in vec3 aColor;
in vec3 aMisc; // delay, random, size from brightness
uniform vec2 uView;
uniform float uP;
uniform float uTime;
uniform float uDust;
uniform vec3 uCam;   // x, y (mosaic px), zoom
uniform float uOffY;
uniform vec3 uLens;  // x, y (screen px from centre), strength
uniform float uLensR;
uniform float uLensM;
uniform vec2 uRect;  // mosaic width, height
uniform float uBeat;  // 0..1, once it has developed
uniform float uSheen; // where the glint of light is, 0..1 across the print
out vec2 vUV;
out vec4 vCol;
void main() {
  float t = clamp((uP - aMisc.x) / 0.12, 0.0, 1.0);
  float e = 1.0 - pow(1.0 - t, 3.0);
  bool dust = aMisc.y < 0.12;
  float a = dust ? uDust * 0.45 : 0.0;
  a = mix(a, 1.0, smoothstep(0.0, 0.25, t));
  if (a < 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  // drifting in the dark, then flying home along a gentle curve
  vec2 drift = vec2(sin(uTime * 0.31 + aMisc.y * 40.0), cos(uTime * 0.27 + aMisc.y * 27.0)) * 18.0 * aStart.z;
  vec2 from = aStart.xy + drift;
  vec2 d = aTarget - from;
  vec2 pos = mix(from, aTarget, e) + vec2(-d.y, d.x) * sin(e * 3.14159) * 0.18 * (aMisc.y - 0.5);
  float s = mix(aStart.z, aMisc.z, e);
  float rot = (1.0 - e) * (fract(aMisc.y * 37.13) - 0.5) * 0.8;

  // the heartbeat: two rings (dhadak, dhadak) travelling out from the middle
  float home = smoothstep(0.92, 1.0, t);
  vec2 nrm = aTarget / (uRect * 0.5);
  float asp = uRect.x / uRect.y;
  float dist = length(nrm * vec2(asp, 1.0)) / length(vec2(asp, 1.0));
  float ph = fract(uTime / 2.3);
  float r1 = ph * 1.7 - 0.05;
  float r2 = r1 - 0.17;
  float pulse = exp(-pow((dist - r1) / 0.055, 2.0)) + 0.7 * exp(-pow((dist - r2) / 0.05, 2.0));
  pulse *= uBeat * home * (1.0 - 0.45 * dist);
  // a glint of light sliding across the fresh print
  float gu = (nrm.x * 0.62 + nrm.y * 0.38) * 0.5 + 0.5;
  float glint = exp(-pow((gu - uSheen) / 0.06, 2.0)) * home;
  s *= 1.0 + 0.42 * pulse + 0.22 * glint;

  vec2 sp = (pos - uCam.xy) * uCam.z + vec2(0.0, uOffY);
  vec2 size = aSize * s * uCam.z;

  // magnifying glass
  vec2 dm = sp - uLens.xy;
  float r = length(dm);
  float R = uLensR;
  float lm = uLens.z * pow(max(0.0, 1.0 - r / R), 2.0);
  float m = uLensM * lm;
  sp = uLens.xy + dm * (1.0 + m);
  size *= 1.0 + m;

  vec2 q = aQuad * size;
  float cr = cos(rot), sr = sin(rot);
  q = vec2(cr * q.x - sr * q.y, sr * q.x + cr * q.y);
  vec2 clip = (sp + q) / (uView * 0.5);
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUV = mix(aUV.xy, aUV.zw, aQuad + 0.5);

  vec3 dustCol = mix(vec3(1.0, 0.78, 0.82), vec3(1.0, 0.93, 0.82), clamp(aMisc.y * 8.0, 0.0, 1.0));
  vec3 safelight = vec3(1.0, 0.25, 0.22);
  vec3 col = mix(dustCol, safelight, smoothstep(0.25, 0.7, t));
  col = mix(col, aColor, smoothstep(0.7, 1.0, t));
  // each word catches the light a little differently
  col *= 1.0 + uBeat * home * 0.14 * sin(uTime * 1.6 + aMisc.y * 628.0);
  col = mix(col, vec3(1.0, 0.86, 0.86), clamp(pulse * 0.55, 0.0, 1.0));
  col = mix(col, vec3(1.0, 0.98, 0.93), clamp(glint * 0.8, 0.0, 1.0));
  // brighter under the magnifying glass, so they read
  col = mix(col, min(vec3(1.0), col * 1.5 + 0.12), clamp(lm * 3.0, 0.0, 1.0));
  vCol = vec4(col, a);
}`;

const FRAG = `#version 300 es
precision mediump float;
uniform sampler2D uTex;
in vec2 vUV;
in vec4 vCol;
out vec4 o;
void main() {
  float a = texture(uTex, vUV).a * vCol.a;
  o = vec4(vCol.rgb * a, a);
}`;

const PVERT = `#version 300 es
in vec2 aQuad;
uniform vec2 uView;
uniform vec2 uRect;  // mosaic width, height
uniform vec3 uCam;
uniform float uOffY;
uniform vec4 uCrop;  // x, y, w, h of the photo that is used
out vec2 vUV;
out vec2 vLocal;
out vec2 vScreen;
void main() {
  vec2 pos = aQuad * uRect;
  vec2 sp = (pos - uCam.xy) * uCam.z + vec2(0.0, uOffY);
  vec2 clip = sp / (uView * 0.5);
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vLocal = aQuad + 0.5;
  vUV = uCrop.xy + vLocal * uCrop.zw;
  vScreen = sp;
}`;

const PFRAG = `#version 300 es
precision mediump float;
uniform sampler2D uPhoto;
uniform float uP;
uniform float uFill;
uniform vec3 uLens;
uniform float uLensR;
in vec2 vUV;
in vec2 vLocal;
in vec2 vScreen;
out vec4 o;
void main() {
  // develops from the top down, just behind the words
  float at = vLocal.y * 0.74 + 0.1;
  float a = clamp((uP - at) / 0.16, 0.0, 1.0) * uFill;
  // the magnifying glass shows only the words
  a *= mix(1.0, 0.12, uLens.z * smoothstep(uLensR, uLensR * 0.73, length(vScreen - uLens.xy)));
  // soft edges, like a print
  vec2 edge = smoothstep(0.0, 0.025, vLocal) * smoothstep(0.0, 0.025, 1.0 - vLocal);
  a *= edge.x * edge.y;
  vec3 c = texture(uPhoto, vUV).rgb;
  o = vec4(c * a, a);
}`;

type Atlas = { canvas: HTMLCanvasElement; aspect: number[]; uv: number[][] };

function buildAtlas(family: string): Atlas {
  const cols = 4;
  const rows = Math.ceil(LANGUAGES.length / cols);
  const c = document.createElement("canvas");
  c.width = cols * CW;
  c.height = rows * CH;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.textBaseline = "middle";
  const aspect: number[] = [];
  const uv: number[][] = [];
  LANGUAGES.forEach((l, k) => {
    const x = (k % cols) * CW;
    const y = Math.floor(k / cols) * CH;
    let size = FONT;
    g.font = `700 ${size}px ${family}`;
    let w = g.measureText(l.text).width;
    if (w > CW - 16) {
      size = Math.floor((size * (CW - 16)) / w);
      g.font = `700 ${size}px ${family}`;
      w = g.measureText(l.text).width;
    }
    g.fillText(l.text, x + 6, y + CH / 2 + 2);
    const wp = Math.min(CW, Math.ceil(w) + 12);
    aspect.push(wp / CH);
    uv.push([x / c.width, y / c.height, (x + wp) / c.width, (y + CH) / c.height]);
  });
  return { canvas: c, aspect, uv };
}

type Pick = { id: string; focus: number[]; zoom: number[] };
const choose = (aspect: number): Pick => (aspect > 1.05 ? mosaic.wide : mosaic.tall);

/** lays 22,000 words out like lines of handwriting, coloured by the photo */
function layout(atlas: Atlas, img: HTMLImageElement, pick: Pick, MW: number, MH: number, view: { w: number; h: number }) {
  const rnd = seeded(22000);
  // 117 languages, shuffled differently on every round
  const perms = Array.from({ length: 9 }, () => {
    const p = LANGUAGES.map((_, i) => i);
    for (let i = p.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    return p;
  });
  const L = LANGUAGES.length;
  const word = (i: number) => perms[Math.floor(i / L) % perms.length][i % L];
  const GAP = 0.3;
  const PITCH = 0.78;
  const flow = (h: number) => {
    let x = 0;
    let rows = 1;
    for (let i = 0; i < N; i++) {
      const w = h * atlas.aspect[word(i)];
      if (x > 0 && x + w > MW) {
        rows++;
        x = 0;
      }
      x += w + GAP * h;
    }
    return rows * h * PITCH;
  };
  let lo = 0.5;
  let hi = 60;
  for (let k = 0; k < 32; k++) {
    const mid = (lo + hi) / 2;
    if (flow(mid) > MH) hi = mid;
    else lo = mid;
  }
  const h = lo;

  // lines, then justify each one
  const lines: number[][] = [[]];
  let x = 0;
  for (let i = 0; i < N; i++) {
    const w = h * atlas.aspect[word(i)];
    if (x > 0 && x + w > MW) {
      lines.push([]);
      x = 0;
    }
    lines[lines.length - 1].push(i);
    x += w + GAP * h;
  }

  // the photo, cropped to the mosaic around the faces
  const pa = img.naturalWidth / img.naturalHeight;
  const ma = MW / MH;
  let vx = 0,
    vy = 0,
    vw = 1,
    vh = 1;
  if (pa > ma) {
    vw = ma / pa;
    vx = Math.min(1 - vw, Math.max(0, pick.focus[0] - vw / 2));
  } else {
    vh = pa / ma;
    vy = Math.min(1 - vh, Math.max(0, pick.focus[1] - vh / 2));
  }
  const SW = 420;
  const SH = Math.max(1, Math.round(SW / ma));
  const sc = document.createElement("canvas");
  sc.width = SW;
  sc.height = SH;
  const sg = sc.getContext("2d", { willReadFrequently: true })!;
  sg.drawImage(img, vx * img.naturalWidth, vy * img.naturalHeight, vw * img.naturalWidth, vh * img.naturalHeight, 0, 0, SW, SH);
  const px = sg.getImageData(0, 0, SW, SH).data;
  const sample = (mx: number, my: number) => {
    const sx = Math.min(SW - 1, Math.max(0, Math.round(((mx + MW / 2) / MW) * (SW - 1))));
    const sy = Math.min(SH - 1, Math.max(0, Math.round(((my + MH / 2) / MH) * (SH - 1))));
    const o = (sy * SW + sx) * 4;
    return [px[o] / 255, px[o + 1] / 255, px[o + 2] / 255];
  };

  const STRIDE = 17;
  const data = new Float32Array(N * STRIDE);
  const which = new Uint16Array(N);
  const arrive = new Float32Array(N);
  const R = Math.max(view.w, view.h) * 0.75;
  const rows = lines.length;
  const top = -(rows * h * PITCH) / 2 + (h * PITCH) / 2;
  lines.forEach((line, r) => {
    const widths = line.map((i) => h * atlas.aspect[word(i)]);
    const used = widths.reduce((a, b) => a + b, 0);
    const gap = line.length > 1 && r < rows - 1 ? (MW - used) / (line.length - 1) : GAP * h;
    let cx = -MW / 2;
    const cy = top + r * h * PITCH;
    line.forEach((i, j) => {
      const w = widths[j];
      const tx = cx + w / 2;
      cx += w + gap;
      // colour from the photo: three samples across the word
      const c0 = sample(tx - w / 3, cy);
      const c1 = sample(tx, cy);
      const c2 = sample(tx + w / 3, cy);
      let cr = (c0[0] + c1[0] + c2[0]) / 3;
      let cg = (c0[1] + c1[1] + c2[1]) / 3;
      let cb = (c0[2] + c1[2] + c2[2]) / 3;
      const lum = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb;
      // a touch brighter and richer so it glows on the dark
      const lift = 1.3;
      const sat = 1.22;
      cr = Math.min(1, (lum + (cr - lum) * sat) * lift + 0.06);
      cg = Math.min(1, (lum + (cg - lum) * sat) * lift + 0.06);
      cb = Math.min(1, (lum + (cb - lum) * sat) * lift + 0.06);
      const k = word(i);
      const a = rnd() * Math.PI * 2;
      const rad = R * (0.25 + 0.95 * Math.sqrt(rnd()));
      const rand = rnd();
      // the few that float in the dark before it starts are bigger, so they can be read
      const z = rand < 0.12 ? 2.2 + rnd() * 2.6 : 0.7 + Math.pow(rnd(), 2.2) * 3.2;
      const delay = (r / rows) * 0.74 + ((tx + MW / 2) / MW) * 0.04 + rnd() * 0.1;
      const o = i * STRIDE;
      data[o] = tx;
      data[o + 1] = cy;
      data[o + 2] = Math.cos(a) * rad;
      data[o + 3] = Math.sin(a) * rad * 0.7;
      data[o + 4] = z;
      data[o + 5] = w;
      data[o + 6] = h;
      data.set(atlas.uv[k], o + 7);
      data[o + 11] = cr;
      data[o + 12] = cg;
      data[o + 13] = cb;
      data[o + 14] = delay;
      data[o + 15] = rand;
      data[o + 16] = 0.7 + 0.3 * Math.pow(lum, 0.7);
      which[i] = k;
      arrive[i] = delay + 0.06;
    });
  });
  arrive.sort();
  // where the faces are, in mosaic pixels
  const focus = [((pick.zoom[0] - vx) / vw - 0.5) * MW, ((pick.zoom[1] - vy) / vh - 0.5) * MH];
  return { data, which, arrive, focus, h, STRIDE, crop: [vx, vy, vw, vh] };
}

export default function Words() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef<HTMLElement>(null);
  const lensRing = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLDivElement>(null);
  const print = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const cv = canvas.current!;
    const gl = cv.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) {
      el.classList.add("no-gl");
      return;
    }
    let dead = false;
    const S = { p: 0, zoom: 1, f: 0, dust: 0, lens: 0, lx: 0, ly: 0, sheen: -0.3 };

    // ── GL setup ─────────────────────────────────────────────
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      el.classList.add("no-gl");
      return;
    }
    gl.useProgram(prog);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      view: U("uView"),
      p: U("uP"),
      time: U("uTime"),
      dust: U("uDust"),
      cam: U("uCam"),
      offY: U("uOffY"),
      lens: U("uLens"),
      tex: U("uTex"),
      rect: U("uRect"),
      beat: U("uBeat"),
      sheen: U("uSheen"),
      lensR: U("uLensR"),
      lensM: U("uLensM"),
    };

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    const aQuad = gl.getAttribLocation(prog, "aQuad");
    gl.enableVertexAttribArray(aQuad);
    gl.vertexAttribPointer(aQuad, 2, gl.FLOAT, false, 0, 0);
    const inst = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    const attrs: [string, number, number][] = [
      ["aTarget", 2, 0],
      ["aStart", 3, 2],
      ["aSize", 2, 5],
      ["aUV", 4, 7],
      ["aColor", 3, 11],
      ["aMisc", 3, 14],
    ];
    for (const [name, size, off] of attrs) {
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 17 * 4, off * 4);
      gl.vertexAttribDivisor(loc, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // the photo itself, faint, underneath the words
    const pprog = gl.createProgram()!;
    gl.attachShader(pprog, sh(gl.VERTEX_SHADER, PVERT));
    gl.attachShader(pprog, sh(gl.FRAGMENT_SHADER, PFRAG));
    gl.linkProgram(pprog);
    const P = (n: string) => gl.getUniformLocation(pprog, n);
    const pu = { view: P("uView"), rect: P("uRect"), cam: P("uCam"), offY: P("uOffY"), crop: P("uCrop"), photo: P("uPhoto"), p: P("uP"), fill: P("uFill"), lens: P("uLens"), lensR: P("uLensR") };
    const pvao = gl.createVertexArray();
    gl.bindVertexArray(pvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const paQuad = gl.getAttribLocation(pprog, "aQuad");
    gl.enableVertexAttribArray(paQuad);
    gl.vertexAttribPointer(paQuad, 2, gl.FLOAT, false, 0, 0);
    const photoTex = gl.createTexture();
    let rect = [0, 0];
    let crop = [0, 0, 1, 1];

    // ── atlas + layout ───────────────────────────────────────
    let atlas: Atlas | null = null;
    let arrive: Float32Array = new Float32Array(0);
    let words: Float32Array = new Float32Array(0);
    let which: Uint16Array = new Uint16Array(0);
    let focus = [0, 0];
    let ready = false;
    let size = { w: 0, h: 0, dpr: 1 };
    let offY = 0;
    let built = { w: 0, h: 0 };
    const imgs = new Map<string, HTMLImageElement>();

    const measure = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      size = { w, h, dpr };
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
    };

    const build = async () => {
      measure();
      const { w, h } = size;
      if (!w || !h) return;
      const phone = w < 760;
      // shaped close to the photo, like a print pinned up in the darkroom
      const MH = phone ? h * 0.56 : h * 0.66;
      const MW = phone ? w * 0.88 : Math.min(w * 0.86, MH * 1.75);
      offY = phone ? -h * 0.055 : -h * 0.015;
      const pick = choose(MW / MH);
      let img = imgs.get(pick.id);
      if (!img) {
        img = await loadImage(full(pick.id)).catch(() => loadImage(thumb(pick.id)));
        imgs.set(pick.id, img);
      }
      if (dead) return;
      if (!atlas) {
        const probe = el.querySelector(".wd-head .hand") || el;
        const family = getComputedStyle(probe).fontFamily || "cursive";
        try {
          await document.fonts.load(`700 ${FONT}px ${family}`);
        } catch {}
        if (dead) return;
        atlas = buildAtlas(family);
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(u.tex, 0);
      }
      const out = layout(atlas, img, pick, MW, MH, { w, h });
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, photoTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0);
      rect = [MW, MH];
      crop = out.crop;
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferData(gl.ARRAY_BUFFER, out.data, gl.STATIC_DRAW);
      arrive = out.arrive;
      words = out.data;
      which = out.which;
      focus = out.focus;
      built = { w, h };
      // the white border of the print, around where the words land
      const B = phone ? 7 : 10;
      const BB = phone ? 30 : 42;
      const pr = print.current!;
      pr.style.left = `${w / 2 - MW / 2 - B}px`;
      pr.style.top = `${h / 2 + offY - MH / 2 - B}px`;
      pr.style.width = `${MW + B * 2}px`;
      pr.style.height = `${MH + B + BB}px`;
      pr.style.padding = `${B}px ${B}px 0`;
      pr.style.setProperty("--bb", `${BB}px`);
      el.style.setProperty("--line-y", `${h / 2 + offY - MH / 2 - B - 8}px`);
      ready = true;
      el.classList.add("gl-ready");
    };

    // the magnifying glass is smaller on a phone
    const lensR = () => (size.w < 760 ? 105 : 150);

    // ── drawing ──────────────────────────────────────────────
    let shown = -1;
    const t0 = performance.now();
    const draw = () => {
      if (!ready) return;
      const t = (performance.now() - t0) / 1000;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const cx = focus[0] * S.f;
      const cy = focus[1] * S.f;
      const oy = offY * (1 - S.f);
      const lens = S.lens * Math.min(1, Math.max(0, (S.p - 0.92) / 0.08));
      // 1. the faint photo
      gl.useProgram(pprog);
      gl.bindVertexArray(pvao);
      gl.uniform2f(pu.view, size.w, size.h);
      gl.uniform2f(pu.rect, rect[0], rect[1]);
      gl.uniform3f(pu.cam, cx, cy, S.zoom);
      gl.uniform1f(pu.offY, oy);
      gl.uniform4f(pu.crop, crop[0], crop[1], crop[2], crop[3]);
      gl.uniform1i(pu.photo, 1);
      gl.uniform1f(pu.p, S.p);
      // softer when zoomed in, so the words stand out
      gl.uniform1f(pu.fill, 0.42 / (1 + (S.zoom - 1) * 0.16));
      gl.uniform3f(pu.lens, S.lx, S.ly, lens);
      gl.uniform1f(pu.lensR, lensR());
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // 2. the 22,000 words
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform2f(u.view, size.w, size.h);
      gl.uniform1f(u.p, S.p);
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.dust, S.dust);
      gl.uniform3f(u.cam, cx, cy, S.zoom);
      gl.uniform1f(u.offY, oy);
      gl.uniform3f(u.lens, S.lx, S.ly, lens);
      gl.uniform1f(u.lensR, lensR());
      // the words are tinier on a phone, so it magnifies more
      gl.uniform1f(u.lensM, size.w < 760 ? 4.4 : 2.7);
      gl.uniform2f(u.rect, rect[0], rect[1]);
      gl.uniform1f(u.beat, Math.min(1, Math.max(0, (S.p - 0.97) / 0.03)) * (1 - S.f));
      gl.uniform1f(u.sheen, S.sheen);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
      // how many have arrived
      let lo = 0,
        hi = arrive.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (arrive[mid] <= S.p) lo = mid + 1;
        else hi = mid;
      }
      if (lo !== shown && count.current) {
        shown = lo;
        count.current.textContent = lo.toLocaleString("en-US");
        el.classList.toggle("developed", lo >= N);
      }
    };

    let visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) gsap.to(S, { dust: 1, duration: 2, overwrite: "auto" });
    });
    io.observe(el);
    const tick = () => {
      if (visible) draw();
    };
    gsap.ticker.add(tick);

    void build();
    let rt = 0;
    const onResize = () => {
      clearTimeout(rt);
      rt = window.setTimeout(() => {
        const w = cv.clientWidth;
        const h = cv.clientHeight;
        // phones change height as the toolbar slides; only rebuild for real changes
        if (w !== built.w || Math.abs(h - built.h) > 140) void build();
        else measure();
      }, 200);
    };
    window.addEventListener("resize", onResize);

    // ── the magnifying glass ─────────────────────────────────
    const ring = lensRing.current!;
    const place = (cx: number, cy: number) => {
      const r = cv.getBoundingClientRect();
      S.lx = cx - r.left - r.width / 2;
      S.ly = cy - r.top - r.height / 2;
      gsap.set(ring, { x: cx - r.left, y: cy - r.top });
    };
    // which "I love you" is under the middle of the glass, and in which language
    const readBox = readout.current!;
    const readWord = readBox.querySelector("b")!;
    const readLang = readBox.querySelector("span")!;
    let reading = -1;
    let raf = 0;
    const read = () => {
      raf = 0;
      if (!words.length) return;
      const mx = S.lx;
      const my = S.ly - offY;
      let best = -1;
      let bd = Infinity;
      for (let i = 0; i < N; i++) {
        const o = i * 17;
        const dx = Math.max(0, Math.abs(words[o] - mx) - words[o + 5] / 2);
        const dy = Math.abs(words[o + 1] - my);
        const d = dx * dx + dy * dy * 4;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      if (best >= 0 && best !== reading) {
        reading = best;
        const l = LANGUAGES[which[best]];
        readWord.textContent = l.text;
        readLang.textContent = `in ${l.lang} · #${(best + 1).toLocaleString("en-US")}`;
      }
      // under the glass, unless that would run into the bottom of the screen
      const R = lensR() * 1.15;
      const sy = S.ly + size.h / 2;
      const below = sy + R + 64 < size.h - (size.w < 760 ? 120 : 50);
      const x = Math.min(size.w - 110, Math.max(110, S.lx + size.w / 2));
      gsap.set(readBox, { x, xPercent: -50, y: below ? sy + R : sy - R, yPercent: below ? 0 : -100 });
    };
    const queueRead = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };

    const isTouch = touch();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      place(e.clientX, e.clientY);
      if (S.p > 0.95 && S.f < 0.05) {
        gsap.to(S, { lens: 1, duration: 0.5, overwrite: "auto" });
        ring.classList.add("on");
        readBox.classList.add("on");
        queueRead();
      } else {
        gsap.to(S, { lens: 0, duration: 0.3, overwrite: "auto" });
        ring.classList.remove("on");
        readBox.classList.remove("on");
      }
    };
    const onLeave = () => {
      gsap.to(S, { lens: 0, duration: 0.4, overwrite: "auto" });
      ring.classList.remove("on");
      readBox.classList.remove("on");
    };
    let hide = 0;
    const onTap = (e: MouseEvent) => {
      if (!isTouch || S.p < 0.95 || S.f > 0.05) return;
      place(e.clientX, e.clientY);
      gsap.fromTo(S, { lens: 0 }, { lens: 1, duration: 0.45, overwrite: "auto" });
      ring.classList.add("on");
      readBox.classList.add("on");
      queueRead();
      clearTimeout(hide);
      hide = window.setTimeout(onLeave, 2600);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("click", onTap);

    // ── the scroll story ─────────────────────────────────────
    const phone = window.innerWidth < 760;
    const ctx = gsap.context(() => {
      gsap.set(".wd-cap, .wd-meter, .wd-print, .wd-line", { autoAlpha: 0 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => "+=" + window.innerHeight * (phone ? 4.4 : 4.8),
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      tl.to(".wd-head", { autoAlpha: 0, y: -50, duration: 0.05, ease: "power1.in" }, 0.05)
        .to(".wd-meter", { autoAlpha: 1, duration: 0.03 }, 0.06)
        .to(S, { p: 1, duration: 0.46 }, 0.06)
        .to(".wd-meter", { autoAlpha: 0, duration: 0.03 }, 0.55)
        .fromTo(S, { sheen: -0.3 }, { sheen: 1.3, duration: 0.07 }, 0.53)
        .fromTo(".wd-cap-1", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.03 }, 0.56)
        .to(".wd-cap-1", { autoAlpha: 0, duration: 0.03 }, 0.63)
        .to(S, { zoom: phone ? 4.4 : 5, f: 1, duration: 0.17, ease: "power2.inOut" }, 0.63)
        .fromTo(".wd-cap-2", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.03 }, 0.72)
        .to(".wd-cap-2", { autoAlpha: 0, duration: 0.03 }, 0.83)
        .to(S, { zoom: 1, f: 0, duration: 0.11, ease: "power2.inOut" }, 0.84)
        // dry: clipped onto the line
        .to(".wd-line", { autoAlpha: 1, duration: 0.02 }, 0.935)
        .to(".wd-print", { autoAlpha: 1, duration: 0.02 }, 0.945)
        .fromTo(".wd-peg", { y: -40, rotation: (i) => (i ? 14 : -14) }, { y: 0, rotation: 0, duration: 0.02, ease: "back.out(2)" }, 0.95)
        .fromTo(".wd-cap-3", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.03 }, 0.95)
        .to({}, { duration: 0.04 }, 0.96);
      gsap.from(".wd-head > *", { y: 40, opacity: 0, stagger: 0.12, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 70%" } });
    }, el);

    return () => {
      dead = true;
      io.disconnect();
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("click", onTap);
      cancelAnimationFrame(raf);
      ctx.revert();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <section className="words" id="words" ref={root}>
      <div className="wd-line" aria-hidden />
      <div className="wd-print" ref={print} aria-hidden>
        <span className="wd-peg" />
        <span className="wd-peg" />
        <span className="wd-print-in" />
        <span className="wd-print-cap hand">
          us, in {us.total.toLocaleString("en-US")} i love yous ♡
        </span>
      </div>
      <canvas className="wd-canvas" ref={canvas} aria-hidden />
      <div className="wd-head">
        <Kicker>chapter one</Kicker>
        <h2 className="display">
          I wrote “I love you”
          <br />
          <em>{us.total.toLocaleString("en-US")}</em> times.
        </h2>
        <p className="hand wd-sub">in {us.languages} languages. keep scrolling and watch where they go ↓</p>
      </div>
      <div className="wd-meter" aria-hidden>
        <span className="wd-dev">
          <i /> <span className="dev-a">developing</span>
          <span className="dev-b">developed ✓</span>
        </span>
        <p className="wd-count">
          <b ref={count}>0</b>
          <span>
            of {us.total.toLocaleString("en-US")} i love yous
            <br />
            in {us.languages} languages
          </span>
        </p>
      </div>
      <p className="wd-cap wd-cap-1 hand">a photo of us, written in {us.total.toLocaleString("en-US")} i love yous</p>
      <p className="wd-cap wd-cap-2 hand">look closer: every little speck is an “I love you”</p>
      <p className="wd-cap wd-cap-3 hand">
        <span className="only-mouse">move your cursor over us to read them ♡</span>
        <span className="only-touch">tap anywhere on us to read them ♡</span>
      </p>
      <div className="wd-lens" ref={lensRing} aria-hidden />
      <div className="wd-read" ref={readout} aria-hidden>
        <b />
        <span />
      </div>
      <div className="wd-fallback" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb(mosaic.wide.id)} alt="" loading="lazy" />
      </div>
    </section>
  );
}

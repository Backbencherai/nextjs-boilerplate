import * as THREE from "three";
import { footballFaces, rng } from "./textures";

const ballVert = "varying vec3 o;varying vec3 n;varying vec3 v;void main(){o=normalize(position);n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}";
// A football is a truncated icosahedron. Each pixel belongs to the face plane it lies closest to,
// and the stitching runs where two faces tie.
const ballFrag = `uniform vec3 f[32];uniform float lit;varying vec3 o;varying vec3 n;varying vec3 v;
float h(vec3 p){return fract(sin(dot(floor(p*260.),vec3(12.9,78.2,37.7)))*43758.5);}
void main(){float a=-1.,b=-1.;int w=0;for(int i=0;i<32;i++){float d=dot(o,f[i]);if(d>a){b=a;a=d;w=i;}else if(d>b)b=d;}
float seam=smoothstep(.0008,.007,a-b);float puff=smoothstep(0.,.045,a-b);
vec3 c=w<12?vec3(.035,.05,.09):vec3(.93,.94,.92);c*=.93+.07*h(o);c*=mix(.62,1.,puff);c=mix(vec3(.02),c,seam);
vec3 N=normalize(n),L=normalize(vec3(-.45,.8,.65)),M=normalize(vec3(.75,.55,.35)),R=normalize(vec3(.9,.1,-.35));
float d=max(dot(N,L),0.)+.35*max(dot(N,M),0.),s=pow(max(dot(N,normalize(L+v)),0.),46.)+.6*pow(max(dot(N,normalize(M+v)),0.),60.),r=pow(1.-max(dot(N,v),0.),3.);
vec3 k=c*(.12+d*.98)+vec3(1.)*s*.35+vec3(.35,.6,1.)*r*(.35+max(dot(N,R),0.)*1.6);
gl_FragColor=vec4(pow(k*lit,vec3(.4545)),1.);}`;

const shardVert = `attribute vec2 mid;attribute vec4 dice;attribute float edge;uniform float t;uniform vec2 half2;varying vec2 u;varying float e;varying float glint;varying float gone;
mat3 turn(vec3 a,float g){float c=cos(g),s=sin(g),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}
void main(){vec2 at=position.xy*half2,c=mid*half2;float far=length(c)/length(half2),q=max(0.,t-.1-far*.2);
u=position.xy*.5+.5;e=edge;vec3 ax=normalize(vec3(dice.xy-.5,(dice.z-.5)*.4));mat3 m=turn(ax,q*(1.5+dice.w*6.5));
vec3 p=m*vec3(at-c,0.);vec2 out2=normalize(c+vec2(dice.x-.5,dice.y-.5)*.02);
p+=vec3(c+out2*q*(.35+dice.z*.9)*(1.25-far*.5),-1.+q*(.25+dice.w*.75));p.y-=q*q*1.35;
vec3 nn=m*vec3(0.,0.,1.);glint=pow(max(0.,dot(normalize(nn+vec3(.35,.5,0.)),vec3(0.,0.,1.))),24.)*step(.001,q);gone=smoothstep(.75,1.15,q);
gl_Position=projectionMatrix*vec4(p,1.);}`;
const shardFrag = `uniform sampler2D map;uniform float t;varying vec2 u;varying float e;varying float glint;varying float gone;
void main(){vec3 c=texture2D(map,u).rgb;float w=fwidth(e),line=1.-smoothstep(w*.6,w*1.9,e);c=mix(c,vec3(.8,.92,1.),line*.8);c+=glint*vec3(.5,.62,.75);
c+=vec3(1.)*max(0.,.55-t*5.);gl_FragColor=vec4(c,1.-gone);}`;

/** Cracks run out from the point of impact, crossed by rough rings, the way real glass breaks. */
function shatter() {
  const r = rng(8), spokes = 17, rings = [0, 0.07, 0.17, 0.31, 0.52, 0.85, 1.5], pts: [number, number][][] = [];
  const turn = Array.from({ length: spokes }, (_, i) => ((i + (r() - 0.5) * 0.75) / spokes) * Math.PI * 2);
  rings.forEach((R, k) => pts.push(turn.map((a) => { const b = a + (k ? (r() - 0.5) * 0.16 : 0), d = R * (k ? 0.82 + r() * 0.36 : 0); return [Math.cos(b) * d * 1.15, Math.sin(b) * d * 1.15]; })));
  const pos: number[] = [], mid: number[] = [], dice: number[] = [], edge: number[] = [];
  const cell = (q: [number, number][]) => {
    const m = [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length], d = [r(), r(), r(), r()];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; for (const [p, e] of [[m, 1], [a, 0], [b, 0]] as const) { pos.push(p[0], p[1], 0); mid.push(m[0], m[1]); dice.push(...d); edge.push(e); } });
  };
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < spokes; i++) {
    const j = (i + 1) % spokes, a = pts[k][i], b = pts[k + 1][i], c = pts[k + 1][j], d = pts[k][j];
    if (!k) cell([a, b, c]);
    else if (r() > 0.45) cell([a, b, c, d]);
    else if (r() > 0.5) { cell([a, b, c]); cell([a, c, d]); }
    else { cell([a, b, d]); cell([b, c, d]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("mid", new THREE.Float32BufferAttribute(mid, 2));
  g.setAttribute("dice", new THREE.Float32BufferAttribute(dice, 4));
  g.setAttribute("edge", new THREE.Float32BufferAttribute(edge, 1));
  return g;
}

/** What the screen looked like at the moment of impact, for the broken pieces to carry away. */
function snapshot(el: HTMLElement, ball: HTMLCanvasElement) {
  const w = innerWidth, h = innerHeight, k = Math.min(1, 1600 / Math.max(w, h)) * Math.min(devicePixelRatio, 1.5), c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = w * k; c.height = h * k;
  g.scale(k, k);
  const glow = (x: number, y: number, r: number, ...s: [number, string][]) => { const q = g.createRadialGradient(x, y, 0, x, y, r); for (const [a, b] of s) q.addColorStop(a, b); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  g.fillStyle = "#0a1b33"; g.fillRect(0, 0, w, h);
  glow(w / 2, h * 0.45, Math.hypot(w, h) * 0.36, [0, "#1b4276"], [1, "rgba(10,27,51,0)"]);
  el.querySelectorAll<HTMLElement>(".mast").forEach((m) => { const b = m.getBoundingClientRect(); glow(b.left + b.width / 2, b.top + b.height / 2, Math.max(w, h) * 0.3, [0, "rgba(255,255,255,.95)"], [0.08, "rgba(214,232,255,.5)"], [0.4, "rgba(150,190,255,.12)"], [1, "rgba(150,190,255,0)"]); });
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  if ("fontStretch" in g) g.fontStretch = "expanded";
  el.querySelectorAll<HTMLElement>("p span").forEach((s) => {
    const b = s.getBoundingClientRect(), st = getComputedStyle(s), size = parseFloat(st.fontSize) * (b.height / s.offsetHeight || 1);
    g.font = `800 ${size}px ${st.fontFamily}`;
    const f = b.width / (g.measureText(s.textContent!).width || 1);
    g.save(); g.translate(b.left + b.width / 2, b.top + b.height / 2 + size * 0.35); g.scale(f, 1); g.fillText(s.textContent!, 0, 0); g.restore();
  });
  g.drawImage(ball, 0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

/**
 * Flies the ball into the glass over `el`, drawing into `host`. `on.hit` runs as the glass breaks and `on.end` once the pieces have fallen.
 * The ball holds back until `ready` says the page behind is worth revealing. Returns a way to stop.
 */
export function kickoff(el: HTMLElement, host: HTMLElement, ready: () => boolean, on: { hit: () => void; end: () => void }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.01, 200);
  const skin = new THREE.ShaderMaterial({ uniforms: { f: { value: footballFaces() }, lit: { value: 1 } }, vertexShader: ballVert, fragmentShader: ballFrag });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), skin);
  scene.add(ball);
  const half = new THREE.Vector2(), tan = Math.tan(THREE.MathUtils.degToRad(25));
  const fit = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); half.set(tan * camera.aspect, tan); };
  fit();
  // Streaks that rush past with the ball.
  const N = 190, pos = new Float32Array(N * 6), r = rng(3);
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, d = 2.2 + r() * 9, z = -r() * 90, l = 1.5 + r() * 6;
    pos.set([Math.cos(a) * d, Math.sin(a) * d, z, Math.cos(a) * d, Math.sin(a) * d, z - l], i * 6);
  }
  const streak = new THREE.LineBasicMaterial({ color: "#9cc4ff", transparent: true, opacity: 0 });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), streak);
  scene.add(lines);
  const pane = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, half2: { value: half }, map: { value: null as THREE.Texture | null } }, vertexShader: shardVert, fragmentShader: shardFrag, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(shatter(), pane);
  glass.frustumCulled = false;
  glass.visible = false;
  glass.renderOrder = -1;
  scene.add(glass);

  const FLY = 1.65, END = 1.5;
  let t = 0, last = 0, raf = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    // A device that stalls loses frames, not the show: no single step is longer than a twentieth of a second.
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!t && !ready()) return;
    t += dt || 0.001;
    const k = Math.min(1, t / FLY), hit = t - FLY;
    ball.visible = k > 0;
    streak.opacity = hit < 0 ? 0.55 * Math.min(1, k * 4) : 0;
    lines.position.z = (t * 46) % 60;
    const near = 1.02 / Math.min(0.62, 0.62 * camera.aspect * 1.2) / tan;
    if (hit < 0) {
      // Slow and far away, then all at once: the way a struck ball actually grows.
      const z = -56 * (1 - k ** 2.9) - near;
      ball.position.set(Math.sin(k * Math.PI) * 3.4 * (1 - k), Math.sin(k * Math.PI) * 2.6 * (1 - k), z);
      ball.rotation.set(t * 5.6, t * 2.2, 0.4);
    } else {
      if (!el.dataset.hit) {
        // Seen through the glass until the glass goes: the ball is part of the picture that breaks.
        ball.position.set(0, 0, -near);
        renderer.render(scene, camera);
        pane.uniforms.map.value = snapshot(el, renderer.domElement);
        glass.visible = true;
        el.dataset.hit = "true";
        on.hit();
      }
      const q = Math.max(0, hit - 0.06);
      pane.uniforms.t.value = hit;
      ball.position.set(q * 0.9, q * 1.3 - q * q * 7.5, -near - q * 3.4);
      ball.rotation.set(FLY * 5.6 - q * 7, FLY * 2.2 + q * 2, 0.4);
    }
    renderer.render(scene, camera);
    if (hit >= END) { cancelAnimationFrame(raf); on.end(); }
  };
  raf = requestAnimationFrame(loop);
  addEventListener("resize", fit);
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("resize", fit);
    for (const o of [ball, lines, glass]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
    pane.uniforms.map.value?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}

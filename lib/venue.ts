import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lastOf, plays } from "./plays";
import { site } from "./site";
import type { Kit, Sport } from "./sports";
import { fibreTexture, paverTexture, rng } from "./textures";

/** The place around the court: a stadium bowl, an indoor arena or an open-air club. All in metres. */
export type Setting = "bowl" | "arena" | "club";
export const settingOf: Record<Kit, Setting> = {
  football: "bowl", cricket: "bowl", hockey: "bowl", track: "bowl",
  basketball: "arena", badminton: "arena", volleyball: "arena", futsal: "arena", handball: "arena", kabaddi: "arena", squash: "arena",
  tennis: "club", pickleball: "club", padel: "club", box: "club", skating: "club",
};
export type Mood = {
  clock: number;
  /** 0 is day, 1 is night. */
  dark: number;
  /** How far the lamps have warmed up, 0 to 1. */
  lamps: number;
  /** How excited the crowd is, 0 to 1. */
  cheer: number;
  /** Seconds since the point was won, or -1. */
  since: number;
  /** Height of the camera, so that ceilings can get out of its way. */
  eye: number;
};
export type Venue = { root: THREE.Group; heads: THREE.Vector3[]; tick: (m: Mood) => void; ground: THREE.MeshStandardMaterial };

type Pt = { x: number; z: number; nx: number; nz: number };
/** A closed loop with rounded corners. Pushed outwards it stays parallel to itself. */
function loop(a: number, b: number, r: number, seg: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cz, from] of [[a - r, b - r, 0], [-(a - r), b - r, 1], [-(a - r), -(b - r), 2], [a - r, -(b - r), 3]] as const)
    for (let i = 0; i <= seg; i++) {
      const t = ((from + i / seg) * Math.PI) / 2, nx = Math.cos(t), nz = Math.sin(t);
      out.push({ x: cx + nx * r, z: cz + nz * r, nx, nz });
    }
  out.push({ ...out[0] });
  return out;
}

/** Collects flat strips that follow a path. Each strip runs between two (outward, up) points. */
class Ribbons {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; extra: number[] = []; away: number[] = []; idx: number[] = [];
  strip(path: Pt[], d0: number, y0: number, d1: number, y1: number, row = 0, unit = 1) {
    // Seen from the pitch: normals point back towards it, or up for a tread.
    const du = d1 - d0, dv = y1 - y0, l = Math.hypot(du, dv), out = -dv / l, up = du / l, at = this.pos.length / 3;
    let run = 0;
    path.forEach((p, i) => {
      if (i) { const q = path[i - 1]; run += Math.hypot(p.x + p.nx * d0 - q.x - q.nx * d0, p.z + p.nz * d0 - q.z - q.nz * d0); }
      for (const [d, y, v] of [[d0, y0, 0], [d1, y1, 1]]) {
        this.pos.push(p.x + p.nx * d, y, p.z + p.nz * d);
        this.nor.push(p.nx * out, up, p.nz * out);
        this.uv.push(run / unit, v);
        this.extra.push(row);
        this.away.push(p.nx, p.nz);
      }
      if (i) { const k = at + i * 2; this.idx.push(k - 2, k, k - 1, k, k + 1, k - 1); }
    });
    return run;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("row", new THREE.Float32BufferAttribute(this.extra, 1));
    g.setAttribute("away", new THREE.Float32BufferAttribute(this.away, 2));
    g.setIndex(this.idx);
    return g;
  }
}

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};
const tex = (c: HTMLCanvasElement, repeat = true) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
const family = () => getComputedStyle(document.body).fontFamily || "sans-serif";

/** What the boards say while play runs, and when the point is won. */
function boardText(words: string[], back: string, ink: string, accent: string) {
  const [c, g] = canvas(2048, 64);
  g.fillStyle = back; g.fillRect(0, 0, 2048, 64);
  g.textBaseline = "middle";
  let size = 44;
  const measure = () => { g.font = `800 ${size}px ${family()}`; return words.reduce((a, w) => a + g.measureText(w).width, 0); };
  while (measure() > 2048 - words.length * 60) size -= 2;
  const gap = (2048 - measure()) / words.length;
  let x = gap / 2;
  words.forEach((w, i) => {
    g.fillStyle = i % 2 ? accent : ink;
    g.fillText(w, x, 34);
    x += g.measureText(w).width + gap;
    g.fillStyle = accent;
    g.fillRect(x - gap / 2 - 5, 27, 10, 10);
  });
  return tex(c);
}

const fogVertex = "\n#include <fog_pars_vertex>\n", fogFragment = "\n#include <fog_pars_fragment>\n";
const lit = (o: Record<string, THREE.IUniform>) => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...o });

const crowdMaterial = (atlas: THREE.Texture, seat: string, home: [string, string], u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
  fog: true,
  uniforms: lit({ map: { value: atlas }, seat: { value: new THREE.Color(seat) }, homeA: { value: new THREE.Color(home[0]) }, homeB: { value: new THREE.Color(home[1]) }, ...u }),
  vertexShader: `attribute float row;varying vec2 vU;varying float vRow;varying vec3 vN;${fogVertex}
void main(){vU=uv;vRow=row;vN=normal;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform sampler2D map;uniform vec3 seat;uniform vec3 homeA;uniform vec3 homeB;uniform float uTime;uniform float uCheer;uniform float uDark;uniform float uLamps;uniform float uFull;uniform float uTotal;
varying vec2 vU;varying float vRow;varying vec3 vN;${fogFragment}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 vec2 cell=vec2(floor(vU.x),floor(vRow+.5)),gx=dFdx(vU)*vec2(.125,.25),gy=dFdy(vU)*vec2(.125,.25);float u=fract(vU.x),v=vU.y;
 float a=h(cell),b=h(cell+17.3),c=h(cell+41.7),d=h(cell+71.1);
 if(mod(cell.x,26.)<2.)discard;
 vec3 col;
 // A wave rolls round the ground when nothing much is happening.
 float turn=fract(cell.x/uTotal-uTime*.055),wave=smoothstep(.05,.0,abs(turn-.5))*step(.5,fract(uTime*.018));
 float up=step(c*.92+.04,max(uCheer,wave*.95));
 if(a<uFull){
  float beat=uTime*(5.+3.*b)+a*40.,pose=up>.5?2.+step(0.,sin(beat)):(c>.55&&sin(uTime*(.5+a)+b*30.)>.2?1.*step(0.,sin(beat*1.7)):0.);
  float bob=up*abs(sin(beat))*.05+sin(uTime*(1.+a)+b*9.)*.004;
  float who=floor(b*8.);if(c>.5)u=1.-u;
  vec2 t=vec2((who+clamp(u,.03,.97))/8.,(3.-pose+clamp(v-bob,.004,.985))/4.);
  vec4 k=textureGrad(map,t,gx,gy);if(k.a<.42)discard;
  vec3 shirt=d<.36?homeA:d<.52?homeB:d<.6?vec3(.5,.52,.55):d<.72?vec3(.05,.12,.4):d<.79?vec3(.5,.04,.05):d<.86?vec3(.03,.03,.04):d<.93?vec3(.06,.35,.2):vec3(.75,.45,.05);
  vec3 skin=mix(vec3(.12,.055,.03),vec3(.42,.22,.13),a*a),legs=mix(vec3(.02,.03,.07),vec3(.2,.17,.13),step(.7,c));
  col=(shirt*k.r+skin*k.g*1.3+legs*k.b)*1.55*(.8+.35*c)+vec3(.006);
 }else{
  // An empty seat: a rounded back over a folded base.
  vec2 q=vec2(abs(u-.5),v);if(q.x>.4||q.y>.26||length(max(q-vec2(.3,.2),0.)*vec2(1.,2.))>.1)discard;
  col=seat*(.45+1.5*q.y)*(.85+.3*b);
 }
 float day=.62+.38*max(0.,dot(vN,normalize(vec3(-.5,.4,.45))));
 float shade=smoothstep(-.1,.45,v);
 col*=mix(vec3(1.05,1.03,.98)*day,vec3(.62,.72,.95)*(.12+.62*uLamps),uDark)*(.55+.45*shade);
 float flash=step(.9991,h(cell+floor(uTime*7.)*3.7))*uDark*uFull*smoothstep(.3,.1,length(vec2(u-.5,(v-.45)*3.)));
 gl_FragColor=vec4(col+flash*6.,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`,
});

const boardMaterial = (idle: THREE.Texture, hot: THREE.Texture, u: Record<string, THREE.IUniform>, speed: number) => new THREE.ShaderMaterial({
  fog: true,
  uniforms: lit({ idle: { value: idle }, hot: { value: hot }, speed: { value: speed }, ...u }),
  vertexShader: `varying vec2 vU;${fogVertex}void main(){vU=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform sampler2D idle;uniform sampler2D hot;uniform float uTime;uniform float uHot;uniform float uDark;uniform float speed;varying vec2 vU;${fogFragment}
void main(){vec3 a=texture2D(idle,vec2(vU.x+uTime*speed,vU.y)).rgb,b=texture2D(hot,vec2(vU.x*1.6-uTime*speed*5.,vU.y)).rgb;
 float ink=1.-smoothstep(.1,.75,b.g);b=mix(b,mix(vec3(.004,.022,.09),vec3(.58,.87,.045),ink),step(.5,fract(uTime*1.7)));
 vec3 c=mix(a,b,step(fract(vU.x*3.+.02),uHot*1.05));
 gl_FragColor=vec4(c*mix(1.,1.35,uDark),1.);
 #include <colorspace_fragment>
 #include <fog_fragment>
}`,
});

/** Towers with lit windows, standing in the haze. */
function skyline(u: Record<string, THREE.IUniform>, inner: number, seed: number, tall: number) {
  const r = rng(seed), n = 170, g = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  g.setIndex(box.index); g.setAttribute("position", box.attributes.position); g.setAttribute("normal", box.attributes.normal);
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + r() * 0.06, deep = r(), far = inner * (1 + deep * 1.9), w = 8 + r() * 15;
    a.set([Math.cos(t) * far * 1.15, Math.sin(t) * far, t, r()], i * 4);
    b.set([w, (7 + r() * r() * 34 + (r() > 0.86 ? 30 + 44 * r() : 0)) * tall * (0.45 + deep * 0.9), 9 + r() * 12, r()], i * 4);
  }
  g.setAttribute("at", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("size", new THREE.InstancedBufferAttribute(b, 4));
  g.instanceCount = n;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    fog: true, uniforms: lit({ ...u }),
    vertexShader: `attribute vec4 at;attribute vec4 size;varying vec3 vP;varying vec3 vN;varying vec3 vSize;varying vec2 vR;${fogVertex}
void main(){float c=cos(at.z),s=sin(at.z);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vP=position*size.xyz;vSize=size.xyz;vN=normal;vR=vec2(at.w,size.w);
vec4 mvPosition=modelViewMatrix*vec4(m*vP+vec3(at.x,-1.,at.y),1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float uDark;uniform float uTime;varying vec3 vP;varying vec3 vN;varying vec3 vSize;varying vec2 vR;${fogFragment}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float side=step(.5,abs(vN.x));float x=mix(vP.x,vP.z,side)+50.;vec2 w=vec2(x/2.6,vP.y/3.1),c=floor(w),f=fract(w);
 float win=step(.16,f.x)*step(f.x,.84)*step(.24,f.y)*step(f.y,.8)*step(abs(vN.y),.5)*step(vP.y,vSize.y-1.6);
 vec3 wall=mix(vec3(.62,.6,.57),vec3(.42,.5,.58),vR.x)*(.72+.34*step(.5,vN.z)+.12*side);
 float on=step(.62-.2*vR.y,h(c+vR*91.+side*7.))*step(0.,sin(h(c+3.)*60.+uTime*.05)+.93);
 vec3 lamp=mix(vec3(1.,.72,.38),vec3(.75,.88,1.),step(.72,h(c+9.)))*(.35+.65*h(c+5.));
 vec3 day=mix(wall,wall*.42+vec3(.05,.08,.11),win),night=wall*vec3(.03,.045,.08)+win*(on*lamp*.85+vec3(.006,.01,.02));
 float tip=step(.93,vR.y)*step(vSize.y-.8,vP.y)*step(0.,sin(uTime*2.4+vR.x*9.));
 gl_FragColor=vec4(mix(day,night+tip*vec3(1.,.05,.03),uDark),1.);
 #include <colorspace_fragment>
 #include <fog_fragment>
}`,
  }));
  mesh.frustumCulled = false;
  mesh.name = "city";
  return mesh;
}

/** Trees always turn their flat side to the camera. */
function grove(map: THREE.Texture, u: Record<string, THREE.IUniform>, spots: [number, number, number, number][]) {
  const kinds = [[0, 0.5, 1.02], [0.5, 0.37, 0.76], [0.87, 0.13, 0.27]], g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  g.setIndex(quad.index); g.setAttribute("position", quad.attributes.position); g.setAttribute("uv", quad.attributes.uv);
  g.setAttribute("at", new THREE.InstancedBufferAttribute(Float32Array.from(spots.flatMap(([x, z, h, k]) => [x, z, h, kinds[k][2]])), 4));
  g.setAttribute("cut", new THREE.InstancedBufferAttribute(Float32Array.from(spots.flatMap(([x, , , k]) => (Math.abs(x * 7.3) % 1 > 0.5 ? [kinds[k][0], kinds[k][1]] : [kinds[k][0] + kinds[k][1], -kinds[k][1]]))), 2));
  g.instanceCount = spots.length;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide, uniforms: lit({ map: { value: map }, ...u }),
    vertexShader: `attribute vec4 at;attribute vec2 cut;uniform float uTime;varying vec2 vU;varying float vY;${fogVertex}
void main(){vU=vec2(cut.x+uv.x*cut.y,uv.y);vY=uv.y;vec3 base=vec3(at.x,0.,at.y);vec2 to=normalize(cameraPosition.xz-base.xz);
vec3 p=base+vec3(to.y,0.,-to.x)*position.x*at.z*at.w+vec3(0.,position.y*at.z,0.);p.x+=sin(uTime*.9+at.x)*.02*at.z*uv.y*uv.y;
vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map;uniform float uDark;uniform float uLamps;varying vec2 vU;varying float vY;${fogFragment}
void main(){vec4 c=texture2D(map,vU);if(c.a<.45)discard;gl_FragColor=vec4(c.rgb*mix(vec3(1.),vec3(.2,.27,.36)*(.2+.8*uLamps),uDark),1.);
 #include <colorspace_fragment>
 #include <fog_fragment>
}`,
  }));
  mesh.frustumCulled = false;
  mesh.name = "trees";
  return mesh;
}

function sky(u: Record<string, THREE.IUniform>, indoor: boolean) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...u, hall: { value: indoor ? 1 : 0 } },
    vertexShader: "varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
    fragmentShader: `uniform float uDark;uniform float uTime;uniform float hall;varying vec3 d;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(0.,v.y);
 vec3 day=mix(vec3(.80,.87,.91),vec3(.16,.40,.72),pow(y,.55)),night=mix(vec3(.050,.085,.165),vec3(.004,.010,.032),pow(y,.45));
 vec2 q=v.xz/(y+.18)*1.5+uTime*.004;float c=n(q)*.5+n(q*2.1)*.27+n(q*4.3)*.15+n(q*9.)*.08;c=smoothstep(.5,.82,c)*smoothstep(.02,.3,y);
 day=mix(day,vec3(.97,.97,.96),c*.85);night+=c*vec3(.012,.016,.028);
 night+=vec3(.16,.10,.05)*exp(-y*13.)*.55;
 vec3 a=v*220.;night+=step(.9985,h(floor(a.xy)+floor(a.z)*7.))*smoothstep(.12,.5,y)*(1.-c)*.6;
 vec3 o=mix(day,night,uDark);o=mix(o,mix(vec3(.42,.46,.50),vec3(.012,.017,.03),uDark),hall);
 gl_FragColor=vec4(o,1.);
 #include <colorspace_fragment>
}`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

/** The big screen: the sport and its true size, then whatever the scorer has to say. */
function screen(sport: Sport) {
  const [c, g] = canvas(768, 384), t = tex(c, false);
  const paint = (word: string | null, n = 0) => {
    g.fillStyle = word ? (n % 2 ? "#c8f03c" : "#0a1b33") : "#0b2347"; g.fillRect(0, 0, 768, 384);
    g.textAlign = "center"; g.textBaseline = "middle";
    const put = (s: string, y: number, size: number, col: string, max = 690) => { g.fillStyle = col; g.font = `800 ${size}px ${family()}`; const w = g.measureText(s).width; if (w > max) g.font = `800 ${(size * max) / w}px ${family()}`; g.fillText(s, 384, y); };
    if (word) put(word, 196, 210, n % 2 ? "#0a1b33" : "#c8f03c");
    else {
      put(site.name, 58, 46, "#c8f03c");
      put(sport.name, 172, 124, "#ffffff");
      put(`${sport.size[0]} × ${sport.size[1]} m`, 300, 88, "#9cc4ff");
    }
    t.needsUpdate = true;
  };
  paint(null);
  return { t, paint };
}

const palette = ["#c8f03c", "#f0a417", "#ffffff", "#1f7fd6", "#e2435a"];
function confetti(at: [number, number], spread: number, u: Record<string, THREE.IUniform>) {
  const n = 420, r = rng(77), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
  g.setIndex(q.index); g.setAttribute("position", q.attributes.position);
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 3), k = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = r() * Math.PI * 2, s = Math.sqrt(r()) * spread;
    a.set([at[0] + Math.cos(t) * s * 1.5, at[1] + Math.sin(t) * s, (r() - 0.5) * 3, r()], i * 4);
    b.set([(r() - 0.5) * 3, 5 + r() * 6, (r() - 0.5) * 3, r()], i * 4);
    k.set(palette[i % palette.length]).toArray(c, i * 3);
  }
  g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("b", new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute("tone", new THREE.InstancedBufferAttribute(c, 3));
  g.instanceCount = n;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...u, big: { value: spread / 9 } },
    vertexShader: `attribute vec4 a;attribute vec4 b;attribute vec3 tone;uniform float uSince;uniform float big;varying vec3 c;
void main(){float t=max(0.,uSince-a.w*.35),k=1.6,e=(1.-exp(-k*t))/k;vec3 p=vec3(a.x,.4,a.y)*vec3(1.,1.,1.);
p+=vec3(b.x,b.y*2.1,b.z)*big*e;p.y+=(-1.25*t+.9*(1.-exp(-t)))*big*(1.+.5*b.w);p.x+=sin(t*3.+a.w*20.)*.25;
float s=t*(4.+b.w*7.)+a.z*9.,s2=s*.7+a.w*6.;vec3 q=position*vec3(.12,.2,1.)*(.7+big*.5);q=vec3(q.x*cos(s2)-q.y*sin(s2)*cos(s),q.y*cos(s2)*1.+q.x*sin(s2),q.y*sin(s));
c=tone*(.65+.35*abs(cos(s)));gl_Position=(uSince<=0.||p.y<.02)?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(p+q,1.);}`,
    fragmentShader: "varying vec3 c;uniform float uDark;void main(){gl_FragColor=vec4(c*mix(1.,.85,uDark),1.);\n#include <colorspace_fragment>\n}",
  }));
  mesh.frustumCulled = false;
  return mesh;
}

/** Ground outside the court. Floodlights only reach so far, so it falls away into the dark at night. */
function terrain(color: string, roughness: number, reach: [number, number], u: { uDark: THREE.IUniform }, detail?: { map: THREE.Texture; size: number; amount: number }) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.4 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDark = u.uDark;
    sh.uniforms.reach = { value: new THREE.Vector2(...reach) };
    sh.uniforms.detail = { value: detail?.map ?? null };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt=position.xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vAt;uniform float uDark;uniform vec2 reach;uniform sampler2D detail;")
      .replace("#include <map_fragment>", `float away=length(max(abs(vAt)-reach,0.));diffuseColor.rgb*=mix(1.,.05+.95*exp(-away*away/260.),uDark);${detail ? `float grain=texture2D(detail,vAt/${detail.size.toFixed(2)}).g;diffuseColor.rgb*=1.+(grain-.5)*${detail.amount.toFixed(2)};` : ""}`);
  };
  m.customProgramCacheKey = () => `terrain${detail ? `${detail.size}/${detail.amount}` : ""}`;
  return m;
}

const standard = (color: string, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.5 });
/** Leaves out whatever stands between the camera and the court, wherever the camera goes. */
const seeThrough = <T extends THREE.Material>(m: T) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 away;varying float vNear;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvNear=dot(away,cameraPosition.xz-position.xz);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vNear;").replace("void main() {", "void main() {\nif(vNear>-.4)discard;");
  };
  m.customProgramCacheKey = () => "through";
  return m;
};
const place = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
const post = (x: number, z: number, h: number, r: number, y = 0) => place(new THREE.CylinderGeometry(r * 0.8, r, h, 8), x, y + h / 2, z);

/** `clear` leaves out the poles that would stand between the court and someone studying it from the front. */
export function buildVenue(sport: Sport, small: boolean, art: { crowd: THREE.Texture; trees: THREE.Texture }, clear = false): Venue {
  const root = new THREE.Group(), kind = settingOf[sport.kit], play = plays[sport.kit], [L, W] = sport.total;
  const u = { uTime: { value: 0 }, uDark: { value: 0 }, uLamps: { value: 0 }, uCheer: { value: 0 }, uHot: { value: 0 }, uSince: { value: -1 } } satisfies Record<string, THREE.IUniform>;
  const heads: THREE.Vector3[] = [], teams = play.colours ?? [["#f0a417", "", ""], ["#5a2ea6", "", ""]];
  const idle = boardText([site.name.toUpperCase(), "WE BUILD WHERE INDIA PLAYS", "COURTS · TURFS · ARENAS", site.phones[0]], "#071a38", "#ffffff", "#c8f03c");
  const word = play.score?.word ?? "PLAY", hot = boardText(Array.from({ length: Math.max(3, Math.round(24 / word.length)) }, () => `${word}!`), "#c8f03c", "#0a1b33", "#0a1b33");
  const show = screen(sport);
  root.add(sky(u, kind === "arena"));

  const boards = new Ribbons(), steps = new Ribbons(), people = new Ribbons(), roof = new Ribbons();
  let total = 1;
  /** A bank of rows climbing away from the pitch. Returns where the last one ends. */
  const tier = (path: Pt[], d: number, y: number, rows: number, depth: number, rise: number, row0: number) => {
    for (let i = 0; i < rows; i++) {
      steps.strip(path, d, y, d, y + rise);
      steps.strip(path, d, y + rise, d + depth, y + rise);
      total = people.strip(path, d + depth * 0.45, y + rise + 0.34, d + depth * 0.45, y + rise + 2.24, row0 + i, 0.6);
      d += depth; y += rise;
    }
    return [d, y] as const;
  };
  const bank = (x: number, y: number, z: number, w: number) => { heads.push(new THREE.Vector3(x, y, z)); return w; };
  const fence: [THREE.BufferGeometry, number, number][] = [], lampGeo: THREE.BufferGeometry[] = [], metal: THREE.BufferGeometry[] = [], frame: THREE.BufferGeometry[] = [];
  const lampRow = (x: number, y: number, z: number, cols: number, rows: number, size: number) => {
    // Lamp heads look at the middle of the court, a little downwards.
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(x, y, z), new THREE.Vector3(x * 0.2, 0, z * 0.2), new THREE.Vector3(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).setPosition(x, y, z);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) lampGeo.push(new THREE.CylinderGeometry(size * 0.4, size * 0.4, size * 0.2, 10).rotateX(Math.PI / 2).translate((i - (cols - 1) / 2) * size, (j - (rows - 1) / 2) * size, size * 0.16).applyMatrix4(m));
    metal.push(new THREE.BoxGeometry(cols * size, rows * size, size * 0.22).applyMatrix4(m));
  };
  let ground = standard("#8f9a98"), ceiling = 0;
  let screenAt: [number, number, number, number] = [0, 8, -20, 8];

  if (kind === "bowl") {
    const round = sport.kit === "cricket" ? 68 : sport.kit === "track" ? 50 : 16, gap = sport.kit === "track" ? 5 : sport.kit === "cricket" ? 3 : 5;
    const path = loop(L / 2 + gap, W / 2 + gap, round, small ? 7 : 12);
    boards.strip(path, -1.2, 0.05, -1.2, 1.05, 0, 34);
    const [d1, y1] = tier(path, 0, 1.3, 15, 0.86, 0.44, 0);
    steps.strip(path, 0, 0, 0, 1.3);
    steps.strip(path, d1, y1, d1 + 2.2, y1);
    steps.strip(path, d1 + 2.2, y1, d1 + 2.2, y1 + 2.6);
    boards.strip(path, d1 + 1.4, y1 + 2.6, d1 + 1.4, y1 + 3.9, 0, 44);
    const [d2, y2] = tier(path, d1 + 1.6, y1 + 3.9, 15, 0.86, 0.6, 40);
    steps.strip(path, d2, y2, d2, y2 + 4);
    // The roof reaches in over the upper tier, with a line of light along its edge.
    const y3 = y2 + 4.6, in3 = d1 - 2;
    roof.strip(path, d2 + 1, y3 - 1.6, in3, y3 + 0.6);
    roof.strip(path, in3, y3 + 1.5, in3, y3 + 0.6);
    const n = small ? 28 : 52;
    let len = 0;
    const cum = path.map((p, i) => (i ? (len += Math.hypot(p.x + p.nx * in3 - path[i - 1].x - path[i - 1].nx * in3, p.z + p.nz * in3 - path[i - 1].z - path[i - 1].nz * in3)) : 0));
    for (let i = 0; i < n; i++) {
      const s = (i / n) * len;
      let k = 1;
      while (cum[k] < s) k++;
      const f = (s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1), a = path[k - 1], b = path[k], nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f;
      const x = a.x + a.nx * in3 + (b.x + b.nx * in3 - a.x - a.nx * in3) * f, z = a.z + a.nz * in3 + (b.z + b.nz * in3 - a.z - a.nz * in3) * f;
      lampRow(x - nx * 0.3, y3 + 0.2, z - nz * 0.3, 5, 2, 0.95);
      if (i % (small ? 7 : 5) === 0) bank(x, y3, z, 1);
      frame.push(new THREE.BoxGeometry(0.3, 0.5, d2 - in3 + 1).rotateY(Math.atan2(nx, nz)).translate(x + nx * (d2 - in3) * 0.5, y3 - 0.9, z + nz * (d2 - in3) * 0.5));
    }
    screenAt = [L * 0.27, y3 - 2.6, -(W / 2 + gap + in3 - 0.4), 20];
    ground = terrain(sport.kit === "football" || sport.kit === "hockey" ? "#5d6b63" : "#6d7a72", 0.9, [L / 2 + 30, W / 2 + 30], u);
  } else if (kind === "arena") {
    const a = Math.max(L / 2 + 3.4, 12), b = Math.max(W / 2 + 2.8, 8.5), path = loop(a, b, 3, small ? 4 : 7);
    boards.strip(path, -0.7, 0.02, -0.7, 0.86, 0, 27);
    steps.strip(path, 0, 0, 0, 0.7);
    const [d1, y1] = tier(path, 0, 0.7, 9, 0.82, 0.38, 0);
    steps.strip(path, d1, y1, d1, y1 + 1.4);
    boards.strip(path, d1 - 0.05, y1 + 1.4, d1 - 0.05, y1 + 2.3, 0, 36);
    const [d2, y2] = tier(path, d1 + 0.2, y1 + 2.3, 8, 0.82, 0.52, 40);
    steps.strip(path, d2, y2, d2, y2 + 10);
    const top = (ceiling = Math.max(12.5, y2 + 4.6)), X = a + d2, Z = b + d2;
    // Trusses, purlins and long light panels under a dark roof.
    for (let i = 0; i < 7; i++) {
      const x = -X + ((i + 0.5) / 7) * 2 * X;
      for (const y of [top, top + 1.5]) frame.push(new THREE.BoxGeometry(0.16, 0.16, Z * 2).translate(x, y, 0));
      for (let k = 0; k < 14; k++) frame.push(new THREE.CylinderGeometry(0.05, 0.05, Math.hypot(1.5, Z / 7), 5).rotateX((k % 2 ? 1 : -1) * Math.atan2(Z / 7, 1.5)).translate(x, top + 0.75, -Z + ((k + 0.5) / 7) * Z));
    }
    for (const z of [-0.62, -0.26, 0.26, 0.62]) for (let i = 0; i < 6; i++) {
      lampGeo.push(new THREE.BoxGeometry(X * 0.17, 0.08, 0.55).translate(-X + ((i + 1) / 7) * 2 * X, top - 0.25, z * Z));
      if (i % 2 === 0 && Math.abs(z) > 0.5) bank(-X + ((i + 1) / 7) * 2 * X, top - 0.3, z * Z, 1);
    }
    screenAt = [L * 0.24, Math.min(top - 1.9, y2 + 2.2), -(b + d2 - 0.6), 9.5];
    ground = standard("#3c4650", 0.55);
  } else {
    // An open-air club: fence with printed screens, a low stand, trees and the city behind.
    const a = L / 2 + 1.1, b = W / 2 + 1.1, cage = sport.kit === "padel" || sport.kit === "box", rink = sport.kit === "skating";
    const path = loop(a, b, 0.4, 2), H = 3.2;
    boards.strip(path, 0.02, 0.1, 0.02, rink || cage ? 1.0 : 1.15, 0, 26);
    if (!rink && !cage) {
      for (let x = -a; x <= a + 0.1; x += (2 * a) / Math.round((2 * a) / 3)) fence.push([post(x, -b, H, 0.045), 0, -1]);
      for (let z = -b; z <= b + 0.1; z += (2 * b) / Math.round((2 * b) / 3)) for (const x of [-a, a]) fence.push([post(x, z, H, 0.045), Math.sign(x), 0]);
      const wire = new Ribbons();
      wire.strip(path, 0, 1.15, 0, H, 0, 0.16);
      const [c, g] = canvas(64, 64);
      g.strokeStyle = "#1c4a37"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
      const t = tex(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 13);
      const m = new THREE.Mesh(wire.build(), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.7, depthWrite: false }));
      m.name = "wire";
      m.renderOrder = 3;
      root.add(m);
    }
    const back: Pt[] = [{ x: -Math.min(a, 15), z: -b - 1.6, nx: 0, nz: -1 }, { x: Math.min(a, 15), z: -b - 1.6, nx: 0, nz: -1 }];
    steps.strip(back, 0, 0, 0, 0.5);
    tier(back, 0, 0.5, 5, 0.85, 0.4, 0);
    for (const e of [-1, 1]) {
      const end: Pt[] = [{ x: e * (a + 1.8), z: -e * (b * 0.72), nx: e, nz: 0 }, { x: e * (a + 1.8), z: e * (b * 0.72), nx: e, nz: 0 }];
      if (!small) { steps.strip(end, 0, 0, 0, 0.5); tier(end, 0, 0.5, 3, 0.85, 0.4, 60 + e * 10); }
    }
    const h = Math.max(8, play.view.span * 0.36), off = 1.3;
    for (const sx of [-1, 1]) for (const sz of clear ? [-1] : [-1, 1]) {
      const x = sx * (a * 0.78), z = sz * (b + off);
      metal.push(post(x, z, h, 0.11));
      lampRow(x, h, z, 4, 2, 0.5);
      bank(x, h, z, 1);
    }
    screenAt = [L * 0.2, 0, -(b + 8.4), 0];
    ground = terrain("#46602f", 1, [a + 4, b + 4], u, { map: fibreTexture(), size: 3.1, amount: 0.9 });
    const paved = new THREE.Mesh(new THREE.PlaneGeometry(2 * a + 13, 2 * b + 17).rotateX(-Math.PI / 2), terrain("#9ba09b", 0.85, [a, b], u, { map: paverTexture(), size: 2.4, amount: 0.5 }));
    paved.name = "paved";
    paved.position.y = -0.015;
    paved.receiveShadow = true;
    root.add(paved);
    const r = rng(12 + sport.slug.length), spots: [number, number, number, number][] = [];
    const base = Math.max(a, b);
    for (let i = 0; i < (small ? 34 : 64); i++) {
      const t = r() * Math.PI * 2, d = 7.5 + r() * r() * 30, k = r() > 0.62 ? 1 : r() > 0.4 ? 0 : 2;
      const x = Math.cos(t) * (a + d), z = Math.sin(t) * (b + d + 1.5);
      if (z > 0 && Math.abs(x) < a * 1.6) continue;
      spots.push([x, z, (k === 1 ? 8.5 : k === 0 ? 7.5 : 7) * (0.75 + r() * 0.5), k]);
    }
    spots.sort((p, q) => p[1] - q[1]);
    root.add(grove(art.trees, u, spots), skyline(u, base + 88, 5 + sport.slug.length, 1.15));
  }
  if (kind === "bowl") root.add(skyline(u, Math.max(L, W) * 0.5 + 170, 31, 2));

  // The near side is only ever seen from behind, so single-sided surfaces keep the view open.
  const concrete = new THREE.Mesh(steps.build(), seeThrough(standard(kind === "arena" ? "#454f59" : "#8d969a", 0.92)));
  concrete.name = "steps";
  const crowd = new THREE.Mesh(people.build(), crowdMaterial(art.crowd, "#1f5fae", [teams[0][0], teams[1][0]], { uTime: u.uTime, uDark: u.uDark, uLamps: u.uLamps, uCheer: u.uCheer, uFull: { value: kind === "club" ? 0.72 : 0.93 }, uTotal: { value: total } }));
  const led = new THREE.Mesh(boards.build(), boardMaterial(idle, hot, { uTime: u.uTime, uHot: u.uHot, uDark: u.uDark }, 0.018));
  crowd.name = "crowd";
  led.name = "boards";
  root.add(concrete, crowd, led);
  if (roof.pos.length) {
    const cover = new THREE.Mesh(roof.build(), seeThrough(new THREE.MeshStandardMaterial({ color: "#dfe5e7", roughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.4 })));
    cover.name = "roof";
    root.add(cover);
  }
  const lamp = new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false, fog: false });
  const strip = (name: string, gs: THREE.BufferGeometry[], m: THREE.Material, shadow = false) => {
    if (!gs.length) return null;
    const o = new THREE.Mesh(mergeGeometries(gs.map((g) => { for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; })), m);
    o.name = name;
    o.castShadow = shadow;
    root.add(o);
    return o;
  };
  const above = [strip("lamps", lampGeo, lamp), strip("frame", frame, standard(kind === "arena" ? "#2a323a" : "#c9d1d4", 0.6, 0.3))];
  if (fence.length) {
    const g = mergeGeometries(fence.map(([p, x, z]) => p.setAttribute("away", new THREE.Float32BufferAttribute(Array.from({ length: p.attributes.position.count }, () => [x, z]).flat(), 2))));
    const o = new THREE.Mesh(g, seeThrough(standard("#5f6b73", 0.45, 0.6)));
    o.name = "fence";
    root.add(o);
  }
  strip("metal", metal, standard("#5f6b73", 0.45, 0.6));
  if (screenAt[3]) {
    const [x, y, z, w] = screenAt, h = w / 2, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: show.t, toneMapped: false, fog: false }));
    m.position.set(x, y, z);
    m.rotation.x = 0.1;
    m.name = "screen";
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h * 1.08, 0.4), standard("#11161b", 0.6));
    rim.position.set(0, 0, -0.25);
    m.add(rim);
    root.add(m);
  }
  const party = play.score ? lastOf(play.touches, (q) => q.by != null && q.t <= play.score!.t)?.at ?? [0, 0, 0] : [0, 0, 0];
  root.add(confetti(sport.kit === "track" ? [44, 41] : sport.kit === "cricket" ? [-4, 0] : [party[0] * 0.8, party[2] * 0.6], Math.min(16, play.view.span * 0.32), u));

  let painted = -1;
  const daylit = (concrete.material as THREE.MeshStandardMaterial).color.clone();
  return {
    root, heads, ground,
    tick(m) {
      u.uTime.value = m.clock; u.uDark.value = m.dark; u.uLamps.value = m.lamps; u.uCheer.value = m.cheer; u.uSince.value = m.since;
      u.uHot.value = m.since < 0 ? 0 : Math.min(1, m.since / 0.35) * (m.since > 5.2 ? Math.max(0, 1 - (m.since - 5.2) / 0.5) : 1);
      (concrete.material as THREE.MeshStandardMaterial).color.copy(daylit).multiplyScalar(1 - 0.62 * m.dark);
      if (kind === "arena") for (const o of above) if (o) o.visible = m.eye < ceiling;
      const on = kind === "arena" ? 0.55 + 0.45 * m.lamps : m.lamps;
      lamp.color.setScalar(0.35 + on * 1.4 * (0.25 + 0.75 * m.dark)).multiply(warm);
      const want = m.since >= 0 && m.since < 5.4 ? 1 + (Math.floor(m.since / 0.4) % 2) : 0;
      if (want !== painted) { show.paint(want ? word : null, want); painted = want; }
    },
  };
}
const warm = new THREE.Color(1, 0.98, 0.93);

import { BufferAttribute, BufferGeometry, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, RawShaderMaterial, Sphere, Vector3, type Texture } from "three";
import { random } from "../bunch/pack";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { penAt, strokes, type Way } from "../lib/pen";
import { U } from "../sky/mood";

/* A paper plane writes a word into the sky. Smoke stays behind it, grows, and the wind pulls at it. */
export class Trail {
  readonly group = new Group(); readonly u; private way: Way = { t: [], p: [], up: [] }; private plane: Mesh; private pm = new Matrix4(); /** how wide the word is, for one metre of height */ wide = 1;
  constructor(grain: Texture, word: string, most = 1500) {
    const S = strokes([{ text: word, x: 0, y: 0, size: 1, align: "center" }]), xs = S.flat().map((p) => p[0]), ys = S.flat().map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = 1 / (y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; this.wide = (x1 - x0) * k;
    // the plane flies along the letters, and from one to the next in the air
    let len = 0; for (const s of S) for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); const step = len / most, P: number[] = [], rnd = random(3), w = this.way; let time = 0, last: [number, number] | null = null, left = 0;
    for (const s of S) { if (last) { const d = Math.hypot(s[0][0] - last[0], s[0][1] - last[1]); w.t.push(time); w.p.push(last); w.up.push(true); time += d * .55; } for (let i = 0; i < s.length; i++) { if (i) { const [ax, ay] = s[i - 1], [bx, by] = s[i], d = Math.hypot(bx - ax, by - ay); while (left < d) { const q = left / d; P.push((ax + (bx - ax) * q - cx) * k, (ay + (by - ay) * q - cy) * k, time + left, rnd()); left += step; } left -= d; time += d; } w.t.push(time); w.p.push(s[i] as [number, number]); w.up.push(false); } last = s[s.length - 1] as [number, number]; }
    w.t = w.t.map((t) => t / time); w.p = w.p.map(([x, y]) => [(x - cx) * k, (y - cy) * k]); for (let i = 2; i < P.length; i += 4) P[i] /= time;
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aP", new InstancedBufferAttribute(new Float32Array(P), 4)); g.instanceCount = P.length / 4; g.boundingSphere = new Sphere(new Vector3(), 1);
    this.u = { uGrain: { value: grain }, uM: { value: new Matrix4() }, uHigh: { value: 5 }, /** 0 nothing, 1 written, more: it fades */ uT: { value: 0 }, uFade: { value: 1 }, /** the wind takes it */ uBlow: { value: 0 } };
    const smoke = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec2 position;in vec4 aP;uniform mat4 projectionMatrix,viewMatrix,uM;uniform float uT,uHigh,uTime,uBlow;out vec2 vQ;out float vA,vS;
void main(){float age=uT-aP.z;if(age<=0.){vQ=vec2(0.);vA=vS=0.;gl_Position=vec4(2.);return;}float a=1.-exp(-age*9.);vec3 p=vec3(aP.xy*uHigh,0.);float s=aP.w*40.;p+=vec3(sin(s)+sin(uTime*.25+aP.x*3.),cos(s*1.7)+.6*sin(uTime*.2+aP.y*4.),sin(s*2.3))*uHigh*.016*(a+age*.8);p.x+=age*uHigh*.03;p+=vec3(1.,.42+.5*sin(s*2.9),.3*cos(s))*uHigh*uBlow*uBlow*(.35+1.5*aP.w);
  vec4 c=viewMatrix*uM*vec4(p,1.);float r=uHigh*mix(.024,.053,a)*(1.+age*.22+uBlow*2.6*aP.w)*(.75+.5*aP.w);float t=s+uTime*.1;c.xy+=mat2(cos(t),sin(t),-sin(t),cos(t))*position*r;vQ=position;vS=aP.w;vA=smoothstep(0.,.012,age)*mix(1.,.80,a);gl_Position=projectionMatrix*c;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec2 vQ;in float vA,vS;out vec4 o;uniform sampler2D uGrain;uniform float uFade;void main(){float d=length(vQ);if(d>1.)discard;float n=texture(uGrain,vQ*.16+vS*7.).r;float a=smoothstep(1.,.15,d+(n-.5)*.7)*vA*uFade;if(a<.01)discard;// it writes with gulal, the pink powder of Holi
  vec3 c=vec3(.93,.055,.30)*(uSide*1.05+uUp*(.55+.35*vQ.y)+uSunC*(.62+.22*vQ.y)+uDown*.15);o=vec4(film(c*(.80+.40*n)),sat(a*1.25));}` })); smoke.frustumCulled = false; smoke.renderOrder = -10; this.group.add(smoke);
    // folded from one sheet
    const V = [[0, 0, 1.0], [-.62, .06, -.8], [-.07, .06, -.8], [0, -.26, -.72], [.07, .06, -.8], [.62, .06, -.8]], F = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]], Q: number[] = [], N: number[] = []; for (const f of F) { const [a, b, c] = f.map((i) => new Vector3(...(V[i] as [number, number, number]))), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const v of [a, b, c]) { Q.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); } }
    const h = new BufferGeometry(); h.setAttribute("position", new BufferAttribute(new Float32Array(Q), 3)); h.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3)); h.boundingSphere = new Sphere(new Vector3(), 2);
    this.plane = new Mesh(h, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...U, uP: { value: this.pm } }, vertexShader: `${HEAD}in vec3 position,normal;uniform mat4 projectionMatrix,viewMatrix,uP;uniform vec3 cameraPosition;out vec3 n,v;void main(){vec4 w=uP*vec4(position,1.);n=mat3(uP)*normal;v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}in vec3 n,v;out vec4 o;void main(){vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;vec3 c=vec3(.93,.92,.90)*(around(N)*.8+uSunC*(sat(dot(N,uSunDir))*.6+.25*sat(-dot(N,uSunDir))));o=vec4(film(c),1.);}` })); this.plane.frustumCulled = false; this.group.add(this.plane);
  }
  private a = new Vector3(); private b = new Vector3(); private f = new Vector3(0, 0, 1); private up = new Vector3(); private r = new Vector3(); private X = new Vector3(); private Y = new Vector3(); private Z = new Vector3();
  /** at: the middle of the word; right and up: how it stands in the sky; high: metres; t: 0 to 1 while it is written */
  set(at: Vector3, right: Vector3, high: number, t: number, fade: number, dt: number, blow = 0) {
    this.group.visible = t > 0 && fade > .003; if (!this.group.visible) return; const Z = this.Z.crossVectors(right, this.Y.set(0, 1, 0)).normalize(); this.X.copy(right); this.u.uM.value.makeBasis(this.X, this.Y, Z).setPosition(at); this.u.uHigh.value = high; this.u.uT.value = t; this.u.uFade.value = fade; this.u.uBlow.value = blow;
    const p = penAt(this.way, Math.min(1, t)), over = Math.max(0, t - 1), was = this.b.copy(this.a); this.a.set(p.x * high + over * high * 7, p.y * high + p.up * high * .05 + over * over * high * 9, p.up * high * .3 + over * high * 2).applyMatrix4(this.u.uM.value); const v = was.sub(this.a).negate(); this.plane.visible = over < .6; if (v.lengthSq() > 1e-8 && v.lengthSq() < high * high) { v.normalize(); this.f.lerp(v, 1 - Math.exp(-dt * 9)).normalize(); }
    this.r.crossVectors(this.f, this.Y.set(0, 1, 0)).normalize(); this.up.crossVectors(this.r, this.f).addScaledVector(Z, -.45).normalize(); this.r.crossVectors(this.up, this.f).normalize(); this.up.crossVectors(this.f, this.r); const s = high * .085; this.pm.makeBasis(this.r.multiplyScalar(s), this.up.multiplyScalar(s), this.X.copy(this.f).multiplyScalar(s)).setPosition(this.a);
  }
}

"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { site } from "@/lib/site";

// A football is a truncated icosahedron: 12 pentagons and 20 hexagons. Each pixel belongs to the
// face plane it lies closest to, and the stitching runs where two faces tie.
function faces() {
  const f = (1 + Math.sqrt(5)) / 2, out: THREE.Vector3[] = [];
  const pent: THREE.Vector3[] = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) pent.push(new THREE.Vector3(0, a, b), new THREE.Vector3(a, b, 0), new THREE.Vector3(b, 0, a));
  pent.forEach((v) => v.normalize());
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++)
    if (pent[i].dot(pent[j]) > 0.4 && pent[j].dot(pent[k]) > 0.4 && pent[i].dot(pent[k]) > 0.4) out.push(pent[i].clone().add(pent[j]).add(pent[k]).normalize());
  return [...pent.map((v) => v.divideScalar(2.327)), ...out.map((v) => v.divideScalar(2.267))];
}

const vert = "varying vec3 o;varying vec3 n;varying vec3 v;void main(){o=normalize(position);n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}";
const frag = `uniform vec3 f[32];varying vec3 o;varying vec3 n;varying vec3 v;
float h(vec3 p){return fract(sin(dot(floor(p*260.),vec3(12.9,78.2,37.7)))*43758.5);}
void main(){float a=-1.,b=-1.;int w=0;for(int i=0;i<32;i++){float d=dot(o,f[i]);if(d>a){b=a;a=d;w=i;}else if(d>b)b=d;}
float seam=smoothstep(.0008,.007,a-b);float puff=smoothstep(0.,.045,a-b);
vec3 c=w<12?vec3(.035,.05,.09):vec3(.93,.94,.92);c*=.93+.07*h(o);c*=mix(.62,1.,puff);c=mix(vec3(.02),c,seam);
vec3 N=normalize(n),L=normalize(vec3(-.45,.8,.65)),R=normalize(vec3(.9,.1,-.35));
float d=max(dot(N,L),0.),s=pow(max(dot(N,normalize(L+v)),0.),46.),r=pow(1.-max(dot(N,v),0.),3.);
vec3 k=c*(.13+d*1.05)+vec3(1.)*s*.35+vec3(.35,.6,1.)*r*(.35+max(dot(N,R),0.)*1.6);
gl_FragColor=vec4(pow(k,vec3(.4545)),1.);}`;

export function Intro() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const finish = () => {
      try { sessionStorage.introSeen = "1"; } catch {}
      document.documentElement.dataset.intro = "off";
      setGone(true);
    };
    if (document.documentElement.dataset.intro === "off") return finish();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return finish();
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    host.current!.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.01, 200);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms: { f: { value: faces() } }, vertexShader: vert, fragmentShader: frag }));
    scene.add(ball);
    // Streaks that rush past with the ball.
    const N = 160, pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, r = 2.2 + Math.random() * 9, z = -Math.random() * 90, l = 1.5 + Math.random() * 5;
      pos.set([Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z - l], i * 6);
    }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)),
      new THREE.LineBasicMaterial({ color: "#9cc4ff", transparent: true, opacity: 0.5 }));
    scene.add(lines);

    const FLY = 1.9, OPEN = 0.75;
    let start = 0, raf = 0, done = false;
    const skip = () => { if (!done) { done = true; cancelAnimationFrame(raf); finish(); } };
    const loop = (now: number) => {
      start ||= now;
      const t = (now - start) / 1000, k = Math.min(1, t / FLY);
      // Slow, far away, then all at once: the way a struck ball actually grows.
      const z = -46 * (1 - k ** 3.1) - 1.02;
      ball.position.set(Math.sin(k * Math.PI) * 3.2 * (1 - k), Math.sin(k * Math.PI) * 2.4 * (1 - k), z);
      ball.rotation.set(t * 5.2, t * 2.1, 0.4);
      lines.position.z = (t * 46) % 60;
      const hit = Math.max(0, t - FLY);
      if (hit > 0) {
        const o = Math.min(1, hit / OPEN);
        el.style.setProperty("--hole", `${(1 - (1 - o) ** 3) * 115}%`);
        el.dataset.hit = "true";
      }
      renderer.render(scene, camera);
      if (hit >= OPEN) skip();
      else raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    addEventListener("keydown", skip);
    el.addEventListener("pointerdown", skip);
    // Never holds the page hostage on a slow or hidden tab.
    const guard = setTimeout(skip, 5000);
    return () => {
      clearTimeout(guard);
      cancelAnimationFrame(raf);
      removeEventListener("keydown", skip);
      el.removeEventListener("pointerdown", skip);
      ball.geometry.dispose();
      ball.material.dispose();
      lines.geometry.dispose();
      lines.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (gone) return null;
  return (
    <div className="kickoff" ref={root} aria-hidden="true">
      <p>{site.name.split(" ").map((w) => <span key={w}>{w}</span>)}</p>
      <div ref={host} />
      <small>Tap to skip</small>
    </div>
  );
}

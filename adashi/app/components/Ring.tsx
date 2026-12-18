"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { captions, ring, thumb } from "../content";
import { loadImage } from "../lib/asset";
import { openPhoto } from "../lib/events";
import { gsap, ScrollTrigger, touch } from "../lib/gsap";

/* 24 photographs on a slowly turning ring (three.js).
   Scroll turns it, dragging spins it, a tap opens the photo. */

const N = ring.length;
const R = 5;
const H = 1.72;
const SLICE = (Math.PI * 2) / N;

const vert = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const frag = /* glsl */ `
uniform sampler2D map;
uniform vec2 uFit;
uniform float uReady;
uniform float uHover;
varying vec2 vUv;
void main(){
  vec2 uv = vUv;
  if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  uv = (uv - 0.5) * uFit / (1.0 + uHover * 0.06) + 0.5;
  vec3 c = texture2D(map, uv).rgb;
  vec3 paper = vec3(0.86, 0.83, 0.79);
  c = mix(paper, c, uReady);
  float shade = gl_FrontFacing ? 1.0 : 0.42;
  gl_FragColor = vec4(c * shade, 1.0);
}`;

export default function Ring() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [cap, setCap] = useState<{ id: string; i: number } | null>(null);

  useEffect(() => {
    const el = root.current!;
    const host = stage.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      el.classList.add("no-gl");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    const group = new THREE.Group();
    group.rotation.set(0.1, 0, -0.07);
    scene.add(group);

    const arcW = R * SLICE * 0.9;
    const meshes: THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>[] = [];
    ring.forEach((id, i) => {
      const geo = new THREE.CylinderGeometry(R, R, H, 12, 1, true, i * SLICE - (SLICE * 0.9) / 2, SLICE * 0.9);
      const mat = new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        side: THREE.DoubleSide,
        uniforms: { map: { value: null }, uFit: { value: new THREE.Vector2(1, 1) }, uReady: { value: 0 }, uHover: { value: 0 } },
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.y = (i % 2 ? -1 : 1) * 0.16;
      m.userData = { id, i };
      group.add(m);
      meshes.push(m);
      loadImage(thumb(id))
        .then((img) => {
          const tex = new THREE.Texture(img);
          tex.needsUpdate = true;
          tex.minFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          const ta = img.naturalWidth / img.naturalHeight;
          const pa = arcW / H;
          mat.uniforms.map.value = tex;
          mat.uniforms.uFit.value.set(ta > pa ? pa / ta : 1, ta > pa ? 1 : ta / pa);
          gsap.to(mat.uniforms.uReady, { value: 1, duration: 0.8, delay: (i % 6) * 0.05 });
        })
        .catch(() => {});
    });

    const size = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // the band of photos sits between the two words; a little further back on phones
      const z = camera.aspect < 1 ? 18 * Math.sqrt(0.6 / camera.aspect) : 14.2 * Math.max(1, 1.5 / camera.aspect);
      camera.position.set(0, 1.1, z);
      camera.lookAt(0, camera.aspect < 1 ? 0 : -0.5, 0); // desktop: lift the band between the two words
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(host);

    // rotation = scroll + drag + idle drift
    const st = { scroll: 0, drag: 0, idle: 0, vel: 0 };
    const trig = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "+=130%",
      pin: true,
      anticipatePin: 1,
      onUpdate: (s) => (st.scroll = s.progress * Math.PI * 1.35),
    });

    let dragging = false;
    let lastX = 0;
    let moved = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      host.setPointerCapture(e.pointerId);
    };
    const pointer = new THREE.Vector2(-9, -9);
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      st.vel = dx * 0.0055;
      st.drag += st.vel;
    };
    const ray = new THREE.Raycaster();
    let hovered: (typeof meshes)[number] | null = null;
    const up = (e: PointerEvent) => {
      dragging = false;
      if (moved < 6) {
        const r = host.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(pointer, camera);
        const hit = ray.intersectObjects(meshes)[0];
        if (hit && hit.face && hit.face.normal) {
          // only the side facing us
          const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
          if (n.dot(ray.ray.direction) < 0) openPhoto(hit.object.userData.id, ring);
        }
      }
    };
    const leave = () => pointer.set(-9, -9);
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointerleave", leave);

    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);

    const hoverable = !touch();
    let lastFront = -1;
    let rot = 0;
    let lastT = performance.now();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      if (!dragging) {
        st.drag += st.vel;
        st.vel *= 0.94;
        st.idle += dt * 0.07;
      }
      const target = -(st.scroll + st.drag + st.idle);
      rot += (target - rot) * 0.08;
      group.rotation.y = rot;

      if (!hoverable) {
        const front = ((Math.round(-rot / SLICE) % N) + N) % N;
        if (front !== lastFront) {
          lastFront = front;
          setCap({ id: ring[front], i: front });
        }
      } else {
        ray.setFromCamera(pointer, camera);
        const hit = ray.intersectObjects(meshes)[0];
        let h: typeof hovered = null;
        if (hit && hit.face) {
          const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
          if (n.dot(ray.ray.direction) < 0) h = hit.object as typeof hovered;
        }
        if (h !== hovered) {
          if (hovered) gsap.to(hovered.material.uniforms.uHover, { value: 0, duration: 0.5 });
          if (h) gsap.to(h.material.uniforms.uHover, { value: 1, duration: 0.5 });
          hovered = h;
          host.style.cursor = h ? "pointer" : "grab";
          setCap(h ? { id: h.userData.id, i: h.userData.i } : null);
        }
      }
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      trig.kill();
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointerleave", leave);
      meshes.forEach((m) => {
        m.geometry.dispose();
        (m.material.uniforms.map.value as THREE.Texture | null)?.dispose();
        m.material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".ring-word > span", {
        y: 90,
        opacity: 0,
        stagger: 0.12,
        duration: 1.2,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 70%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="ring" id="around" ref={root}>
      <div className="ring-head row">
        <p className="label">(03) Around us</p>
        <p className="label right">
          <span className="only-touch">Swipe to spin · tap a photo</span>
          <span className="only-mouse">Drag to spin · click a photo</span>
        </p>
      </div>
      <h2 className="ring-word" aria-label="Everywhere with you">
        <span>Everywhere</span>
        <span>
          <em className="serif">with</em> you
        </span>
      </h2>
      <div className="ring-stage" ref={stage} data-cursor="Drag" />
      <p className={`ring-cap ${cap ? "on" : ""}`} aria-live="polite">
        <span>{cap ? String(cap.i + 1).padStart(2, "0") : ""}</span>
        <em className="serif">{cap ? captions[cap.id] || "us, somewhere" : ""}</em>
      </p>
    </section>
  );
}

"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sky, Sparkles, Stars } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* ================================================================== */
/* Shared state                                                        */
/* ================================================================== */
function useTheme() {
  const [theme, setTheme] = useState<"day" | "night">("day");
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.dataset.theme === "night" ? "night" : "day");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return theme;
}

type World = { elev: number; night: number };
/** blend: 0 = hero overview, 1 = in the driver seat. z = distance along the road. */
type Drive = { blend: number; z: number; targetZ: number; targetBlend: number };

const FIELD_X = 34;
const ROWS = [1, 3, 7, 9, 11, 13];
const HARVEST_ROW = 11;
const TRACTOR_LANE = 5;

const ROAD_START = 20;
const STATION_GAP = 85;
/** extra road after Seasons for the Red Team lab and the SOC tower */
const CAREER_EXTRA = 45;
export const STATIONS = [
  { id: "farmhouse", title: "01 · FARMHOUSE", sub: "player profile" },
  { id: "seasons", title: "02 · SEASONS", sub: "career road" },
  { id: "skills", title: "03 · SEED STORE", sub: "skills & toolkit" },
  { id: "harvest", title: "04 · HARVEST", sub: "projects" },
  { id: "trophies", title: "05 · TROPHY SHED", sub: "achievements" },
  { id: "mailbox", title: "06 · MAILBOX", sub: "send a message" },
].map((s, i) => ({ ...s, z: ROAD_START + 50 + i * STATION_GAP + (i >= 2 ? CAREER_EXTRA : 0) }));
const ROAD_END = STATIONS[STATIONS.length - 1].z + 45;

/** The road winds gently left and right. */
function roadX(z: number) {
  if (z <= ROAD_START) return 0;
  const ramp = Math.min(1, (z - ROAD_START) / 40);
  return Math.sin((z - ROAD_START) / 48) * 8 * ramp;
}
function roadYaw(z: number) {
  const dx = roadX(z + 0.5) - roadX(z - 0.5);
  return Math.atan2(dx, 1);
}
/** A point beside the road. side > 0 = driver's LEFT (+x), side < 0 = driver's right. */
function beside(z: number, side: number): [number, number, number] {
  const yaw = roadYaw(z);
  return [roadX(z) + Math.cos(yaw) * side, 0, z - Math.sin(yaw) * side];
}

function seededRandom(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* ================================================================== */
/* Sky, sun, moon, lights, fog (lights follow the camera)              */
/* ================================================================== */
function Atmosphere({ theme, world }: { theme: "day" | "night"; world: React.MutableRefObject<World> }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sky = useRef<any>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stars = useRef<THREE.Group>(null);
  const sparkles = useRef<THREE.Group>(null);
  const sunDisk = useRef<THREE.Mesh>(null);
  const { scene, camera } = useThree();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Object3D(), []);
  const dayFog = useMemo(() => new THREE.Color("#cfe6f5"), []);
  const nightFog = useMemo(() => new THREE.Color("#0a1330"), []);
  const dawnFog = useMemo(() => new THREE.Color("#f4b183"), []);
  const warm = useMemo(() => new THREE.Color("#ffb36b"), []);
  const white = useMemo(() => new THREE.Color("#fff6e5"), []);

  useLayoutEffect(() => {
    scene.fog = new THREE.Fog(dayFog.clone(), 55, 240);
    scene.add(target);
    return () => {
      scene.remove(target);
    };
  }, [scene, dayFog, target]);

  useFrame((_, dt) => {
    const goal = theme === "day" ? 32 : -14;
    world.current.elev += (goal - world.current.elev) * Math.min(1, dt * 0.9);
    const e = world.current.elev;
    const night = THREE.MathUtils.clamp((4 - e) / 14, 0, 1);
    world.current.night = night;
    const dawn = 1 - Math.min(1, Math.abs(e - 4) / 12);

    tmp.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - e), THREE.MathUtils.degToRad(200 + (32 - e) * 0.8));
    if (sky.current?.material) sky.current.material.uniforms.sunPosition.value.copy(tmp);

    // keep the shadow box centred on wherever the camera is looking
    const focus = camera.position;
    target.position.set(focus.x, 0, focus.z + 12);
    if (sun.current) {
      sun.current.target = target;
      sun.current.position.copy(target.position).addScaledVector(tmp, 60);
      sun.current.intensity = THREE.MathUtils.clamp(e / 10, 0, 1) * 2.6;
      sun.current.color.copy(white).lerp(warm, dawn);
    }
    if (sunDisk.current) {
      sunDisk.current.position.copy(camera.position).addScaledVector(tmp, 300);
      sunDisk.current.visible = e > -3;
    }
    if (moon.current) moon.current.intensity = night * 0.55;
    if (hemi.current) hemi.current.intensity = 0.25 + (1 - night) * 0.55;
    if (stars.current) {
      stars.current.visible = night > 0.35;
      stars.current.position.copy(camera.position);
    }
    if (sparkles.current) {
      sparkles.current.visible = night > 0.5;
      sparkles.current.position.set(camera.position.x, 1.6, camera.position.z + 14);
    }
    const fog = scene.fog as THREE.Fog | null;
    if (fog) fog.color.copy(dayFog).lerp(dawnFog, dawn * 0.7).lerp(nightFog, night);
  });

  return (
    <>
      <Sky ref={sky} distance={4500} turbidity={2.2} rayleigh={0.55} mieCoefficient={0.004} mieDirectionalG={0.8} />
      <mesh ref={sunDisk}>
        <sphereGeometry args={[9, 24, 24]} />
        <meshBasicMaterial color="#fff1b8" toneMapped={false} fog={false} />
      </mesh>
      <group ref={stars}>
        <Stars radius={150} depth={40} count={2500} factor={4} fade speed={0.6} />
        <mesh position={[-40, 50, 110]}>
          <sphereGeometry args={[3.6, 24, 24]} />
          <meshBasicMaterial color="#eef2ff" toneMapped={false} fog={false} />
        </mesh>
      </group>
      <hemisphereLight ref={hemi} args={["#cfe8ff", "#4d7a2e", 0.8]} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={2.4}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-far={180}
        shadow-bias={-0.0004}
      />
      <directionalLight ref={moon} position={[-30, 40, 60]} color="#9db4ff" intensity={0} />
      <group ref={sparkles}>
        <Sparkles count={110} scale={[50, 3, 40]} size={5} speed={0.35} color="#e8ff7a" />
      </group>
    </>
  );
}

/* ================================================================== */
/* Swaying crop material                                               */
/* ================================================================== */
function useSwayMaterial(color: string) {
  const uTime = useRef({ value: 0 });
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime.current;
      shader.vertexShader =
        "uniform float uTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float h = max(position.y, 0.0);
           vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
           float w = sin(uTime * 1.8 + ip.x * 0.35 + ip.z * 0.6) * 0.5 + sin(uTime * 3.1 + ip.x * 0.9) * 0.2;
           transformed.x += w * h * 0.22;
           transformed.z += w * h * 0.08;`,
        );
    };
    return m;
  }, [color]);
  useFrame((s) => (uTime.current.value = s.clock.elapsedTime));
  return mat;
}

type Stalk = { x: number; z: number; s: number; r: number };
function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, items: Stalk[]) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    items.forEach((p, i) => {
      d.position.set(p.x, 0, p.z);
      d.rotation.set(0, p.r, 0);
      d.scale.set(1, p.s, 1);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [ref, items]);
}

/* ================================================================== */
/* Realism kit: procedural textures, natural trees, verge details      */
/* ================================================================== */
const texCache = new Map<string, THREE.Texture>();
function canvasTex(key: string, size: number, draw: (c: CanvasRenderingContext2D, s: number, rnd: () => number) => void, repeat: [number, number]) {
  const k = `${key}:${repeat.join("x")}`;
  const hit = texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  draw(cv.getContext("2d")!, size, seededRandom(key.length * 977 + 13));
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(k, t);
  return t;
}
function grassTex(repeat: [number, number]) {
  return canvasTex("grass", 512, (c, s, rnd) => {
    c.fillStyle = "#5a9a38";
    c.fillRect(0, 0, s, s);
    // soft blotches
    for (let i = 0; i < 90; i++) {
      const g = c.createRadialGradient(rnd() * s, rnd() * s, 0, rnd() * s, rnd() * s, 40 + rnd() * 80);
      const tone = rnd() > 0.5 ? "rgba(120,170,70,0.25)" : "rgba(40,90,30,0.25)";
      g.addColorStop(0, tone);
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
    }
    // blades
    for (let i = 0; i < 14000; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      const l = 3 + rnd() * 7;
      const hue = 80 + rnd() * 40;
      c.strokeStyle = `hsla(${hue}, ${40 + rnd() * 30}%, ${22 + rnd() * 28}%, 0.8)`;
      c.lineWidth = 1 + rnd();
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rnd() - 0.5) * 3, y - l);
      c.stroke();
    }
    // a few dry/clover specks
    for (let i = 0; i < 600; i++) {
      c.fillStyle = rnd() > 0.5 ? "rgba(200,190,110,0.5)" : "rgba(240,240,220,0.5)";
      c.fillRect(rnd() * s, rnd() * s, 2, 2);
    }
  }, repeat);
}
function dirtTex(repeat: [number, number]) {
  return canvasTex("dirt-road", 512, (c, s, rnd) => {
    c.fillStyle = "#a88552";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const g = c.createRadialGradient(rnd() * s, rnd() * s, 0, rnd() * s, rnd() * s, 30 + rnd() * 70);
      g.addColorStop(0, rnd() > 0.5 ? "rgba(90,62,30,0.25)" : "rgba(210,180,130,0.25)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
    }
    // tyre ruts along the road (v runs along the road)
    for (const u of [0.3, 0.7]) {
      const g = c.createLinearGradient(s * (u - 0.08), 0, s * (u + 0.08), 0);
      g.addColorStop(0, "rgba(70,48,22,0)");
      g.addColorStop(0.5, "rgba(70,48,22,0.45)");
      g.addColorStop(1, "rgba(70,48,22,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
    }
    // grass strip in the middle
    for (let i = 0; i < 1500; i++) {
      c.strokeStyle = `hsla(${85 + rnd() * 30}, 40%, ${25 + rnd() * 20}%, 0.7)`;
      const x = s * 0.5 + (rnd() - 0.5) * s * 0.12;
      const y = rnd() * s;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 5);
      c.stroke();
    }
    // gravel
    for (let i = 0; i < 5000; i++) {
      const v = 90 + rnd() * 120;
      c.fillStyle = `rgba(${v},${v * 0.85},${v * 0.65},${0.4 + rnd() * 0.5})`;
      const r = rnd() * 2.2;
      c.beginPath();
      c.arc(rnd() * s, rnd() * s, r, 0, 7);
      c.fill();
    }
  }, repeat);
}
function barkTex() {
  return canvasTex("bark", 128, (c, s, rnd) => {
    c.fillStyle = "#5b3b22";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = rnd() > 0.5 ? "rgba(30,18,8,0.6)" : "rgba(130,96,60,0.4)";
      c.lineWidth = 1 + rnd() * 2;
      const x = rnd() * s;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + (rnd() - 0.5) * 10, s * 0.3, x + (rnd() - 0.5) * 10, s * 0.6, x, s);
      c.stroke();
    }
  }, [1, 2]);
}

/** Cheap smooth noise for displacing geometry. */
function noise3(x: number, y: number, z: number) {
  return (Math.sin(x * 1.7 + Math.sin(z * 1.3)) + Math.sin(y * 2.3 + Math.sin(x * 0.7)) + Math.sin(z * 1.9 + Math.sin(y * 1.1))) / 3;
}
function lumpy(g: THREE.BufferGeometry, amp: number, freq: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise3(v.x * freq, v.y * freq, v.z * freq);
    v.multiplyScalar(1 + n * amp);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
/** A leafy crown: several lumpy blobs, darker underneath (vertex colours). */
function crownGeometry() {
  const blobs = [
    [0, 0, 0, 1.5],
    [0.9, -0.3, 0.3, 1.05],
    [-0.8, -0.2, -0.4, 1.1],
    [0.2, 0.7, -0.6, 1.0],
    [-0.3, 0.5, 0.8, 0.95],
    [0.5, -0.6, -0.9, 0.85],
  ].map(([x, y, z, r]) => lumpy(new THREE.IcosahedronGeometry(r, 2), 0.18, 2.2).translate(x, y, z));
  const g = mergeGeometries(blobs.map((b) => b.toNonIndexed()))!;
  const p = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = THREE.MathUtils.clamp((y + 1.6) / 3.2, 0, 1);
    const shade = 0.55 + k * 0.5;
    col.push(shade, shade, shade);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
function pineGeometry() {
  const parts = [0, 1, 2, 3].map((i) => new THREE.ConeGeometry(1.5 - i * 0.3, 1.8, 9).translate(0, 1.2 + i * 0.95, 0).toNonIndexed());
  const g = lumpy(mergeGeometries(parts)!, 0.05, 3);
  const p = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const shade = 0.6 + Math.min(1, p.getY(i) / 5) * 0.45;
    col.push(shade, shade, shade);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}

type Inst = { x: number; y?: number; z: number; s: number; sy?: number; r: number; c?: THREE.Color };
function useInst(ref: React.RefObject<THREE.InstancedMesh | null>, items: Inst[]) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    items.forEach((p, i) => {
      d.position.set(p.x, p.y ?? 0, p.z);
      d.rotation.set(0, p.r, 0);
      d.scale.set(p.s, p.sy ?? p.s, p.s);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      if (p.c) m.setColorAt(i, p.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [ref, items]);
}

/** Grass tufts, wildflowers, rocks and bushes along both verges. */
function Verge() {
  const tuft = useRef<THREE.InstancedMesh>(null);
  const flower = useRef<THREE.InstancedMesh>(null);
  const rock = useRef<THREE.InstancedMesh>(null);
  const bush = useRef<THREE.InstancedMesh>(null);
  const tuftMat = useSwayMaterial("#ffffff");
  const d = useMemo(() => {
    const rnd = seededRandom(99);
    const tufts: Inst[] = [];
    const flowers: Inst[] = [];
    const rocks: Inst[] = [];
    const bushes: Inst[] = [];
    const greens = ["#4f8f2f", "#5fa33a", "#6aa83e", "#7fb04a", "#8c9f45"].map((c) => new THREE.Color(c));
    const petals = ["#ffffff", "#fde047", "#c084fc", "#f472b6", "#fb923c"].map((c) => new THREE.Color(c));
    for (let z = ROAD_START + 2; z < ROAD_END + 6; z += 0.32) {
      for (const side of [1, -1]) {
        const off = rnd() > 0.5 ? 3.25 + rnd() * 1.2 : 4.8 + rnd() * 1.3;
        const [x, , zz] = beside(z + rnd() * 0.3, side * off);
        tufts.push({ x, z: zz, s: 0.7 + rnd() * 0.7, sy: 0.6 + rnd() * 0.9, r: rnd() * 6, c: greens[Math.floor(rnd() * greens.length)] });
        if (rnd() > 0.82) {
          const [fx, , fz] = beside(z, side * (3.4 + rnd() * 2.4));
          flowers.push({ x: fx, z: fz, y: 0.35 + rnd() * 0.25, s: 0.7 + rnd() * 0.6, r: 0, c: petals[Math.floor(rnd() * petals.length)] });
        }
      }
      if (rnd() > 0.965) {
        const side = rnd() > 0.5 ? 1 : -1;
        const [x, , zz] = beside(z, side * (3.6 + rnd() * 3));
        const g = 0.45 + rnd() * 0.25;
        rocks.push({ x, z: zz, y: 0.05, s: 0.25 + rnd() * 0.55, sy: 0.15 + rnd() * 0.35, r: rnd() * 6, c: new THREE.Color(g, g * 0.97, g * 0.92) });
      }
      if (rnd() > 0.975) {
        const side = rnd() > 0.5 ? 1 : -1;
        const [x, , zz] = beside(z, side * (17 + rnd() * 6));
        bushes.push({ x, z: zz, y: 0.4, s: 0.8 + rnd() * 1.1, sy: 0.6 + rnd() * 0.4, r: rnd() * 6, c: greens[Math.floor(rnd() * 3)] });
      }
    }
    return { tufts, flowers, rocks, bushes };
  }, []);
  useInst(tuft, d.tufts);
  useInst(flower, d.flowers);
  useInst(rock, d.rocks);
  useInst(bush, d.bushes);
  const geo = useMemo(() => {
    const blades = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const h = 0.45 + (i % 3) * 0.18;
      const b = new THREE.ConeGeometry(0.035, h, 3).translate(0, h / 2, 0);
      b.rotateZ((i - 3) * 0.12);
      b.rotateY(i * 0.9);
      return b.translate(Math.cos(i * 2.4) * 0.08, 0, Math.sin(i * 2.4) * 0.08).toNonIndexed();
    });
    return {
      tuft: mergeGeometries(blades)!,
      flower: new THREE.IcosahedronGeometry(0.09, 0),
      rock: lumpy(new THREE.IcosahedronGeometry(1, 1), 0.22, 1.6),
      bush: lumpy(new THREE.IcosahedronGeometry(1, 2), 0.2, 2),
    };
  }, []);
  return (
    <>
      <instancedMesh ref={tuft} args={[geo.tuft, tuftMat, d.tufts.length]} />
      <instancedMesh ref={flower} args={[geo.flower, undefined, d.flowers.length]}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={rock} args={[geo.rock, undefined, d.rocks.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={bush} args={[geo.bush, undefined, d.bushes.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
    </>
  );
}

/** A ring of hazy mountains on the horizon. */
function Mountains({ world }: { world: React.MutableRefObject<World> }) {
  const snow = useRef<THREE.MeshStandardMaterial>(null);
  const day = useMemo(() => new THREE.Color("#6f8f7c"), []);
  const night = useMemo(() => new THREE.Color("#1b2540"), []);
  const peaks = useMemo(() => {
    const rnd = seededRandom(404);
    const cz = ROAD_END / 2;
    const out: { x: number; z: number; r: number; h: number }[] = [];
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + rnd() * 0.1;
      const dist = 520 + rnd() * 160;
      out.push({ x: Math.sin(a) * dist, z: cz + Math.cos(a) * dist, r: 70 + rnd() * 90, h: 60 + rnd() * 120 });
    }
    return out;
  }, []);
  const geo = useMemo(() => lumpy(new THREE.ConeGeometry(1, 1, 14, 6), 0.12, 3.2).translate(0, 0.5, 0), []);
  const peakMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6f8f7c", roughness: 1, fog: false, flatShading: true }), []);
  const cap = useMemo(() => lumpy(new THREE.ConeGeometry(1, 1, 14, 2), 0.1, 3.2).translate(0, 0.5, 0), []);
  useFrame(() => {
    peakMat.color.copy(day).lerp(night, world.current.night);
    if (snow.current) snow.current.color.setScalar(1 - world.current.night * 0.75);
  });
  return (
    <>
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, -2, p.z]}>
          <mesh geometry={geo} scale={[p.r, p.h, p.r]} material={peakMat} />
          {false && p.h > 140 && (
            <mesh geometry={cap} scale={[p.r * 0.28, p.h * 0.28, p.r * 0.28]} position={[0, p.h * 0.725, 0]}>
              <meshStandardMaterial ref={snow} color="#ffffff" roughness={0.6} fog={false} flatShading />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
}

/** Small flocks of birds gliding ahead of the tractor. */
function Birds() {
  const flocks = useRef<THREE.Group[]>([]);
  const wings = useRef<THREE.Mesh[]>([]);
  const { camera } = useThree();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.9, 0, -0.25, 0, 0, -0.45], 3));
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    flocks.current.forEach((f, i) => {
      if (!f) return;
      const loop = ((t * 3 + i * 40) % 160) - 80;
      f.position.set(camera.position.x + loop * (i % 2 ? 1 : -1), 22 + i * 6 + Math.sin(t * 0.5 + i) * 2, camera.position.z + 60 + i * 25);
      f.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2;
    });
    wings.current.forEach((w, i) => {
      if (w) w.rotation.z = Math.sin(t * 9 + i * 1.3) * 0.6 * (i % 2 ? 1 : -1);
    });
  });
  let wi = 0;
  return (
    <>
      {[0, 1, 2].map((fi) => (
        <group key={fi} ref={(g) => { if (g) flocks.current[fi] = g; }}>
          {[0, 1, 2, 3, 4].map((b) => (
            <group key={b} position={[-b * 1.6, (b % 2) * 0.6, (b - 2) * 1.4 * (b % 2 ? 1 : -1)]}>
              {[1, -1].map((side) => {
                const idx = wi++;
                return (
                  <mesh key={side} geometry={geo} scale={[side, 1, 1]} ref={(m) => { if (m) wings.current[idx] = m; }}>
                    <meshBasicMaterial color="#1f2937" side={THREE.DoubleSide} />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
      ))}
    </>
  );
}

/* ================================================================== */
/* Ground, hills, trees                                                */
/* ================================================================== */
function Land() {
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    const rnd = seededRandom(7);
    // behind the hero farm
    for (let i = 0; i < 40; i++) {
      const x = -60 + rnd() * 120;
      const z = -14 - rnd() * 26;
      if (Math.abs(x) < 20 && z > -16) continue;
      out.push([x, z, 0.8 + rnd() * 0.9]);
    }
    // along both sides of the road
    for (let z = ROAD_START + 6; z < ROAD_END + 40; z += 4 + rnd() * 5) {
      const side = rnd() > 0.5 ? 1 : -1;
      const [x, , zz] = beside(z, side * (22 + rnd() * 28));
      out.push([x, zz, 0.8 + rnd() * 1.1]);
    }
    return out;
  }, []);
  const hills = useMemo(() => {
    const out: { p: [number, number, number]; s: [number, number, number]; c: string }[] = [
      { p: [-45, -1, -55], s: [38, 9, 18], c: "#b9dc9a" },
      { p: [5, -1, -70], s: [55, 12, 22], c: "#c4e2a6" },
      { p: [55, -1, -58], s: [40, 10, 18], c: "#b9dc9a" },
    ];
    const rnd = seededRandom(21);
    for (let z = 30; z < ROAD_END + 160; z += 60) {
      for (const side of [1, -1]) {
        const [x, , zz] = beside(Math.min(z, ROAD_END), side * (85 + rnd() * 40));
        out.push({ p: [x, -1, zz + (z > ROAD_END ? z - ROAD_END : 0)], s: [30 + rnd() * 30, 7 + rnd() * 9, 22 + rnd() * 14], c: rnd() > 0.5 ? "#b9dc9a" : "#cfe7b3" });
      }
    }
    out.push({ p: [roadX(ROAD_END), -1, ROAD_END + 120], s: [90, 18, 30], c: "#c4e2a6" });
    return out;
  }, []);

  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const pines = useRef<THREE.InstancedMesh>(null);
  const crownGeo = useMemo(() => crownGeometry(), []);
  const pineGeo = useMemo(() => pineGeometry(), []);
  const hillGeo = useMemo(() => lumpy(new THREE.IcosahedronGeometry(1, 4), 0.06, 2.5), []);
  const split = useMemo(() => {
    const rnd = seededRandom(17);
    const leafy: Inst[] = [];
    const pine: Inst[] = [];
    const trunk: Inst[] = [];
    const leaf = ["#3f7f2a", "#4a8a30", "#5a9435", "#367024", "#6b9a3a"].map((c) => new THREE.Color(c));
    const dark = ["#24502a", "#2d5e30", "#1f4a2a"].map((c) => new THREE.Color(c));
    trees.forEach(([x, z, sc]) => {
      const r = rnd() * 6;
      if (rnd() < 0.3) {
        pine.push({ x, z, s: sc, sy: sc * (1 + rnd() * 0.4), r, c: dark[Math.floor(rnd() * dark.length)] });
        trunk.push({ x, z, y: 0, s: sc * 0.7, sy: sc * 0.6, r });
      } else {
        leafy.push({ x, z, y: 3.1 * sc, s: sc, sy: sc * (0.85 + rnd() * 0.3), r, c: leaf[Math.floor(rnd() * leaf.length)] });
        trunk.push({ x, z, y: 0, s: sc, sy: sc * 1.25, r });
      }
    });
    return { leafy, pine, trunk };
  }, [trees]);
  useInst(trunks, split.trunk);
  useInst(crowns, split.leafy);
  useInst(pines, split.pine);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.16, 0.3, 2.4, 7).translate(0, 1.2, 0), []);

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 200]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial map={grassTex([140, 140])} roughness={1} />
      </mesh>
      {hills.map((h, i) => (
        <mesh key={i} geometry={hillGeo} position={h.p} scale={h.s} receiveShadow>
          <meshStandardMaterial map={grassTex([6, 3])} color={h.c} roughness={1} />
        </mesh>
      ))}
      <instancedMesh ref={trunks} args={[trunkGeo, undefined, split.trunk.length]} castShadow>
        <meshStandardMaterial map={barkTex()} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[crownGeo, undefined, split.leafy.length]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={pines} args={[pineGeo, undefined, split.pine.length]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </instancedMesh>
    </>
  );
}

/* ================================================================== */
/* Hero farm (the view at the top of the page)                         */
/* ================================================================== */
function HeroField({ harvesterX }: { harvesterX: React.MutableRefObject<number> }) {
  const wheatMat = useSwayMaterial("#e0b84c");
  const greenMat = useSwayMaterial("#4f9a37");
  const wheat = useRef<THREE.InstancedMesh>(null);
  const greens = useRef<THREE.InstancedMesh>(null);
  const wheatGeo = useMemo(() => new THREE.ConeGeometry(0.09, 1.3, 4).translate(0, 0.65, 0), []);
  const greenGeo = useMemo(() => new THREE.ConeGeometry(0.16, 0.8, 5).translate(0, 0.4, 0), []);
  const posts = useRef<THREE.InstancedMesh>(null);

  const layout = useMemo(() => {
    const w: Stalk[] = [];
    const g: Stalk[] = [];
    const rnd = seededRandom(11);
    ROWS.forEach((rz, ri) => {
      const isWheat = ri % 2 === 0 || rz === HARVEST_ROW;
      for (let x = -FIELD_X + 0.3; x < FIELD_X; x += 0.42) {
        if (Math.abs(x) < 3 && rz > 12) continue; // gap where the road leaves the farm
        for (const dz of [-0.45, 0, 0.45]) {
          (isWheat ? w : g).push({ x: x + (rnd() - 0.5) * 0.2, z: rz + dz + (rnd() - 0.5) * 0.15, s: 0.8 + rnd() * 0.45, r: rnd() * Math.PI });
        }
      }
    });
    return { w, g };
  }, []);
  useInstances(wheat, layout.w);
  useInstances(greens, layout.g);

  useLayoutEffect(() => {
    const m = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      m.position.set(-FIELD_X + i * 2, 0.6, -1.5);
      m.updateMatrix();
      posts.current!.setMatrixAt(i, m.matrix);
    }
    posts.current!.instanceMatrix.needsUpdate = true;
  }, []);

  const harvestIdx = useMemo(() => layout.w.map((p, i) => (Math.abs(p.z - HARVEST_ROW) < 0.8 ? i : -1)).filter((i) => i >= 0), [layout]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastCut = useRef(99);
  useFrame(() => {
    const hx = harvesterX.current;
    const mesh = wheat.current!;
    const reset = hx > lastCut.current + 5;
    let changed = false;
    for (const i of harvestIdx) {
      const p = layout.w[i];
      const cut = p.x > hx + 2.2;
      const wasCut = p.x > lastCut.current + 2.2;
      if (cut !== wasCut || reset) {
        dummy.position.set(p.x, 0, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(1, cut ? 0.12 : p.s, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        changed = true;
      }
    }
    if (changed) mesh.instanceMatrix.needsUpdate = true;
    lastCut.current = hx;
  });

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 7]} receiveShadow>
        <planeGeometry args={[FIELD_X * 2, 14.5]} />
        <meshStandardMaterial color="#7a5230" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, TRACTOR_LANE]} receiveShadow>
        <planeGeometry args={[FIELD_X * 2 + 30, 1.6]} />
        <meshStandardMaterial color="#b08850" roughness={1} />
      </mesh>
      <instancedMesh ref={wheat} args={[wheatGeo, wheatMat, layout.w.length]} receiveShadow />
      <instancedMesh ref={greens} args={[greenGeo, greenMat, layout.g.length]} receiveShadow />
      <instancedMesh ref={posts} args={[undefined, undefined, 36]} castShadow>
        <boxGeometry args={[0.22, 1.2, 0.22]} />
        <meshStandardMaterial color="#8a5a2b" roughness={1} />
      </instancedMesh>
      {[0.45, 0.9].map((y) => (
        <mesh key={y} position={[0, y, -1.5]} castShadow>
          <boxGeometry args={[FIELD_X * 2, 0.12, 0.08]} />
          <meshStandardMaterial color="#a0682f" roughness={1} />
        </mesh>
      ))}
    </>
  );
}

/* ================================================================== */
/* Road, fences, roadside crops, network cable                         */
/* ================================================================== */
function ribbon(width: number, z0: number, z1: number, y: number, offset = 0) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let n = 0;
  for (let z = z0; z <= z1; z += 2) {
    const yaw = roadYaw(z);
    const cx = roadX(z) + Math.cos(yaw) * offset;
    const cz = z - Math.sin(yaw) * offset;
    const nx = Math.cos(yaw) * (width / 2);
    const nz = -Math.sin(yaw) * (width / 2);
    pos.push(cx + nx, y, cz + nz, cx - nx, y, cz - nz);
    uv.push(0, z / width, 1, z / width);
    if (n > 0) {
      const a = (n - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    n++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function Road() {
  const road = useMemo(() => ribbon(6, 12, ROAD_END + 8, 0.07), []);
  const verge = useMemo(() => ribbon(9, 12, ROAD_END + 8, 0.02), []);
  const posts = useRef<THREE.InstancedMesh>(null);
  const wheat = useRef<THREE.InstancedMesh>(null);
  const greens = useRef<THREE.InstancedMesh>(null);
  const wheatMat = useSwayMaterial("#e0b84c");
  const greenMat = useSwayMaterial("#4f9a37");
  const wheatGeo = useMemo(() => new THREE.ConeGeometry(0.1, 1.4, 4).translate(0, 0.7, 0), []);
  const greenGeo = useMemo(() => new THREE.ConeGeometry(0.18, 0.9, 5).translate(0, 0.45, 0), []);

  // roadside crop strips (skip near stations so the scenery there is clear)
  const crops = useMemo(() => {
    const w: Stalk[] = [];
    const g: Stalk[] = [];
    const rnd = seededRandom(5);
    for (let z = ROAD_START + 2; z < ROAD_END; z += 0.9) {
      const nearStation = STATIONS.some((s) => Math.abs(z - s.z) < 16);
      const sg = STATIONS.filter((s) => s.z + 16 < z).length;
      for (const side of [1, -1]) {
        if (nearStation || (sg >= 1 && sg <= 3) || sg === 5) continue;
        const wheatSide = Math.floor(z / 60) % 2 === (side > 0 ? 0 : 1);
        for (let off = 6; off < 16; off += 0.95) {
          const [x, , zz] = beside(z, side * (off + rnd() * 0.4));
          (wheatSide ? w : g).push({ x, z: zz, s: 0.8 + rnd() * 0.5, r: rnd() * Math.PI });
        }
      }
    }
    return { w, g };
  }, []);
  useInstances(wheat, crops.w);
  useInstances(greens, crops.g);

  const fencePosts = useMemo(() => {
    const out: [number, number, number, number][] = [];
    for (let z = ROAD_START; z < ROAD_END; z += 3) {
      for (const side of [1, -1]) {
        const [x, , zz] = beside(z, side * 4.6);
        out.push([x, zz, roadYaw(z), side]);
      }
    }
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Object3D();
    fencePosts.forEach(([x, z, yaw], i) => {
      m.position.set(x, 0.6, z);
      m.rotation.set(0, yaw, 0);
      m.updateMatrix();
      posts.current!.setMatrixAt(i, m.matrix);
    });
    posts.current!.instanceMatrix.needsUpdate = true;
  }, [fencePosts]);
  const rails = useMemo(
    () => [
      [4.6, 0.5],
      [4.6, 0.95],
      [-4.6, 0.5],
      [-4.6, 0.95],
    ].map(([off, y]) => ribbon(0.12, ROAD_START, ROAD_END, 0, off).translate(0, y, 0)),
    [],
  );

  return (
    <>
      <mesh geometry={verge} receiveShadow>
        <meshStandardMaterial map={grassTex([1, 1])} color="#c9e6a6" roughness={1} />
      </mesh>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial map={dirtTex([1, 1])} roughness={1} polygonOffset polygonOffsetFactor={-2} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={posts} args={[undefined, undefined, fencePosts.length]} castShadow>
        <boxGeometry args={[0.2, 1.2, 0.2]} />
        <meshStandardMaterial color="#8a5a2b" roughness={1} />
      </instancedMesh>
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#a0682f" roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <instancedMesh ref={wheat} args={[wheatGeo, wheatMat, crops.w.length]} receiveShadow />
      <instancedMesh ref={greens} args={[greenGeo, greenMat, crops.g.length]} receiveShadow />
    </>
  );
}

function RoadsideNetwork() {
  const curve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let z = ROAD_START + 4; z <= ROAD_END; z += 12) {
      const [x, , zz] = beside(z, -6.2);
      pts.push(new THREE.Vector3(x, 5.0 - Math.sin(((z - ROAD_START) / 12) * Math.PI) * 0.15, zz));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  const poles = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let z = ROAD_START + 4; z <= ROAD_END; z += 24) {
      const [x, , zz] = beside(z, -6.2);
      out.push([x, zz, roadYaw(z)]);
    }
    return out;
  }, []);
  const pkts = useRef<(THREE.Mesh | null)[]>([]);
  const colors = ["#f97316", "#22c55e", "#6366f1", "#22d3ee", "#facc15", "#f97316", "#22c55e", "#ef4444"];
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    pkts.current.forEach((m, i) => {
      if (!m) return;
      const back = i % 3 === 2;
      let u = (t * 0.018 + i / colors.length) % 1;
      if (back) u = 1 - u;
      m.position.copy(curve.getPointAt(u));
    });
  });
  return (
    <>
      <mesh>
        <tubeGeometry args={[curve, 400, 0.05, 5, false]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      {poles.map(([x, z, yaw], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={yaw}>
          <mesh position={[0, 2.6, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.16, 5.2, 6]} />
            <meshStandardMaterial color="#6b4423" />
          </mesh>
          <mesh position={[0, 5, 0]}>
            <boxGeometry args={[1.6, 0.12, 0.12]} />
            <meshStandardMaterial color="#6b4423" />
          </mesh>
        </group>
      ))}
      {colors.map((c, i) => (
        <mesh key={i} ref={(m) => { pkts.current[i] = m; }}>
          <boxGeometry args={[0.5, 0.4, 0.4]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

/* ================================================================== */
/* Building blocks                                                     */
/* ================================================================== */
type GProps = { position?: [number, number, number]; rotation?: number; scale?: number };

function Label({ text, href, position }: { text: string; href?: string; position: [number, number, number] }) {
  return (
    <Html position={position} center distanceFactor={22} zIndexRange={[20, 0]}>
      {href ? (
        <a className="label3d" href={href}>
          {text}
        </a>
      ) : (
        <span className="label3d">{text}</span>
      )}
    </Html>
  );
}

function prism(w: number, h: number, d: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

function House({ world, label, href, wall = "#f1dcb8", roofC = "#b3402f", ...g }: GProps & { world: React.MutableRefObject<World>; label?: string; href?: string; wall?: string; roofC?: string }) {
  const roof = useMemo(() => prism(6.4, 2.4, 5.4), []);
  const win = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a8d8ff", emissive: "#ffc94a", emissiveIntensity: 0 }), []);
  useFrame(() => (win.emissiveIntensity = world.current.night * 2.2));
  return (
    <group position={g.position} rotation-y={g.rotation ?? 0} scale={g.scale ?? 1}>
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.6, 3.2, 4.6]} />
        <meshStandardMaterial color={wall} roughness={0.9} />
      </mesh>
      <mesh geometry={roof} position={[0, 3.2, 0]} castShadow>
        <meshStandardMaterial color={roofC} roughness={0.8} flatShading />
      </mesh>
      <mesh position={[1.8, 4.2, -0.6]} castShadow>
        <boxGeometry args={[0.6, 1.6, 0.6]} />
        <meshStandardMaterial color="#7f3326" />
      </mesh>
      {[-1.5, 1.5].map((x) => (
        <mesh key={x} position={[x, 1.9, 2.31]} material={win}>
          <planeGeometry args={[1, 0.9]} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, 2.31]}>
        <planeGeometry args={[0.9, 1.8]} />
        <meshStandardMaterial color="#6b4423" />
      </mesh>
      {label && <Label text={label} href={href} position={[0, 6.4, 0]} />}
    </group>
  );
}

function Windmill({ label, ...g }: GProps & { label?: boolean }) {
  const blades = useRef<THREE.Group>(null);
  useFrame((_, dt) => blades.current && (blades.current.rotation.z += dt * 0.9));
  return (
    <group position={g.position} rotation-y={g.rotation ?? 0} scale={g.scale ?? 1}>
      <mesh position={[0, 4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.8, 1.6, 8, 8]} />
        <meshStandardMaterial color="#eadcc0" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 8.5, 0]} castShadow>
        <coneGeometry args={[1.2, 1.6, 8]} />
        <meshStandardMaterial color="#7b3f22" flatShading />
      </mesh>
      <group ref={blades} position={[0, 7.8, 1.25]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation-z={(i * Math.PI) / 2}>
            <mesh position={[0, 2.6, 0]} castShadow>
              <boxGeometry args={[0.18, 5.2, 0.12]} />
              <meshStandardMaterial color="#6b4423" />
            </mesh>
            <mesh position={[0.5, 2.9, 0.02]} castShadow>
              <boxGeometry args={[0.9, 4, 0.04]} />
              <meshStandardMaterial color="#fff6e4" roughness={1} />
            </mesh>
          </group>
        ))}
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.35, 0.35, 0.4, 12]} />
          <meshStandardMaterial color="#333" />
        </mesh>
      </group>
      {label && <Label text="ROUTER + FIREWALL" href="#skills" position={[0, 11.6, 0]} />}
    </group>
  );
}

function Barn({ label, href, ...g }: GProps & { label?: string; href?: string }) {
  const siren = useRef<THREE.MeshStandardMaterial>(null);
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-3.5, 0);
    s.lineTo(3.5, 0);
    s.lineTo(3.5, 3.4);
    s.lineTo(2.2, 5.0);
    s.lineTo(0, 5.8);
    s.lineTo(-2.2, 5.0);
    s.lineTo(-3.5, 3.4);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false });
    geo.translate(0, 0, -3);
    return geo;
  }, []);
  useFrame((s) => siren.current?.emissive.set(Math.sin(s.clock.elapsedTime * 4) > 0 ? "#22c55e" : "#ef4444"));
  return (
    <group position={g.position} rotation-y={g.rotation ?? 0} scale={g.scale ?? 1}>
      <mesh geometry={shape} castShadow receiveShadow>
        <meshStandardMaterial color="#b8352a" roughness={0.85} />
      </mesh>
      <group position={[0, 1.5, 3.02]}>
        <mesh>
          <planeGeometry args={[2.6, 3]} />
          <meshStandardMaterial color="#8f241b" />
        </mesh>
        {[0.86, -0.86].map((r) => (
          <mesh key={r} rotation-z={r} position={[0, 0, 0.01]}>
            <planeGeometry args={[0.2, 3.8]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
        ))}
      </group>
      <mesh position={[-2.6, 3.6, 3.05]}>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshStandardMaterial ref={siren} color="#111" emissive="#22c55e" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      {label && <Label text={label} href={href} position={[0, 7.4, 0]} />}
    </group>
  );
}

function Silo({ label, href, ...g }: GProps & { label?: string; href?: string }) {
  const leds = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useFrame((s) => leds.current.forEach((m, i) => m && (m.emissiveIntensity = Math.sin(s.clock.elapsedTime * 6 + i * 1.7) > 0 ? 2.5 : 0.2)));
  return (
    <group position={g.position} rotation-y={g.rotation ?? 0} scale={g.scale ?? 1}>
      <mesh position={[0, 4.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.8, 1.8, 9, 20]} />
        <meshStandardMaterial color="#c9d3d8" metalness={0.5} roughness={0.45} />
      </mesh>
      <mesh position={[0, 9, 0]} castShadow>
        <sphereGeometry args={[1.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#9fb0b8" metalness={0.6} roughness={0.4} />
      </mesh>
      {[2, 4, 6, 8].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[1.82, 0.05, 6, 32]} />
          <meshStandardMaterial color="#7d8f97" metalness={0.6} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[-0.8 + i * 0.4, 1.4, 1.82]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial
            ref={(m) => {
              leds.current[i] = m;
            }}
            color="#111"
            emissive={["#22c55e", "#22c55e", "#f59e0b", "#22c55e", "#22d3ee"][i]}
            toneMapped={false}
          />
        </mesh>
      ))}
      {label && <Label text={label} href={href} position={[0, 11.6, 0]} />}
    </group>
  );
}

function Wheel({ r, w, position, spin }: { r: number; w: number; position: [number, number, number]; spin?: React.MutableRefObject<THREE.Mesh[]> }) {
  return (
    <group position={position}>
      <mesh
        rotation-x={Math.PI / 2}
        castShadow
        ref={(m) => {
          if (m && spin && !spin.current.includes(m)) spin.current.push(m);
        }}
      >
        <cylinderGeometry args={[r, r, w, 14]} />
        <meshStandardMaterial color="#1f1f1f" roughness={0.9} flatShading />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, 0, w / 2 + 0.01]}>
        <cylinderGeometry args={[r * 0.45, r * 0.45, 0.04, 10]} />
        <meshStandardMaterial color="#f2c94c" />
      </mesh>
    </group>
  );
}

function HarvesterBody({ wheels, reel }: { wheels?: React.MutableRefObject<THREE.Mesh[]>; reel?: React.RefObject<THREE.Group | null> }) {
  return (
    <>
      <mesh position={[-2.6, 0.55, 0]} castShadow>
        <boxGeometry args={[0.9, 0.5, 3.4]} />
        <meshStandardMaterial color="#facc15" roughness={0.5} />
      </mesh>
      <group ref={reel} position={[-2.75, 1.1, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation-z={(i * Math.PI) / 4}>
            <boxGeometry args={[0.9, 0.06, 3.2]} />
            <meshStandardMaterial color="#a16207" />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 1.3, 0]} castShadow>
        <boxGeometry args={[3.6, 1.6, 2]} />
        <meshStandardMaterial color="#15803d" roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh position={[0.8, 2.6, 0]} castShadow>
        <boxGeometry args={[1.8, 1, 1.8]} />
        <meshStandardMaterial color="#166534" roughness={0.5} />
      </mesh>
      <mesh position={[-1, 2.6, 0]} castShadow>
        <boxGeometry args={[1.1, 1.1, 1.2]} />
        <meshStandardMaterial color="#bde3ff" transparent opacity={0.5} roughness={0.1} />
      </mesh>
      <mesh position={[-1, 3.2, 0]}>
        <boxGeometry args={[1.25, 0.1, 1.35]} />
        <meshStandardMaterial color="#14532d" />
      </mesh>
      <mesh position={[1.6, 3.2, 0.9]} rotation-z={-0.9} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 2.6, 8]} />
        <meshStandardMaterial color="#facc15" />
      </mesh>
      <Wheel r={0.85} w={0.5} position={[-0.8, 0.85, 1.05]} spin={wheels} />
      <Wheel r={0.85} w={0.5} position={[-0.8, 0.85, -1.05]} spin={wheels} />
      <Wheel r={0.5} w={0.35} position={[1.4, 0.5, 0.95]} spin={wheels} />
      <Wheel r={0.5} w={0.35} position={[1.4, 0.5, -0.95]} spin={wheels} />
    </>
  );
}

/* ================================================================== */
/* Hero vehicles + hero network                                        */
/* ================================================================== */
function HeroNetwork() {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-14.5, 4.6, -5),
        new THREE.Vector3(-7, 5.2, -3.5),
        new THREE.Vector3(-1.2, 3.6, -8.6),
        new THREE.Vector3(6, 5.2, -3.5),
        new THREE.Vector3(13, 5.4, -4.6),
        new THREE.Vector3(17.4, 6, -7.8),
      ]),
    [],
  );
  const packets = useRef<(THREE.Mesh | null)[]>([]);
  const bad = useRef<THREE.Mesh>(null);
  const colors = ["#f97316", "#22c55e", "#6366f1", "#22d3ee", "#f97316", "#22c55e"];
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    packets.current.forEach((m, i) => {
      if (!m) return;
      let u = (t * 0.12 + i * 0.25) % 1;
      if (i >= 4) u = 1 - u;
      m.position.copy(curve.getPointAt(u));
    });
    if (bad.current) {
      const c = (t * 0.16) % 1;
      bad.current.position.copy(curve.getPointAt(1 - Math.min(c / 0.6, 1) * 0.47));
      bad.current.scale.setScalar(c > 0.6 ? Math.max(0, 1 - (c - 0.6) * 8) : 1);
    }
  });
  return (
    <>
      <mesh>
        <tubeGeometry args={[curve, 120, 0.05, 6, false]} />
        <meshStandardMaterial color="#222" roughness={0.6} />
      </mesh>
      {[
        [-7, -3.5],
        [6, -3.5],
        [13, -4.6],
      ].map(([x, z]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh position={[0, 2.6, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.16, 5.2, 6]} />
            <meshStandardMaterial color="#6b4423" />
          </mesh>
          <mesh position={[0, 5, 0]} castShadow>
            <boxGeometry args={[1.6, 0.12, 0.12]} />
            <meshStandardMaterial color="#6b4423" />
          </mesh>
        </group>
      ))}
      {colors.map((c, i) => (
        <mesh key={i} ref={(m) => { packets.current[i] = m; }}>
          <boxGeometry args={i >= 4 ? [0.32, 0.32, 0.32] : [0.45, 0.36, 0.36]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={bad}>
        <boxGeometry args={[0.45, 0.36, 0.36]} />
        <meshStandardMaterial color="#ef4444" emissive="#ff0000" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      <Html position={[-1.2, 2.4, -8.2]} center distanceFactor={22} zIndexRange={[20, 0]}>
        <span className="drop3d">DROP 23/tcp</span>
      </Html>
    </>
  );
}

function HeroTractor({ world }: { world: React.MutableRefObject<World> }) {
  const g = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Mesh[]>([]);
  const lamp = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const smoke = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const x = ((t * 3.2) % (FIELD_X * 2 + 24)) - FIELD_X - 12;
    g.current?.position.set(x, Math.abs(Math.sin(t * 14)) * 0.03, TRACTOR_LANE);
    wheels.current.forEach((w) => (w.rotation.y -= dt * 4.5));
    if (lamp.current) lamp.current.intensity = world.current.night * 60;
    smoke.current.forEach((m, i) => {
      if (!m) return;
      const p = (t * 0.9 + i / 3) % 1;
      m.position.set(0.9 - p * 1.2, 2.6 + p * 1.6, 0.35);
      m.scale.setScalar(0.15 + p * 0.45);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.6 * (1 - p);
    });
  });
  return (
    <group ref={g}>
      <group position={[-3.4, 0, 0]}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <boxGeometry args={[2.6, 0.3, 1.6]} />
          <meshStandardMaterial color="#9a6a1f" />
        </mesh>
        {["#f97316", "#22c55e", "#6366f1"].map((c, i) => (
          <mesh key={c} position={[-0.8 + i * 0.8, 1.4, 0]} castShadow>
            <boxGeometry args={[0.7, 0.7, 0.7]} />
            <meshStandardMaterial color={c} roughness={0.6} />
          </mesh>
        ))}
        <Wheel r={0.45} w={0.3} position={[0, 0.45, 0.85]} spin={wheels} />
        <Wheel r={0.45} w={0.3} position={[0, 0.45, -0.85]} spin={wheels} />
      </group>
      <mesh position={[0.3, 1.15, 0]} castShadow>
        <boxGeometry args={[2.4, 0.8, 1.1]} />
        <meshStandardMaterial color="#c62828" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[1.25, 1.3, 0]} castShadow>
        <boxGeometry args={[1.1, 0.7, 1.0]} />
        <meshStandardMaterial color="#e53935" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[-0.3, 2.15, 0]} castShadow>
        <boxGeometry args={[1.2, 1.2, 1.15]} />
        <meshStandardMaterial color="#bde3ff" transparent opacity={0.45} roughness={0.1} metalness={0.3} />
      </mesh>
      <mesh position={[-0.3, 2.8, 0]} castShadow>
        <boxGeometry args={[1.35, 0.12, 1.3]} />
        <meshStandardMaterial color="#b71c1c" />
      </mesh>
      <mesh position={[0.9, 2.1, 0.35]}>
        <cylinderGeometry args={[0.07, 0.07, 1, 8]} />
        <meshStandardMaterial color="#333" metalness={0.6} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { smoke.current[i] = m; }}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#cfcfcf" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      ))}
      {[0.35, -0.35].map((z) => (
        <mesh key={z} position={[1.81, 1.35, z]}>
          <boxGeometry args={[0.04, 0.16, 0.22]} />
          <meshStandardMaterial color="#fff3b0" emissive="#fff3b0" emissiveIntensity={2} toneMapped={false} />
        </mesh>
      ))}
      <primitive object={target} position={[12, 0, 0]} />
      <spotLight ref={lamp} position={[1.9, 1.4, 0]} target={target} angle={0.45} penumbra={0.6} distance={22} color="#fff1c1" intensity={0} />
      <Wheel r={0.8} w={0.45} position={[-0.4, 0.8, 0.72]} spin={wheels} />
      <Wheel r={0.8} w={0.45} position={[-0.4, 0.8, -0.72]} spin={wheels} />
      <Wheel r={0.45} w={0.3} position={[1.35, 0.45, 0.62]} spin={wheels} />
      <Wheel r={0.45} w={0.3} position={[1.35, 0.45, -0.62]} spin={wheels} />
    </group>
  );
}

function HeroHarvester({ x }: { x: React.MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Mesh[]>([]);
  const reel = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    x.current = FIELD_X + 8 - ((t * 2.1) % (FIELD_X * 2 + 16));
    g.current?.position.set(x.current, Math.abs(Math.sin(t * 10)) * 0.025, HARVEST_ROW);
    wheels.current.forEach((w) => (w.rotation.y += dt * 3));
    if (reel.current) reel.current.rotation.z += dt * 3;
  });
  return (
    <group ref={g}>
      <HarvesterBody wheels={wheels} reel={reel} />
      <Html position={[0, 4.6, 0]} center distanceFactor={22} zIndexRange={[20, 0]}>
        <span className="tag3d">REPO HARVESTER</span>
      </Html>
    </group>
  );
}

function Clouds() {
  const g = useRef<THREE.Group>(null);
  const puffs = useMemo(() => {
    const rnd = seededRandom(3);
    const out: [number, number, number][] = [
      [-40, 26, -60],
      [10, 30, -75],
      [45, 24, -55],
    ];
    for (let z = 40; z < ROAD_END + 120; z += 45) out.push([-70 + rnd() * 140, 26 + rnd() * 12, z + rnd() * 20]);
    return out;
  }, []);
  useFrame((_, dt) => {
    g.current?.children.forEach((c) => {
      c.position.x += dt * 1.2;
      if (c.position.x > 110) c.position.x = -110;
    });
  });
  return (
    <group ref={g}>
      {puffs.map((p, i) => (
        <group key={i} position={p}>
          {[
            [0, 0, 0, 4],
            [3.6, -0.6, 0.5, 3],
            [-3.4, -0.8, 0, 2.8],
            [1.4, 1.6, -0.4, 2.6],
          ].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x, y, z]}>
              <icosahedronGeometry args={[r, 1]} />
              <meshStandardMaterial color="#ffffff" flatShading roughness={1} transparent opacity={0.92} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ================================================================== */
/* Stations along the road                                             */
/* ================================================================== */
function Arch({ title, sub }: { title: string; sub: string }) {
  return (
    <group>
      {[3.9, -3.9].map((x) => (
        <mesh key={x} position={[x, 3, 0]} castShadow>
          <boxGeometry args={[0.4, 6, 0.4]} />
          <meshStandardMaterial color="#5e3a17" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 6.1, 0]} castShadow>
        <boxGeometry args={[8.6, 0.35, 0.35]} />
        <meshStandardMaterial color="#5e3a17" />
      </mesh>
      <mesh position={[0, 5.0, 0]} castShadow>
        <boxGeometry args={[6.4, 1.7, 0.18]} />
        <meshStandardMaterial color="#9b6a35" roughness={1} />
      </mesh>
      <Html transform position={[0, 5.0, -0.12]} rotation-y={Math.PI} distanceFactor={5.5} zIndexRange={[10, 0]}>
        <div className="arch3d">
          <b>{title}</b>
          <span>{sub}</span>
        </div>
      </Html>
    </group>
  );
}

function Sunflowers({ at }: { at: [number, number, number][] }) {
  return (
    <>
      {at.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 2.2, 5]} />
            <meshStandardMaterial color="#3f7d27" />
          </mesh>
          <mesh position={[0, 2.25, 0.05]} rotation-x={-1.3}>
            <cylinderGeometry args={[0.42, 0.42, 0.08, 12]} />
            <meshStandardMaterial color="#facc15" />
          </mesh>
          <mesh position={[0, 2.28, 0.0]} rotation-x={-1.3}>
            <cylinderGeometry args={[0.2, 0.2, 0.1, 10]} />
            <meshStandardMaterial color="#5b3a1a" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Plot({ position, height, color, label }: { position: [number, number, number]; height: number; color: string; label?: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const out: Stalk[] = [];
    const rnd = seededRandom(Math.round(height * 100) + 3);
    for (let x = -3; x <= 3; x += 0.6) for (let z = -2.5; z <= 2.5; z += 0.6) out.push({ x: x + (rnd() - 0.5) * 0.2, z: z + (rnd() - 0.5) * 0.2, s: height * (0.8 + rnd() * 0.4), r: rnd() * 3 });
    return out;
  }, [height]);
  useInstances(ref, items);
  const mat = useSwayMaterial(color);
  const geo = useMemo(() => new THREE.ConeGeometry(0.14, 1, 5).translate(0, 0.5, 0), []);
  return (
    <group position={position}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[7, 6]} />
        <meshStandardMaterial color="#6e4524" roughness={1} />
      </mesh>
      <instancedMesh ref={ref} args={[geo, mat, items.length]} />
      {label && <Label text={label} position={[0, 3.2, 0]} />}
    </group>
  );
}

function MarketStall() {
  const colors = ["#f59e0b", "#16a34a", "#dc2626", "#ea580c", "#7c3aed"];
  return (
    <group>
      {[
        [-2.4, -1.4],
        [2.4, -1.4],
        [-2.4, 1.4],
        [2.4, 1.4],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.6, z]} castShadow>
          <boxGeometry args={[0.18, 3.2, 0.18]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-2.45 + i * 0.7, 3.35, 0]} rotation-x={0.12} castShadow>
          <boxGeometry args={[0.7, 0.12, 3.6]} />
          <meshStandardMaterial color={i % 2 ? "#ffffff" : "#ef4444"} />
        </mesh>
      ))}
      <mesh position={[0, 0.55, 1.2]} castShadow receiveShadow>
        <boxGeometry args={[5, 1.1, 1]} />
        <meshStandardMaterial color="#8a5a2b" />
      </mesh>
      {colors.map((c, i) => (
        <mesh key={c} position={[-1.9 + i * 0.95, 1.45, 1.2]} castShadow>
          <boxGeometry args={[0.7, 0.7, 0.7]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
      <Label text="SEED STORE · 5 skill packets" href="#skills" position={[0, 4.6, 0]} />
    </group>
  );
}

function HayBales({ at }: { at: [number, number, number][] }) {
  return (
    <>
      {at.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y + 0.8, z]} rotation-z={Math.PI / 2} rotation-y={i} castShadow receiveShadow>
          <cylinderGeometry args={[0.8, 0.8, 1.3, 16]} />
          <meshStandardMaterial color="#e2b04a" roughness={1} />
        </mesh>
      ))}
    </>
  );
}

function Trophy() {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => g.current && (g.current.rotation.y += dt * 0.6));
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#facc15", metalness: 0.9, roughness: 0.25, emissive: "#a16207", emissiveIntensity: 0.35 }), []);
  return (
    <group>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[2, 1.6, 2]} />
        <meshStandardMaterial color="#e5e7eb" />
      </mesh>
      <group ref={g} position={[0, 1.6, 0]}>
        <mesh position={[0, 0.2, 0]} material={gold}>
          <cylinderGeometry args={[0.6, 0.7, 0.4, 16]} />
        </mesh>
        <mesh position={[0, 0.9, 0]} material={gold}>
          <cylinderGeometry args={[0.15, 0.2, 1, 10]} />
        </mesh>
        <mesh position={[0, 2.1, 0]} material={gold} castShadow>
          <cylinderGeometry args={[1, 0.35, 1.6, 20]} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} position={[s * 1.05, 2.2, 0]} rotation-z={Math.PI / 2} material={gold}>
            <torusGeometry args={[0.38, 0.08, 8, 16, Math.PI]} />
          </mesh>
        ))}
      </group>
      <pointLight position={[0, 4, 1.5]} intensity={6} distance={8} color="#fde68a" />
    </group>
  );
}

function Mailbox3D() {
  return (
    <group>
      <mesh position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[0.2, 1.8, 0.2]} />
        <meshStandardMaterial color="#5e3a17" />
      </mesh>
      <mesh position={[0, 2, 0]} castShadow>
        <boxGeometry args={[1.4, 0.8, 0.8]} />
        <meshStandardMaterial color="#374151" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0.75, 2.4, 0.3]}>
        <boxGeometry args={[0.08, 0.7, 0.08]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
    </group>
  );
}

function Scarecrow() {
  return (
    <group>
      <mesh position={[0, 1.4, 0]} castShadow>
        <boxGeometry args={[0.15, 2.8, 0.15]} />
        <meshStandardMaterial color="#6b4423" />
      </mesh>
      <mesh position={[0, 2.1, 0]} castShadow>
        <boxGeometry args={[2, 0.12, 0.12]} />
        <meshStandardMaterial color="#6b4423" />
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[0.9, 1, 0.4]} />
        <meshStandardMaterial color="#2563eb" />
      </mesh>
      <mesh position={[0, 2.65, 0]} castShadow>
        <sphereGeometry args={[0.35, 10, 10]} />
        <meshStandardMaterial color="#e9c77b" />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow>
        <coneGeometry args={[0.55, 0.5, 10]} />
        <meshStandardMaterial color="#a16207" />
      </mesh>
    </group>
  );
}

/** Place children at a station, in the road's local frame (+z ahead, +x = driver's left). */
function AtStation({ z, children }: { z: number; children: React.ReactNode }) {
  return (
    <group position={[roadX(z), 0, z]} rotation-y={roadYaw(z)}>
      {children}
    </group>
  );
}

function Stations({ world }: { world: React.MutableRefObject<World> }) {
  const [s0, s1, s2, s3, s4, s5] = STATIONS;
  return (
    <>
      {STATIONS.map((s) => (
        <AtStation key={s.id} z={s.z}>
          <Arch title={s.title} sub={s.sub} />
        </AtStation>
      ))}

      {/* 01 Farmhouse: Rajeev's profile */}
      <AtStation z={s0.z + 6}>
        <House world={world} position={[13, 0, 4]} rotation={-Math.PI / 2 + 0.3} label="PLAYER: RAJEEV" href="#farmhouse" />
        <group position={[-9, 0, 2]}>
          <Scarecrow />
        </group>
        <Sunflowers at={[[-7, 0, 8], [-8, 0, 9], [-9.5, 0, 7.5], [-7.5, 0, 10.5], [-10, 0, 10]]} />
      </AtStation>

      {/* 02 Seasons: crops at three growth stages */}
      <AtStation z={s1.z + 6}>
        <Plot position={[-11, 0, -6]} height={0.25} color="#8b5e34" />
        <Plot position={[-11, 0, 4]} height={0.7} color="#65a30d" />
        <Plot position={[-11, 0, 14]} height={1.5} color="#e0b84c" />
        <Windmill position={[14, 0, 8]} rotation={-Math.PI / 2} />
      </AtStation>

      {/* 03 Seed store: skills */}
      <AtStation z={s2.z + 6}>
        <group position={[11, 0, 4]} rotation-y={-Math.PI / 2}>
          <MarketStall />
        </group>
        <Barn position={[-14, 0, 6]} rotation={Math.PI / 2} scale={0.7} label="TOOL SHED" href="#skills" />
      </AtStation>

      {/* 04 Harvest: projects in the silo */}
      <AtStation z={s3.z + 6}>
        <Silo position={[-11, 0, 5]} label="SILO · 80 REPOS" href="#harvest" />
        <Silo position={[-15, 0, 9]} scale={0.8} />
        <group position={[11, 0, 4]} rotation-y={Math.PI / 2}>
          <HarvesterBody />
        </group>
        <HayBales at={[[8, 0, 12], [10, 0, 13], [12, 0, 12], [9, 1.5, 12.5], [11, 1.5, 12.5], [-8, 0, 14], [-10, 0, 15]]} />
      </AtStation>

      {/* 05 Trophy shed */}
      <AtStation z={s4.z + 6}>
        <Barn position={[-13, 0, 6]} rotation={Math.PI / 2} label="TROPHY SHED · CVE-2025-67485" href="#trophies" />
        <group position={[10, 0, 5]}>
          <Trophy />
        </group>
      </AtStation>

      {/* 06 Mailbox: the road ends at Rajeev's house */}
      <AtStation z={s5.z + 6}>
        <group position={[-5.5, 0, 6]}>
          <Mailbox3D />
        </group>
        <Label text="📮 MESSAGES ARRIVE HERE" position={[-5.5, 3.6, 6]} />
      </AtStation>
      <AtStation z={ROAD_END + 22}>
        <group rotation-y={Math.PI}>
          <DreamHome world={world} />
        </group>
      </AtStation>
    </>
  );
}

/* ================================================================== */
/* Rajeev's journey: landmark buildings beside the road                */
/* ================================================================== */
export const JOURNEY = [
  { id: "college", z: STATIONS[0].z + 40, side: 1, icon: "🎓", sign: "ITM GIDA", year: "2021 – 2025", title: "ITM GIDA, Gorakhpur", line: "B.Tech CSE · where the journey started" },
  { id: "redteam", z: STATIONS[1].z + 38, side: -1, icon: "🛡️", sign: "Red Team · Airtel", year: "Nov 2024 – Feb 2025", title: "Red Team Intern · Airtel", line: "OWASP Top 10 testing, recon & reports" },
  { id: "airtel", z: STATIONS[1].z + 82, side: 1, icon: "📡", sign: "Airtel", year: "Jun 2025 → now", title: "SOC Analyst · Airtel", line: "QRadar · CrowdStrike Falcon · Cortex XSOAR" },
];

/** Which stretch of road a z is on: 0 = before the first stop, 1 = farmhouse→seasons, … */
function segOf(z: number) {
  return STATIONS.filter((s) => s.z + 16 < z).length;
}

type FacadeOpts = { cols: number; rows: number; wall: string; win: string; frame?: string; band?: string; text?: string; textColor?: string; stripes?: string };
function facade(o: FacadeOpts) {
  const W = 1024;
  const H = 512;
  const day = document.createElement("canvas");
  const lit = document.createElement("canvas");
  day.width = lit.width = W;
  day.height = lit.height = H;
  const a = day.getContext("2d")!;
  const b = lit.getContext("2d")!;
  a.fillStyle = o.wall;
  a.fillRect(0, 0, W, H);
  b.fillStyle = "#000";
  b.fillRect(0, 0, W, H);
  const top = o.text ? 90 : 20;
  if (o.text) {
    a.fillStyle = o.band ?? o.wall;
    a.fillRect(0, 0, W, 80);
    a.fillStyle = o.textColor ?? "#7f1d1d";
    a.font = `bold ${o.text.length < 14 ? 66 : 46}px Inter, Arial, sans-serif`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    a.fillText(o.text, W / 2, 42);
    b.fillStyle = o.textColor ?? "#fff";
    b.font = a.font;
    b.textAlign = "center";
    b.textBaseline = "middle";
    b.fillText(o.text, W / 2, 42);
  }
  const cw = W / o.cols;
  const rh = (H - top - 10) / o.rows;
  const rnd = seededRandom(o.cols * 31 + o.rows);
  for (let r = 0; r < o.rows; r++)
    for (let c = 0; c < o.cols; c++) {
      const x = c * cw + cw * 0.18;
      const y = top + r * rh + rh * 0.2;
      if (o.frame) {
        a.fillStyle = o.frame;
        a.fillRect(x - 5, y - 5, cw * 0.64 + 10, rh * 0.6 + 10);
      }
      a.fillStyle = o.win;
      a.fillRect(x, y, cw * 0.64, rh * 0.6);
      if (rnd() > 0.35) {
        b.fillStyle = rnd() > 0.5 ? "#ffd98a" : "#fff1c9";
        b.fillRect(x, y, cw * 0.64, rh * 0.6);
      }
    }
  if (o.stripes) {
    a.fillStyle = o.stripes;
    for (const sx of [0.3, 0.7]) a.fillRect(W * sx - 14, top, 28, H - top);
  }
  const t1 = new THREE.CanvasTexture(day);
  const t2 = new THREE.CanvasTexture(lit);
  t1.colorSpace = t2.colorSpace = THREE.SRGBColorSpace;
  t1.anisotropy = t2.anisotropy = 4;
  return [t1, t2] as const;
}

/** A box whose front/back/sides show a facade texture and glow at night. */
function Block({ size, position, opts, world, roof = "#d6d3d1" }: { size: [number, number, number]; position: [number, number, number]; opts: FacadeOpts; world: React.MutableRefObject<World>; roof?: string }) {
  const mats = useMemo(() => {
    const [map, glow] = facade(opts);
    const side = new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0, roughness: 0.8 });
    const top = new THREE.MeshStandardMaterial({ color: roof, roughness: 1 });
    return [side, side, top, top, side, side];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(() => {
    (mats[0] as THREE.MeshStandardMaterial).emissiveIntensity = world.current.night * 1.1;
  });
  return (
    <mesh position={[position[0], position[1] + size[1] / 2, position[2]]} material={mats} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

function Glow({ size, position, color, world, min = 0.4 }: { size: [number, number, number]; position: [number, number, number]; color: string; world: React.MutableRefObject<World>; min?: number }) {
  const m = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((s) => {
    if (m.current) m.current.emissiveIntensity = min + world.current.night * 2 + Math.sin(s.clock.elapsedTime * 2) * 0.15;
  });
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial ref={m} color={color} emissive={color} emissiveIntensity={1} toneMapped={false} />
    </mesh>
  );
}

/** A milestone post at the road edge: big year + title. */
function MileSign({ year, title, icon }: { year: string; title: string; icon: string }) {
  return (
    <group>
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} position={[x, 1.3, 0]} castShadow>
          <boxGeometry args={[0.22, 2.6, 0.22]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      ))}
      <mesh position={[0, 2.5, 0]} castShadow>
        <boxGeometry args={[3.6, 1.5, 0.16]} />
        <meshStandardMaterial color="#8a5a2b" />
      </mesh>
      <Html transform position={[0, 2.5, 0.1]} distanceFactor={4.2} zIndexRange={[10, 0]} className="mile3d">
        <span>{icon}</span>
        <b>{year}</b>
        <i>{title}</i>
      </Html>
    </group>
  );
}

function Billboard({ url, width, height }: { url: string; width: number; height: number }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const t = new THREE.TextureLoader().load(url, (tt) => {
      tt.colorSpace = THREE.SRGBColorSpace;
      setTex(tt);
    });
    return () => t.dispose();
  }, [url]);
  return (
    <group>
      {[-width / 2 + 0.4, width / 2 - 0.4].map((x) => (
        <mesh key={x} position={[x, 1.6, -0.1]} castShadow>
          <boxGeometry args={[0.25, 3.2, 0.25]} />
          <meshStandardMaterial color="#374151" />
        </mesh>
      ))}
      <mesh position={[0, 3.2 + height / 2, -0.12]} castShadow>
        <boxGeometry args={[width + 0.4, height + 0.4, 0.15]} />
        <meshStandardMaterial color="#7f1d1d" />
      </mesh>
      <mesh position={[0, 3.2 + height / 2, 0]}>
        <planeGeometry args={[width, height]} />
        {tex ? <meshBasicMaterial map={tex} toneMapped={false} /> : <meshStandardMaterial color="#e5e7eb" />}
      </mesh>
    </group>
  );
}

function College({ world }: { world: React.MutableRefObject<World> }) {
  return (
    <group>
      {/* lawn + path */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 9]} receiveShadow>
        <planeGeometry args={[40, 16]} />
        <meshStandardMaterial color="#5fb53a" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[2, 0.04, 10]} receiveShadow>
        <planeGeometry args={[3, 20]} />
        <meshStandardMaterial color="#cfc6b4" roughness={1} />
      </mesh>
      <Block world={world} size={[24, 10, 8]} position={[2, 0, 0]} opts={{ cols: 9, rows: 4, wall: "#f4f1ea", win: "#3b4252", frame: "#9f1d2b", band: "#f4f1ea", text: "INSTITUTE OF TECHNOLOGY AND MANAGEMENT GORAKHPUR", textColor: "#1f2a5a", stripes: "#9f1d2b" }} />
      <Block world={world} size={[9, 7.5, 11]} position={[-14, 0, 1.5]} opts={{ cols: 4, rows: 3, wall: "#ece7dc", win: "#3b4252", frame: "#9f1d2b" }} />
      {/* red entrance portico */}
      <mesh position={[2, 2, 4.6]} castShadow>
        <boxGeometry args={[6, 0.5, 1.6]} />
        <meshStandardMaterial color="#9f1d2b" />
      </mesh>
      {[-0.6, 4.6].map((x) => (
        <mesh key={x} position={[x, 1, 5.1]} castShadow>
          <boxGeometry args={[0.4, 2, 0.4]} />
          <meshStandardMaterial color="#9f1d2b" />
        </mesh>
      ))}
      {/* hedges + small trees on the lawn */}
      {[-14, -8, 8, 13].map((x) => (
        <mesh key={x} position={[x, 0.5, 8]} castShadow>
          <boxGeometry args={[4.5, 1, 1.2]} />
          <meshStandardMaterial color="#2f7d32" roughness={1} />
        </mesh>
      ))}
      {[-17, -11, 16].map((x) => (
        <group key={x} position={[x, 0, 13]}>
          <mesh position={[0, 1, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 2, 6]} />
            <meshStandardMaterial color="#6b4423" />
          </mesh>
          <mesh position={[0, 2.6, 0]} castShadow>
            <coneGeometry args={[1.3, 2.8, 7]} />
            <meshStandardMaterial color="#2e7d32" roughness={1} flatShading />
          </mesh>
        </group>
      ))}
      {/* photo hoarding facing the road */}
      <group position={[-6, 0, 15]} rotation-y={-0.15}>
        <Billboard url="/journey/itm-gorakhpur.jpg" width={8.9} height={4} />
      </group>
      <Label text="🎓 ITM GIDA · B.TECH CSE · 2021–25" href="#seasons" position={[2, 12.5, 0]} />
    </group>
  );
}

function RedTeamLab({ world }: { world: React.MutableRefObject<World> }) {
  const dish = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (dish.current) dish.current.rotation.y += dt * 0.8;
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 6]} receiveShadow>
        <planeGeometry args={[26, 16]} />
        <meshStandardMaterial color="#6b7280" roughness={1} />
      </mesh>
      <Block world={world} size={[15, 7, 9]} position={[0, 0, 0]} roof="#374151" opts={{ cols: 6, rows: 2, wall: "#2b2f36", win: "#7f1d1d", frame: "#111827", band: "#111827", text: "RED TEAM LAB", textColor: "#ef4444" }} />
      <Glow size={[15.2, 0.25, 9.2]} position={[0, 7.1, 0]} color="#ef4444" world={world} />
      <Glow size={[0.2, 6.6, 0.2]} position={[-7.55, 3.5, 4.55]} color="#ef4444" world={world} />
      <Glow size={[0.2, 6.6, 0.2]} position={[7.55, 3.5, 4.55]} color="#ef4444" world={world} />
      <group ref={dish} position={[4, 7.2, -1]}>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 1.2, 6]} />
          <meshStandardMaterial color="#9ca3af" />
        </mesh>
        <mesh position={[0, 1.4, 0.3]} rotation-x={-0.9}>
          <coneGeometry args={[1.1, 0.5, 16, 1, true]} />
          <meshStandardMaterial color="#e5e7eb" side={THREE.DoubleSide} />
        </mesh>
      </group>
      <mesh position={[-4, 9, -2]}>
        <cylinderGeometry args={[0.07, 0.07, 4, 6]} />
        <meshStandardMaterial color="#9ca3af" />
      </mesh>
      <Glow size={[0.3, 0.3, 0.3]} position={[-4, 11.1, -2]} color="#ef4444" world={world} min={1} />
      <Label text="🛡️ AIRTEL · RED TEAM" href="#seasons" position={[0, 9.8, 0]} />
    </group>
  );
}

function SocTower({ world }: { world: React.MutableRefObject<World> }) {
  const ring = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ring.current) ring.current.rotation.y = s.clock.elapsedTime * 0.5;
  });
  const glass = { cols: 7, rows: 9, wall: "#cbd5e1", win: "#1e3a5f", frame: "#94a3b8" };
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 8]} receiveShadow>
        <planeGeometry args={[34, 18]} />
        <meshStandardMaterial color="#9ca3af" roughness={1} />
      </mesh>
      <Block world={world} size={[22, 6, 13]} position={[0, 0, 0]} opts={{ cols: 10, rows: 2, wall: "#e2e8f0", win: "#1e3a5f", frame: "#94a3b8", band: "#dc2626", text: "AIRTEL", textColor: "#ffffff" }} />
      <Block world={world} size={[11, 22, 10]} position={[-3, 6, -1]} opts={glass} roof="#64748b" />
      <Glow size={[11.2, 1, 10.2]} position={[-3, 27.6, -1]} color="#dc2626" world={world} min={0.6} />
      {/* rooftop antenna with a spinning packet ring */}
      <mesh position={[-3, 31, -1]}>
        <cylinderGeometry args={[0.1, 0.15, 5, 6]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      <group ref={ring} position={[-3, 31.5, -1]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 1.6, 0, Math.sin((i * Math.PI) / 2) * 1.6]}>
            <boxGeometry args={[0.4, 0.4, 0.4]} />
            <meshStandardMaterial color={["#22d3ee", "#a3e635", "#facc15", "#f472b6"][i]} emissive={["#22d3ee", "#a3e635", "#facc15", "#f472b6"][i]} emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {/* satellite dishes */}
      {[5, 8].map((x) => (
        <mesh key={x} position={[x, 6.9, -3]} rotation-x={-0.8}>
          <coneGeometry args={[0.9, 0.4, 16, 1, true]} />
          <meshStandardMaterial color="#f8fafc" side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* flag poles at the entrance */}
      {[6, 8, 10].map((x, i) => (
        <group key={x} position={[x, 0, 9]}>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 5, 6]} />
            <meshStandardMaterial color="#e5e7eb" />
          </mesh>
          <mesh position={[0.6, 4.5, 0]}>
            <boxGeometry args={[1.2, 0.7, 0.04]} />
            <meshStandardMaterial color={["#dc2626", "#f8fafc", "#16a34a"][i]} />
          </mesh>
        </group>
      ))}
      <Label text="📡 AIRTEL" href="#seasons" position={[-3, 34.5, -1]} />
    </group>
  );
}

function Journey({ world }: { world: React.MutableRefObject<World> }) {
  const Building = { college: College, redteam: RedTeamLab, airtel: SocTower } as const;
  return (
    <>
      {JOURNEY.map((j) => {
        const B = Building[j.id as keyof typeof Building];
        return (
          <group key={j.id}>
            <AtStation z={j.z}>
              <group position={[j.side * 24, 0, 0]} rotation-y={(-j.side * Math.PI) / 2}>
                <B world={world} />
              </group>
            </AtStation>
            <AtStation z={j.z - 16}>
              <group position={[j.side * 6.4, 0, 0]} rotation-y={Math.PI + j.side * 0.35}>
                <MileSign year={j.year} title={j.sign} icon={j.icon} />
              </group>
            </AtStation>
          </group>
        );
      })}
    </>
  );
}

/* ================================================================== */
/* Each stretch of road gets its own landscape                         */
/* ================================================================== */
function Biomes({ world }: { world: React.MutableRefObject<World> }) {
  const hedge = useRef<THREE.InstancedMesh>(null);
  const pole = useRef<THREE.InstancedMesh>(null);
  const lamp = useRef<THREE.InstancedMesh>(null);
  const trunk = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const fruit = useRef<THREE.InstancedMesh>(null);
  const stem = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null);

  const d = useMemo(() => {
    const hedges: Stalk[] = [];
    const lamps: Stalk[] = [];
    const trees: Stalk[] = [];
    const fruits: Stalk[] = [];
    const flowers: Stalk[] = [];
    const rnd = seededRandom(21);
    const clear = (z: number) => STATIONS.some((s) => Math.abs(z - s.z) < 16);
    for (let z = ROAD_START + 4; z < ROAD_END; z += 1) {
      if (clear(z)) continue;
      const sg = segOf(z);
      for (const side of [1, -1]) {
        if (sg === 1 || sg === 2) {
          // campus / city: trimmed hedges and street lamps
          const [x, , zz] = beside(z, side * 6.2);
          hedges.push({ x, z: zz, s: 1, r: roadYaw(z) });
          if (Math.round(z) % 12 === 0) {
            const [lx, , lz] = beside(z, side * 5.3);
            lamps.push({ x: lx, z: lz, s: 1, r: 0 });
          }
        } else if (sg === 3 && Math.round(z) % 4 === 0) {
          // orchard
          for (let off = 8; off <= 24; off += 4) {
            const [x, , zz] = beside(z + rnd() * 0.6, side * off);
            const s = 0.85 + rnd() * 0.4;
            trees.push({ x, z: zz, s, r: rnd() * 6 });
            fruits.push({ x, z: zz, s, r: rnd() * 6 });
          }
        } else if (sg === 5) {
          // sunflower fields
          for (let off = 6.2; off < 15; off += 1.1) {
            const [x, , zz] = beside(z + rnd() * 0.5, side * (off + rnd() * 0.3));
            flowers.push({ x, z: zz, s: 0.85 + rnd() * 0.35, r: roadYaw(z) + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (rnd() - 0.5) * 0.6 });
          }
        }
      }
    }
    return { hedges, lamps, trees, fruits, flowers };
  }, []);
  useInstances(hedge, d.hedges);
  useInstances(pole, d.lamps);
  useInstances(lamp, d.lamps);
  useInstances(trunk, d.trees);
  useInstances(crown, d.trees);
  useInstances(fruit, d.fruits);
  useInstances(stem, d.flowers);
  useInstances(head, d.flowers);

  const geo = useMemo(
    () => ({
      hedge: new THREE.BoxGeometry(1.05, 0.9, 1).translate(0, 0.45, 0),
      pole: new THREE.CylinderGeometry(0.07, 0.09, 3.6, 6).translate(0, 1.8, 0),
      lamp: new THREE.BoxGeometry(0.5, 0.22, 0.5).translate(0, 3.65, 0),
      trunk: new THREE.CylinderGeometry(0.15, 0.2, 1.4, 6).translate(0, 0.7, 0),
      crown: new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.3, 0),
      fruit: (() => {
        const g = new THREE.BufferGeometry();
        const parts = [
          [0.9, 2.4, 0.5],
          [-0.7, 2.0, 0.8],
          [0.2, 2.9, -0.9],
          [-0.8, 2.6, -0.5],
          [0.6, 1.8, -0.7],
        ].map(([x, y, z]) => new THREE.SphereGeometry(0.16, 6, 5).translate(x, y, z));
        return mergeGeometries(parts) ?? g;
      })(),
      stem: new THREE.CylinderGeometry(0.04, 0.05, 1.6, 4).translate(0, 0.8, 0),
      head: new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10).rotateZ(Math.PI / 2).translate(0, 1.65, 0),
    }),
    [],
  );
  useFrame(() => {
    if (lampMat.current) lampMat.current.emissiveIntensity = 0.2 + world.current.night * 3;
  });

  const pond = beside(STATIONS[4].z + 45, -24);
  return (
    <>
      <instancedMesh ref={hedge} args={[geo.hedge, undefined, d.hedges.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#2f7d32" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={pole} args={[geo.pole, undefined, d.lamps.length]} castShadow>
        <meshStandardMaterial color="#374151" />
      </instancedMesh>
      <instancedMesh ref={lamp} args={[geo.lamp, undefined, d.lamps.length]}>
        <meshStandardMaterial ref={lampMat} color="#fff3c4" emissive="#ffd27a" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={trunk} args={[geo.trunk, undefined, d.trees.length]} castShadow>
        <meshStandardMaterial color="#6b4423" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crown} args={[geo.crown, undefined, d.trees.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#3f8f3a" roughness={1} flatShading />
      </instancedMesh>
      <instancedMesh ref={fruit} args={[geo.fruit, undefined, d.fruits.length]}>
        <meshStandardMaterial color="#e53935" roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={stem} args={[geo.stem, undefined, d.flowers.length]}>
        <meshStandardMaterial color="#4d7c0f" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={head} args={[geo.head, undefined, d.flowers.length]} castShadow>
        <meshStandardMaterial color="#facc15" roughness={0.8} />
      </instancedMesh>
      {/* pond with a jetty on the sunflower stretch */}
      <mesh rotation-x={-Math.PI / 2} position={[pond[0], 0.05, pond[2]]}>
        <circleGeometry args={[9, 32]} />
        <meshStandardMaterial color="#3b82c4" roughness={0.15} metalness={0.4} />
      </mesh>
      <mesh position={[pond[0] + 6, 0.25, pond[2]]}>
        <boxGeometry args={[6, 0.2, 1.4]} />
        <meshStandardMaterial color="#8a5a2b" />
      </mesh>
    </>
  );
}

/* ================================================================== */
/* Misty rainforest on both sides of the road                          */
/* ================================================================== */
function mistTex() {
  return canvasTex("mist-soft", 256, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.5, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  }, [1, 1]);
}
function woodTex() {
  return canvasTex("planks", 256, (c, s, rnd) => {
    c.fillStyle = "#9a5a2c";
    c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      c.fillStyle = `hsl(25, ${45 + rnd() * 15}%, ${30 + rnd() * 12}%)`;
      c.fillRect(0, y, s, 15);
      c.fillStyle = "rgba(40,20,8,0.6)";
      c.fillRect(0, y + 15, s, 1);
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = "rgba(60,30,10,0.25)";
        c.beginPath();
        const x = rnd() * s;
        c.moveTo(x, y + 2);
        c.lineTo(x + 30 + rnd() * 40, y + 2 + rnd() * 10);
        c.stroke();
      }
    }
  }, [1, 1]);
}
function simpleCrown() {
  const blobs = [
    [0, 0, 0, 1.4],
    [0.9, -0.25, 0.2, 1.0],
    [-0.8, -0.2, -0.3, 1.05],
    [0.1, 0.6, -0.5, 0.9],
  ].map(([x, y, z, r]) => lumpy(new THREE.IcosahedronGeometry(r, 1), 0.2, 2).translate(x, y, z).toNonIndexed());
  const g = mergeGeometries(blobs)!;
  const p = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = THREE.MathUtils.clamp((p.getY(i) + 1.5) / 3, 0, 1);
    const sh = 0.5 + k * 0.6;
    col.push(sh, sh, sh);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** n long drooping leaves radiating from the top, merged into one geometry. */
function frondGeometry(n: number, len: number, wid: number, droop: number, lift = 0.3) {
  const leaves: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(len, wid, 6, 1).translate(len / 2, 0, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k);
      const t = x / len;
      p.setY(k, x * lift - t * t * droop);
      p.setZ(k, p.getY(k) === 0 ? p.getZ(k) : p.getZ(k));
    }
    g.rotateX(Math.PI / 2);
    // re-apply the bend in world-up after laying the leaf flat
    const q = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < q.count; k++) {
      const x = q.getX(k);
      const t = x / len;
      q.setY(k, x * lift - t * t * droop);
    }
    g.rotateY((i / n) * Math.PI * 2 + (i % 2) * 0.3);
    leaves.push(g.toNonIndexed());
  }
  const m = mergeGeometries(leaves)!;
  m.computeVertexNormals();
  return m;
}

function Forest({ world }: { world: React.MutableRefObject<World> }) {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const tallTrunk = useRef<THREE.InstancedMesh>(null);
  const tallCrown = useRef<THREE.InstancedMesh>(null);
  const palmTrunk = useRef<THREE.InstancedMesh>(null);
  const palmLeaf = useRef<THREE.InstancedMesh>(null);
  const banana = useRef<THREE.InstancedMesh>(null);
  const fern = useRef<THREE.InstancedMesh>(null);

  const d = useMemo(() => {
    const rnd = seededRandom(2024);
    const trees: Inst[] = [];
    const trunks: Inst[] = [];
    const talls: Inst[] = [];
    const tallTops: Inst[] = [];
    const palms: Inst[] = [];
    const palmTops: Inst[] = [];
    const bananas: Inst[] = [];
    const ferns: Inst[] = [];
    const huts: { p: [number, number, number]; r: number; s: number }[] = [];
    const jungle = ["#2f6b2a", "#3d7d2f", "#4e8f36", "#2a5e33", "#5c9a3f", "#386f2c", "#6ea443"].map((c) => new THREE.Color(c));
    const pond = beside(STATIONS[4].z + 45, -24);
    // wooden stilt cottages in clearings
    const spots = [0.12, 0.27, 0.41, 0.55, 0.66, 0.78, 0.9];
    spots.forEach((t, i) => {
      const z = ROAD_START + 30 + t * (ROAD_END - ROAD_START - 40);
      if (STATIONS.some((s) => Math.abs(z - s.z) < 18)) return;
      const side = i % 2 ? 1 : -1;
      if (JOURNEY.some((j) => j.side === side && Math.abs(z - j.z) < 30)) return;
      const off = 30 + (i % 3) * 7;
      const p = beside(z, side * off);
      huts.push({ p, r: roadYaw(z) + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (rnd() - 0.5) * 0.5, s: 0.9 + rnd() * 0.3 });
    });
    const blocked = (x: number, z: number, side: number, off: number) => {
      if (Math.hypot(x - pond[0], z - pond[2]) < 13) return true;
      if (huts.some((h) => Math.hypot(x - h.p[0], z - h.p[2]) < 9)) return true;
      return JOURNEY.some((j) => j.side === side && Math.abs(z - j.z) < 24 && off < 52);
    };
    for (let z = ROAD_START - 10; z < ROAD_END + 90; z += 2.6) {
      for (const side of [1, -1]) {
        // canopy layers
        for (let k = 0; k < 5; k++) {
          const off = 25 + k * 17 + rnd() * 14;
          const zz0 = z + rnd() * 2.6;
          const [x, , zz] = beside(Math.min(zz0, ROAD_END + 10), side * off);
          const zFinal = zz + Math.max(0, zz0 - ROAD_END - 10);
          if (blocked(x, zFinal, side, off)) continue;
          const s = 1.4 + rnd() * 1.6 + k * 0.15;
          const r = rnd() * 6;
          trees.push({ x, z: zFinal, y: 3.4 * s, s, sy: s * (0.75 + rnd() * 0.35), r, c: jungle[Math.floor(rnd() * jungle.length)] });
          trunks.push({ x, z: zFinal, s: s * 0.9, sy: s * 1.5, r });
        }
        // emergent giants poking above the canopy
        if (rnd() > 0.82) {
          const off = 32 + rnd() * 60;
          const [x, , zz] = beside(z, side * off);
          if (!blocked(x, zz, side, off)) {
            const s = 1 + rnd() * 0.6;
            talls.push({ x, z: zz, s, sy: s, r: 0 });
            tallTops.push({ x, z: zz, y: 15 * s, s: s * 1.4, sy: s * 0.55, r: rnd() * 6, c: jungle[Math.floor(rnd() * 4)] });
          }
        }
        // palms at the forest edge
        if (rnd() > 0.55) {
          const off = 18 + rnd() * 16;
          const [x, , zz] = beside(z, side * off);
          if (!blocked(x, zz, side, off)) {
            const s = 0.8 + rnd() * 0.6;
            const r = rnd() * 6;
            palms.push({ x, z: zz, s, sy: s, r });
            palmTops.push({ x: x + Math.sin(r) * 0.6 * s, z: zz + Math.cos(r) * 0.6 * s, y: 7.2 * s, s, r: rnd() * 6, c: jungle[Math.floor(rnd() * 3) + 2] });
          }
        }
        // banana plants and ferns in the understorey
        if (rnd() > 0.5) {
          const off = 16.5 + rnd() * 6;
          const [x, , zz] = beside(z, side * off);
          if (!blocked(x, zz, side, off)) bananas.push({ x, z: zz, y: 1.1, s: 0.8 + rnd() * 0.6, r: rnd() * 6, c: jungle[4 + Math.floor(rnd() * 3)] });
        }
        for (let f = 0; f < 2; f++) {
          const off = 16 + rnd() * 9;
          const [x, , zz] = beside(z + rnd() * 2, side * off);
          if (!blocked(x, zz, side, off)) ferns.push({ x, z: zz, y: 0.05, s: 0.6 + rnd() * 0.6, r: rnd() * 6, c: jungle[Math.floor(rnd() * jungle.length)] });
        }
      }
    }
    return { trees, trunks, talls, tallTops, palms, palmTops, bananas, ferns, huts };
  }, []);
  useInst(trunk, d.trunks);
  useInst(crown, d.trees);
  useInst(tallTrunk, d.talls);
  useInst(tallCrown, d.tallTops);
  useInst(palmTrunk, d.palms);
  useInst(palmLeaf, d.palmTops);
  useInst(banana, d.bananas);
  useInst(fern, d.ferns);

  const geo = useMemo(
    () => ({
      trunk: new THREE.CylinderGeometry(0.14, 0.3, 3, 5).translate(0, 1.5, 0),
      crown: simpleCrown(),
      tall: new THREE.CylinderGeometry(0.18, 0.45, 15, 6).translate(0, 7.5, 0),
      tallTop: simpleCrown(),
      palm: new THREE.CylinderGeometry(0.13, 0.24, 7.4, 6, 4).translate(0, 3.7, 0).rotateX(0.08),
      palmLeaf: frondGeometry(9, 3.4, 0.55, 2.2),
      banana: frondGeometry(6, 2.2, 0.9, 1.0, 0.9),
      fern: frondGeometry(8, 1.1, 0.3, 0.5, 0.6),
    }),
    [],
  );

  const mist = useMemo(() => {
    const rnd = seededRandom(77);
    const out: { p: [number, number, number]; s: number }[] = [];
    for (let z = ROAD_START; z < ROAD_END + 120; z += 22) {
      for (const side of [1, -1]) {
        const [x, , zz] = beside(Math.min(z, ROAD_END), side * (60 + rnd() * 90));
        out.push({ p: [x, 6 + rnd() * 10, zz + Math.max(0, z - ROAD_END)], s: 50 + rnd() * 50 });
      }
    }
    return out;
  }, []);
  const mistMat = useMemo(() => new THREE.SpriteMaterial({ map: mistTex(), transparent: true, depthWrite: false, opacity: 0.5, color: "#eef5f2" }), []);
  useFrame(() => {
    mistMat.opacity = 0.5 - world.current.night * 0.32;
    mistMat.color.setRGB(0.93 - world.current.night * 0.7, 0.96 - world.current.night * 0.68, 0.95 - world.current.night * 0.6);
  });

  return (
    <>
      <instancedMesh ref={trunk} args={[geo.trunk, undefined, d.trunks.length]}>
        <meshStandardMaterial map={barkTex()} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crown} args={[geo.crown, undefined, d.trees.length]} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={tallTrunk} args={[geo.tall, undefined, d.talls.length]}>
        <meshStandardMaterial color="#d8d2c4" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={tallCrown} args={[geo.tallTop, undefined, d.tallTops.length]}>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={palmTrunk} args={[geo.palm, undefined, d.palms.length]} castShadow>
        <meshStandardMaterial map={barkTex()} color="#b59a78" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={palmLeaf} args={[geo.palmLeaf, undefined, d.palmTops.length]} castShadow>
        <meshStandardMaterial side={THREE.DoubleSide} roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={banana} args={[geo.banana, undefined, d.bananas.length]} castShadow>
        <meshStandardMaterial side={THREE.DoubleSide} roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={fern} args={[geo.fern, undefined, d.ferns.length]}>
        <meshStandardMaterial side={THREE.DoubleSide} roughness={0.9} />
      </instancedMesh>
      {d.huts.map((h, i) => (
        <group key={i} position={h.p} rotation-y={h.r} scale={h.s}>
          <StiltHut world={world} />
        </group>
      ))}
      {mist.map((m, i) => (
        <sprite key={i} material={mistMat} position={m.p} scale={[m.s, m.s * 0.32, 1]} />
      ))}
    </>
  );
}

/** A wooden cottage on stilts with a dark gabled roof and a balcony (front = +z). */
function StiltHut({ world }: { world: React.MutableRefObject<World> }) {
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const roof = useMemo(() => prism(7.4, 2.2, 6.4).rotateY(Math.PI / 2), []);
  useFrame(() => {
    if (glow.current) glow.current.emissiveIntensity = world.current.night * 2.2;
  });
  return (
    <group>
      {[-2.4, 0, 2.4].flatMap((x) =>
        [-1.9, 1.9].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.9, z]} castShadow>
            <boxGeometry args={[0.22, 1.8, 0.22]} />
            <meshStandardMaterial color="#4a3020" />
          </mesh>
        )),
      )}
      <mesh position={[0, 1.85, 0.6]} receiveShadow>
        <boxGeometry args={[6.4, 0.15, 5.6]} />
        <meshStandardMaterial map={woodTex()} />
      </mesh>
      <mesh position={[0, 3.25, -0.3]} castShadow receiveShadow>
        <boxGeometry args={[5.6, 2.7, 3.6]} />
        <meshStandardMaterial map={woodTex()} color="#d8945a" />
      </mesh>
      {/* balcony rail */}
      <mesh position={[0, 2.4, 3.3]}>
        <boxGeometry args={[6.4, 0.1, 0.1]} />
        <meshStandardMaterial color="#5a3820" />
      </mesh>
      {[-3, -1.5, 0, 1.5, 3].map((x) => (
        <mesh key={x} position={[x, 2.15, 3.3]}>
          <boxGeometry args={[0.08, 0.6, 0.08]} />
          <meshStandardMaterial color="#5a3820" />
        </mesh>
      ))}
      {/* windows + door */}
      {[-1.8, 1.8].map((x) => (
        <mesh key={x} position={[x, 3.4, 1.52]}>
          <boxGeometry args={[1.1, 0.9, 0.06]} />
          <meshStandardMaterial ref={x < 0 ? glow : undefined} color="#2b2118" emissive="#ffc46b" emissiveIntensity={0} />
        </mesh>
      ))}
      <mesh position={[0, 3, 1.52]}>
        <boxGeometry args={[1, 2, 0.06]} />
        <meshStandardMaterial color="#5a3820" />
      </mesh>
      <mesh geometry={roof} position={[0, 4.6, -0.3]} castShadow>
        <meshStandardMaterial color="#3a3f44" roughness={0.8} />
      </mesh>
      {/* steps */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[3.6, 1.6 - i * 0.45, 2.6 + i * 0.35]}>
          <boxGeometry args={[1, 0.1, 0.4]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      ))}
    </group>
  );
}

/* ================================================================== */
/* Rajeev's dream home at the end of the road + the two bikes          */
/* ================================================================== */
function sidingTex() {
  return canvasTex("siding-lav", 256, (c, s, rnd) => {
    c.fillStyle = "#7b68c8";
    c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 12) {
      c.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.05})`;
      c.fillRect(0, y, s, 6);
      c.fillStyle = "rgba(30,20,70,0.35)";
      c.fillRect(0, y + 11, s, 1);
    }
  }, [3, 2]);
}
function shingleTex() {
  return canvasTex("shingles", 256, (c, s, rnd) => {
    c.fillStyle = "#e7a93c";
    c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 14) {
      for (let x = (y / 14) % 2 ? -10 : 0; x < s; x += 20) {
        c.fillStyle = `hsl(${36 + rnd() * 8}, ${70 + rnd() * 15}%, ${50 + rnd() * 12}%)`;
        c.fillRect(x + 1, y + 1, 18, 12);
      }
      c.fillStyle = "rgba(120,60,10,0.45)";
      c.fillRect(0, y + 13, s, 1);
    }
  }, [4, 3]);
}

function Win({ position, w = 1.2, h = 1.5, world }: { position: [number, number, number]; w?: number; h?: number; world: React.MutableRefObject<World> }) {
  const m = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (m.current) m.current.emissiveIntensity = 0.05 + world.current.night * 1.8;
  });
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[w + 0.3, h + 0.3, 0.12]} />
        <meshStandardMaterial color="#d9622b" />
      </mesh>
      <mesh position={[0, 0, 0.07]}>
        <boxGeometry args={[w, h, 0.05]} />
        <meshStandardMaterial ref={m} color="#bfe9e4" emissive="#ffd38a" emissiveIntensity={0.05} roughness={0.15} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.11]}>
        <boxGeometry args={[0.07, h, 0.03]} />
        <meshStandardMaterial color="#f3efe6" />
      </mesh>
      <mesh position={[0, -h / 2 - 0.2, 0.15]}>
        <boxGeometry args={[w + 0.5, 0.12, 0.35]} />
        <meshStandardMaterial color="#d9622b" />
      </mesh>
    </group>
  );
}

function DreamHome({ world }: { world: React.MutableRefObject<World> }) {
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  const roofMain = useMemo(() => prism(8.2, 3.4, 7.6), []);
  const roofWing = useMemo(() => prism(6.6, 2.4, 11.2).rotateY(Math.PI / 2), []);
  const roofPorch = useMemo(() => prism(3.2, 1.0, 11).rotateY(Math.PI / 2), []);
  useFrame(() => {
    if (lamp.current) lamp.current.emissiveIntensity = 0.3 + world.current.night * 3;
  });
  const wall = <meshStandardMaterial map={sidingTex()} roughness={0.85} />;
  const trim = "#d9622b";
  return (
    <group>
      {/* lawn, path, kerb */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 4]} receiveShadow>
        <planeGeometry args={[26, 22]} />
        <meshStandardMaterial map={grassTex([5, 4])} color="#d8f0b0" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[1.6, 0.06, 9.5]} receiveShadow>
        <planeGeometry args={[2.2, 11]} />
        <meshStandardMaterial color="#d6d3cc" roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-4.2, 0.06, 13.5]} receiveShadow>
        <planeGeometry args={[7.5, 15]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.9} />
      </mesh>
      {/* foundation */}
      <mesh position={[0, 0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[11.6, 0.7, 8]} />
        <meshStandardMaterial color="#cfcac0" roughness={1} />
      </mesh>
      {/* ground floor (wide) */}
      <mesh position={[0, 2.4, -0.4]} castShadow receiveShadow>
        <boxGeometry args={[11, 3.4, 7]} />
        {wall}
      </mesh>
      {/* second floor, front gable on the right */}
      <mesh position={[1.4, 5.6, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[7.6, 3, 6.2]} />
        {wall}
      </mesh>
      <mesh geometry={roofMain} position={[1.4, 7.1, -0.6]} castShadow>
        <meshStandardMaterial map={shingleTex()} roughness={0.8} />
      </mesh>
      {/* gable trim boards */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[1.4 + sd * 2.05, 8.8, 3.25]} rotation-z={-sd * 0.69}>
          <boxGeometry args={[5.5, 0.28, 0.2]} />
          <meshStandardMaterial color={trim} />
        </mesh>
      ))}
      {/* left wing roof over the ground floor */}
      <mesh geometry={roofWing} position={[-2.6, 4.1, -0.4]} castShadow>
        <meshStandardMaterial map={shingleTex()} roughness={0.8} />
      </mesh>
      {/* porch: deck, columns, roof, rail, steps */}
      <mesh position={[0, 0.8, 4.1]} receiveShadow castShadow>
        <boxGeometry args={[11, 0.25, 2.6]} />
        <meshStandardMaterial map={woodTex()} color="#c98a52" />
      </mesh>
      {[-5.1, -1.8, 1.0, 5.1].map((x) => (
        <mesh key={x} position={[x, 2.25, 5.2]} castShadow>
          <boxGeometry args={[0.34, 2.9, 0.34]} />
          <meshStandardMaterial color={trim} />
        </mesh>
      ))}
      <mesh geometry={roofPorch} position={[0, 3.7, 4.4]} castShadow>
        <meshStandardMaterial map={shingleTex()} roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.72, 5.35]}>
        <boxGeometry args={[11.2, 0.3, 0.25]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      {[-3.5, 3.5].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.75, 5.25]}>
            <boxGeometry args={[3.2, 0.12, 0.12]} />
            <meshStandardMaterial color={trim} />
          </mesh>
          {[-1.2, -0.4, 0.4, 1.2].map((dx) => (
            <mesh key={dx} position={[x + dx, 1.3, 5.25]}>
              <boxGeometry args={[0.08, 0.8, 0.08]} />
              <meshStandardMaterial color={trim} />
            </mesh>
          ))}
        </group>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.4, 0.55 - i * 0.2, 5.6 + i * 0.4]} receiveShadow>
          <boxGeometry args={[2.4, 0.2, 0.45]} />
          <meshStandardMaterial color="#f1efe9" />
        </mesh>
      ))}
      {/* front door */}
      <mesh position={[-0.4, 2.1, 3.15]}>
        <boxGeometry args={[1.6, 2.5, 0.12]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[-0.4, 2.05, 3.22]}>
        <boxGeometry args={[1.2, 2.3, 0.06]} />
        <meshStandardMaterial color="#f7f5f0" />
      </mesh>
      <mesh position={[-0.05, 2.0, 3.27]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#c8a14a" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* windows */}
      <Win world={world} position={[-3.6, 2.4, 3.12]} w={1.6} h={1.5} />
      <Win world={world} position={[3, 2.4, 3.12]} w={1.6} h={1.5} />
      <Win world={world} position={[1.4, 5.7, 2.62]} w={1.8} h={1.4} />
      <Win world={world} position={[1.4, 7.9, 2.65]} w={0.9} h={0.9} />
      {/* chimney */}
      <mesh position={[3.6, 8.4, -2]} castShadow>
        <boxGeometry args={[1, 3.4, 1]} />
        <meshStandardMaterial color="#9b5a48" roughness={1} />
      </mesh>
      <mesh position={[3.6, 10.2, -2]}>
        <boxGeometry args={[1.25, 0.3, 1.25]} />
        <meshStandardMaterial color="#7a4436" />
      </mesh>
      {/* flower beds + topiary */}
      {Array.from({ length: 26 }, (_, i) => {
        const left = i < 13;
        const x = (left ? -5.2 : 2.2) + (i % 13) * 0.25 + (i % 2) * 0.1;
        const cols = ["#fb923c", "#f472b6", "#facc15", "#ef4444", "#c084fc"];
        return (
          <mesh key={i} position={[x, 0.35 + (i % 3) * 0.05, 6.4 + (i % 2) * 0.35]}>
            <sphereGeometry args={[0.2, 8, 6]} />
            <meshStandardMaterial color={cols[i % cols.length]} roughness={0.7} />
          </mesh>
        );
      })}
      {[-6.6, 6.6].map((x) => (
        <group key={x} position={[x, 0, 5]}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 1, 6]} />
            <meshStandardMaterial color="#6b4423" />
          </mesh>
          <mesh position={[0, 1.4, 0]} castShadow>
            <sphereGeometry args={[0.8, 16, 12]} />
            <meshStandardMaterial color="#3f8f3a" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* picket fence along the front with a gate gap at the path */}
      {Array.from({ length: 40 }, (_, i) => {
        const x = -12 + i * 0.6;
        if (Math.abs(x - 1.6) < 1.3 || Math.abs(x + 4.2) < 3.8 || Math.abs(x - 7) < 2.8) return null;
        return (
          <mesh key={i} position={[x, 0.55, 14.6]} castShadow>
            <boxGeometry args={[0.14, 1.1, 0.08]} />
            <meshStandardMaterial color="#f5f1e8" />
          </mesh>
        );
      })}
      <mesh position={[0, 0.8, 14.6]}>
        <boxGeometry args={[24, 0.1, 0.06]} />
        <meshStandardMaterial color="#f5f1e8" />
      </mesh>
      {/* street lamp */}
      <group position={[3.4, 0, 13.6]}>
        <mesh position={[0, 1.8, 0]}>
          <cylinderGeometry args={[0.06, 0.09, 3.6, 8]} />
          <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 3.8, 0]}>
          <boxGeometry args={[0.4, 0.5, 0.4]} />
          <meshStandardMaterial ref={lamp} color="#fff2c6" emissive="#ffcf6e" emissiveIntensity={0.3} toneMapped={false} />
        </mesh>
      </group>
      {/* bikes on the driveway */}
      <group position={[-4.6, 0.06, 16.6]} rotation-y={-0.85} scale={1.3}>
        <group rotation-x={-0.07}>
          <Motorcycle kind="hunter" world={world} />
        </group>
      </group>
      <group position={[-1.7, 0.06, 17.8]} rotation-y={-0.6} scale={1.3}>
        <group rotation-x={-0.07}>
          <Motorcycle kind="himalayan" world={world} />
        </group>
      </group>
      {/* SUV parked on its own pad, nose angled toward the road */}
      <mesh rotation-x={-Math.PI / 2} position={[7, 0.06, 12.4]} receiveShadow>
        <planeGeometry args={[6, 9]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.9} />
      </mesh>
      <group position={[7, 0.06, 11.2]} rotation-y={-2.0}>
        <SUV world={world} />
      </group>
      <Label text="🏡 RAJEEV'S HOME · thanks for the ride!" href="#mailbox" position={[1.4, 11.6, -0.6]} />
    </group>
  );
}

/** A boxy, muscular 7-seater SUV in deep teal-blue (front points to +x). */
function SUV({ world }: { world: React.MutableRefObject<World> }) {
  const lamps = useRef<THREE.MeshStandardMaterial>(null);
  const m = useMemo(
    () => ({
      paint: new THREE.MeshStandardMaterial({ color: "#1d3a4c", metalness: 0.75, roughness: 0.22 }),
      glass: new THREE.MeshStandardMaterial({ color: "#0c1418", metalness: 0.6, roughness: 0.06 }),
      black: new THREE.MeshStandardMaterial({ color: "#121416", roughness: 0.75 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#dfe3e8", metalness: 0.95, roughness: 0.15 }),
      silver: new THREE.MeshStandardMaterial({ color: "#a9afb6", metalness: 0.8, roughness: 0.3 }),
      tyre: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.95 }),
      rim: new THREE.MeshStandardMaterial({ color: "#5b6066", metalness: 0.85, roughness: 0.3 }),
      red: new THREE.MeshStandardMaterial({ color: "#b91c1c", emissive: "#ef4444", emissiveIntensity: 0.6 }),
    }),
    [],
  );
  useFrame(() => {
    if (lamps.current) lamps.current.emissiveIntensity = 0.6 + world.current.night * 3;
  });
  const L = 4.6;
  const W = 1.9;
  const wheel = (x: number, z: number) => (
    <group position={[x, 0.42, z]} rotation-x={Math.PI / 2}>
      <mesh material={m.tyre} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.3, 28]} />
      </mesh>
      <mesh material={m.rim} position={[0, z > 0 ? 0.152 : -0.152, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.02, 24]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} material={m.black} position={[0, z > 0 ? 0.165 : -0.165, 0]} rotation-y={(i / 5) * Math.PI * 2}>
          <boxGeometry args={[0.07, 0.01, 0.5]} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group>
      {/* wheels + black arch cladding */}
      {[1.45, -1.4].flatMap((x) => [W / 2 - 0.1, -W / 2 + 0.1].map((z) => <group key={`${x}${z}`}>{wheel(x, z)}</group>))}
      {[1.45, -1.4].flatMap((x) =>
        [1, -1].map((s) => (
          <mesh key={`a${x}${s}`} position={[x, 0.78, s * (W / 2 + 0.02)]} material={m.black}>
            <boxGeometry args={[1.05, 0.22, 0.06]} />
          </mesh>
        )),
      )}
      {/* lower body */}
      <mesh position={[0, 0.98, 0]} material={m.paint} castShadow receiveShadow>
        <boxGeometry args={[L, 0.72, W]} />
      </mesh>
      {/* bonnet with a slight power bulge */}
      <mesh position={[1.62, 1.37, 0]} rotation-z={-0.05} material={m.paint} castShadow>
        <boxGeometry args={[1.35, 0.1, W - 0.05]} />
      </mesh>
      {/* cabin */}
      <mesh position={[-0.5, 1.68, 0]} material={m.paint} castShadow>
        <boxGeometry args={[2.95, 0.58, W - 0.12]} />
      </mesh>
      {/* glasshouse: side windows, windscreen, rear glass */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[-0.45, 1.7, s * (W / 2 - 0.055)]} material={m.glass}>
          <boxGeometry args={[2.6, 0.42, 0.02]} />
        </mesh>
      ))}
      {[0.15, -0.95].flatMap((x) =>
        [1, -1].map((s) => (
          <mesh key={`p${x}${s}`} position={[x, 1.7, s * (W / 2 - 0.045)]} material={m.paint}>
            <boxGeometry args={[0.09, 0.44, 0.03]} />
          </mesh>
        )),
      )}
      <mesh position={[1.08, 1.66, 0]} rotation-z={0.62} material={m.glass}>
        <boxGeometry args={[0.03, 0.72, W - 0.2]} />
      </mesh>
      <mesh position={[-1.99, 1.68, 0]} rotation-z={-0.12} material={m.glass}>
        <boxGeometry args={[0.03, 0.42, W - 0.35]} />
      </mesh>
      {/* roof rails */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[-0.5, 2.02, s * 0.75]} material={m.silver}>
          <boxGeometry args={[2.7, 0.05, 0.06]} />
        </mesh>
      ))}
      {/* grille: black backing + seven vertical chrome slats */}
      <mesh position={[L / 2 + 0.01, 1.08, 0]} material={m.black}>
        <boxGeometry args={[0.04, 0.38, 0.95]} />
      </mesh>
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[L / 2 + 0.04, 1.08, i * 0.13]} material={m.chrome}>
          <boxGeometry args={[0.03, 0.36, 0.035]} />
        </mesh>
      ))}
      <mesh position={[L / 2 + 0.04, 1.28, 0]} material={m.chrome}>
        <boxGeometry args={[0.03, 0.03, 0.98]} />
      </mesh>
      {/* twin-pod LED headlamps + DRL strip */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[L / 2 + 0.01, 1.12, s * 0.7]} material={m.black}>
            <boxGeometry args={[0.04, 0.2, 0.38]} />
          </mesh>
          {[0.6, 0.78].map((zz) => (
            <mesh key={zz} position={[L / 2 + 0.035, 1.12, s * zz]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.055, 0.055, 0.02, 16]} />
              <meshStandardMaterial ref={s === 1 && zz === 0.6 ? lamps : undefined} color="#f8fbff" emissive="#eaf4ff" emissiveIntensity={0.6} toneMapped={false} />
            </mesh>
          ))}
          {/* C-shaped fog lamp surround */}
          <mesh position={[L / 2 + 0.02, 0.78, s * 0.68]} material={m.chrome}>
            <boxGeometry args={[0.03, 0.12, 0.25]} />
          </mesh>
          {/* mirrors + handles */}
          <mesh position={[0.95, 1.52, s * (W / 2 + 0.12)]} material={m.paint}>
            <boxGeometry args={[0.18, 0.13, 0.2]} />
          </mesh>
          {[0.35, -0.75].map((x) => (
            <mesh key={x} position={[x, 1.25, s * (W / 2 + 0.01)]} material={m.chrome}>
              <boxGeometry args={[0.18, 0.03, 0.02]} />
            </mesh>
          ))}
          {/* side step + chrome strip */}
          <mesh position={[0, 0.45, s * (W / 2 - 0.02)]} material={m.silver}>
            <boxGeometry args={[1.9, 0.05, 0.18]} />
          </mesh>
          {/* tail lamps */}
          <mesh position={[-L / 2 - 0.01, 1.2, s * 0.78]} material={m.red}>
            <boxGeometry args={[0.03, 0.4, 0.14]} />
          </mesh>
        </group>
      ))}
      {/* front bumper with silver skid plate, number plate */}
      <mesh position={[L / 2 - 0.02, 0.62, 0]} material={m.black}>
        <boxGeometry args={[0.12, 0.2, W]} />
      </mesh>
      <mesh position={[L / 2 + 0.03, 0.52, 0]} material={m.silver}>
        <boxGeometry args={[0.06, 0.08, 1.2]} />
      </mesh>
      <mesh position={[L / 2 + 0.045, 0.86, 0]}>
        <boxGeometry args={[0.02, 0.12, 0.5]} />
        <meshStandardMaterial color="#f3f4f6" />
      </mesh>
      <mesh position={[-L / 2 - 0.01, 0.62, 0]} material={m.black}>
        <boxGeometry args={[0.1, 0.22, W]} />
      </mesh>
      <Html position={[0, 2.7, 0]} center distanceFactor={9} zIndexRange={[10, 0]} className="tag3d">
        🚙 SCORPIO-N
      </Html>
    </group>
  );
}

/** A cylinder between two points (frame tubes, spokes, forks, exhausts). */
type V3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);
function Tube({ a, b, r, m }: { a: V3; b: V3; r: number; m: THREE.Material }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    return { pos: va.add(vb).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()), len: dir.length() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.join(), b.join()]);
  return (
    <mesh position={pos} quaternion={quat} material={m} castShadow>
      <cylinderGeometry args={[r, r, len, 8]} />
    </mesh>
  );
}

function useBikeMats() {
  return useMemo(
    () => ({
      gloss: new THREE.MeshStandardMaterial({ color: "#0b0b0d", metalness: 0.6, roughness: 0.18 }),
      matte: new THREE.MeshStandardMaterial({ color: "#151517", metalness: 0.3, roughness: 0.6 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.95 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#d4d7dc", metalness: 0.95, roughness: 0.18 }),
      alu: new THREE.MeshStandardMaterial({ color: "#9aa0a8", metalness: 0.8, roughness: 0.35 }),
      seat: new THREE.MeshStandardMaterial({ color: "#2a2a2c", roughness: 0.85 }),
      orange: new THREE.MeshStandardMaterial({ color: "#f97316", emissive: "#f97316", emissiveIntensity: 0.25, roughness: 0.4 }),
      red: new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#ef4444", emissiveIntensity: 0.8 }),
      tankGrey: new THREE.MeshStandardMaterial({ color: "#8c8378", metalness: 0.75, roughness: 0.32 }),
      glass: new THREE.MeshStandardMaterial({ color: "#3b4350", transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.2 }),
    }),
    [],
  );
}

/** Wire-spoke wheel in the x-y plane. */
function SpokeWheel({ x, r, tyre, m, disc = true }: { x: number; r: number; tyre: number; m: ReturnType<typeof useBikeMats>; disc?: boolean }) {
  const rim = r - tyre;
  const spokes = useMemo(() => {
    const out: { a: V3; b: V3 }[] = [];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const zh = i % 2 ? 0.045 : -0.045;
      out.push({ a: [Math.cos(ang + 0.25) * 0.06, Math.sin(ang + 0.25) * 0.06, zh], b: [Math.cos(ang) * (rim - 0.015), Math.sin(ang) * (rim - 0.015), 0] });
    }
    return out;
  }, [rim]);
  return (
    <group position={[x, r, 0]}>
      <mesh material={m.rubber} castShadow>
        <torusGeometry args={[rim + tyre * 0.5, tyre * 0.62, 12, 36]} />
      </mesh>
      <mesh material={m.matte}>
        <torusGeometry args={[rim, 0.018, 6, 36]} />
      </mesh>
      {spokes.map((s, i) => (
        <Tube key={i} a={s.a} b={s.b} r={0.0045} m={m.chrome} />
      ))}
      <mesh rotation-x={Math.PI / 2} material={m.alu}>
        <cylinderGeometry args={[0.065, 0.065, 0.15, 14]} />
      </mesh>
      {disc && (
        <mesh rotation-x={Math.PI / 2} position={[0, 0, 0.085]} material={m.chrome}>
          <cylinderGeometry args={[rim * 0.5, rim * 0.5, 0.008, 24]} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Two motorcycles modelled after the reference photos:
 * a gloss-black retro roadster and a grey adventure tourer. Front points to +x.
 */
function Motorcycle({ kind, world }: { kind: "hunter" | "himalayan"; world: React.MutableRefObject<World> }) {
  const m = useBikeMats();
  const lens = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (lens.current) lens.current.emissiveIntensity = 0.25 + world.current.night * 3.5;
  });
  const lensMat = (
    <meshStandardMaterial ref={lens} color="#fff8dc" emissive="#fff2b8" emissiveIntensity={0.25} toneMapped={false} />
  );
  const sides = [-1, 1];

  if (kind === "hunter") {
    const F = 0.69;
    const R = -0.69;
    const r = 0.33;
    return (
      <group>
        <SpokeWheel x={F} r={r} tyre={0.07} m={m} />
        <SpokeWheel x={R} r={r} tyre={0.075} m={m} disc={false} />
        {/* forks: black lowers, silver stanchions */}
        {sides.map((s) => (
          <group key={s}>
            <Tube a={[F, r, s * 0.085]} b={[F - 0.12, r + 0.32, s * 0.085]} r={0.03} m={m.matte} />
            <Tube a={[F - 0.12, r + 0.32, s * 0.085]} b={[F - 0.22, 1.02, s * 0.085]} r={0.022} m={m.chrome} />
          </group>
        ))}
        {/* front fender */}
        <Tube a={[F + 0.22, r + 0.25, 0]} b={[F - 0.15, r + 0.36, 0]} r={0.075} m={m.gloss} />
        {/* headlight, handlebar, mirrors */}
        <mesh position={[F - 0.12, 1.0, 0]} rotation-z={Math.PI / 2} material={m.gloss}>
          <cylinderGeometry args={[0.1, 0.085, 0.14, 20]} />
        </mesh>
        <mesh position={[F - 0.045, 1.0, 0]} rotation-y={Math.PI / 2}>
          <circleGeometry args={[0.088, 20]} />
          {lensMat}
        </mesh>
        <Tube a={[F - 0.26, 1.12, -0.37]} b={[F - 0.26, 1.12, 0.37]} r={0.012} m={m.matte} />
        {sides.map((s) => (
          <group key={s}>
            <Tube a={[F - 0.3, 1.12, s * 0.3]} b={[F - 0.34, 1.32, s * 0.33]} r={0.008} m={m.matte} />
            <mesh position={[F - 0.34, 1.36, s * 0.33]} rotation-y={Math.PI / 2} material={m.gloss}>
              <cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
            </mesh>
            <Tube a={[F - 0.26, 1.12, s * 0.37]} b={[F - 0.26, 1.12, s * 0.45]} r={0.018} m={m.seat} />
          </group>
        ))}
        {/* frame */}
        <Tube a={[0.47, 1.02, 0]} b={[-0.45, 0.84, 0]} r={0.022} m={m.matte} />
        <Tube a={[0.45, 0.98, 0]} b={[0.27, 0.3, 0]} r={0.022} m={m.matte} />
        <Tube a={[0.27, 0.28, 0]} b={[-0.22, 0.28, 0]} r={0.02} m={m.matte} />
        <Tube a={[-0.22, 0.28, 0]} b={[-0.36, 0.84, 0]} r={0.02} m={m.matte} />
        {/* tank with orange badge */}
        <mesh position={[0.17, 0.95, 0]} scale={[0.34, 0.16, 0.19]} material={m.gloss} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
        {sides.map((s) => (
          <mesh key={s} position={[0.2, 0.96, s * 0.186]} rotation-y={s > 0 ? 0 : Math.PI}>
            <planeGeometry args={[0.13, 0.045]} />
            <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.3} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {/* flat seat */}
        <mesh position={[-0.33, 0.88, 0]} material={m.seat} castShadow>
          <boxGeometry args={[0.66, 0.085, 0.24]} />
        </mesh>
        <mesh position={[-0.33, 0.83, 0]} material={m.matte}>
          <boxGeometry args={[0.62, 0.03, 0.22]} />
        </mesh>
        {/* engine: black crankcase, finned cylinder, side covers */}
        <mesh position={[0.02, 0.45, 0]} material={m.matte} castShadow>
          <boxGeometry args={[0.44, 0.3, 0.24]} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0.1, 0.62 + i * 0.035, 0]} material={i % 2 ? m.alu : m.matte}>
            <boxGeometry args={[0.2 - i * 0.008, 0.022, 0.2]} />
          </mesh>
        ))}
        {sides.map((s) => (
          <mesh key={s} position={[0.0, 0.42, s * 0.125]} rotation-x={Math.PI / 2} material={m.matte}>
            <cylinderGeometry args={[0.11, 0.11, 0.03, 20]} />
          </mesh>
        ))}
        {/* side panel with orange badge */}
        <mesh position={[-0.17, 0.64, 0.12]} material={m.gloss}>
          <boxGeometry args={[0.24, 0.17, 0.02]} />
        </mesh>
        <mesh position={[-0.17, 0.64, 0.132]}>
          <planeGeometry args={[0.1, 0.03]} />
          <meshStandardMaterial color="#f97316" />
        </mesh>
        {/* black exhaust: header down, low muffler */}
        <Tube a={[0.18, 0.66, 0.11]} b={[0.16, 0.3, 0.15]} r={0.026} m={m.matte} />
        <Tube a={[0.16, 0.3, 0.15]} b={[-0.15, 0.3, 0.16]} r={0.03} m={m.matte} />
        <Tube a={[-0.12, 0.3, 0.17]} b={[-0.62, 0.38, 0.17]} r={0.052} m={m.matte} />
        {/* swingarm, twin shocks, chain guard */}
        {sides.map((s) => (
          <group key={s}>
            <Tube a={[-0.2, 0.36, s * 0.11]} b={[R, r, s * 0.1]} r={0.022} m={m.matte} />
            <Tube a={[-0.6, 0.36, s * 0.13]} b={[-0.43, 0.82, s * 0.13]} r={0.025} m={m.matte} />
          </group>
        ))}
        {/* rear fender + tail light */}
        <Tube a={[-0.5, 0.82, 0]} b={[-0.98, 0.66, 0]} r={0.075} m={m.gloss} />
        <mesh position={[-0.95, 0.76, 0]} material={m.orange}>
          <sphereGeometry args={[0.035, 12, 10]} />
        </mesh>
        <mesh position={[-0.9, 0.72, 0]} material={m.red}>
          <boxGeometry args={[0.04, 0.035, 0.1]} />
        </mesh>
        {/* footpegs + side stand */}
        {sides.map((s) => (
          <Tube key={s} a={[0.02, 0.32, s * 0.12]} b={[0.02, 0.32, s * 0.24]} r={0.012} m={m.matte} />
        ))}
        <Tube a={[-0.02, 0.28, -0.13]} b={[0.05, 0.0, -0.33]} r={0.011} m={m.matte} />
        <Html position={[0, 1.65, 0]} center distanceFactor={7} zIndexRange={[10, 0]} className="tag3d">
          🏍️ HUNTER 350
        </Html>
      </group>
    );
  }

  // adventure tourer
  const F = 0.78;
  const R = -0.74;
  const rf = 0.43;
  const rr = 0.37;
  return (
    <group>
      <SpokeWheel x={F} r={rf} tyre={0.085} m={m} />
      <SpokeWheel x={R} r={rr} tyre={0.1} m={m} />
      {/* long-travel forks with gaiters */}
      {sides.map((s) => (
        <group key={s}>
          <Tube a={[F, rf, s * 0.09]} b={[F - 0.14, rf + 0.34, s * 0.09]} r={0.03} m={m.matte} />
          <Tube a={[F - 0.14, rf + 0.34, s * 0.09]} b={[F - 0.21, rf + 0.52, s * 0.09]} r={0.038} m={m.rubber} />
          <Tube a={[F - 0.21, rf + 0.52, s * 0.09]} b={[F - 0.29, 1.22, s * 0.09]} r={0.026} m={m.matte} />
        </group>
      ))}
      {/* low fender + high beak */}
      <Tube a={[F + 0.25, rf + 0.33, 0]} b={[F - 0.2, rf + 0.42, 0]} r={0.08} m={m.matte} />
      <Tube a={[F + 0.02, 1.04, 0]} b={[F - 0.3, 1.0, 0]} r={0.06} m={m.matte} />
      {/* headlight, windscreen, bars, mirrors */}
      <mesh position={[F - 0.24, 1.18, 0]} rotation-z={Math.PI / 2} material={m.gloss}>
        <cylinderGeometry args={[0.105, 0.09, 0.12, 20]} />
      </mesh>
      <mesh position={[F - 0.175, 1.18, 0]} rotation-y={Math.PI / 2}>
        <circleGeometry args={[0.092, 20]} />
        {lensMat}
      </mesh>
      <mesh position={[F - 0.34, 1.47, 0]} rotation-z={0.42} material={m.glass}>
        <boxGeometry args={[0.012, 0.5, 0.34]} />
      </mesh>
      <Tube a={[F - 0.42, 1.3, -0.42]} b={[F - 0.42, 1.3, 0.42]} r={0.013} m={m.matte} />
      {sides.map((s) => (
        <group key={s}>
          <Tube a={[F - 0.45, 1.3, s * 0.3]} b={[F - 0.5, 1.56, s * 0.32]} r={0.008} m={m.matte} />
          <mesh position={[F - 0.5, 1.6, s * 0.32]} rotation-y={Math.PI / 2} material={m.gloss}>
            <cylinderGeometry args={[0.055, 0.055, 0.02, 16]} />
          </mesh>
          <Tube a={[F - 0.42, 1.3, s * 0.42]} b={[F - 0.42, 1.3, s * 0.5]} r={0.019} m={m.seat} />
          {/* indicators */}
          <mesh position={[F - 0.3, 1.12, s * 0.17]} material={m.orange}>
            <boxGeometry args={[0.05, 0.03, 0.03]} />
          </mesh>
        </group>
      ))}
      {/* frame */}
      <Tube a={[0.5, 1.15, 0]} b={[-0.42, 0.92, 0]} r={0.024} m={m.matte} />
      <Tube a={[0.48, 1.1, 0]} b={[0.3, 0.32, 0]} r={0.024} m={m.matte} />
      <Tube a={[0.3, 0.3, 0]} b={[-0.25, 0.3, 0]} r={0.022} m={m.matte} />
      <Tube a={[-0.25, 0.3, 0]} b={[-0.4, 0.92, 0]} r={0.022} m={m.matte} />
      {/* metallic grey tank + tubular tank guards (jerry-can mounts) */}
      <mesh position={[0.18, 1.03, 0]} scale={[0.38, 0.19, 0.23]} material={m.tankGrey} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
      {sides.map((s) => (
        <group key={s}>
          <Tube a={[0.52, 1.12, s * 0.14]} b={[0.42, 1.12, s * 0.27]} r={0.014} m={m.matte} />
          <Tube a={[0.42, 1.12, s * 0.27]} b={[0.2, 0.62, s * 0.27]} r={0.014} m={m.matte} />
          <Tube a={[0.42, 0.9, s * 0.27]} b={[0.05, 0.9, s * 0.27]} r={0.014} m={m.matte} />
          <Tube a={[0.2, 0.62, s * 0.27]} b={[0.4, 0.45, s * 0.15]} r={0.014} m={m.matte} />
        </group>
      ))}
      {/* stepped seat + rear rack */}
      <mesh position={[-0.22, 0.97, 0]} material={m.seat} castShadow>
        <boxGeometry args={[0.46, 0.1, 0.27]} />
      </mesh>
      <mesh position={[-0.62, 1.04, 0]} material={m.seat} castShadow>
        <boxGeometry args={[0.36, 0.1, 0.24]} />
      </mesh>
      {sides.map((s) => (
        <Tube key={s} a={[-0.55, 1.12, s * 0.12]} b={[-1.0, 1.12, s * 0.12]} r={0.012} m={m.matte} />
      ))}
      <Tube a={[-1.0, 1.12, -0.12]} b={[-1.0, 1.12, 0.12]} r={0.012} m={m.matte} />
      {/* black side panels */}
      {sides.map((s) => (
        <mesh key={s} position={[-0.25, 0.7, s * 0.13]} material={m.matte}>
          <boxGeometry args={[0.32, 0.24, 0.02]} />
        </mesh>
      ))}
      {/* engine with finned head */}
      <mesh position={[0.05, 0.5, 0]} material={m.matte} castShadow>
        <boxGeometry args={[0.46, 0.32, 0.26]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <mesh key={i} position={[0.14, 0.68 + i * 0.033, 0]} material={i % 2 ? m.alu : m.matte}>
          <boxGeometry args={[0.2 - i * 0.008, 0.02, 0.21]} />
        </mesh>
      ))}
      <mesh position={[0.03, 0.47, 0.135]} rotation-x={Math.PI / 2} material={m.matte}>
        <cylinderGeometry args={[0.12, 0.12, 0.03, 20]} />
      </mesh>
      {/* silver header + upswept silver muffler with black tip */}
      <Tube a={[0.24, 0.72, 0.11]} b={[0.24, 0.3, 0.14]} r={0.024} m={m.chrome} />
      <Tube a={[0.24, 0.3, 0.14]} b={[-0.2, 0.3, 0.15]} r={0.024} m={m.chrome} />
      <Tube a={[-0.2, 0.3, 0.15]} b={[-0.32, 0.4, 0.17]} r={0.026} m={m.chrome} />
      <Tube a={[-0.32, 0.4, 0.18]} b={[-0.75, 0.64, 0.19]} r={0.065} m={m.chrome} />
      <Tube a={[-0.75, 0.64, 0.19]} b={[-0.86, 0.7, 0.19]} r={0.06} m={m.matte} />
      {/* swingarm + rear fender + tail light */}
      {sides.map((s) => (
        <Tube key={s} a={[-0.22, 0.4, s * 0.11]} b={[R, rr, s * 0.1]} r={0.024} m={m.matte} />
      ))}
      <Tube a={[-0.4, 0.92, 0]} b={[-1.05, 0.88, 0]} r={0.06} m={m.matte} />
      <mesh position={[-1.0, 0.98, 0]} material={m.red}>
        <boxGeometry args={[0.04, 0.035, 0.1]} />
      </mesh>
      {sides.map((s) => (
        <mesh key={s} position={[-0.98, 0.95, s * 0.14]} material={m.orange}>
          <boxGeometry args={[0.05, 0.03, 0.03]} />
        </mesh>
      ))}
      <Tube a={[-0.02, 0.3, -0.14]} b={[0.06, 0.0, -0.36]} r={0.012} m={m.matte} />
      <Html position={[0, 1.95, 0]} center distanceFactor={7} zIndexRange={[10, 0]} className="tag3d">
        🏔️ HIMALAYAN
      </Html>
    </group>
  );
}

/* ================================================================== */
/* The driver's view: hood + steering wheel fixed to the camera        */
/* ================================================================== */
function DriverCab({ drive }: { drive: React.MutableRefObject<Drive> }) {
  const g = useRef<THREE.Group>(null);
  const wheel = useRef<THREE.Group>(null);
  const { camera } = useThree();
  useFrame((s) => {
    if (!g.current) return;
    g.current.position.copy(camera.position);
    g.current.quaternion.copy(camera.quaternion);
    g.current.visible = drive.current.blend > 0.85;
    if (wheel.current) wheel.current.rotation.z = -roadYaw(drive.current.z + 8) * 2.5 + Math.sin(s.clock.elapsedTime * 1.3) * 0.04;
  });
  return (
    <group ref={g}>
      {/* hood (camera looks down -z in its own space) */}
      <mesh position={[0, -1.72, -3.4]} rotation-x={0.1}>
        <boxGeometry args={[1.5, 0.5, 2.2]} />
        <meshStandardMaterial color="#c62828" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, -1.48, -4.48]}>
        <boxGeometry args={[1.2, 0.18, 0.05]} />
        <meshStandardMaterial color="#fff3b0" emissive="#fff3b0" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      <group ref={wheel} position={[0, -1.05, -0.9]} rotation-x={-1.1}>
        <mesh>
          <torusGeometry args={[0.36, 0.045, 8, 24]} />
          <meshStandardMaterial color="#1f2937" roughness={0.6} />
        </mesh>
        <mesh rotation-z={0}>
          <boxGeometry args={[0.7, 0.05, 0.05]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
      </group>
    </group>
  );
}

/* ================================================================== */
/* Camera: hero overview → turn onto the road → drive with the scroll  */
/* ================================================================== */
function CameraRig({ drive }: { drive: React.MutableRefObject<Drive> }) {
  const dir = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const smoothPtr = useRef({ x: 0, y: 0 });
  const focusSm = useRef({ w: 0, yaw: 0 });
  const baseFov = useRef(0);
  useFrame((s, dt) => {
    const d = drive.current;
    const k = Math.min(1, dt * 3);
    d.blend += (d.targetBlend - d.blend) * k;
    d.z += (d.targetZ - d.z) * Math.min(1, dt * 2.4);
    smoothPtr.current.x += (s.pointer.x - smoothPtr.current.x) * Math.min(1, dt * 2);
    smoothPtr.current.y += (s.pointer.y - smoothPtr.current.y) * Math.min(1, dt * 2);
    const t = s.clock.elapsedTime;
    const b = d.blend * d.blend * (3 - 2 * d.blend); // smoothstep

    // overview pose
    const ox = smoothPtr.current.x * 4 + Math.sin(t * 0.08) * 2;
    const oy = 10 + smoothPtr.current.y * 2;
    const oz = 30;
    // driver pose
    const z = Math.max(d.z, ROAD_START - 2);
    const bob = Math.sin(t * 9) * 0.035 + Math.sin(t * 3.3) * 0.02;
    const dx = roadX(z);
    const dy = 2.7 + bob;

    s.camera.position.set(THREE.MathUtils.lerp(ox, dx, b), THREE.MathUtils.lerp(oy, dy, b), THREE.MathUtils.lerp(oz, z, b));

    const overviewYaw = Math.PI; // looking back at the farm (-z)
    // glide the view toward the journey building being passed
    let focus = 0;
    let fyaw = focusSm.current.yaw;
    for (const j of JOURNEY) {
      const w = Math.max(0, 1 - Math.abs(z - (j.z - 9)) / 24);
      if (w > focus) {
        focus = w;
        const [lx, , lz] = beside(j.z, j.side * 22);
        fyaw = Math.atan2(lx - dx, lz - z);
      }
    }
    const f = focusSm.current;
    f.w += (focus * b - f.w) * Math.min(1, dt * 2);
    f.yaw += (fyaw - f.yaw) * Math.min(1, dt * 3);
    const fw = f.w * f.w * (3 - 2 * f.w);
    const driveYaw = THREE.MathUtils.lerp(roadYaw(z + 10), f.yaw, fw * 0.6) - smoothPtr.current.x * 0.35;
    const cam = s.camera as THREE.PerspectiveCamera;
    if (!baseFov.current) baseFov.current = cam.fov;
    const fov = baseFov.current - fw * 7;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const yaw = THREE.MathUtils.lerp(overviewYaw, driveYaw, b);
    const pitch = THREE.MathUtils.lerp(-0.2, -0.05 + smoothPtr.current.y * 0.08, b);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    look.copy(s.camera.position).add(dir);
    s.camera.lookAt(look);
  });
  return null;
}

/** Map page scroll to road distance: each page section sits at its station. */
function useScrollDrive(drive: React.MutableRefObject<Drive>, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let anchors: [number, number][] = [];
    let heroEnd = 1;
    const compute = () => {
      const vh = window.innerHeight;
      const hero = document.getElementById("top");
      heroEnd = Math.max(1, (hero?.offsetHeight ?? vh) * 0.8);
      anchors = [[heroEnd, ROAD_START]];
      STATIONS.forEach((s) => {
        const el = document.getElementById(s.id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        anchors.push([top - vh * 0.75, s.z - 30]); // arch appears ahead
        anchors.push([top + Math.max(el.offsetHeight - vh * 0.6, vh * 0.2), s.z + 14]); // passing the scenery
      });
      anchors.sort((a, b) => a[0] - b[0]);
      // final stretch: drive up to the home after the mailbox
      const maxY = document.documentElement.scrollHeight - vh;
      anchors.push([maxY, ROAD_END - 4]);
      // keep z monotonic
      for (let i = 1; i < anchors.length; i++) anchors[i][1] = Math.max(anchors[i][1], anchors[i - 1][1]);
      update();
    };
    const update = () => {
      const y = window.scrollY;
      drive.current.targetBlend = Math.min(1, y / heroEnd);
      let z = ROAD_START;
      if (y >= anchors[0]?.[0]) {
        z = anchors[anchors.length - 1][1];
        for (let i = 0; i < anchors.length - 1; i++) {
          const [y0, z0] = anchors[i];
          const [y1, z1] = anchors[i + 1];
          if (y >= y0 && y <= y1) {
            z = z0 + ((y - y0) / Math.max(1, y1 - y0)) * (z1 - z0);
            break;
          }
        }
      }
      drive.current.targetZ = z;
      const hud = document.getElementById("drive-hud");
      if (hud) {
        const next = STATIONS.find((s) => s.z + 10 > z) ?? STATIONS[STATIONS.length - 1];
        const meters = Math.max(0, Math.round((next.z - z) * 2));
        hud.dataset.show = drive.current.targetBlend > 0.9 ? "1" : "0";
        const home = z > ROAD_END - 20;
        hud.querySelector("b")!.textContent = home ? "Welcome to Rajeev's home" : meters < 12 ? `Arrived: ${next.sub}` : `Next stop: ${next.sub}`;
        hud.querySelector("i")!.textContent = home ? "🏡" : meters < 12 ? "🅿️" : `${meters} m`;
        hud.querySelector("small")!.textContent = `odometer ${(Math.max(0, z - ROAD_START) * 2 / 1000).toFixed(2)} km`;
      }
      const pop = document.getElementById("journey-pop");
      if (pop) {
        const j = JOURNEY.find((jj) => z > jj.z - 26 && z < jj.z + 8);
        pop.dataset.show = j && drive.current.targetBlend > 0.9 ? "1" : "0";
        if (j && pop.dataset.id !== j.id) {
          pop.dataset.id = j.id;
          pop.querySelector(".jp-icon")!.textContent = j.icon;
          pop.querySelector("small")!.textContent = `${j.year} · journey`;
          pop.querySelector("b")!.textContent = j.title;
          pop.querySelector("p")!.textContent = j.line;
        }
      }
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", compute);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", compute);
    };
  }, [drive, enabled]);
}

/* ================================================================== */
function Scene({ theme, drive }: { theme: "day" | "night"; drive: React.MutableRefObject<Drive> }) {
  const world = useRef<World>({ elev: theme === "day" ? 32 : -14, night: theme === "day" ? 0 : 1 });
  const harvesterX = useRef(FIELD_X + 8);
  return (
    <>
      <Atmosphere theme={theme} world={world} />
      <Land />
      <HeroField harvesterX={harvesterX} />
      <House world={world} position={[-16, 0, -7]} rotation={0.25} label="CLIENT 10.0.0.7" href="#farmhouse" />
      <Windmill position={[0, 0, -10]} label />
      <Barn position={[11, 0, -8]} rotation={-0.2} label="SOC · BARN" href="#seasons" />
      <Silo position={[19, 0, -9]} label="SERVER :443 · REPOS" href="#harvest" />
      <HeroNetwork />
      <HeroTractor world={world} />
      <HeroHarvester x={harvesterX} />
      <Mountains world={world} />
      <Road />
      <Verge />
      <Forest world={world} />
      <Birds />
      <RoadsideNetwork />
      <Stations world={world} />
      <Journey world={world} />
      <Biomes world={world} />
      <Windmill position={beside(STATIONS[3].z + 40, 22)} rotation={Math.PI / 2} />
      <Windmill position={beside(STATIONS[4].z + 40, -24)} rotation={-Math.PI / 2} />
      <Clouds />
      <DriverCab drive={drive} />
      <CameraRig drive={drive} />
    </>
  );
}

export default function Farm3D({ onReady, mode = "drive" }: { onReady?: () => void; mode?: "drive" | "showcase" }) {
  const theme = useTheme();
  const drive = useRef<Drive>({ blend: 0, z: ROAD_START, targetZ: ROAD_START, targetBlend: 0 });
  useScrollDrive(drive, mode === "drive");
  const mobile = typeof window !== "undefined" && window.innerWidth < 768;

  return (
    <div className="farm3d">
      <Canvas
        shadows
        dpr={mobile ? [1, 1.25] : [1, 1.75]}
        camera={{ position: [0, 10, 30], fov: mobile ? 62 : 48, near: 0.3, far: 5000 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.8;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          onReady?.();
        }}
      >
        <Scene theme={theme} drive={drive} />
      </Canvas>
    </div>
  );
}

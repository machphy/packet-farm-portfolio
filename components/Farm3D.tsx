"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sky, Sparkles, Stars } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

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
export const STATIONS = [
  { id: "farmhouse", title: "01 · FARMHOUSE", sub: "player profile" },
  { id: "seasons", title: "02 · SEASONS", sub: "career road" },
  { id: "skills", title: "03 · SEED STORE", sub: "skills & toolkit" },
  { id: "harvest", title: "04 · HARVEST", sub: "projects" },
  { id: "trophies", title: "05 · TROPHY SHED", sub: "achievements" },
  { id: "mailbox", title: "06 · MAILBOX", sub: "send a message" },
].map((s, i) => ({ ...s, z: ROAD_START + 50 + i * STATION_GAP }));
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
    scene.fog = new THREE.Fog(dayFog.clone(), 40, 150);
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
      { p: [-45, -1, -55], s: [38, 9, 18], c: "#6aa84f" },
      { p: [5, -1, -70], s: [55, 12, 22], c: "#78b356" },
      { p: [55, -1, -58], s: [40, 10, 18], c: "#6aa84f" },
    ];
    const rnd = seededRandom(21);
    for (let z = 30; z < ROAD_END + 160; z += 60) {
      for (const side of [1, -1]) {
        const [x, , zz] = beside(Math.min(z, ROAD_END), side * (85 + rnd() * 40));
        out.push({ p: [x, -1, zz + (z > ROAD_END ? z - ROAD_END : 0)], s: [30 + rnd() * 30, 7 + rnd() * 9, 22 + rnd() * 14], c: rnd() > 0.5 ? "#6aa84f" : "#7dbb5c" });
      }
    }
    out.push({ p: [roadX(ROAD_END), -1, ROAD_END + 120], s: [90, 18, 30], c: "#78b356" });
    return out;
  }, []);

  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Object3D();
    trees.forEach(([x, z, sc], i) => {
      m.position.set(x, 1 * sc, z);
      m.scale.setScalar(sc);
      m.rotation.set(0, 0, 0);
      m.updateMatrix();
      trunks.current!.setMatrixAt(i, m.matrix);
      m.position.set(x, 3 * sc, z);
      m.rotation.set(0, i, 0);
      m.updateMatrix();
      crowns.current!.setMatrixAt(i, m.matrix);
    });
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
  }, [trees]);

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 200]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial color="#5f9e3c" roughness={1} />
      </mesh>
      {hills.map((h, i) => (
        <mesh key={i} position={h.p} scale={h.s} receiveShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={h.c} flatShading roughness={1} />
        </mesh>
      ))}
      <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 2, 6]} />
        <meshStandardMaterial color="#6b4423" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, trees.length]} castShadow>
        <icosahedronGeometry args={[1.5, 0]} />
        <meshStandardMaterial color="#2f7d32" flatShading roughness={0.9} />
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
  const idx: number[] = [];
  let n = 0;
  for (let z = z0; z <= z1; z += 2) {
    const yaw = roadYaw(z);
    const cx = roadX(z) + Math.cos(yaw) * offset;
    const cz = z - Math.sin(yaw) * offset;
    const nx = Math.cos(yaw) * (width / 2);
    const nz = -Math.sin(yaw) * (width / 2);
    pos.push(cx + nx, y, cz + nz, cx - nx, y, cz - nz);
    if (n > 0) {
      const a = (n - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    n++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function Road() {
  const road = useMemo(() => ribbon(6, 12, ROAD_END + 8, 0.03), []);
  const tracks = useMemo(() => [ribbon(0.5, 12, ROAD_END + 8, 0.04, 1.2), ribbon(0.5, 12, ROAD_END + 8, 0.04, -1.2)], []);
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
      for (const side of [1, -1]) {
        if (nearStation) continue;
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
        <meshStandardMaterial color="#8fbf5a" roughness={1} />
      </mesh>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color="#b08850" roughness={1} />
      </mesh>
      {tracks.map((t, i) => (
        <mesh key={i} geometry={t} receiveShadow>
          <meshStandardMaterial color="#8a6838" roughness={1} />
        </mesh>
      ))}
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

function Plot({ position, height, color, label }: { position: [number, number, number]; height: number; color: string; label: string }) {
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
      <Label text={label} position={[0, 3.2, 0]} />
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
        <Plot position={[-11, 0, -6]} height={0.25} color="#8b5e34" label="S1 · SOWING · B.Tech" />
        <Plot position={[-11, 0, 4]} height={0.7} color="#65a30d" label="S2 · GROWING · Red Team" />
        <Plot position={[-11, 0, 14]} height={1.5} color="#e0b84c" label="S3 · HARVEST · SOC Analyst" />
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
      <AtStation z={ROAD_END + 10}>
        <House world={world} position={[0, 0, 0]} rotation={Math.PI} scale={1.5} wall="#fde7c4" label="RAJEEV'S FARMHOUSE" href="#mailbox" />
        <Sunflowers at={[[-6, 0, -3], [-7, 0, -1], [6, 0, -3], [7, 0, -1], [5, 0, 1]]} />
      </AtStation>
    </>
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
    const driveYaw = roadYaw(z + 10) - smoothPtr.current.x * 0.35;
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
      const maxY = document.documentElement.scrollHeight - window.innerHeight;
      if (y >= maxY - 4) z = Math.max(z, ROAD_END - 14);
      drive.current.targetZ = z;
      const hud = document.getElementById("drive-hud");
      if (hud) {
        const next = STATIONS.find((s) => s.z + 10 > z) ?? STATIONS[STATIONS.length - 1];
        const meters = Math.max(0, Math.round((next.z - z) * 2));
        hud.dataset.show = drive.current.targetBlend > 0.9 ? "1" : "0";
        hud.querySelector("b")!.textContent = meters < 12 ? `Arrived: ${next.sub}` : `Next stop: ${next.sub}`;
        hud.querySelector("i")!.textContent = meters < 12 ? "🅿️" : `${meters} m`;
        hud.querySelector("small")!.textContent = `odometer ${(Math.max(0, z - ROAD_START) * 2 / 1000).toFixed(2)} km`;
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
      <Road />
      <RoadsideNetwork />
      <Stations world={world} />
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

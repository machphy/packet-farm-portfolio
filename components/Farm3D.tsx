"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sky, Sparkles, Stars } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

/* ------------------------------------------------------------------ */
/* Theme: watch <html data-theme> so the HUD toggle drives the sun.     */
/* ------------------------------------------------------------------ */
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

// Shared, mutable world state read inside useFrame (avoids React re-renders per frame).
type World = { elev: number; night: number };

const FIELD_X = 34; // half-width of the fields
const ROWS = [1, 3, 7, 9, 11, 13]; // crop row centres (z); tractor lane at z=5
const HARVEST_ROW = 11;
const TRACTOR_LANE = 5;

/* ------------------------------------------------------------------ */
/* Sky, sun, moon, lights, fog                                          */
/* ------------------------------------------------------------------ */
function Atmosphere({ theme, world }: { theme: "day" | "night"; world: React.MutableRefObject<World> }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sky = useRef<any>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stars = useRef<THREE.Group>(null);
  const sparkles = useRef<THREE.Group>(null);
  const sunDisk = useRef<THREE.Mesh>(null);
  const { scene } = useThree();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const dayFog = useMemo(() => new THREE.Color("#cfe6f5"), []);
  const nightFog = useMemo(() => new THREE.Color("#0a1330"), []);
  const dawnFog = useMemo(() => new THREE.Color("#f4b183"), []);
  const warm = useMemo(() => new THREE.Color("#ffb36b"), []);
  const white = useMemo(() => new THREE.Color("#fff6e5"), []);

  useLayoutEffect(() => {
    scene.fog = new THREE.Fog(dayFog.clone(), 45, 140);
  }, [scene, dayFog]);

  useFrame((_, dt) => {
    const target = theme === "day" ? 32 : -14;
    // ease toward target over ~3s: this IS the sunrise / sunset animation
    world.current.elev += (target - world.current.elev) * Math.min(1, dt * 0.9);
    const e = world.current.elev;
    const night = THREE.MathUtils.clamp((4 - e) / 14, 0, 1);
    world.current.night = night;
    const dawn = 1 - Math.min(1, Math.abs(e - 4) / 12); // peaks near the horizon

    const phi = THREE.MathUtils.degToRad(90 - e);
    const theta = THREE.MathUtils.degToRad(200 + (32 - e) * 0.8);
    tmp.setFromSphericalCoords(1, phi, theta);

    if (sky.current?.material) sky.current.material.uniforms.sunPosition.value.copy(tmp);
    if (sun.current) {
      sun.current.position.copy(tmp).multiplyScalar(60);
      sun.current.intensity = THREE.MathUtils.clamp(e / 10, 0, 1) * 2.6;
      sun.current.color.copy(white).lerp(warm, dawn);
    }
    if (sunDisk.current) {
      sunDisk.current.position.copy(tmp).multiplyScalar(110);
      sunDisk.current.visible = e > -3;
    }
    if (moon.current) moon.current.intensity = night * 0.55;
    if (hemi.current) hemi.current.intensity = 0.25 + (1 - night) * 0.55;
    if (stars.current) stars.current.visible = night > 0.35;
    if (sparkles.current) sparkles.current.visible = night > 0.5;
    const fog = scene.fog as THREE.Fog | null;
    if (fog) fog.color.copy(dayFog).lerp(dawnFog, dawn * 0.7).lerp(nightFog, night);
  });

  return (
    <>
      <Sky ref={sky} distance={4500} turbidity={2.2} rayleigh={0.55} mieCoefficient={0.004} mieDirectionalG={0.8} />
      <mesh ref={sunDisk}>
        <sphereGeometry args={[4, 24, 24]} />
        <meshBasicMaterial color="#fff1b8" toneMapped={false} fog={false} />
      </mesh>
      <group ref={stars}>
        <Stars radius={120} depth={40} count={2500} factor={4} fade speed={0.6} />
        <mesh position={[-30, 38, -90]}>
          <sphereGeometry args={[3.2, 24, 24]} />
          <meshBasicMaterial color="#eef2ff" toneMapped={false} fog={false} />
        </mesh>
      </group>
      <hemisphereLight ref={hemi} args={["#cfe8ff", "#4d7a2e", 0.8]} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={2.4}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
      />
      <directionalLight ref={moon} position={[-30, 40, -60]} color="#9db4ff" intensity={0} />
      <group ref={sparkles}>
        <Sparkles count={90} scale={[70, 3, 16]} position={[0, 1.6, 7]} size={5} speed={0.35} color="#e8ff7a" />
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ground, hills, trees, fence                                          */
/* ------------------------------------------------------------------ */
function Land() {
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) {
      const x = -60 + rnd() * 120;
      const z = -14 - rnd() * 26;
      if (Math.abs(x) < 20 && z > -16) continue;
      out.push([x, z, 0.8 + rnd() * 0.9]);
    }
    return out;
  }, []);

  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const posts = useRef<THREE.InstancedMesh>(null);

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
    for (let i = 0; i < 36; i++) {
      m.position.set(-FIELD_X + i * 2, 0.6, -1.5);
      m.scale.setScalar(1);
      m.rotation.set(0, 0, 0);
      m.updateMatrix();
      posts.current!.setMatrixAt(i, m.matrix);
    }
    posts.current!.instanceMatrix.needsUpdate = true;
  }, [trees]);

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#5f9e3c" roughness={1} />
      </mesh>
      {/* ploughed field + dirt lane */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 7]} receiveShadow>
        <planeGeometry args={[FIELD_X * 2, 14.5]} />
        <meshStandardMaterial color="#7a5230" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, TRACTOR_LANE]} receiveShadow>
        <planeGeometry args={[FIELD_X * 2 + 30, 1.6]} />
        <meshStandardMaterial color="#b08850" roughness={1} />
      </mesh>
      {/* low-poly hills */}
      {[
        [-45, -55, 38, 9, 18, "#6aa84f"],
        [5, -70, 55, 12, 22, "#78b356"],
        [55, -58, 40, 10, 18, "#6aa84f"],
        [-80, -40, 30, 7, 20, "#7dbb5c"],
        [85, -38, 30, 8, 20, "#7dbb5c"],
      ].map(([x, z, sx, sy, sz, c], i) => (
        <mesh key={i} position={[x as number, -1, z as number]} scale={[sx as number, sy as number, sz as number]} receiveShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={c as string} flatShading roughness={1} />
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
      {/* fence = firewall */}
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

/* ------------------------------------------------------------------ */
/* Crops: instanced stalks that sway in a vertex shader                 */
/* ------------------------------------------------------------------ */
function useSwayMaterial(color: string, emissive = "#000000") {
  const uTime = useRef({ value: 0 });
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive, flatShading: true });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime.current;
      shader.vertexShader = "uniform float uTime;\n" + shader.vertexShader.replace(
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
  }, [color, emissive]);
  useFrame((s) => (uTime.current.value = s.clock.elapsedTime));
  return mat;
}

function Crops({ harvesterX }: { harvesterX: React.MutableRefObject<number> }) {
  const wheatMat = useSwayMaterial("#e0b84c");
  const greenMat = useSwayMaterial("#4f9a37");
  const wheat = useRef<THREE.InstancedMesh>(null);
  const greens = useRef<THREE.InstancedMesh>(null);
  const wheatGeo = useMemo(() => new THREE.ConeGeometry(0.09, 1.3, 4).translate(0, 0.65, 0), []);
  const greenGeo = useMemo(() => new THREE.ConeGeometry(0.16, 0.8, 5).translate(0, 0.4, 0), []);

  const layout = useMemo(() => {
    const w: { x: number; z: number; s: number; r: number }[] = [];
    const g: { x: number; z: number; s: number; r: number }[] = [];
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ROWS.forEach((rz, ri) => {
      const isWheat = ri % 2 === 0 || rz === HARVEST_ROW;
      for (let x = -FIELD_X + 0.3; x < FIELD_X; x += 0.42) {
        for (const dz of [-0.45, 0, 0.45]) {
          const item = { x: x + (rnd() - 0.5) * 0.2, z: rz + dz + (rnd() - 0.5) * 0.15, s: 0.8 + rnd() * 0.45, r: rnd() * Math.PI };
          (isWheat ? w : g).push(item);
        }
      }
    });
    return { w, g };
  }, []);

  const harvestIdx = useMemo(() => layout.w.map((p, i) => (Math.abs(p.z - HARVEST_ROW) < 0.8 ? i : -1)).filter((i) => i >= 0), [layout]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const place = (mesh: THREE.InstancedMesh, arr: typeof layout.w, h: number) => {
      arr.forEach((p, i) => {
        dummy.position.set(p.x, 0, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(1, p.s * h, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(wheat.current!, layout.w, 1);
    place(greens.current!, layout.g, 1);
  }, [layout, dummy]);

  // cut the harvest row behind the harvester (it drives +x → -x)
  const lastCut = useRef(99);
  useFrame(() => {
    const hx = harvesterX.current;
    const mesh = wheat.current!;
    const reset = hx > lastCut.current + 5; // harvester looped: regrow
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
      <instancedMesh ref={wheat} args={[wheatGeo, wheatMat, layout.w.length]} receiveShadow />
      <instancedMesh ref={greens} args={[greenGeo, greenMat, layout.g.length]} receiveShadow />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Buildings                                                            */
/* ------------------------------------------------------------------ */
function Label({ text, href, position }: { text: string; href: string; position: [number, number, number] }) {
  return (
    <Html position={position} center distanceFactor={22} zIndexRange={[20, 0]}>
      <a className="label3d" href={href}>
        {text}
      </a>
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

function Farmhouse({ world }: { world: React.MutableRefObject<World> }) {
  const roof = useMemo(() => prism(6.4, 2.4, 5.4), []);
  const win = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a8d8ff", emissive: "#ffc94a", emissiveIntensity: 0 }), []);
  useFrame(() => {
    win.emissiveIntensity = world.current.night * 2.2;
  });
  return (
    <group position={[-16, 0, -7]} rotation-y={0.25}>
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.6, 3.2, 4.6]} />
        <meshStandardMaterial color="#f1dcb8" roughness={0.9} />
      </mesh>
      <mesh geometry={roof} position={[0, 3.2, 0]} castShadow>
        <meshStandardMaterial color="#b3402f" roughness={0.8} flatShading />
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
      <Label text="CLIENT 10.0.0.7" href="#farmhouse" position={[0, 6.4, 0]} />
    </group>
  );
}

function Windmill() {
  const blades = useRef<THREE.Group>(null);
  useFrame((_, dt) => blades.current && (blades.current.rotation.z += dt * 0.9));
  return (
    <group position={[0, 0, -10]}>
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
      <mesh position={[0, 0.9, 1.45]}>
        <planeGeometry args={[0.9, 1.8]} />
        <meshStandardMaterial color="#6b4423" />
      </mesh>
      <Label text="ROUTER + FIREWALL" href="#skills" position={[0, 11.6, 0]} />
    </group>
  );
}

function Barn() {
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
    const g = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false });
    g.translate(0, 0, -3);
    return g;
  }, []);
  useFrame((s) => {
    if (siren.current) siren.current.emissive.set(Math.sin(s.clock.elapsedTime * 4) > 0 ? "#22c55e" : "#ef4444");
  });
  return (
    <group position={[11, 0, -8]} rotation-y={-0.2}>
      <mesh geometry={shape} castShadow receiveShadow>
        <meshStandardMaterial color="#b8352a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 5.42, 0]} rotation-z={Math.PI / 4} scale={[1, 1, 1]} castShadow>
        <boxGeometry args={[0.2, 0.2, 6.2]} />
        <meshStandardMaterial color="#5c1a14" />
      </mesh>
      {/* white X door */}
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
      <Label text="SOC · BARN" href="#seasons" position={[0, 7.4, 0]} />
    </group>
  );
}

function Silo() {
  const leds = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useFrame((s) => {
    leds.current.forEach((m, i) => m && (m.emissiveIntensity = Math.sin(s.clock.elapsedTime * 6 + i * 1.7) > 0 ? 2.5 : 0.2));
  });
  return (
    <group position={[19, 0, -9]}>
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
      <Label text="SERVER :443 · REPOS" href="#harvest" position={[0, 11.6, 0]} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Network cable + packets                                              */
/* ------------------------------------------------------------------ */
function Network() {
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
      const reply = i >= 4;
      let u = ((t * 0.12 + i * 0.25) % 1 + 1) % 1;
      if (reply) u = 1 - u;
      m.position.copy(curve.getPointAt(u));
    });
    if (bad.current) {
      // malicious packet: comes from the internet side, dropped at the router
      const c = (t * 0.16) % 1;
      const u = 1 - Math.min(c / 0.6, 1) * 0.47;
      bad.current.position.copy(curve.getPointAt(u));
      const dying = c > 0.6 ? Math.max(0, 1 - (c - 0.6) * 8) : 1;
      bad.current.scale.setScalar(dying);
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

/* ------------------------------------------------------------------ */
/* Vehicles                                                             */
/* ------------------------------------------------------------------ */
function Wheel({ r, w, position, spin }: { r: number; w: number; position: [number, number, number]; spin: React.MutableRefObject<THREE.Mesh[]> }) {
  return (
    <group position={position}>
      <mesh
        rotation-x={Math.PI / 2}
        castShadow
        ref={(m) => {
          if (m && !spin.current.includes(m)) spin.current.push(m);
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

function Tractor({ world }: { world: React.MutableRefObject<World> }) {
  const g = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Mesh[]>([]);
  const lamp = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const smoke = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const x = ((t * 3.2) % (FIELD_X * 2 + 24)) - FIELD_X - 12;
    if (g.current) {
      g.current.position.set(x, Math.abs(Math.sin(t * 14)) * 0.03, TRACTOR_LANE);
    }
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
      {/* trailer with packet crates */}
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
        <mesh position={[1.55, 0.7, 0]}>
          <boxGeometry args={[0.6, 0.08, 0.08]} />
          <meshStandardMaterial color="#444" />
        </mesh>
      </group>
      {/* body */}
      <mesh position={[0.3, 1.15, 0]} castShadow>
        <boxGeometry args={[2.4, 0.8, 1.1]} />
        <meshStandardMaterial color="#c62828" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[1.25, 1.3, 0]} castShadow>
        <boxGeometry args={[1.1, 0.7, 1.0]} />
        <meshStandardMaterial color="#e53935" roughness={0.4} metalness={0.2} />
      </mesh>
      {/* cab */}
      <mesh position={[-0.3, 2.15, 0]} castShadow>
        <boxGeometry args={[1.2, 1.2, 1.15]} />
        <meshStandardMaterial color="#bde3ff" transparent opacity={0.45} roughness={0.1} metalness={0.3} />
      </mesh>
      <mesh position={[-0.3, 2.8, 0]} castShadow>
        <boxGeometry args={[1.35, 0.12, 1.3]} />
        <meshStandardMaterial color="#b71c1c" />
      </mesh>
      {/* exhaust */}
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
      {/* headlights */}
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

function Harvester({ x }: { x: React.MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Mesh[]>([]);
  const reel = useRef<THREE.Group>(null);
  const chaff = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const span = FIELD_X * 2 + 16;
    x.current = FIELD_X + 8 - ((t * 2.1) % span);
    if (g.current) g.current.position.set(x.current, Math.abs(Math.sin(t * 10)) * 0.025, HARVEST_ROW);
    wheels.current.forEach((w) => (w.rotation.y += dt * 3));
    if (reel.current) reel.current.rotation.z += dt * 3;
    chaff.current.forEach((m, i) => {
      if (!m) return;
      const p = (t * 1.3 + i / 6) % 1;
      m.position.set(1.8 + p * 1.5, 0.6 + Math.sin(p * Math.PI) * 1.4, (i % 3 - 1) * 0.5);
      m.scale.setScalar(0.06 + 0.06 * (1 - p));
    });
  });
  return (
    <group ref={g}>
      {/* header + reel facing -x */}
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
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} ref={(m) => { chaff.current[i] = m; }}>
          <sphereGeometry args={[1, 5, 5]} />
          <meshStandardMaterial color="#e6c35c" />
        </mesh>
      ))}
      <Wheel r={0.85} w={0.5} position={[-0.8, 0.85, 1.05]} spin={wheels} />
      <Wheel r={0.85} w={0.5} position={[-0.8, 0.85, -1.05]} spin={wheels} />
      <Wheel r={0.5} w={0.35} position={[1.4, 0.5, 0.95]} spin={wheels} />
      <Wheel r={0.5} w={0.35} position={[1.4, 0.5, -0.95]} spin={wheels} />
      <Html position={[0, 4.6, 0]} center distanceFactor={22} zIndexRange={[20, 0]}>
        <span className="tag3d">REPO HARVESTER</span>
      </Html>
    </group>
  );
}

function Clouds() {
  const g = useRef<THREE.Group>(null);
  const puffs = useMemo(
    () =>
      [
        [-40, 26, -60],
        [10, 30, -75],
        [45, 24, -55],
        [-10, 34, -90],
      ].map(([x, y, z]) => ({ x, y, z })),
    [],
  );
  useFrame((_, dt) => {
    g.current?.children.forEach((c) => {
      c.position.x += dt * 1.2;
      if (c.position.x > 90) c.position.x = -90;
    });
  });
  return (
    <group ref={g}>
      {puffs.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]}>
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

/* ------------------------------------------------------------------ */
/* Camera: gentle drift + mouse parallax                                */
/* ------------------------------------------------------------------ */
function CameraRig() {
  const look = useMemo(() => new THREE.Vector3(0, 3, -2), []);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const cam = s.camera;
    const tx = s.pointer.x * 4 + Math.sin(t * 0.08) * 2;
    const ty = 10 + s.pointer.y * 2;
    cam.position.x += (tx - cam.position.x) * Math.min(1, dt * 1.5);
    cam.position.y += (ty - cam.position.y) * Math.min(1, dt * 1.5);
    cam.lookAt(look);
  });
  return null;
}

function Scene({ theme }: { theme: "day" | "night" }) {
  const world = useRef<World>({ elev: theme === "day" ? 32 : -14, night: theme === "day" ? 0 : 1 });
  const harvesterX = useRef(FIELD_X + 8);
  return (
    <>
      <Atmosphere theme={theme} world={world} />
      <Land />
      <Crops harvesterX={harvesterX} />
      <Farmhouse world={world} />
      <Windmill />
      <Barn />
      <Silo />
      <Network />
      <Tractor world={world} />
      <Harvester x={harvesterX} />
      <Clouds />
      <CameraRig />
    </>
  );
}

export default function Farm3D({ onReady }: { onReady?: () => void }) {
  const theme = useTheme();
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const mobile = typeof window !== "undefined" && window.innerWidth < 768;

  // stop rendering when the hero is scrolled away (saves battery)
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="farm3d">
      <Canvas
        shadows
        dpr={mobile ? [1, 1.25] : [1, 1.75]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 10, 30], fov: mobile ? 62 : 45, near: 0.5, far: 5000 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.8;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          onReady?.();
        }}
      >
        <Scene theme={theme} />
      </Canvas>
    </div>
  );
}

"use client";

import React, { useRef, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Line } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

export type CoreState = "idle" | "hover" | "entering" | "inside";
export type EmotionState = "neutral" | "positive" | "angry";

interface SceneProps {
  coreState: CoreState;
  emotionState?: EmotionState;
  onTransitionComplete: () => void;
}

/* ─────────────────────────────────────────────────────────────────────────────
   SCENE SETUP
───────────────────────────────────────────────────────────────────────────── */
function SceneSetup() {
  const { scene, gl } = useThree();
  useMemo(() => {
    scene.fog = new THREE.FogExp2(0xeaeff5, 0.016);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.00;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/* ─────────────────────────────────────────────────────────────────────────────
   VIEWPORT PARTICLE FIELD
───────────────────────────────────────────────────────────────────────────── */
function ViewportParticleField() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.002;
      groupRef.current.rotation.z = state.clock.elapsedTime * 0.001;
    }
  });

  return (
    <group ref={groupRef}>
      <Sparkles position={[0, 0, -6]} count={120} scale={[32, 20, 10]} size={8.0} speed={0.002} opacity={0.06} color="#dce4f0" />
      <Sparkles position={[0, 0, -2]} count={220} scale={[28, 16, 10]} size={3.5} speed={0.005} opacity={0.10} color="#e8eef6" />
      <Sparkles position={[0, 0, 2]} count={500} scale={[25, 14, 8]} size={0.8} speed={0.003} opacity={0.30} color="#f0f4fa" />
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ORBITAL TRAJECTORIES — 5 thin ellipses, close to the glass sphere
───────────────────────────────────────────────────────────────────────────── */
function OrbitalTrajectories({ coreState }: { coreState: CoreState }) {
  const groupRef = useRef<THREE.Group>(null);
  const progRef = useRef(0);

  const orbits = useMemo(() => {
    const data = [
      { rx: 0.75, ry: 0.75, tilt: [Math.PI/2.5, 0.1, 0],         op: 0.24, speed: 0.10 },
      { rx: 1.10, ry: 0.42, tilt: [-Math.PI/3.5, 0.4, Math.PI/4],op: 0.18, speed: -0.08 },
      { rx: 1.50, ry: 0.65, tilt: [Math.PI/1.8, -0.2, Math.PI/6],op: 0.13, speed: 0.06 },
      { rx: 1.90, ry: 0.48, tilt: [-Math.PI/5, 0.8, -Math.PI/3], op: 0.09, speed: -0.05 },
      { rx: 2.40, ry: 0.95, tilt: [Math.PI/4, -0.5, Math.PI/8],  op: 0.06, speed: 0.03 },
    ];

    return data.map((d) => {
      const curve = new THREE.EllipseCurve(0, 0, d.rx, d.ry, 0, 2 * Math.PI, false, 0);
      const points = curve.getPoints(128);
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      return { ...d, geo };
    });
  }, []);

  const spinRefs = orbits.map(() => useRef<THREE.Group>(null));

  useFrame((state, delta) => {
    const target = coreState === "idle" ? 0 : coreState === "hover" ? 0.4 : 1.0;
    progRef.current = THREE.MathUtils.lerp(progRef.current, target, 0.03);
    const p = progRef.current;
    
    const time = state.clock.elapsedTime;
    
    if (groupRef.current) {
      groupRef.current.scale.setScalar(1.0 + Math.sin(time * 0.5) * 0.02);
    }

    spinRefs.forEach((ref, i) => {
      if (ref.current) {
        ref.current.rotation.z += orbits[i].speed * delta * (1.0 + p * 2.0);
      }
    });
  });

  return (
    <group ref={groupRef}>
      {orbits.map((orbit, i) => (
        <group key={`orbit-${i}`} rotation={orbit.tilt as [number, number, number]}>
          <group ref={spinRefs[i]}>
            <mesh scale={[orbit.rx, orbit.ry, 1]}>
              <torusGeometry args={[1, 0.005, 16, 128]} />
              <meshBasicMaterial 
                color="#ffffff" 
                transparent 
                opacity={Math.min(1.0, orbit.op * 4.0)} 
                blending={THREE.AdditiveBlending} 
                depthWrite={false}
              />
            </mesh>
            <mesh position={[orbit.rx, 0, 0]}>
              <sphereGeometry args={[0.030, 16, 16]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.9} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh position={[-orbit.rx, 0, 0]}>
              <sphereGeometry args={[0.020, 16, 16]} />
              <meshBasicMaterial color="#a0c8ff" transparent opacity={0.8} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh position={[0, orbit.ry, 0]}>
              <sphereGeometry args={[0.015, 16, 16]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.6} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   CORE SURFACE PARTICLES — adjusted to match smaller glass shell
───────────────────────────────────────────────────────────────────────────── */
function CoreSurfaceParticles() {
  const COUNT = 300;
  const ref = useRef<THREE.Points>(null);

  const geo = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const RADIUS = 0.85;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < COUNT; i++) {
      const y = 1 - (i / (COUNT - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      pos[i * 3]     = Math.cos(theta) * r * RADIUS;
      pos[i * 3 + 1] = y * RADIUS;
      pos[i * 3 + 2] = Math.sin(theta) * r * RADIUS;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.08;
      ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.05) * 0.1;
      (ref.current.material as THREE.PointsMaterial).opacity =
        0.45 + Math.sin(state.clock.elapsedTime * 1.2) * 0.10;
    }
  });

  return (
    <points ref={ref} geometry={geo} renderOrder={12}>
      <pointsMaterial
        color="#a0c8ff"
        size={0.040}
        transparent
        opacity={0.50}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   CORE LENS FLARE
───────────────────────────────────────────────────────────────────────────── */
function CoreLensFlare() {
  const ref = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 16;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0.0,  "rgba(60,120,255,0.0)");
    grad.addColorStop(0.10, "rgba(60,120,255,0.04)");
    grad.addColorStop(0.25, "rgba(80,150,255,0.18)");
    grad.addColorStop(0.40, "rgba(100,180,255,0.45)");
    grad.addColorStop(0.48, "rgba(160,200,255,0.75)");
    grad.addColorStop(0.50, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.52, "rgba(160,200,255,0.75)");
    grad.addColorStop(0.60, "rgba(100,180,255,0.45)");
    grad.addColorStop(0.75, "rgba(80,150,255,0.18)");
    grad.addColorStop(0.90, "rgba(60,120,255,0.04)");
    grad.addColorStop(1.0,  "rgba(60,120,255,0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 16);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }, []);

  useFrame((state) => {
    if (ref.current) {
      ref.current.quaternion.copy(camera.quaternion);
      const t = state.clock.elapsedTime;
      ref.current.scale.setScalar(1.0 + Math.sin(t * 0.7) * 0.05);
    }
  });

  return (
    <group ref={ref} renderOrder={20}>
      <mesh>
        <planeGeometry args={[8, 0.12]} />
        <meshBasicMaterial
          map={texture}
          transparent
          opacity={0.80}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <planeGeometry args={[4, 0.04]} />
        <meshBasicMaterial
          map={texture}
          transparent
          opacity={0.60}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   GLASS SHELL — 25% smaller (radius 1.5), premium translucent sphere
───────────────────────────────────────────────────────────────────────────── */
function GlassShell() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.015;
    }
  });

  return (
    <mesh ref={ref} renderOrder={18}>
      <sphereGeometry args={[1.50, 48, 48]} />
      <meshStandardMaterial
        color="#e0eaff"
        transparent
        opacity={0.10}
        roughness={0.10}
        metalness={0.05}
        depthWrite={false}
        side={THREE.FrontSide}
      />
    </mesh>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   CENTER GLOW — soft blue-white luminous sphere at the exact center
───────────────────────────────────────────────────────────────────────────── */
function CenterGlow() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime;
      ref.current.scale.setScalar(1.0 + Math.sin(t * 0.8) * 0.08);
      (ref.current.material as THREE.MeshBasicMaterial).opacity =
        0.22 + Math.sin(t * 1.1) * 0.05;
    }
  });

  return (
    <mesh ref={ref} renderOrder={16}>
      <sphereGeometry args={[0.25, 48, 48]} />
      <meshBasicMaterial
        color="#4488ff"
        transparent
        opacity={0.35}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   AI SINGULARITY CORE
   2x particle density, concentrated toward center.
   Defined blue-white nucleus. Energy contained inside glass sphere.
───────────────────────────────────────────────────────────────────────────── */
function SingularityCore({ coreState, emotionState = "neutral" }: { coreState: CoreState; emotionState?: EmotionState }) {
  const groupRef    = useRef<THREE.Group>(null);
  const nucleusRef  = useRef<THREE.Mesh>(null);
  const hotRef      = useRef<THREE.Points>(null);
  const innerRef    = useRef<THREE.Points>(null);
  const outerRef    = useRef<THREE.Points>(null);
  const progRef     = useRef(0);

  /* ── Dense particle counts (balanced for performance) ── */
  const HOT   = 2000;
  const INNER = 2500;
  const OUTER = 1500;

  /* ── HOT CLOUD — very tight (0.28), high power (8) for dense core ── */
  const hotGeo = useMemo(() => {
    const pos = new Float32Array(HOT * 3);
    for (let i = 0; i < HOT; i++) {
      const r   = Math.pow(Math.random(), 8.0) * 0.28;
      const th  = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i*3]   = r * Math.sin(phi) * Math.cos(th);
      pos[i*3+1] = r * Math.sin(phi) * Math.sin(th) * 0.85;
      pos[i*3+2] = r * Math.cos(phi);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  /* ── INNER BODY — condensed (0.70), power 4 ── */
  const innerGeo = useMemo(() => {
    const pos   = new Float32Array(INNER * 3);
    const color = new Float32Array(INNER * 3);
    for (let i = 0; i < INNER; i++) {
      const r   = Math.pow(Math.random(), 4.0) * 0.70;
      const th  = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i*3]   = r * Math.sin(phi) * Math.cos(th);
      pos[i*3+1] = r * Math.sin(phi) * Math.sin(th) * 0.85;
      pos[i*3+2] = r * Math.cos(phi);
      const t = Math.min(r / 0.70, 1.0);
      color[i*3]   = THREE.MathUtils.lerp(1.00, 0.60, t);
      color[i*3+1] = THREE.MathUtils.lerp(1.00, 0.80, t);
      color[i*3+2] = THREE.MathUtils.lerp(1.00, 0.98, t);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color",    new THREE.BufferAttribute(color, 3));
    return g;
  }, []);

  /* ── OUTER CLOUD — condensed (base 0.50, ext 0.50) ── */
  const outerGeo = useMemo(() => {
    const pos   = new Float32Array(OUTER * 3);
    const color = new Float32Array(OUTER * 3);
    for (let i = 0; i < OUTER; i++) {
      const isStreamer = Math.random() < 0.15;
      const rBase = 0.50;
      const rExt  = isStreamer ? 0.50 + Math.random() * 0.55 : 0.50;
      const r     = rBase + Math.pow(Math.random(), isStreamer ? 0.4 : 1.2) * rExt;
      const th    = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      pos[i*3]   = r * Math.sin(phi) * Math.cos(th);
      pos[i*3+1] = r * Math.sin(phi) * Math.sin(th) * 0.80;
      pos[i*3+2] = r * Math.cos(phi);
      const t = Math.min((r - 0.50) / 1.1, 1.0);
      color[i*3]   = THREE.MathUtils.lerp(0.30, 0.45, t);
      color[i*3+1] = THREE.MathUtils.lerp(0.50, 0.62, t);
      color[i*3+2] = THREE.MathUtils.lerp(0.96, 0.88, t);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color",    new THREE.BufferAttribute(color, 3));
    return g;
  }, []);

  /* ── Per-frame animation ── */
  useFrame((_state, delta) => {
    const t = _state.clock.elapsedTime;

    const target = coreState === "idle" ? 0 : coreState === "hover" ? 0.4 : 1.0;
    progRef.current = THREE.MathUtils.lerp(progRef.current, target, 0.03);
    const p = progRef.current;

    const bf      = 0.80 + p * 0.90;
    const isAngry = emotionState === "angry";
    const speedMult = isAngry ? 1.5 : 1.0;
    
    const breathe = 1.0 + Math.sin(t * bf * speedMult) * (isAngry ? 0.06 : 0.03);
    const pulse   = 1.0 + Math.sin(t * bf * 1.9 * speedMult + 1.3) * (isAngry ? 0.03 : 0.015);

    if (nucleusRef.current) nucleusRef.current.scale.setScalar(breathe * (1 + p * 0.4));

    const sm = (1.0 + p * 0.65) * speedMult;
    if (hotRef.current) {
      hotRef.current.rotation.y += delta * sm * 0.55;
      hotRef.current.rotation.z += delta * sm * 0.20;
      hotRef.current.scale.setScalar(breathe);
    }
    if (innerRef.current) {
      innerRef.current.rotation.y += delta * sm * 0.32;
      innerRef.current.rotation.x += delta * sm * 0.10;
      innerRef.current.scale.setScalar(pulse);
    }

    let targetX = 0;
    let targetY = 0;
    let rxSpeed = 0;

    if (coreState === "inside") {
      if (emotionState === "angry") {
        targetX = 0.6;
        targetY = 0.3;
      } else if (emotionState === "positive") {
        targetX = 0.6;
        targetY = -0.3;
        rxSpeed = -0.5;
      }
    }

    if (groupRef.current) {
      const floatY = Math.sin(t * 0.28) * 0.05;
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, 0.02);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY + floatY, 0.02);
    }

    if (hotRef.current) hotRef.current.rotation.x += delta * rxSpeed;
    if (innerRef.current) innerRef.current.rotation.x += delta * (rxSpeed * 0.5);

    let targetHex = "#2a6bff";
    if (emotionState === "angry") targetHex = "#ff3333";
    if (emotionState === "positive") targetHex = "#44ff88";

    const tempColor = new THREE.Color(targetHex);
    if (nucleusRef.current) (nucleusRef.current.material as THREE.MeshBasicMaterial).color.lerp(tempColor, 0.05);
    if (hotRef.current) (hotRef.current.material as THREE.PointsMaterial).color.lerp(tempColor, 0.05);
    if (innerRef.current) (innerRef.current.material as THREE.PointsMaterial).color.lerp(tempColor, 0.05);
    if (outerRef.current) (outerRef.current.material as THREE.PointsMaterial).color.lerp(tempColor, 0.05);
  });

  return (
    <group ref={groupRef}>

      {/* ── 1. DEFINED NUCLEUS — larger, blue-white tint ── */}
      <mesh ref={nucleusRef}>
        <sphereGeometry args={[0.12, 48, 48]} />
        <meshBasicMaterial color="#6699ff" toneMapped={false} />
      </mesh>

      {/* ── 1b. CENTER GLOW — soft blue-white luminous sphere ── */}
      <CenterGlow />

      {/* ── 2. HOT PARTICLE CLOUD — 2x density, very concentrated ── */}
      <points ref={hotRef} geometry={hotGeo} renderOrder={15}>
        <pointsMaterial
          color="#3388ff" size={0.028} transparent opacity={0.85}
          depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation
        />
      </points>

      {/* ── 3. INNER BODY PARTICLES — 2x density, condensed ── */}
      <points ref={innerRef} geometry={innerGeo} renderOrder={14}>
        <pointsMaterial
          vertexColors size={0.038} transparent opacity={0.65}
          depthWrite={false} sizeAttenuation
        />
      </points>

      {/* ── 4. OUTER PARTICLE HAZE — 2x density, condensed ── */}
      <points ref={outerRef} geometry={outerGeo} renderOrder={13}>
        <pointsMaterial
          vertexColors size={0.055} transparent opacity={0.45}
          depthWrite={false} sizeAttenuation
        />
      </points>

      {/* ── 4b. SURFACE PARTICLES ── */}
      <CoreSurfaceParticles />

      {/* ── 5. CORE SPARKLES — scaled to fit inside 1.5 sphere ── */}
      <Sparkles count={80} scale={0.45} size={2.5} speed={0.01} opacity={0.95} color="#4488ff" />
      <Sparkles count={40} scale={0.70} size={4.0} speed={0.02} opacity={0.80} color="#88aaff" />

      {/* ── 5b. HORIZONTAL LENS FLARE ── */}
      <CoreLensFlare />

      {/* ── 6. GLASS SHELL — radius 1.5 ── */}
      <GlassShell />
      
      {/* ── 7. ORBITAL TRAJECTORIES — 5 ellipses, close to sphere ── */}
      <OrbitalTrajectories coreState={coreState} />
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   FLOOR
───────────────────────────────────────────────────────────────────────────── */
function FloorSurface() {
  const groupRef = useRef<THREE.Group>(null);
  const RIPPLE_COUNT = 8;
  const ripples = useRef<THREE.Mesh[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) groupRef.current.rotation.z = t * 0.0018;

    ripples.current.forEach((mesh, i) => {
      if (!mesh) return;
      const phase = (t * 0.25 + (i / RIPPLE_COUNT)) % 1.0; 
      const currentScale = 0.5 + phase * 7.0;
      mesh.scale.setScalar(currentScale);
      
      const opacity = Math.sin(Math.pow(phase, 0.5) * Math.PI) * 0.75 * (1.0 - phase);
      (mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, opacity);
    });
  });

  return (
    <group position={[0, -2.0, 0]} rotation={[-Math.PI / 2, 0, 0]} ref={groupRef}>
      <mesh frustumCulled={false}>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial
          color="#e2e8f2"
          roughness={0.80}
          metalness={0.10}
          transparent opacity={0.15}
          depthWrite={false}
        />
      </mesh>

      <mesh position={[0, 0, 0.002]} frustumCulled={false}>
        <circleGeometry args={[1.2, 64]} />
        <meshBasicMaterial color="#90b8ff" transparent opacity={0.15} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      {Array.from({ length: RIPPLE_COUNT }).map((_, i) => (
        <mesh 
          key={`ripple-${i}`} 
          ref={(el) => { if (el) ripples.current[i] = el; }} 
          position={[0, 0, 0.004]} 
          frustumCulled={false}
        >
          <ringGeometry args={[0.99, 1.0, 128]} />
          <meshBasicMaterial
            color="#88bbff"
            transparent 
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   PREMIUM FLOATING SPHERES
───────────────────────────────────────────────────────────────────────────── */
const PREMIUM_SPHERES = [
  { p: [-3.4,  0.5, -3.2] as [number,number,number], r: 0.28, sp: 0.10, ph: 0.0 },
  { p: [-2.6, -0.6,  0.6] as [number,number,number], r: 0.15, sp: 0.14, ph: 2.1 },
  { p: [ 3.8,  1.1, -1.8] as [number,number,number], r: 0.09, sp: 0.12, ph: 4.5 },
];

function FloatingSpheres() {
  const f0 = useRef<THREE.Mesh>(null);
  const f1 = useRef<THREE.Mesh>(null);
  const f2 = useRef<THREE.Mesh>(null);
  const refs = [f0, f1, f2];

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    refs.forEach((ref, i) => {
      if (!ref.current) return;
      const d = PREMIUM_SPHERES[i];
      ref.current.position.y = d.p[1] + Math.sin(t * d.sp + d.ph) * 0.10;
    });
  });

  return (
    <>
      {PREMIUM_SPHERES.map((d, i) => (
        <mesh key={`pf-${i}`} ref={refs[i]} position={d.p}>
          <sphereGeometry args={[d.r, 48, 48]} />
          <meshPhysicalMaterial
            color="#ffffff"
            transmission={0.9}
            opacity={1}
            metalness={0}
            roughness={0}
            ior={1.5}
            thickness={0.5}
            specularIntensity={1}
            specularColor="#ffffff"
            emissive="#4488ff"
            emissiveIntensity={0.4}
            transparent
          />
        </mesh>
      ))}
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   CORE LIGHT
───────────────────────────────────────────────────────────────────────────── */
function CoreLight({ coreState, emotionState = "neutral" }: { coreState: CoreState; emotionState?: EmotionState }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame((s) => {
    if (!ref.current) return;
    
    const isAngry = emotionState === "angry";
    const isPositive = emotionState === "positive";
    
    const targetInt = coreState === "idle" ? 1.5 : coreState === "hover" ? 3.5 : 7.0;
    
    const extraIntensity = isAngry ? Math.sin(s.clock.elapsedTime * 8.0) * 0.8 : (isPositive ? 0.5 : 0);
    
    ref.current.intensity = THREE.MathUtils.lerp(
      ref.current.intensity,
      targetInt + Math.sin(s.clock.elapsedTime * 1.20) * 0.15 + extraIntensity,
      0.06
    );

    let targetHex = "#2a6bff";
    if (emotionState === "angry") targetHex = "#ff4444";
    if (emotionState === "positive") targetHex = "#66ffaa";
    ref.current.color.lerp(new THREE.Color(targetHex), 0.05);
  });
  return (
    <pointLight ref={ref} position={[0, 0, 0]} color="#5588ff" intensity={1.5} distance={24} decay={2} />
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   CAMERA CONTROLLER
───────────────────────────────────────────────────────────────────────────── */
function CameraController({ coreState, onTransitionComplete }: {
  coreState: CoreState;
  onTransitionComplete: () => void;
}) {
  const { camera } = useThree();
  const progRef = useRef(0);
  const doneRef = useRef(false);

  useFrame((_s, delta) => {
    if (coreState !== "entering") {
      progRef.current = THREE.MathUtils.lerp(progRef.current, 0, 0.05);
      doneRef.current = false;
      return;
    }
    progRef.current = Math.min(1, progRef.current + delta * 0.48);
    const t  = progRef.current;
    const et = t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2;

    camera.position.set(
      THREE.MathUtils.lerp(0,   1.2, et),
      0,
      THREE.MathUtils.lerp(9.5, 4.0, et)
    );
    camera.lookAt(1.2, 0, 0);

    if (t >= 0.98 && !doneRef.current) {
      doneRef.current = true;
      onTransitionComplete();
    }
  });
  return null;
}

/* ─────────────────────────────────────────────────────────────────────────────
   GRAVITY PARTICLES (entry transition)
───────────────────────────────────────────────────────────────────────────── */
function GravityParticles({ coreState }: { coreState: CoreState }) {
  const COUNT   = 200;
  const ptRef   = useRef<THREE.Points>(null);
  const progRef = useRef(0);

  const initPos = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const r   = 2.5 + Math.random() * 4.0;
      const th  = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i*3]   = r * Math.sin(phi) * Math.cos(th);
      pos[i*3+1] = r * Math.sin(phi) * Math.sin(th);
      pos[i*3+2] = r * Math.cos(phi);
    }
    return pos;
  }, []);
  const curPos = useMemo(() => initPos.slice(), [initPos]);

  useFrame(() => {
    if (!ptRef.current) return;
    const target = coreState === "entering" ? 1 : 0;
    progRef.current = THREE.MathUtils.lerp(progRef.current, target, 0.04);
    const p    = progRef.current;
    const attr = ptRef.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      attr[i3]   = initPos[i3]   * (1 - p);
      attr[i3+1] = initPos[i3+1] * (1 - p);
      attr[i3+2] = initPos[i3+2] * (1 - p);
    }
    ptRef.current.geometry.attributes.position.needsUpdate = true;
    (ptRef.current.material as THREE.PointsMaterial).opacity = p * 0.35;
  });

  return (
    <points ref={ptRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[curPos, 3]} count={COUNT} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#99bbff" size={0.04} transparent opacity={0} depthWrite={false} sizeAttenuation />
    </points>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ROOT EXPORT
───────────────────────────────────────────────────────────────────────────── */
export default function EnergyCoreScene({ coreState, emotionState, onTransitionComplete }: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 9.5], fov: 44 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <SceneSetup />

      <ambientLight intensity={0.40} color="#f0f3f8" />
      <directionalLight position={[4, 7, 5]}   intensity={1.40} color="#f8faff" />
      <directionalLight position={[-3, 3, -2]} intensity={0.30} color="#e4eaf5" />
      <directionalLight position={[0, -4, 3]}  intensity={0.20} color="#eef2f8" />

      <ViewportParticleField />

      <group position={[1.2, 0, 0]}>
        <CoreLight coreState={coreState} emotionState={emotionState} />
        <SingularityCore coreState={coreState} emotionState={emotionState} />
        <FloorSurface />
        <FloatingSpheres />
      </group>

      <GravityParticles coreState={coreState} />
      <CameraController coreState={coreState} onTransitionComplete={onTransitionComplete} />

      <EffectComposer>
        <Bloom
          luminanceThreshold={0.40}
          luminanceSmoothing={0.20}
          mipmapBlur
          intensity={2.50}
          radius={0.60}
        />
        <Vignette offset={0.35} darkness={0.25} eskil={false} />
      </EffectComposer>
    </Canvas>
  );
}

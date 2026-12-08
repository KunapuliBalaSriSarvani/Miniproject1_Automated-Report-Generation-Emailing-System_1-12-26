import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface SceneScrollRef {
  progress: number; // 0..1 continuous across 6 stages
  stage: number; // 0..5
}

const STAGE_PALETTES = [
  new THREE.Color('#0EA5E9'), // Stage 1: Raw Data Ingest (Cyan/Cobalt)
  new THREE.Color('#14B8A6'), // Stage 2: Holographic ML Processing (Teal)
  new THREE.Color('#3B82F6'), // Stage 3: 3D Report Assembly (Cobalt Blue)
  new THREE.Color('#10B981'), // Stage 4: Email Packaging (Emerald)
  new THREE.Color('#06B6D4'), // Stage 5: Network Dispatch (Electric Cyan)
  new THREE.Color('#22C55E'), // Stage 6: Live Dashboard Ready (Emerald/Gold)
];

function lerpColor(progress: number, out: THREE.Color) {
  const scaled = Math.max(0, Math.min(STAGE_PALETTES.length - 1, progress * (STAGE_PALETTES.length - 1)));
  const idx = Math.floor(scaled);
  const next = Math.min(STAGE_PALETTES.length - 1, idx + 1);
  const t = scaled - idx;
  out.copy(STAGE_PALETTES[idx]).lerp(STAGE_PALETTES[next], t);
}

/**
 * Interactive Camera Rig responding smoothly to cursor movement + scroll depth.
 */
function CameraRig({ scrollRef }: { scrollRef: React.MutableRefObject<SceneScrollRef> }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 0.4, 9.2));

  useFrame((state, delta) => {
    const p = scrollRef.current.progress;
    const mx = state.pointer.x;
    const my = state.pointer.y;

    // Gentle orbital sweep across the 6 scroll stages
    const baseZ = 9.4 - Math.sin(p * Math.PI) * 1.6 + (p > 0.8 ? (p - 0.8) * 6.5 : 0);
    const baseX = Math.sin(p * Math.PI * 1.4) * 1.1 + mx * 0.85;
    const baseY = 0.35 + Math.cos(p * Math.PI * 2) * 0.45 + my * 0.55;

    targetPos.current.set(baseX, baseY, baseZ);
    camera.position.lerp(targetPos.current, 1 - Math.exp(-delta * 4.5));
    camera.lookAt(mx * 0.25, my * 0.15, 0);
  });

  return null;
}

/**
 * Background Universe: Perspective Grid + 900 Flowing Data Particles + Light Streaks
 */
function ParticleUniverse({
  scrollRef,
  particleCount,
}: {
  scrollRef: React.MutableRefObject<SceneScrollRef>;
  particleCount: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const gridRef = useRef<THREE.Group>(null);
  const streaksRef = useRef<THREE.Group>(null);

  const { basePositions, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const spd = new Float32Array(particleCount);
    const phs = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const r = 3.2 + Math.random() * 11.5;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 9.0;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r - 2.0;
      spd[i] = 0.35 + Math.random() * 0.9;
      phs[i] = Math.random() * Math.PI * 2;
    }
    return { basePositions: pos, speeds: spd, phases: phs };
  }, [particleCount]);

  const dynamicPositions = useMemo(() => new Float32Array(basePositions), [basePositions]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;

    if (pointsRef.current) {
      const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      // Stage 1 pulls particles strongly inward into the AI Core; Stage 5 bursts outward
      const pullFactor =
        p < 0.25
          ? 1.0 - p * 2.4
          : p > 0.65 && p < 0.88
            ? 1.0 + (p - 0.65) * 1.4
            : 0.55 + Math.sin(p * Math.PI) * 0.4;

      for (let i = 0; i < particleCount; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];
        const angle = t * 0.14 * speeds[i] + phases[i] * 0.1;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const rx = (bx * cosA - bz * sinA) * Math.max(0.28, pullFactor);
        const rz = (bx * sinA + bz * cosA) * Math.max(0.28, pullFactor);
        arr[i * 3] = rx;
        arr[i * 3 + 1] = by * Math.max(0.45, pullFactor) + Math.sin(t * speeds[i] + phases[i]) * 0.28;
        arr[i * 3 + 2] = rz;
      }
      attr.needsUpdate = true;
    }

    if (gridRef.current) {
      gridRef.current.position.z = ((t * 1.4 + p * 8.0) % 2.0) - 2.0;
    }

    if (streaksRef.current) {
      streaksRef.current.children.forEach((child, idx) => {
        const speed = 2.6 + idx * 0.45;
        const offset = ((t * speed + idx * 3.1) % 24) - 12;
        child.position.x = offset;
      });
    }
  });

  return (
    <group>
      {/* Animated Deep Perspective Floor Grid */}
      <group ref={gridRef} position={[0, -3.7, -2]} rotation={[0, 0, 0]}>
        <gridHelper args={[44, 44, '#0F766E', '#0F172A']} />
      </group>

      {/* Moving Light Streaks */}
      <group ref={streaksRef}>
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={i} position={[0, -2.5 + i * 0.78, -6.5 - (i % 3) * 1.8]}>
            <boxGeometry args={[2.2 + (i % 3) * 0.8, 0.018, 0.018]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#14B8A6' : '#3B82F6'} transparent opacity={0.38} />
          </mesh>
        ))}
      </group>

      {/* 3D Floating Dust & Raw Data Particle Field */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particleCount}
            array={dynamicPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.075}
          color="#5EEAD4"
          transparent
          opacity={0.78}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

/**
 * Massive Central 3D AI Neural Core with Holographic Orbital Rings & Energy Wave
 */
function AICoreGroup({ scrollRef }: { scrollRef: React.MutableRefObject<SceneScrollRef> }) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const waveRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const dynColor = useMemo(() => new THREE.Color('#14B8A6'), []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;
    lerpColor(p, dynColor);

    if (groupRef.current) {
      // Cursor reactive tilt + hover
      const tx = state.pointer.y * 0.35;
      const ty = state.pointer.x * 0.45;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, tx, 1 - Math.exp(-delta * 5));
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, ty, 1 - Math.exp(-delta * 5));

      // Scale boost in Stage 2 (processing), subtle recede in Stage 6 (dashboard reveal)
      const targetScale =
        p > 0.14 && p < 0.38
          ? 1.18
          : p > 0.82
            ? 0.72
            : 1.0;
      const s = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 1 - Math.exp(-delta * 4));
      groupRef.current.scale.setScalar(s);
    }

    const energyBoost = p > 0.14 && p < 0.45 ? 1.9 : 1.0;
    if (innerRef.current) {
      innerRef.current.rotation.y += delta * 0.42 * energyBoost;
      innerRef.current.rotation.x += delta * 0.25 * energyBoost;
      (innerRef.current.material as THREE.MeshStandardMaterial).emissive.copy(dynColor);
    }
    if (cageRef.current) {
      cageRef.current.rotation.y -= delta * 0.28 * energyBoost;
      cageRef.current.rotation.z += delta * 0.18;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.55 * energyBoost;
      ring1Ref.current.rotation.x = 1.1 + Math.sin(t * 0.6) * 0.18;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.42 * energyBoost;
      ring2Ref.current.rotation.y = 0.8 + Math.cos(t * 0.5) * 0.2;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x += delta * 0.35;
      ring3Ref.current.rotation.y += delta * 0.48;
    }
    if (waveRef.current) {
      const wavePhase = (t * 0.9) % 1;
      waveRef.current.scale.setScalar(1.2 + wavePhase * 2.1);
      (waveRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - wavePhase) * 0.32;
      (waveRef.current.material as THREE.MeshBasicMaterial).color.copy(dynColor);
    }
    if (coreLightRef.current) {
      coreLightRef.current.color.copy(dynColor);
      coreLightRef.current.intensity = 4.2 + Math.sin(t * 3.0) * 0.8;
    }
  });

  return (
    <group ref={groupRef}>
      <pointLight ref={coreLightRef} position={[0, 0, 0]} intensity={4.5} distance={14} color="#14B8A6" />

      {/* Solid Crystalline AI Nucleus */}
      <mesh ref={innerRef} castShadow>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive="#14B8A6"
          emissiveIntensity={1.6}
          metalness={0.85}
          roughness={0.18}
          flatShading
        />
      </mesh>

      {/* Outer Holographic Neural Lattice */}
      <mesh ref={cageRef}>
        <icosahedronGeometry args={[1.42, 1]} />
        <meshBasicMaterial color="#38BDF8" wireframe transparent opacity={0.34} />
      </mesh>

      {/* 3 Counter-Rotating Holographic Rings */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.88, 0.028, 16, 100]} />
        <meshBasicMaterial color="#14B8A6" transparent opacity={0.78} />
      </mesh>
      <mesh ref={ring2Ref}>
        <torusGeometry args={[2.22, 0.022, 16, 100]} />
        <meshBasicMaterial color="#3B82F6" transparent opacity={0.62} />
      </mesh>
      <mesh ref={ring3Ref} rotation={[Math.PI / 3, 0.4, 0]}>
        <torusGeometry args={[2.55, 0.014, 12, 90]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.35} />
      </mesh>

      {/* Expanding Energy Wave Ring */}
      <mesh ref={waveRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.0, 1.06, 64]} />
        <meshBasicMaterial color="#14B8A6" side={THREE.DoubleSide} transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

/**
 * 3D Report Page / PDF Sheet Product Mesh
 */
function ReportSheet3D({
  accentColor,
  basePos,
  phase,
  scrollRef,
  index,
}: {
  accentColor: string;
  basePos: [number, number, number];
  phase: number;
  scrollRef: React.MutableRefObject<SceneScrollRef>;
  index: number;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;

    // Stage 3 aligns sheets smoothly in foreground showcase; Stage 4 pulls into envelope morph
    const focusBoost = p > 0.28 && p < 0.56 ? 1.15 : 1.0;
    const spreadX = basePos[0] * (1.0 - Math.max(0, p - 0.52) * 0.45);
    const hoverY = Math.sin(t * 1.1 + phase) * 0.24;

    ref.current.position.x = THREE.MathUtils.lerp(
      ref.current.position.x,
      spreadX + state.pointer.x * (0.28 + index * 0.06),
      1 - Math.exp(-delta * 4),
    );
    ref.current.position.y = THREE.MathUtils.lerp(
      ref.current.position.y,
      basePos[1] + hoverY + state.pointer.y * 0.22,
      1 - Math.exp(-delta * 4),
    );
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, basePos[2], 1 - Math.exp(-delta * 4));

    ref.current.rotation.y = Math.sin(t * 0.5 + phase) * 0.28 + state.pointer.x * 0.22;
    ref.current.rotation.x = Math.cos(t * 0.4 + phase) * 0.12 - state.pointer.y * 0.14;
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, focusBoost, 1 - Math.exp(-delta * 4)));
  });

  return (
    <group ref={ref} position={basePos}>
      {/* Main Glassmorphic Page Body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.05, 1.38, 0.045]} />
        <meshPhysicalMaterial
          color="#F8FAFC"
          roughness={0.2}
          metalness={0.08}
          transmission={0.18}
          transparent
          opacity={0.95}
        />
      </mesh>
      {/* Glowing Edge Rim */}
      <mesh>
        <boxGeometry args={[1.08, 1.41, 0.02]} />
        <meshBasicMaterial color={accentColor} wireframe transparent opacity={0.35} />
      </mesh>
      {/* PDF / Word / Excel Header Strip */}
      <mesh position={[0, 0.52, 0.032]}>
        <boxGeometry args={[0.88, 0.16, 0.018]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.65} />
      </mesh>
      {/* Narrative Text Bars */}
      <mesh position={[-0.1, 0.26, 0.032]}>
        <boxGeometry args={[0.68, 0.05, 0.012]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[-0.16, 0.14, 0.032]}>
        <boxGeometry args={[0.56, 0.045, 0.012]} />
        <meshStandardMaterial color="#64748B" />
      </mesh>
      {/* Mini 3D Chart Bars right on the Document */}
      {[-0.26, -0.09, 0.09, 0.26].map((bx, i) => {
        const bh = [0.22, 0.36, 0.28, 0.44][i];
        return (
          <mesh key={i} position={[bx, -0.38 + bh / 2, 0.045]}>
            <boxGeometry args={[0.11, bh, 0.04]} />
            <meshStandardMaterial color={i % 2 === 0 ? accentColor : '#0F766E'} emissive={accentColor} emissiveIntensity={0.35} />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * 3D Analytics Chart Panel Mesh
 */
function AnalyticsChart3D({
  basePos,
  phase,
  scrollRef,
}: {
  basePos: [number, number, number];
  phase: number;
  scrollRef: React.MutableRefObject<SceneScrollRef>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const barsRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;
    if (groupRef.current) {
      groupRef.current.position.y = basePos[1] + Math.sin(t * 0.9 + phase) * 0.22 + state.pointer.y * 0.2;
      groupRef.current.position.x = basePos[0] + state.pointer.x * 0.25;
      groupRef.current.rotation.y = -0.35 + Math.sin(t * 0.4 + phase) * 0.18 + state.pointer.x * 0.18;
      const targetS = p > 0.72 ? 1.16 : 1.0;
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetS, 1 - Math.exp(-delta * 4)));
    }
    if (barsRef.current) {
      barsRef.current.children.forEach((bar, i) => {
        const pulse = 0.75 + Math.abs(Math.sin(t * 1.4 + i * 0.7)) * 0.55;
        bar.scale.y = THREE.MathUtils.lerp(bar.scale.y, pulse, 1 - Math.exp(-delta * 6));
      });
    }
  });

  return (
    <group ref={groupRef} position={basePos}>
      {/* Frosted Glass Dashboard Slate */}
      <mesh>
        <boxGeometry args={[1.55, 1.05, 0.05]} />
        <meshPhysicalMaterial
          color="#0F172A"
          metalness={0.4}
          roughness={0.2}
          transparent
          opacity={0.82}
        />
      </mesh>
      <mesh>
        <boxGeometry args={[1.58, 1.08, 0.02]} />
        <meshBasicMaterial color="#14B8A6" wireframe transparent opacity={0.42} />
      </mesh>
      {/* Rising Animated 3D Bars */}
      <group ref={barsRef} position={[0, -0.3, 0.07]}>
        {[-0.48, -0.24, 0, 0.24, 0.48].map((x, idx) => (
          <mesh key={idx} position={[x, 0.22, 0]}>
            <boxGeometry args={[0.14, 0.48, 0.07]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#14B8A6' : '#3B82F6'}
              emissive={idx % 2 === 0 ? '#0F766E' : '#1D4ED8'}
              emissiveIntensity={0.85}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * 3D Glowing Email Envelope Packet (transforms & streaks outward in Stage 4-5)
 */
function EmailEnvelope3D({
  basePos,
  phase,
  orbitIndex,
  scrollRef,
}: {
  basePos: [number, number, number];
  phase: number;
  orbitIndex: number;
  scrollRef: React.MutableRefObject<SceneScrollRef>;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;

    // Stage 4-5 launches envelopes along futuristic curved dispatch trajectories
    const dispatchDrive = Math.max(0, (p - 0.5) * 2.2);
    const orbitAngle = t * (0.45 + dispatchDrive * 0.7) + phase;
    const radiusBoost = 1.0 + dispatchDrive * 0.65;

    const tx = basePos[0] * radiusBoost + Math.cos(orbitAngle) * (0.45 + dispatchDrive * 0.8) + state.pointer.x * 0.3;
    const ty = basePos[1] + Math.sin(t * 1.2 + phase) * 0.26 + Math.sin(orbitAngle) * 0.25 + state.pointer.y * 0.2;
    const tz = basePos[2] + Math.sin(orbitAngle * 0.7) * 0.5;

    ref.current.position.lerp(new THREE.Vector3(tx, ty, tz), 1 - Math.exp(-delta * 4.5));
    ref.current.rotation.y = Math.sin(t * 0.8 + orbitIndex) * 0.45;
    ref.current.rotation.z = Math.cos(t * 0.6 + orbitIndex) * 0.14;
    const scaleBoost = p > 0.48 && p < 0.86 ? 1.24 : 0.96;
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, scaleBoost, 1 - Math.exp(-delta * 4)));
  });

  return (
    <group ref={ref} position={basePos}>
      {/* Envelope Body */}
      <mesh castShadow>
        <boxGeometry args={[1.15, 0.74, 0.08]} />
        <meshStandardMaterial color="#ECFEFF" metalness={0.25} roughness={0.2} />
      </mesh>
      {/* Top Flap Accent */}
      <mesh position={[0, 0.14, 0.055]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.56, 0.56, 0.02]} />
        <meshStandardMaterial color="#0F766E" emissive="#14B8A6" emissiveIntensity={0.65} />
      </mesh>
      {/* Verified Delivery Seal Node */}
      <mesh position={[0, -0.02, 0.085]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={1.6} />
      </mesh>
      {/* Outer Glow Frame */}
      <mesh>
        <boxGeometry args={[1.2, 0.79, 0.03]} />
        <meshBasicMaterial color="#14B8A6" wireframe transparent opacity={0.45} />
      </mesh>
    </group>
  );
}

/**
 * Floating Raw Data Cubes orbiting the Core (fly inward during Stage 1)
 */
function FloatingDataCubes({ scrollRef }: { scrollRef: React.MutableRefObject<SceneScrollRef> }) {
  const cubesRef = useRef<THREE.Group>(null);
  const cubeConfigs = useMemo(
    () => [
      { pos: [-4.4, 2.2, -1.6] as [number, number, number], size: 0.36, color: '#38BDF8', phase: 0.2 },
      { pos: [4.6, 2.1, -2.1] as [number, number, number], size: 0.42, color: '#14B8A6', phase: 1.4 },
      { pos: [-4.8, -1.9, -0.8] as [number, number, number], size: 0.32, color: '#3B82F6', phase: 2.3 },
      { pos: [4.3, -2.0, -1.2] as [number, number, number], size: 0.38, color: '#10B981', phase: 3.1 },
      { pos: [0.4, 3.3, -2.4] as [number, number, number], size: 0.3, color: '#F59E0B', phase: 4.0 },
      { pos: [-1.8, -2.8, -2.0] as [number, number, number], size: 0.34, color: '#06B6D4', phase: 5.1 },
    ],
    [],
  );

  useFrame((state, delta) => {
    if (!cubesRef.current) return;
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;
    // Cubes converge slightly near Core at Stage 1-2, then expand nicely
    const converge = p < 0.28 ? 1.0 - p * 1.4 : 0.75 + p * 0.45;

    cubesRef.current.children.forEach((child, idx) => {
      const cfg = cubeConfigs[idx];
      child.rotation.x += delta * 0.55;
      child.rotation.y += delta * 0.75;
      child.position.set(
        cfg.pos[0] * converge + Math.sin(t + cfg.phase) * 0.22,
        cfg.pos[1] * converge + Math.cos(t * 0.8 + cfg.phase) * 0.24,
        cfg.pos[2],
      );
    });
  });

  return (
    <group ref={cubesRef}>
      {cubeConfigs.map((cfg, i) => (
        <mesh key={i} position={cfg.pos}>
          <boxGeometry args={[cfg.size, cfg.size, cfg.size]} />
          <meshStandardMaterial
            color={cfg.color}
            emissive={cfg.color}
            emissiveIntensity={0.65}
            metalness={0.7}
            roughness={0.2}
            transparent
            opacity={0.82}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Neural Network Lines & Orbiting AI Synapses connecting Core to Floating Assets
 */
function NeuralNetworkLines() {
  const linesRef = useRef<THREE.Group>(null);
  const endpoints = useMemo(
    () => [
      new THREE.Vector3(-3.3, 1.4, 0.8),
      new THREE.Vector3(3.4, 1.3, 0.5),
      new THREE.Vector3(-3.1, -1.4, 1.1),
      new THREE.Vector3(3.2, -1.5, 0.9),
      new THREE.Vector3(0.0, 2.7, -0.5),
      new THREE.Vector3(0.0, -2.5, -0.6),
    ],
    [],
  );

  const lineObjects = useMemo(() => {
    return endpoints.map((end, i) => {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(end.x * 0.45, end.y * 0.85, end.z + 0.8),
        end,
      );
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
      const mat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? '#14B8A6' : '#3B82F6',
        transparent: true,
        opacity: 0.38,
      });
      return new THREE.Line(geo, mat);
    });
  }, [endpoints]);

  useFrame((state) => {
    if (linesRef.current) {
      linesRef.current.rotation.y = Math.sin(state.clock.getElapsedTime() * 0.22) * 0.14;
    }
  });

  return (
    <group ref={linesRef}>
      {lineObjects.map((obj, i) => (
        <primitive key={i} object={obj} />
      ))}
    </group>
  );
}

export default function ReportFlow3DWorld({
  scrollRef,
  compact = false,
}: {
  scrollRef: React.MutableRefObject<SceneScrollRef>;
  compact?: boolean;
}) {
  useEffect(() => {
    return () => {
      // Cleanup handled cleanly by R3F Canvas unmount
    };
  }, []);

  return (
    <Canvas
      dpr={compact ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0.4, 9.4], fov: 46, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="w-full h-full"
    >
      <color attach="background" args={['#050914']} />
      <fog attach="fog" args={['#050914', 10, 26]} />

      {/* Atmospheric Multi-Point Dynamic Lighting */}
      <ambientLight intensity={0.48} />
      <directionalLight position={[6, 8, 6]} intensity={1.35} color="#E0F2FE" />
      <directionalLight position={[-6, -4, 4]} intensity={0.8} color="#14B8A6" />

      <CameraRig scrollRef={scrollRef} />
      <ParticleUniverse scrollRef={scrollRef} particleCount={compact ? 420 : 880} />
      <AICoreGroup scrollRef={scrollRef} />
      <NeuralNetworkLines />
      <FloatingDataCubes scrollRef={scrollRef} />

      {/* Foreground Floating Report Documents & PDF Sheets */}
      <ReportSheet3D
        accentColor="#EF4444"
        basePos={[-3.35, 1.45, 0.85]}
        phase={0.4}
        scrollRef={scrollRef}
        index={0}
      />
      <ReportSheet3D
        accentColor="#2563EB"
        basePos={[3.45, 1.35, 0.45]}
        phase={2.1}
        scrollRef={scrollRef}
        index={1}
      />

      {/* Foreground 3D Analytics Charts */}
      <AnalyticsChart3D basePos={[-3.15, -1.42, 1.1]} phase={1.3} scrollRef={scrollRef} />

      {/* Foreground Glowing 3D Email Envelopes */}
      <EmailEnvelope3D basePos={[3.25, -1.35, 1.05]} phase={0.8} orbitIndex={0} scrollRef={scrollRef} />
      <EmailEnvelope3D basePos={[0.2, 2.75, -0.45]} phase={3.2} orbitIndex={1} scrollRef={scrollRef} />
    </Canvas>
  );
}

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface SceneScrollRef {
  progress: number; // 0..1 continuous across 6 stages
  stage: number; // 0..5
}

// Match ReportFlow's warm light-editorial palette (Slate-Teal, Cobalt, Emerald, Navy Ink)
const STAGE_PALETTES = [
  new THREE.Color('#0F766E'), // Stage 1: Raw Data Ingest (Slate-Teal)
  new THREE.Color('#1D4ED8'), // Stage 2: Holographic ML Processing (Cobalt)
  new THREE.Color('#0F172A'), // Stage 3: 3D Report Assembly (Navy Ink)
  new THREE.Color('#059669'), // Stage 4: Email Packaging (Emerald)
  new THREE.Color('#0F766E'), // Stage 5: Network Dispatch (Teal)
  new THREE.Color('#059669'), // Stage 6: Live Dashboard Ready (Emerald)
];

function lerpColor(progress: number, out: THREE.Color) {
  const scaled = Math.max(0, Math.min(STAGE_PALETTES.length - 1, progress * (STAGE_PALETTES.length - 1)));
  const idx = Math.floor(scaled);
  const next = Math.min(STAGE_PALETTES.length - 1, idx + 1);
  out.copy(STAGE_PALETTES[idx]).lerp(STAGE_PALETTES[next], scaled - idx);
}

function CameraRig({ scrollRef }: { scrollRef: React.MutableRefObject<SceneScrollRef> }) {
  const { camera, size } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 0.45, 11.4));

  useFrame((state, delta) => {
    const p = scrollRef.current.progress;
    const mx = state.pointer.x;
    const my = state.pointer.y;
    const aspect = size.width / Math.max(1, size.height);
    // Keep all 3D orbital assets comfortably inside frame on portrait or narrow split viewports
    const responsiveZ = aspect < 1.05 ? 11.4 / Math.max(0.74, aspect) : 11.0;

    const baseZ = responsiveZ - Math.sin(p * Math.PI) * 0.9 + (p > 0.8 ? (p - 0.8) * 3.0 : 0);
    const baseX = Math.sin(p * Math.PI * 1.1) * 0.55 + mx * 0.48;
    const baseY = 0.42 + Math.cos(p * Math.PI * 1.4) * 0.25 + my * 0.35;

    targetPos.current.set(baseX, baseY, baseZ);
    camera.position.lerp(targetPos.current, 1 - Math.exp(-delta * 4.5));
    camera.lookAt(mx * 0.14, my * 0.1, 0);
  });

  return null;
}

function LightStudioUniverse({
  scrollRef,
  particleCount,
}: {
  scrollRef: React.MutableRefObject<SceneScrollRef>;
  particleCount: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const gridRef = useRef<THREE.Group>(null);

  const { basePositions, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const spd = new Float32Array(particleCount);
    const phs = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const r = 3.2 + Math.random() * 9.5;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 7.5;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r - 1.5;
      spd[i] = 0.3 + Math.random() * 0.7;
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
      const pullFactor =
        p < 0.25
          ? 1.0 - p * 2.2
          : p > 0.65 && p < 0.88
            ? 1.0 + (p - 0.65) * 1.2
            : 0.62 + Math.sin(p * Math.PI) * 0.35;

      for (let i = 0; i < particleCount; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];
        const angle = t * 0.12 * speeds[i] + phases[i] * 0.1;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        arr[i * 3] = (bx * cosA - bz * sinA) * Math.max(0.32, pullFactor);
        arr[i * 3 + 1] = by * Math.max(0.5, pullFactor) + Math.sin(t * speeds[i] + phases[i]) * 0.22;
        arr[i * 3 + 2] = (bx * sinA + bz * cosA) * Math.max(0.32, pullFactor);
      }
      attr.needsUpdate = true;
    }

    if (gridRef.current) {
      gridRef.current.position.z = ((t * 0.9 + p * 6.0) % 2.0) - 2.0;
    }
  });

  return (
    <group>
      {/* Clean Architectural Stone Perspective Grid */}
      <group ref={gridRef} position={[0, -3.4, -2]}>
        <gridHelper args={[38, 34, '#CBD5E1', '#E2E8F0']} />
      </group>

      {/* Subtle Floating Slate-Teal & Navy Particles */}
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
          size={0.07}
          color="#0F766E"
          transparent
          opacity={0.48}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
}

function AICoreGroup({ scrollRef }: { scrollRef: React.MutableRefObject<SceneScrollRef> }) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const dynColor = useMemo(() => new THREE.Color('#0F766E'), []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;
    lerpColor(p, dynColor);

    if (groupRef.current) {
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        state.pointer.y * 0.3,
        1 - Math.exp(-delta * 5),
      );
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.4,
        1 - Math.exp(-delta * 5),
      );

      const targetScale = p > 0.14 && p < 0.38 ? 1.15 : p > 0.82 ? 0.82 : 1.0;
      const s = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 1 - Math.exp(-delta * 4));
      groupRef.current.scale.setScalar(s);
    }

    const energyBoost = p > 0.14 && p < 0.45 ? 1.65 : 1.0;
    if (innerRef.current) {
      innerRef.current.rotation.y += delta * 0.38 * energyBoost;
      innerRef.current.rotation.x += delta * 0.22 * energyBoost;
      (innerRef.current.material as THREE.MeshStandardMaterial).color.copy(dynColor);
    }
    if (cageRef.current) {
      cageRef.current.rotation.y -= delta * 0.24 * energyBoost;
      cageRef.current.rotation.z += delta * 0.15;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.44 * energyBoost;
      ring1Ref.current.rotation.x = Math.PI / 2.35 + Math.sin(t * 0.55) * 0.12;
      ring1Ref.current.rotation.y = 0.28 + Math.cos(t * 0.45) * 0.08;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.36 * energyBoost;
      ring2Ref.current.rotation.x = Math.PI / 2.25 + Math.cos(t * 0.5) * 0.12;
      ring2Ref.current.rotation.y = -0.34;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z += delta * 0.28 * energyBoost;
      ring3Ref.current.rotation.x = Math.PI / 2.1;
      ring3Ref.current.rotation.y = 0.08 + Math.sin(t * 0.4) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Clean Faceted AI Core */}
      <mesh ref={innerRef} castShadow>
        <icosahedronGeometry args={[0.98, 1]} />
        <meshStandardMaterial
          color="#0F766E"
          emissive="#0F766E"
          emissiveIntensity={0.22}
          metalness={0.35}
          roughness={0.28}
          flatShading
        />
      </mesh>

      {/* Outer Navy Architectural Lattice */}
      <mesh ref={cageRef}>
        <icosahedronGeometry args={[1.34, 1]} />
        <meshBasicMaterial color="#1D4ED8" wireframe transparent opacity={0.32} />
      </mesh>

      {/* Balanced Gyroscopic Orbital Rings tilted cleanly in horizontal perspective */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.76, 0.022, 16, 100]} />
        <meshBasicMaterial color="#0F766E" transparent opacity={0.58} />
      </mesh>
      <mesh ref={ring2Ref}>
        <torusGeometry args={[2.06, 0.018, 16, 100]} />
        <meshBasicMaterial color="#1D4ED8" transparent opacity={0.48} />
      </mesh>
      <mesh ref={ring3Ref}>
        <torusGeometry args={[2.34, 0.014, 12, 90]} />
        <meshBasicMaterial color="#059669" transparent opacity={0.34} />
      </mesh>
    </group>
  );
}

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
    const focusBoost = p > 0.28 && p < 0.56 ? 1.14 : 1.0;
    const spreadX = basePos[0] * (1.0 - Math.max(0, p - 0.52) * 0.4);
    const hoverY = Math.sin(t * 1.05 + phase) * 0.22;

    ref.current.position.x = THREE.MathUtils.lerp(
      ref.current.position.x,
      spreadX + state.pointer.x * (0.24 + index * 0.05),
      1 - Math.exp(-delta * 4),
    );
    ref.current.position.y = THREE.MathUtils.lerp(
      ref.current.position.y,
      basePos[1] + hoverY + state.pointer.y * 0.18,
      1 - Math.exp(-delta * 4),
    );
    ref.current.rotation.y = Math.sin(t * 0.48 + phase) * 0.26 + state.pointer.x * 0.2;
    ref.current.rotation.x = Math.cos(t * 0.4 + phase) * 0.1 - state.pointer.y * 0.12;
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, focusBoost, 1 - Math.exp(-delta * 4)));
  });

  return (
    <group ref={ref} position={basePos}>
      {/* Crisp Ivory Report Paper */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.05, 1.38, 0.045]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} metalness={0.05} />
      </mesh>
      {/* Subtle Navy Edge Trim */}
      <mesh>
        <boxGeometry args={[1.07, 1.4, 0.02]} />
        <meshBasicMaterial color="#94A3B8" wireframe transparent opacity={0.38} />
      </mesh>
      {/* PDF / Word / Excel Top Header Accent */}
      <mesh position={[0, 0.52, 0.032]}>
        <boxGeometry args={[0.88, 0.16, 0.018]} />
        <meshStandardMaterial color={accentColor} roughness={0.3} />
      </mesh>
      {/* Simulated Report Paragraph Lines */}
      <mesh position={[-0.1, 0.26, 0.032]}>
        <boxGeometry args={[0.68, 0.05, 0.012]} />
        <meshStandardMaterial color="#0F172A" />
      </mesh>
      <mesh position={[-0.16, 0.14, 0.032]}>
        <boxGeometry args={[0.56, 0.045, 0.012]} />
        <meshStandardMaterial color="#64748B" />
      </mesh>
      {/* 3D Bar Chart Bars */}
      {[-0.26, -0.09, 0.09, 0.26].map((bx, i) => {
        const bh = [0.22, 0.36, 0.28, 0.44][i];
        return (
          <mesh key={i} position={[bx, -0.38 + bh / 2, 0.045]}>
            <boxGeometry args={[0.11, bh, 0.04]} />
            <meshStandardMaterial color={i % 2 === 0 ? accentColor : '#0F766E'} />
          </mesh>
        );
      })}
    </group>
  );
}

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
      groupRef.current.position.y = basePos[1] + Math.sin(t * 0.9 + phase) * 0.2 + state.pointer.y * 0.18;
      groupRef.current.position.x = basePos[0] + state.pointer.x * 0.22;
      groupRef.current.rotation.y = -0.32 + Math.sin(t * 0.4 + phase) * 0.16 + state.pointer.x * 0.16;
      const targetS = p > 0.72 ? 1.14 : 1.0;
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetS, 1 - Math.exp(-delta * 4)));
    }
    if (barsRef.current) {
      barsRef.current.children.forEach((bar, i) => {
        const pulse = 0.72 + Math.abs(Math.sin(t * 1.35 + i * 0.7)) * 0.55;
        bar.scale.y = THREE.MathUtils.lerp(bar.scale.y, pulse, 1 - Math.exp(-delta * 6));
      });
    }
  });

  return (
    <group ref={groupRef} position={basePos}>
      <mesh castShadow>
        <boxGeometry args={[1.55, 1.05, 0.05]} />
        <meshStandardMaterial color="#0F172A" roughness={0.3} metalness={0.25} />
      </mesh>
      <group ref={barsRef} position={[0, -0.3, 0.07]}>
        {[-0.48, -0.24, 0, 0.24, 0.48].map((x, idx) => (
          <mesh key={idx} position={[x, 0.22, 0]}>
            <boxGeometry args={[0.14, 0.48, 0.07]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#0F766E' : '#1D4ED8'} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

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
    const dispatchDrive = Math.max(0, (p - 0.5) * 2.0);
    const orbitAngle = t * (0.45 + dispatchDrive * 0.6) + phase;
    const radiusBoost = 1.0 + dispatchDrive * 0.55;

    const tx = basePos[0] * radiusBoost + Math.cos(orbitAngle) * (0.4 + dispatchDrive * 0.65) + state.pointer.x * 0.24;
    const ty = basePos[1] + Math.sin(t * 1.15 + phase) * 0.22 + Math.sin(orbitAngle) * 0.2 + state.pointer.y * 0.16;
    const tz = basePos[2] + Math.sin(orbitAngle * 0.7) * 0.4;

    ref.current.position.lerp(new THREE.Vector3(tx, ty, tz), 1 - Math.exp(-delta * 4.5));
    ref.current.rotation.y = Math.sin(t * 0.75 + orbitIndex) * 0.4;
    ref.current.rotation.z = Math.cos(t * 0.55 + orbitIndex) * 0.12;
    const scaleBoost = p > 0.48 && p < 0.86 ? 1.2 : 0.96;
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, scaleBoost, 1 - Math.exp(-delta * 4)));
  });

  return (
    <group ref={ref} position={basePos}>
      <mesh castShadow>
        <boxGeometry args={[1.15, 0.74, 0.08]} />
        <meshStandardMaterial color="#FFFFFF" metalness={0.1} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.14, 0.055]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.56, 0.56, 0.02]} />
        <meshStandardMaterial color="#0F766E" />
      </mesh>
      <mesh position={[0, -0.02, 0.085]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color="#059669" />
      </mesh>
      <mesh>
        <boxGeometry args={[1.18, 0.77, 0.03]} />
        <meshBasicMaterial color="#0F766E" wireframe transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

function FloatingDataCubes({ scrollRef }: { scrollRef: React.MutableRefObject<SceneScrollRef> }) {
  const cubesRef = useRef<THREE.Group>(null);
  const cubeConfigs = useMemo(
    () => [
      { pos: [-2.85, 1.9, -1.2] as [number, number, number], size: 0.3, color: '#1D4ED8', phase: 0.2 },
      { pos: [2.95, 1.8, -1.5] as [number, number, number], size: 0.34, color: '#0F766E', phase: 1.4 },
      { pos: [-3.0, -1.5, -0.7] as [number, number, number], size: 0.28, color: '#0F172A', phase: 2.3 },
      { pos: [2.85, -1.65, -1.0] as [number, number, number], size: 0.32, color: '#059669', phase: 3.1 },
      { pos: [0.3, 2.45, -1.8] as [number, number, number], size: 0.26, color: '#D97706', phase: 4.0 },
      { pos: [-1.2, -2.1, -1.4] as [number, number, number], size: 0.28, color: '#1D4ED8', phase: 5.1 },
    ],
    [],
  );

  useFrame((state, delta) => {
    if (!cubesRef.current) return;
    const t = state.clock.getElapsedTime();
    const p = scrollRef.current.progress;
    const converge = p < 0.28 ? 1.0 - p * 1.3 : 0.78 + p * 0.42;

    cubesRef.current.children.forEach((child, idx) => {
      const cfg = cubeConfigs[idx];
      child.rotation.x += delta * 0.5;
      child.rotation.y += delta * 0.68;
      child.position.set(
        cfg.pos[0] * converge + Math.sin(t + cfg.phase) * 0.2,
        cfg.pos[1] * converge + Math.cos(t * 0.8 + cfg.phase) * 0.22,
        cfg.pos[2],
      );
    });
  });

  return (
    <group ref={cubesRef}>
      {cubeConfigs.map((cfg, i) => (
        <mesh key={i} position={cfg.pos} castShadow>
          <boxGeometry args={[cfg.size, cfg.size, cfg.size]} />
          <meshStandardMaterial color={cfg.color} metalness={0.28} roughness={0.3} transparent opacity={0.88} />
        </mesh>
      ))}
    </group>
  );
}

function NeuralNetworkLines() {
  const linesRef = useRef<THREE.Group>(null);
  const endpoints = useMemo(
    () => [
      new THREE.Vector3(-2.45, 1.35, 0.7),
      new THREE.Vector3(2.45, 1.3, 0.45),
      new THREE.Vector3(-2.35, -1.35, 0.9),
      new THREE.Vector3(2.4, -1.35, 0.85),
      new THREE.Vector3(0.0, 2.3, -0.3),
      new THREE.Vector3(0.0, -2.1, -0.5),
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
        color: i % 2 === 0 ? '#0F766E' : '#1D4ED8',
        transparent: true,
        opacity: 0.34,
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
  return (
    <Canvas
      dpr={compact ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0.5, 9.2], fov: 45, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="w-full h-full"
    >
      <color attach="background" args={['#F5F2EA']} />
      <fog attach="fog" args={['#F5F2EA', 11, 26]} />

      {/* Soft Studio Daylight Lighting */}
      <ambientLight intensity={0.95} />
      <directionalLight position={[6, 8, 6]} intensity={1.15} color="#FFFFFF" />
      <directionalLight position={[-6, -3, 4]} intensity={0.55} color="#0F766E" />

      <CameraRig scrollRef={scrollRef} />
      <LightStudioUniverse scrollRef={scrollRef} particleCount={compact ? 360 : 720} />
      <AICoreGroup scrollRef={scrollRef} />
      <NeuralNetworkLines />
      <FloatingDataCubes scrollRef={scrollRef} />

      <ReportSheet3D
        accentColor="#DC2626"
        basePos={[-2.45, 1.35, 0.7]}
        phase={0.4}
        scrollRef={scrollRef}
        index={0}
      />
      <ReportSheet3D
        accentColor="#1D4ED8"
        basePos={[2.45, 1.3, 0.45]}
        phase={2.1}
        scrollRef={scrollRef}
        index={1}
      />

      <AnalyticsChart3D basePos={[-2.35, -1.35, 0.9]} phase={1.3} scrollRef={scrollRef} />

      <EmailEnvelope3D basePos={[2.4, -1.35, 0.85]} phase={0.8} orbitIndex={0} scrollRef={scrollRef} />
      <EmailEnvelope3D basePos={[0.05, 2.28, -0.3]} phase={3.2} orbitIndex={1} scrollRef={scrollRef} />
    </Canvas>
  );
}

import React, { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const CUBE_VERTICES: Vec3[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

const CUBE_FACES: number[][] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 3, 7, 4],
  [1, 2, 6, 5],
];

const INNER_OCTAHEDRON_VERTS: Vec3[] = [
  { x: 0, y: 1.5, z: 0 },
  { x: 0, y: -1.5, z: 0 },
  { x: 1.5, y: 0, z: 0 },
  { x: -1.5, y: 0, z: 0 },
  { x: 0, y: 0, z: 1.5 },
  { x: 0, y: 0, z: -1.5 },
];

const OCT_EDGES: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
];

// Deterministic 3D scatter cloud for ML clustering stage
const CLUSTER_NODES: { v: Vec3; tone: 'teal' | 'cobalt' | 'emerald' }[] = Array.from({ length: 18 }, (_, i) => {
  const cluster = i % 3;
  const cx = cluster === 0 ? -0.95 : cluster === 1 ? 0.95 : 0;
  const cy = cluster === 0 ? -0.55 : cluster === 1 ? -0.25 : 0.95;
  const cz = cluster === 0 ? 0.5 : cluster === 1 ? -0.6 : 0.15;
  const a = (i * 2.39996);
  return {
    v: {
      x: cx + Math.cos(a) * 0.42,
      y: cy + Math.sin(a * 1.3) * 0.36,
      z: cz + Math.sin(a * 0.7) * 0.42,
    },
    tone: cluster === 0 ? 'teal' : cluster === 1 ? 'cobalt' : 'emerald',
  };
});

function rotatePoint(p: Vec3, ax: number, ay: number, az: number): Vec3 {
  const cy = Math.cos(ax), sy = Math.sin(ax);
  const y1 = p.y * cy - p.z * sy;
  const z1 = p.y * sy + p.z * cy;
  const cx = Math.cos(ay), sx = Math.sin(ay);
  const x2 = p.x * cx + z1 * sx;
  const z2 = -p.x * sx + z1 * cx;
  const cz = Math.cos(az), sz = Math.sin(az);
  return {
    x: x2 * cz - y1 * sz,
    y: x2 * sz + y1 * cz,
    z: z2,
  };
}

function project(p: Vec3, w: number, h: number, scale: number, fov: number): { x: number; y: number; z: number } {
  const factor = fov / (fov + p.z * scale);
  return {
    x: w / 2 + p.x * scale * factor,
    y: h / 2 + p.y * scale * factor,
    z: p.z,
  };
}

/**
 * Interactive / scroll-aware 3D canvas for ReportFlow's 4-stage pipeline:
 * Stage 0: Floating Data Sheets -> Stage 1: ML Clustering Lattice ->
 * Stage 2: Multi-Format Report Prism -> Stage 3: Global Dispatch Orbit
 */
export function RotatingPrismCanvas({
  className = '',
  stage = 2,
  scrollProgress = 0,
}: {
  className?: string;
  stage?: number;
  scrollProgress?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef(stage);
  const scrollRef = useRef(scrollProgress);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angle = 0;
    let smoothStage = stageRef.current;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
        }
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const targetStage = stageRef.current;
      smoothStage += (targetStage - smoothStage) * 0.08;
      const scrollTilt = scrollRef.current * Math.PI * 1.1;

      const scale = Math.min(w, h) * 0.21;
      const fov = Math.min(w, h) * 1.68;
      const ax = 0.42 + Math.sin(angle * 0.7) * 0.2 + scrollTilt * 0.25;
      const ay = angle + scrollTilt;
      const az = Math.cos(angle * 0.5) * 0.14;

      // Subtle orbital rings matching active pipeline stage
      const ringSpeed = 0.28 + smoothStage * 0.08;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angle * ringSpeed + scrollTilt * 0.4);
      ctx.strokeStyle = smoothStage > 2.4 ? 'rgba(5, 150, 105, 0.28)' : 'rgba(15, 118, 110, 0.2)';
      ctx.lineWidth = 1.25 * dpr;
      ctx.setLineDash([6 * dpr, 6 * dpr]);
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * (1.85 + smoothStage * 0.08), scale * 0.78, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-angle * 0.26 - scrollTilt * 0.3);
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.18)';
      ctx.lineWidth = 1.15 * dpr;
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 1.72, scale * 0.66, -0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Stage 0: Layered 3D Data Planes
      const sheetSpread = Math.max(0.28, 1.0 - Math.abs(smoothStage - 0) * 0.25);
      const octProj = INNER_OCTAHEDRON_VERTS.map((v) =>
        project(
          rotatePoint(
            { x: v.x * sheetSpread, y: v.y * (1 + smoothStage * 0.05), z: v.z * sheetSpread },
            -ax * 0.75,
            -ay * 0.62,
            az,
          ),
          w,
          h,
          scale,
          fov,
        ),
      );
      ctx.strokeStyle = smoothStage < 0.7 ? 'rgba(15, 118, 110, 0.36)' : 'rgba(15, 118, 110, 0.22)';
      ctx.lineWidth = 1.25 * dpr;
      for (const [i, j] of OCT_EDGES) {
        ctx.beginPath();
        ctx.moveTo(octProj[i].x, octProj[i].y);
        ctx.lineTo(octProj[j].x, octProj[j].y);
        ctx.stroke();
      }

      // Morph cube stretch across stages (tall prism sheet in stage 0 -> balanced prism in stage 2 -> streamlined capsule in stage 3)
      const sx = smoothStage < 0.8 ? 1.25 : smoothStage > 2.4 ? 1.15 : 1.0;
      const sy = smoothStage < 0.8 ? 0.58 : smoothStage > 2.4 ? 0.76 : 1.0;
      const rotated = CUBE_VERTICES.map((v) =>
        rotatePoint({ x: v.x * sx, y: v.y * sy, z: v.z }, ax, ay, az),
      );
      const projected = rotated.map((v) => project(v, w, h, scale, fov));

      const facesWithDepth = CUBE_FACES.map((indices, faceIdx) => {
        const avgZ = indices.reduce((sum, idx) => sum + rotated[idx].z, 0) / indices.length;
        const p0 = rotated[indices[0]];
        const p1 = rotated[indices[1]];
        const p2 = rotated[indices[2]];
        const ux = p1.x - p0.x, uy = p1.y - p0.y, uz = p1.z - p0.z;
        const vx = p2.x - p0.x, vy = p2.y - p0.y, vz = p2.z - p0.z;
        const nz = ux * vy - uy * vx;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const len = Math.hypot(nx, ny, nz) || 1;
        const light = Math.max(0, Math.min(1, (-nx * 0.35 - ny * 0.45 + Math.abs(nz) * 0.8) / len));
        return { indices, avgZ, light, faceIdx };
      }).sort((a, b) => a.avgZ - b.avgZ);

      for (const face of facesWithDepth) {
        const pts = face.indices.map((i) => projected[i]);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();

        const alpha = 0.18 + face.light * 0.32;
        if (smoothStage >= 0.6 && smoothStage < 1.6) {
          ctx.fillStyle =
            face.faceIdx % 2 === 0
              ? `rgba(29, 78, 216, ${alpha.toFixed(3)})`
              : `rgba(5, 150, 105, ${(alpha * 0.82).toFixed(3)})`;
        } else if (smoothStage >= 2.4) {
          ctx.fillStyle =
            face.faceIdx % 2 === 0
              ? `rgba(5, 150, 105, ${alpha.toFixed(3)})`
              : `rgba(15, 118, 110, ${(alpha * 0.85).toFixed(3)})`;
        } else {
          ctx.fillStyle =
            face.faceIdx % 2 === 0
              ? `rgba(15, 118, 110, ${alpha.toFixed(3)})`
              : `rgba(29, 78, 216, ${(alpha * 0.85).toFixed(3)})`;
        }
        ctx.fill();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
        ctx.lineWidth = 1.3 * dpr;
        ctx.stroke();
      }

      // ML Cluster Cloud / Dispatch Satellites (brightens on Stages 1 & 3)
      const clusterAlpha = smoothStage >= 0.5 && smoothStage <= 1.8 ? 0.92 : smoothStage >= 2.2 ? 0.78 : 0.35;
      const spread = smoothStage >= 2.2 ? 1.38 : 1.08;
      for (let i = 0; i < CLUSTER_NODES.length; i++) {
        const node = CLUSTER_NODES[i];
        const rotN = rotatePoint(
          { x: node.v.x * spread, y: node.v.y * spread, z: node.v.z * spread },
          ax * 0.6,
          ay * 1.15,
          az,
        );
        const pn = project(rotN, w, h, scale, fov);
        ctx.beginPath();
        ctx.arc(pn.x, pn.y, (rotN.z > 0 ? 3.2 : 2.2) * dpr, 0, Math.PI * 2);
        const color =
          node.tone === 'teal'
            ? `rgba(15, 118, 110, ${clusterAlpha})`
            : node.tone === 'cobalt'
              ? `rgba(29, 78, 216, ${clusterAlpha})`
              : `rgba(5, 150, 105, ${clusterAlpha})`;
        ctx.fillStyle = color;
        ctx.fill();
      }

      for (const p of projected) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.7 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = p.z > 0 ? '#0F766E' : '#1D4ED8';
        ctx.fill();
      }

      angle += 0.011;
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}

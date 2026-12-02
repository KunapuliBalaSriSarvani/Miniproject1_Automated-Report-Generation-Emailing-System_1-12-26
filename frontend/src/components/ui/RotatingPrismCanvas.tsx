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
  [0, 1, 2, 3], // back
  [4, 5, 6, 7], // front
  [0, 1, 5, 4], // bottom
  [2, 3, 7, 6], // top
  [0, 3, 7, 4], // left
  [1, 2, 6, 5], // right
];

const INNER_OCTAHEDRON_VERTS: Vec3[] = [
  { x: 0, y: 1.45, z: 0 },
  { x: 0, y: -1.45, z: 0 },
  { x: 1.45, y: 0, z: 0 },
  { x: -1.45, y: 0, z: 0 },
  { x: 0, y: 0, z: 1.45 },
  { x: 0, y: 0, z: -1.45 },
];

const OCT_EDGES: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
];

function rotatePoint(p: Vec3, ax: number, ay: number, az: number): Vec3 {
  // Rotate X
  const cy = Math.cos(ax), sy = Math.sin(ax);
  const y1 = p.y * cy - p.z * sy;
  const z1 = p.y * sy + p.z * cy;
  // Rotate Y
  const cx = Math.cos(ay), sx = Math.sin(ay);
  const x2 = p.x * cx + z1 * sx;
  const z2 = -p.x * sx + z1 * cx;
  // Rotate Z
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

export function RotatingPrismCanvas({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angle = 0;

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

      const scale = Math.min(w, h) * 0.21;
      const fov = Math.min(w, h) * 1.65;

      const ax = 0.45 + Math.sin(angle * 0.7) * 0.22;
      const ay = angle;
      const az = Math.cos(angle * 0.5) * 0.16;

      // 1. Subtle rotating orbital rings
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angle * 0.35);
      ctx.strokeStyle = 'rgba(15, 118, 110, 0.18)';
      ctx.lineWidth = 1.25 * dpr;
      ctx.setLineDash([6 * dpr, 6 * dpr]);
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 1.95, scale * 0.78, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-angle * 0.28);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.16)';
      ctx.lineWidth = 1.15 * dpr;
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 1.75, scale * 0.68, -0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 2. Outer counter-rotating wireframe octahedron
      const octProj = INNER_OCTAHEDRON_VERTS.map((v) =>
        project(rotatePoint(v, -ax * 0.8, -angle * 0.65, az), w, h, scale, fov),
      );
      ctx.strokeStyle = 'rgba(15, 118, 110, 0.24)';
      ctx.lineWidth = 1.2 * dpr;
      for (const [i, j] of OCT_EDGES) {
        ctx.beginPath();
        ctx.moveTo(octProj[i].x, octProj[i].y);
        ctx.lineTo(octProj[j].x, octProj[j].y);
        ctx.stroke();
      }

      // 3. Solid shaded rotating 3D Data Cube (painter's algorithm)
      const rotated = CUBE_VERTICES.map((v) => rotatePoint(v, ax, ay, az));
      const projected = rotated.map((v) => project(v, w, h, scale, fov));

      const facesWithDepth = CUBE_FACES.map((indices, faceIdx) => {
        const avgZ = indices.reduce((sum, idx) => sum + rotated[idx].z, 0) / indices.length;
        // Compute face normal for lighting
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

        // Warm slate-teal & muted cobalt glass faces
        const alpha = 0.22 + face.light * 0.32;
        ctx.fillStyle =
          face.faceIdx % 2 === 0
            ? `rgba(15, 118, 110, ${alpha.toFixed(3)})`
            : `rgba(29, 78, 216, ${(alpha * 0.85).toFixed(3)})`;
        ctx.fill();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 1.35 * dpr;
        ctx.stroke();
      }

      // 4. Crisp geometric corner nodes
      for (const p of projected) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8 * dpr, 0, Math.PI * 2);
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

import type { DiagramFn } from '../../types';

/**
 * Service cluster diagram: central hub with satellite service nodes and mesh edges.
 */
const drawServiceCluster: DiagramFn = (ctx, box) => {
  const s = Math.min(box.w, box.h);
  const cx = box.x + box.w * 0.5;
  const cy = box.y + box.h * 0.5;
  const rScale = s / 440;

  const nodes = [
    { x: 0, y: 0, r: 28, primary: true },
    { x: -130, y: -88, r: 18, primary: false },
    { x: 18, y: -148, r: 20, primary: false },
    { x: 142, y: -70, r: 17, primary: false },
    { x: 132, y: 86, r: 20, primary: false },
    { x: -12, y: 150, r: 17, primary: false },
    { x: -140, y: 74, r: 19, primary: false },
  ];

  const edges: [number, number][] = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [0, 5],
    [0, 6],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 1],
    [1, 5],
    [2, 4],
  ];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle orbital ring behind the cluster
  ctx.lineWidth = Math.max(2.5, 3 * rScale);
  ctx.setLineDash([8 * rScale, 12 * rScale]);
  ctx.beginPath();
  ctx.arc(cx, cy, 184 * rScale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Edges trimmed to node perimeters
  ctx.lineWidth = Math.max(3, 4 * rScale);
  for (const [aIdx, bIdx] of edges) {
    const a = nodes[aIdx];
    const b = nodes[bIdx];
    const ax = cx + a.x * rScale;
    const ay = cy + a.y * rScale;
    const bx = cx + b.x * rScale;
    const by = cy + b.y * rScale;
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;
    const padA = (a.r + 6) * rScale;
    const padB = (b.r + 6) * rScale;
    if (dist <= padA + padB) continue;
    const ux = dx / dist;
    const uy = dy / dist;
    ctx.beginPath();
    ctx.moveTo(ax + ux * padA, ay + uy * padA);
    ctx.lineTo(bx - ux * padB, by - uy * padB);
    ctx.stroke();
  }

  // Nodes
  for (const node of nodes) {
    const nx = cx + node.x * rScale;
    const ny = cy + node.y * rScale;
    const nr = node.r * rScale;

    ctx.lineWidth = Math.max(3.5, (node.primary ? 5 : 4) * rScale);
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.stroke();

    if (node.primary) {
      ctx.beginPath();
      ctx.arc(nx, ny, nr * 0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = Math.max(2.5, 3 * rScale);
      ctx.beginPath();
      ctx.arc(nx, ny, nr + 14 * rScale, -0.4, 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(nx, ny, nr + 14 * rScale, Math.PI - 0.4, Math.PI + 1.8);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(nx, ny, nr * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
};

/**
 * Contact diagram: an @ symbol inside two concentric rings.
 */
const drawContactAt: DiagramFn = (ctx, box) => {
  const s = Math.min(box.w, box.h);
  const cx = box.x + box.w * 0.5;
  const cy = box.y + box.h * 0.5;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer broken ring
  const outerR = s * 0.43;
  ctx.lineWidth = Math.max(3.5, s * 0.011);
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, -0.35, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, Math.PI * 1.6, Math.PI * 2 - 0.5);
  ctx.stroke();

  // Inner solid ring
  const innerR = s * 0.34;
  ctx.lineWidth = Math.max(3.5, s * 0.012);
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.stroke();

  // Bold geometric @ symbol centered inside
  const atR = s * 0.1;
  const wrapR = s * 0.21;
  ctx.lineWidth = Math.max(4, s * 0.022);

  // Inner 'a' loop
  ctx.beginPath();
  ctx.arc(cx - s * 0.01, cy, atR, 0, Math.PI * 2);
  ctx.stroke();

  // Stem + outer spiral sweep of '@'
  ctx.beginPath();
  ctx.moveTo(cx + atR - s * 0.01, cy - atR * 0.9);
  ctx.lineTo(cx + atR - s * 0.01, cy + atR * 0.55);
  ctx.quadraticCurveTo(cx + atR - s * 0.01, cy + atR * 1.15, cx + wrapR * 0.72, cy + atR * 0.95);
  ctx.bezierCurveTo(
    cx + wrapR * 1.12,
    cy + atR * 0.55,
    cx + wrapR * 1.05,
    cy - wrapR * 0.78,
    cx + s * 0.02,
    cy - wrapR * 0.98
  );
  ctx.arc(cx, cy, wrapR, -Math.PI * 0.47, Math.PI * 0.58, true);
  ctx.stroke();

  ctx.restore();
};

export const diagrams: Record<string, DiagramFn> = {
  home: drawServiceCluster,
  contact: drawContactAt,
};

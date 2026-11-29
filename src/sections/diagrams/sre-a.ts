import type { DiagramFn } from '../../types';

function hex(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export const diagrams: Record<string, DiagramFn> = {
  // Merged GovCloud private VPC perimeter + interconnected service-mesh nodes
  'equifax-sre': (ctx, box) => {
    const s = Math.min(box.w, box.h);
    const ox = box.x + (box.w - s) / 2;
    const oy = box.y + (box.h - s) / 2;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const lw = Math.max(3, Math.min(6, s * 0.011));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer dashed VPC perimeter
    const pad = s * 0.07;
    ctx.lineWidth = lw;
    ctx.setLineDash([s * 0.032, s * 0.022]);
    roundRectPath(ctx, ox + pad, oy + pad, s - pad * 2, s - pad * 2, s * 0.06);
    ctx.stroke();

    // Inner solid GovCloud VPC boundary
    const wall = s * 0.115;
    ctx.setLineDash([]);
    ctx.lineWidth = lw * 1.05;
    roundRectPath(ctx, ox + wall, oy + wall, s - wall * 2, s - wall * 2, s * 0.045);
    ctx.stroke();

    // Private-endpoint lock notch on left wall
    ctx.beginPath();
    ctx.moveTo(ox + s * 0.03, cy - s * 0.04);
    ctx.lineTo(ox + wall, cy - s * 0.04);
    ctx.moveTo(ox + s * 0.03, cy + s * 0.04);
    ctx.lineTo(ox + wall, cy + s * 0.04);
    ctx.stroke();

    // Service-mesh ring + central hub inside the VPC
    const orbit = s * 0.24;
    const ringNodes: Array<[number, number]> = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      ringNodes.push([cx + Math.cos(a) * orbit, cy + Math.sin(a) * orbit]);
    }
    const allNodes: Array<[number, number]> = [[cx, cy], ...ringNodes];
    const edges: Array<[number, number]> = [
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 1],
      [0, 1],
      [0, 3],
      [0, 5],
    ];

    const sidecarR = s * 0.062;
    const coreR = s * 0.03;

    ctx.lineWidth = lw * 0.85;
    for (const [aIdx, bIdx] of edges) {
      const [ax, ay] = allNodes[aIdx];
      const [bx, by] = allNodes[bIdx];
      const dx = bx - ax;
      const dy = by - ay;
      const dist = Math.hypot(dx, dy);
      if (dist <= sidecarR * 2.1) continue;
      const ux = dx / dist;
      const uy = dy / dist;
      const edgePad = sidecarR + lw * 0.45;
      ctx.beginPath();
      ctx.moveTo(ax + ux * edgePad, ay + uy * edgePad);
      ctx.lineTo(bx - ux * edgePad, by - uy * edgePad);
      ctx.stroke();
    }

    for (let i = 0; i < allNodes.length; i++) {
      const [nx, ny] = allNodes[i];
      ctx.lineWidth = lw;
      if (i === 0) {
        hex(ctx, nx, ny, coreR * 1.45);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(nx, ny, coreR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.lineWidth = lw * 0.9;
      const start = i * 0.7;
      ctx.beginPath();
      ctx.arc(nx, ny, sidecarR, start, start + Math.PI * 0.78);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(nx, ny, sidecarR, start + Math.PI, start + Math.PI * 1.78);
      ctx.stroke();
    }

    ctx.restore();
  },

  // Cluster inside a walled private VPC with isolated namespaces and node hexagons
  'sre-govcloud': (ctx, box) => {
    const s = Math.min(box.w, box.h);
    const ox = box.x + (box.w - s) / 2;
    const oy = box.y + (box.h - s) / 2;
    const lw = Math.max(3, Math.min(6, s * 0.011));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer VPC security perimeter (dashed)
    const pad = s * 0.08;
    ctx.lineWidth = lw;
    ctx.setLineDash([s * 0.032, s * 0.022]);
    roundRectPath(ctx, ox + pad, oy + pad, s - pad * 2, s - pad * 2, s * 0.06);
    ctx.stroke();

    // Inner solid VPC wall
    const wall = s * 0.125;
    ctx.setLineDash([]);
    ctx.lineWidth = lw * 1.1;
    roundRectPath(ctx, ox + wall, oy + wall, s - wall * 2, s - wall * 2, s * 0.045);
    ctx.stroke();

    // Private-endpoint lock notch on the left wall
    const gateY = oy + s * 0.5;
    ctx.beginPath();
    ctx.moveTo(ox + s * 0.03, gateY - s * 0.045);
    ctx.lineTo(ox + wall, gateY - s * 0.045);
    ctx.moveTo(ox + s * 0.03, gateY + s * 0.045);
    ctx.lineTo(ox + wall, gateY + s * 0.045);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ox + wall + s * 0.055, gateY, s * 0.024, 0, Math.PI * 2);
    ctx.fill();

    // Three isolated namespace boxes inside the VPC
    const nsW = s * 0.31;
    const nsH = s * 0.27;
    const leftX = ox + s * 0.19;
    const rightX = ox + s * 0.52;
    const topY = oy + s * 0.20;
    const botY = oy + s * 0.54;

    ctx.lineWidth = lw * 0.9;
    roundRectPath(ctx, leftX, topY, nsW, nsH, s * 0.025);
    ctx.stroke();
    roundRectPath(ctx, rightX, topY, nsW, nsH, s * 0.025);
    ctx.stroke();
    roundRectPath(ctx, leftX, botY, s * 0.64, nsH, s * 0.025);
    ctx.stroke();

    // Worker node hexagons inside each namespace
    const hr = s * 0.052;
    const nodes: Array<[number, number]> = [
      [leftX + nsW * 0.33, topY + nsH * 0.52],
      [leftX + nsW * 0.70, topY + nsH * 0.52],
      [rightX + nsW * 0.33, topY + nsH * 0.52],
      [rightX + nsW * 0.70, topY + nsH * 0.52],
      [leftX + s * 0.14, botY + nsH * 0.52],
      [leftX + s * 0.32, botY + nsH * 0.52],
      [leftX + s * 0.50, botY + nsH * 0.52],
    ];

    ctx.lineWidth = lw * 0.95;
    for (const [nx, ny] of nodes) {
      hex(ctx, nx, ny, hr);
      ctx.stroke();
    }

    // Internal private endpoint link to central spine
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.moveTo(ox + wall + s * 0.079, gateY);
    ctx.lineTo(ox + s * 0.5, gateY);
    ctx.moveTo(ox + s * 0.345, topY + nsH);
    ctx.lineTo(ox + s * 0.345, botY);
    ctx.moveTo(ox + s * 0.675, topY + nsH);
    ctx.lineTo(ox + s * 0.675, botY);
    ctx.stroke();

    ctx.restore();
  },

  // Service-mesh graph with sidecar proxy rings around service nodes
  'sre-mesh': (ctx, box) => {
    const s = Math.min(box.w, box.h);
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const lw = Math.max(3, Math.min(6, s * 0.011));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const orbit = s * 0.31;
    const nodes: Array<[number, number]> = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      nodes.push([cx + Math.cos(a) * orbit, cy + Math.sin(a) * orbit]);
    }
    const allNodes: Array<[number, number]> = [[cx, cy], ...nodes];

    // Mesh edges: outer ring + spokes + cross chords
    const edges: Array<[number, number]> = [
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 1],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
      [0, 6],
      [1, 3],
      [4, 6],
    ];

    const sidecarR = s * 0.078;
    const coreR = s * 0.036;

    // Trim lines slightly outside sidecar rings so nodes stay crisp
    ctx.lineWidth = lw * 0.85;
    for (const [aIdx, bIdx] of edges) {
      const [ax, ay] = allNodes[aIdx];
      const [bx, by] = allNodes[bIdx];
      const dx = bx - ax;
      const dy = by - ay;
      const dist = Math.hypot(dx, dy);
      if (dist <= sidecarR * 2.1) continue;
      const ux = dx / dist;
      const uy = dy / dist;
      const pad = sidecarR + lw * 0.5;
      ctx.beginPath();
      ctx.moveTo(ax + ux * pad, ay + uy * pad);
      ctx.lineTo(bx - ux * pad, by - uy * pad);
      ctx.stroke();
    }

    // Draw each service core + sidecar proxy arc/ring
    for (let i = 0; i < allNodes.length; i++) {
      const [nx, ny] = allNodes[i];

      // Inner service core
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(nx, ny, coreR, 0, Math.PI * 2);
      ctx.stroke();

      // Sidecar proxy bracket arcs around the service
      ctx.lineWidth = lw * 0.95;
      const start = i * 0.7;
      ctx.beginPath();
      ctx.arc(nx, ny, sidecarR, start, start + Math.PI * 0.78);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(nx, ny, sidecarR, start + Math.PI, start + Math.PI * 1.78);
      ctx.stroke();
    }

    ctx.restore();
  },

  // Three version timelines (upstream / registry / prod) drifting apart
  'sre-barnacle': (ctx, box) => {
    const s = Math.min(box.w, box.h);
    const ox = box.x + (box.w - s) / 2;
    const oy = box.y + (box.h - s) / 2;
    const lw = Math.max(3.5, Math.min(6, s * 0.012));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const startX = ox + s * 0.14;
    const endX = ox + s * 0.80;
    const baseY = oy + s * 0.50;

    // Shared origin baseline bar
    ctx.lineWidth = lw * 1.1;
    ctx.beginPath();
    ctx.moveTo(startX, oy + s * 0.20);
    ctx.lineTo(startX, oy + s * 0.80);
    ctx.stroke();

    // Upstream track (climbs highest)
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.bezierCurveTo(
      ox + s * 0.38,
      oy + s * 0.48,
      ox + s * 0.54,
      oy + s * 0.20,
      endX,
      oy + s * 0.18,
    );
    ctx.stroke();

    // Internal registry track (middle stepped drift)
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.bezierCurveTo(
      ox + s * 0.42,
      oy + s * 0.50,
      ox + s * 0.58,
      oy + s * 0.43,
      endX,
      oy + s * 0.44,
    );
    ctx.stroke();

    // Production track (lags low / drifts downward relative to upstream)
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.bezierCurveTo(
      ox + s * 0.40,
      oy + s * 0.53,
      ox + s * 0.56,
      oy + s * 0.74,
      endX,
      oy + s * 0.77,
    );
    ctx.stroke();

    // Release nodes along the three timelines
    const ticks: Array<[number, number, boolean]> = [
      [startX, baseY, true],
      [ox + s * 0.42, oy + s * 0.39, false],
      [ox + s * 0.60, oy + s * 0.25, false],
      [endX, oy + s * 0.18, true],
      [ox + s * 0.46, oy + s * 0.47, false],
      [endX, oy + s * 0.44, true],
      [ox + s * 0.45, oy + s * 0.62, false],
      [endX, oy + s * 0.77, true],
    ];

    for (const [tx, ty, major] of ticks) {
      ctx.beginPath();
      ctx.arc(tx, ty, major ? s * 0.032 : s * 0.02, 0, Math.PI * 2);
      if (major) ctx.fill();
      else ctx.stroke();
    }

    // Right-side drift caliper showing divergence between upstream and prod
    const calX = ox + s * 0.89;
    ctx.lineWidth = lw * 0.85;
    ctx.setLineDash([s * 0.024, s * 0.02]);
    ctx.beginPath();
    ctx.moveTo(calX, oy + s * 0.18);
    ctx.lineTo(calX, oy + s * 0.77);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(calX - s * 0.03, oy + s * 0.18);
    ctx.lineTo(calX + s * 0.03, oy + s * 0.18);
    ctx.moveTo(calX - s * 0.03, oy + s * 0.77);
    ctx.lineTo(calX + s * 0.03, oy + s * 0.77);
    ctx.stroke();

    ctx.restore();
  },
};

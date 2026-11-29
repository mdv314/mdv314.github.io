import type { DiagramFn } from '../../types';

interface Frame {
  ox: number;
  oy: number;
  s: number;
  lw: number;
}

function getFrame(box: { x: number; y: number; w: number; h: number }): Frame {
  const s = Math.min(box.w, box.h);
  const ox = box.x + (box.w - s) * 0.5;
  const oy = box.y + (box.h - s) * 0.5;
  const lw = Math.max(3, s * 0.011);
  return { ox, oy, s, lw };
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
): void {
  const spread = 0.52;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(angle - spread) * size, y - Math.sin(angle - spread) * size);
  ctx.lineTo(x, y);
  ctx.lineTo(x - Math.cos(angle + spread) * size, y - Math.sin(angle + spread) * size);
  ctx.stroke();
}

function drawGauge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  needleFrac: number,
  glyph: 'latency' | 'traffic' | 'errors' | 'saturation',
  lw: number,
): void {
  const start = 0.75 * Math.PI;
  const sweep = 1.5 * Math.PI;

  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, start + sweep);
  ctx.stroke();

  // Five perimeter tick marks
  ctx.lineWidth = Math.max(2.5, lw * 0.75);
  for (let i = 0; i <= 4; i++) {
    const a = start + (sweep * i) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r * 0.78), cy + Math.sin(a) * (r * 0.78));
    ctx.lineTo(cx + Math.cos(a) * (r * 0.96), cy + Math.sin(a) * (r * 0.96));
    ctx.stroke();
  }

  // Needle
  const na = start + sweep * needleFrac;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r * 0.68), cy + Math.sin(na) * (r * 0.68));
  ctx.stroke();

  // Center pivot
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Bold geometric glyph in the open bottom mouth of the gauge
  const gy = cy + r * 0.58;
  ctx.lineWidth = Math.max(2.5, lw * 0.8);
  if (glyph === 'latency') {
    // Pulse spike
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.34, gy);
    ctx.lineTo(cx - r * 0.14, gy);
    ctx.lineTo(cx - r * 0.04, gy - r * 0.22);
    ctx.lineTo(cx + r * 0.08, gy + r * 0.16);
    ctx.lineTo(cx + r * 0.18, gy);
    ctx.lineTo(cx + r * 0.34, gy);
    ctx.stroke();
  } else if (glyph === 'traffic') {
    // Ascending bars
    for (let i = 0; i < 3; i++) {
      const bx = cx - r * 0.22 + i * r * 0.22;
      const bh = r * (0.14 + i * 0.09);
      ctx.beginPath();
      ctx.moveTo(bx, gy + r * 0.14);
      ctx.lineTo(bx, gy + r * 0.14 - bh);
      ctx.stroke();
    }
  } else if (glyph === 'errors') {
    // Bold X
    const d = r * 0.16;
    ctx.beginPath();
    ctx.moveTo(cx - d, gy - d);
    ctx.lineTo(cx + d, gy + d);
    ctx.moveTo(cx + d, gy - d);
    ctx.lineTo(cx - d, gy + d);
    ctx.stroke();
  } else {
    // Saturation bar
    const bw = r * 0.6;
    const bh = r * 0.18;
    ctx.strokeRect(cx - bw * 0.5, gy - bh * 0.5, bw, bh);
    ctx.fillRect(cx - bw * 0.5, gy - bh * 0.5, bw * 0.78, bh);
  }
}

export const diagrams: Record<string, DiagramFn> = {
  'equifax-intern': (ctx, box) => {
    const { ox, oy, s, lw } = getFrame(box);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const r = s * 0.175;
    const c1 = ox + s * 0.28;
    const c2 = ox + s * 0.72;
    const r1 = oy + s * 0.28;
    const r2 = oy + s * 0.72;

    drawGauge(ctx, c1, r1, r, 0.28, 'latency', lw);
    drawGauge(ctx, c2, r1, r, 0.68, 'traffic', lw);
    drawGauge(ctx, c1, r2, r, 0.14, 'errors', lw);
    drawGauge(ctx, c2, r2, r, 0.84, 'saturation', lw);

    ctx.restore();
  },

  wwt: (ctx, box) => {
    const { ox, oy, s, lw } = getFrame(box);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw;

    // Left: two stacked policy documents
    const docW = s * 0.18;
    const docH = s * 0.24;
    const docX = ox + s * 0.08;
    const docYs = [oy + s * 0.2, oy + s * 0.54];
    for (const dy of docYs) {
      ctx.strokeRect(docX, dy, docW, docH);
      for (let i = 0; i < 3; i++) {
        const ly = dy + docH * (0.3 + i * 0.22);
        const len = i === 2 ? docW * 0.48 : docW * 0.68;
        ctx.beginPath();
        ctx.moveTo(docX + docW * 0.16, ly);
        ctx.lineTo(docX + docW * 0.16 + len, ly);
        ctx.stroke();
      }
    }

    // Center: vector embedding space
    const vx = ox + s * 0.5;
    const vy = oy + s * 0.5;
    const vr = s * 0.175;

    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle axes inside vector space
    ctx.lineWidth = Math.max(2.5, lw * 0.65);
    ctx.beginPath();
    ctx.moveTo(vx - vr * 0.72, vy);
    ctx.lineTo(vx + vr * 0.72, vy);
    ctx.moveTo(vx, vy - vr * 0.72);
    ctx.lineTo(vx, vy + vr * 0.72);
    ctx.stroke();

    const vecNodes: [number, number][] = [
      [vx - vr * 0.44, vy - vr * 0.36],
      [vx + vr * 0.36, vy - vr * 0.44],
      [vx - vr * 0.16, vy + vr * 0.14],
      [vx + vr * 0.48, vy + vr * 0.18],
      [vx - vr * 0.34, vy + vr * 0.48],
    ];
    const vecEdges: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [2, 4],
    ];

    ctx.lineWidth = Math.max(2.5, lw * 0.75);
    for (const [a, b] of vecEdges) {
      ctx.beginPath();
      ctx.moveTo(vecNodes[a][0], vecNodes[a][1]);
      ctx.lineTo(vecNodes[b][0], vecNodes[b][1]);
      ctx.stroke();
    }
    for (const [nx, ny] of vecNodes) {
      ctx.beginPath();
      ctx.arc(nx, ny, s * 0.018, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right: framework control blocks
    ctx.lineWidth = lw;
    const ctrlX = ox + s * 0.75;
    const ctrlW = s * 0.18;
    const ctrlH = s * 0.14;
    const ctrlYs = [oy + s * 0.18, oy + s * 0.43, oy + s * 0.68];
    for (const cy of ctrlYs) {
      ctx.strokeRect(ctrlX, cy, ctrlW, ctrlH);
      // Bold checkmark + bar inside each control
      ctx.beginPath();
      ctx.moveTo(ctrlX + ctrlW * 0.16, cy + ctrlH * 0.52);
      ctx.lineTo(ctrlX + ctrlW * 0.28, cy + ctrlH * 0.68);
      ctx.lineTo(ctrlX + ctrlW * 0.44, cy + ctrlH * 0.34);
      ctx.moveTo(ctrlX + ctrlW * 0.56, cy + ctrlH * 0.5);
      ctx.lineTo(ctrlX + ctrlW * 0.84, cy + ctrlH * 0.5);
      ctx.stroke();
    }

    // Arrows: documents -> vector space
    const arrowLen = s * 0.022;
    for (const dy of docYs) {
      const sy = dy + docH * 0.5;
      const sx = docX + docW + s * 0.015;
      const ex = vx - vr - s * 0.02;
      const ey = vy + (sy - vy) * 0.35;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      drawArrowHead(ctx, ex, ey, Math.atan2(ey - sy, ex - sx), arrowLen);
    }

    // Arrows: vector space -> framework controls
    for (const cy of ctrlYs) {
      const ey = cy + ctrlH * 0.5;
      const sy = vy + (ey - vy) * 0.35;
      const sx = vx + vr + s * 0.02;
      const ex = ctrlX - s * 0.015;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      drawArrowHead(ctx, ex, ey, Math.atan2(ey - sy, ex - sx), arrowLen);
    }

    ctx.restore();
  },

  research: (ctx, box) => {
    const { ox, oy, s, lw } = getFrame(box);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const left = ox + s * 0.1;
    const right = ox + s * 0.9;
    const span = right - left;
    const baseY = oy + s * 0.58;
    const topY = oy + s * 0.14;

    // Coordinate frame for shock-wave family
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(left, topY);
    ctx.lineTo(left, baseY);
    ctx.lineTo(right, baseY);
    ctx.stroke();

    // Family of 5 Burgers' equation curves steepening into a shock front
    const steps = 48;
    const curveCount = 5;
    for (let c = 0; c < curveCount; c++) {
      const t = c / (curveCount - 1); // 0 = smooth wave, 1 = steep shock
      const peakX = 0.28 + t * 0.44;
      const amp = s * (0.34 - t * 0.03);
      ctx.lineWidth = c === curveCount - 1 ? lw * 1.15 : Math.max(2.5, lw * 0.78);
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        // Asymmetric steepening profile: gentle rise on left, steep shock drop on right
        const dx = u - peakX;
        const leftWidth = 0.18 + t * 0.14;
        const rightWidth = Math.max(0.016, 0.17 - t * 0.154);
        const width = dx < 0 ? leftWidth : rightWidth;
        const val = Math.exp(-Math.pow(dx / width, 2));
        const px = left + u * span;
        const py = baseY - val * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Lower region: graph discretization mesh
    const meshNodes: [number, number][] = [
      [ox + s * 0.14, oy + s * 0.72],
      [ox + s * 0.3, oy + s * 0.67],
      [ox + s * 0.48, oy + s * 0.71],
      [ox + s * 0.66, oy + s * 0.67],
      [ox + s * 0.86, oy + s * 0.72],
      [ox + s * 0.22, oy + s * 0.86],
      [ox + s * 0.4, oy + s * 0.88],
      [ox + s * 0.58, oy + s * 0.85],
      [ox + s * 0.78, oy + s * 0.88],
    ];
    const meshEdges: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 5],
      [1, 5],
      [1, 6],
      [2, 6],
      [2, 7],
      [3, 7],
      [3, 8],
      [4, 8],
      [5, 6],
      [6, 7],
      [7, 8],
    ];

    ctx.lineWidth = Math.max(2.5, lw * 0.72);
    for (const [a, b] of meshEdges) {
      ctx.beginPath();
      ctx.moveTo(meshNodes[a][0], meshNodes[a][1]);
      ctx.lineTo(meshNodes[b][0], meshNodes[b][1]);
      ctx.stroke();
    }
    for (const [nx, ny] of meshNodes) {
      ctx.beginPath();
      ctx.arc(nx, ny, s * 0.017, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  },

  about: (ctx, box) => {
    const { ox, oy, s, lw } = getFrame(box);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const left = ox + s * 0.12;
    const right = ox + s * 0.9;
    const top = oy + s * 0.14;
    const bottom = oy + s * 0.86;
    const plotW = right - left;
    const plotH = bottom - top;

    // Axes
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.stroke();

    // Axis ticks
    ctx.lineWidth = Math.max(2.5, lw * 0.7);
    for (let i = 1; i <= 3; i++) {
      const ty = bottom - (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(left - s * 0.02, ty);
      ctx.lineTo(left, ty);
      ctx.stroke();
    }

    // Candlesticks: [high, low, bodyTop, bodyBottom, filled] (normalized 0..1 from bottom)
    const candles: [number, number, number, number, boolean][] = [
      [0.36, 0.12, 0.28, 0.18, false],
      [0.48, 0.22, 0.42, 0.28, false],
      [0.44, 0.2, 0.38, 0.25, true],
      [0.62, 0.3, 0.56, 0.36, false],
      [0.6, 0.38, 0.54, 0.44, true],
      [0.78, 0.48, 0.72, 0.54, false],
      [0.88, 0.62, 0.82, 0.68, false],
    ];

    const stepX = plotW / (candles.length + 0.6);
    const bodyW = stepX * 0.52;
    const trendPoints: [number, number][] = [];

    ctx.lineWidth = Math.max(3, lw * 0.85);
    candles.forEach(([hi, lo, bTop, bBot, filled], idx) => {
      const cx = left + stepX * (idx + 0.8);
      const yHi = bottom - hi * plotH;
      const yLo = bottom - lo * plotH;
      const yTop = bottom - bTop * plotH;
      const yBot = bottom - bBot * plotH;
      const bh = Math.max(s * 0.03, yBot - yTop);

      // Upper and lower wicks
      ctx.beginPath();
      ctx.moveTo(cx, yHi);
      ctx.lineTo(cx, yTop);
      ctx.moveTo(cx, yTop + bh);
      ctx.lineTo(cx, yLo);
      ctx.stroke();

      if (filled) {
        ctx.fillRect(cx - bodyW * 0.5, yTop, bodyW, bh);
      } else {
        ctx.strokeRect(cx - bodyW * 0.5, yTop, bodyW, bh);
      }

      trendPoints.push([cx, (yTop + yBot) * 0.5]);
    });

    // Moving-average trend line
    ctx.lineWidth = lw;
    ctx.beginPath();
    trendPoints.forEach(([px, py], idx) => {
      const offsetY = py + s * 0.04;
      if (idx === 0) ctx.moveTo(px, offsetY);
      else ctx.lineTo(px, offsetY);
    });
    ctx.stroke();

    ctx.restore();
  },
};

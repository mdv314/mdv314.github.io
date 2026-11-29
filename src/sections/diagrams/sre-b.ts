import type { DiagramFn } from '../../types';

function strokeCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function fillCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rotation = 0
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawArrowhead(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  angle: number,
  size: number
): void {
  const spread = 0.52;
  ctx.beginPath();
  ctx.moveTo(tipX - Math.cos(angle - spread) * size, tipY - Math.sin(angle - spread) * size);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(tipX - Math.cos(angle + spread) * size, tipY - Math.sin(angle + spread) * size);
  ctx.stroke();
}

export const diagrams: Record<string, DiagramFn> = {
  // Agent node fanning tool calls into CI, Jira, and GitHub nodes
  'sre-agents': (ctx, box) => {
    const s = Math.min(box.w, box.h);
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;

    ctx.save();
    ctx.lineWidth = Math.max(3, s * 0.011);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Agent core hexagon on the left
    const ax = cx - 0.25 * s;
    const ay = cy;
    const ar = 0.135 * s;
    drawPolygon(ctx, ax, ay, ar, 6, 0);
    strokeCircle(ctx, ax, ay, ar * 0.42);
    fillCircle(ctx, ax, ay, Math.max(3, s * 0.012));

    // Three target tool nodes on the right: CI, Jira, GitHub
    const nx = cx + 0.24 * s;
    const nr = 0.105 * s;
    const targets = [
      { y: cy - 0.27 * s, kind: 'ci' as const },
      { y: cy, kind: 'jira' as const },
      { y: cy + 0.27 * s, kind: 'github' as const },
    ];

    for (const t of targets) {
      // Fan-out conduit from agent edge to target edge
      const startX = ax + ar + 0.015 * s;
      const endX = nx - nr - 0.025 * s;
      const midX = (startX + endX) / 2;
      ctx.beginPath();
      ctx.moveTo(startX, ay);
      ctx.bezierCurveTo(midX, ay, midX, t.y, endX, t.y);
      ctx.stroke();
      drawArrowhead(ctx, endX, t.y, 0, s * 0.028);

      // Tool node outer ring
      strokeCircle(ctx, nx, t.y, nr);

      if (t.kind === 'ci') {
        // CI pipeline gear ticks + play triangle
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(nx + Math.cos(a) * nr, t.y + Math.sin(a) * nr);
          ctx.lineTo(nx + Math.cos(a) * (nr + 0.022 * s), t.y + Math.sin(a) * (nr + 0.022 * s));
          ctx.stroke();
        }
        const pr = nr * 0.44;
        ctx.beginPath();
        ctx.moveTo(nx - pr * 0.55, t.y - pr * 0.85);
        ctx.lineTo(nx + pr * 0.95, t.y);
        ctx.lineTo(nx - pr * 0.55, t.y + pr * 0.85);
        ctx.closePath();
        ctx.stroke();
      } else if (t.kind === 'jira') {
        // Jira acceptance-criteria check inside diamond/frame
        const jr = nr * 0.56;
        drawPolygon(ctx, nx, t.y, jr, 4, 0);
        ctx.beginPath();
        ctx.moveTo(nx - jr * 0.38, t.y);
        ctx.lineTo(nx - jr * 0.08, t.y + jr * 0.3);
        ctx.lineTo(nx + jr * 0.42, t.y - jr * 0.28);
        ctx.stroke();
      } else {
        // GitHub branch/merge fork
        const gx = nx - nr * 0.25;
        const bx = nx + nr * 0.28;
        ctx.beginPath();
        ctx.moveTo(gx, t.y - nr * 0.48);
        ctx.lineTo(gx, t.y + nr * 0.48);
        ctx.moveTo(bx, t.y - nr * 0.22);
        ctx.quadraticCurveTo(bx, t.y + nr * 0.18, gx, t.y + nr * 0.22);
        ctx.stroke();
        fillCircle(ctx, gx, t.y - nr * 0.48, Math.max(3, s * 0.014));
        fillCircle(ctx, gx, t.y + nr * 0.48, Math.max(3, s * 0.014));
        fillCircle(ctx, bx, t.y - nr * 0.22, Math.max(3, s * 0.014));
      }
    }

    // Approval gate tick on the middle conduit
    const gateX = (ax + ar + nx - nr) / 2;
    ctx.beginPath();
    ctx.moveTo(gateX, cy - 0.045 * s);
    ctx.lineTo(gateX, cy + 0.045 * s);
    ctx.stroke();

    ctx.restore();
  },

  // Monitor waveform with alert threshold line
  'sre-observability': (ctx, box) => {
    const s = Math.min(box.w, box.h);
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;

    ctx.save();
    ctx.lineWidth = Math.max(3, s * 0.011);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const fw = 0.82 * s;
    const fh = 0.62 * s;
    const left = cx - fw / 2;
    const top = cy - fh / 2;

    // Outer monitor bezel
    ctx.beginPath();
    ctx.roundRect(left, top, fw, fh, s * 0.04);
    ctx.stroke();

    // Monitor stand / base bar
    ctx.beginPath();
    ctx.moveTo(cx - 0.14 * s, top + fh + 0.065 * s);
    ctx.lineTo(cx + 0.14 * s, top + fh + 0.065 * s);
    ctx.moveTo(cx, top + fh);
    ctx.lineTo(cx, top + fh + 0.065 * s);
    ctx.stroke();

    // Dashed alert threshold line in upper third
    const alertY = top + fh * 0.32;
    const padX = fw * 0.08;
    ctx.save();
    ctx.setLineDash([s * 0.032, s * 0.024]);
    ctx.beginPath();
    ctx.moveTo(left + padX, alertY);
    ctx.lineTo(left + fw - padX, alertY);
    ctx.stroke();
    ctx.restore();

    // Status beacon in top-right of screen
    strokeCircle(ctx, left + fw - padX - 0.02 * s, top + fh * 0.14, 0.022 * s);

    // Latency waveform spiking above threshold
    const baseY = top + fh * 0.72;
    const peakX = left + fw * 0.56;
    const peakY = top + fh * 0.16;
    const points: [number, number][] = [
      [left + padX, baseY],
      [left + fw * 0.2, baseY - fh * 0.03],
      [left + fw * 0.3, baseY + fh * 0.04],
      [left + fw * 0.39, baseY - fh * 0.09],
      [left + fw * 0.47, baseY + fh * 0.02],
      [peakX, peakY],
      [left + fw * 0.65, baseY + fh * 0.06],
      [left + fw * 0.75, baseY - fh * 0.05],
      [left + fw * 0.84, baseY],
      [left + fw - padX, baseY - fh * 0.02],
    ];

    ctx.beginPath();
    points.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Alert marker ring around the spike peak
    strokeCircle(ctx, peakX, peakY, 0.038 * s);

    // Bottom axis scale ticks
    const axisY = top + fh * 0.87;
    for (let i = 0; i < 5; i++) {
      const tx = left + padX + (i * (fw - padX * 2)) / 4;
      ctx.beginPath();
      ctx.moveTo(tx, axisY);
      ctx.lineTo(tx, axisY + 0.025 * s);
      ctx.stroke();
    }

    ctx.restore();
  },

  // Namespace lanes with guard rails
  'sre-platform': (ctx, box) => {
    const s = Math.min(box.w, box.h);
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;

    ctx.save();
    ctx.lineWidth = Math.max(3, s * 0.011);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Shared entry manifold / paved-road template hub on the left
    const hubX = cx - 0.39 * s;
    const hubW = 0.1 * s;
    const hubH = 0.68 * s;
    const hubTop = cy - hubH / 2;
    ctx.beginPath();
    ctx.roundRect(hubX, hubTop, hubW, hubH, s * 0.025);
    ctx.stroke();

    // Three horizontal namespace lanes
    const laneStart = cx - 0.22 * s;
    const laneEnd = cx + 0.39 * s;
    const laneOffsets = [-0.22 * s, 0, 0.22 * s];
    const capsuleConfigs = [
      [0.06, 0.44],
      [0.24, 0.66],
      [0.12, 0.54],
    ];

    // Guard rails framing and separating the 3 lanes
    const railOffsets = [-0.33 * s, -0.11 * s, 0.11 * s, 0.33 * s];
    railOffsets.forEach((dy, idx) => {
      const ry = cy + dy;
      const isInner = idx === 1 || idx === 2;
      ctx.save();
      if (isInner) ctx.setLineDash([s * 0.036, s * 0.024]);
      ctx.beginPath();
      ctx.moveTo(laneStart, ry);
      ctx.lineTo(laneEnd, ry);
      ctx.stroke();
      ctx.restore();

      // Guard-rail posts
      for (let p = 0; p < 4; p++) {
        const px = laneStart + 0.05 * s + p * 0.17 * s;
        ctx.beginPath();
        ctx.moveTo(px, ry - 0.018 * s);
        ctx.lineTo(px, ry + 0.018 * s);
        ctx.stroke();
      }
    });

    // Workloads flowing through each isolated lane
    const laneSpan = laneEnd - laneStart;
    laneOffsets.forEach((dy, idx) => {
      const ly = cy + dy;

      // Connector from hub to lane
      ctx.beginPath();
      ctx.moveTo(hubX + hubW, ly);
      ctx.lineTo(laneStart, ly);
      ctx.stroke();
      drawArrowhead(ctx, laneStart, ly, 0, s * 0.024);

      // Two workload capsules in each lane
      for (const frac of capsuleConfigs[idx]) {
        const cw = 0.12 * s;
        const ch = 0.09 * s;
        const rx = laneStart + frac * laneSpan;
        ctx.beginPath();
        ctx.roundRect(rx, ly - ch / 2, cw, ch, s * 0.02);
        ctx.stroke();
      }
    });

    ctx.restore();
  },
};

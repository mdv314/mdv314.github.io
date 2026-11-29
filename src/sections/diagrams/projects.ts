import type { DiagramFn } from '../../types';

interface Frame {
  cx: number;
  cy: number;
  s: number; // usable square side (CSS px)
  lw: number; // base bold stroke width (3–6 px at ~450 px)
  p: (nx: number, ny: number) => [number, number]; // normalized [-1..1] -> canvas coords
  r: (nr: number) => number; // normalized radius/length -> px
}

function withBox(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; w: number; h: number },
  draw: (f: Frame) => void,
): void {
  const s = Math.min(box.w, box.h) * 0.84;
  const cx = box.x + box.w * 0.5;
  const cy = box.y + box.h * 0.5;
  const lw = Math.max(3, Math.min(6, s * 0.013));

  ctx.save();
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  draw({
    cx,
    cy,
    s,
    lw,
    p: (nx, ny) => [cx + nx * s * 0.5, cy + ny * s * 0.5],
    r: (nr) => nr * s * 0.5,
  });

  ctx.restore();
}

function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rad: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
  ctx.stroke();
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rad: number,
  fill = false,
): void {
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  if (fill) {
    ctx.fill();
  } else {
    ctx.stroke();
  }
}

function drawEdge(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): void {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
}

function drawLetterA(ctx: CanvasRenderingContext2D, cx: number, cy: number, h: number): void {
  const w = h * 0.68;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.5, cy + h * 0.5);
  ctx.lineTo(cx, cy - h * 0.5);
  ctx.lineTo(cx + w * 0.5, cy + h * 0.5);
  ctx.moveTo(cx - w * 0.3, cy + h * 0.14);
  ctx.lineTo(cx + w * 0.3, cy + h * 0.14);
  ctx.stroke();
}

function drawLetterB(ctx: CanvasRenderingContext2D, cx: number, cy: number, h: number): void {
  const w = h * 0.62;
  const x0 = cx - w * 0.45;
  const top = cy - h * 0.5;
  const mid = cy;
  const bot = cy + h * 0.5;
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x0, bot);
  ctx.moveTo(x0, top);
  ctx.lineTo(x0 + w * 0.55, top);
  ctx.bezierCurveTo(x0 + w, top, x0 + w, mid, x0 + w * 0.55, mid);
  ctx.lineTo(x0, mid);
  ctx.moveTo(x0, mid);
  ctx.lineTo(x0 + w * 0.6, mid);
  ctx.bezierCurveTo(x0 + w * 1.05, mid, x0 + w * 1.05, bot, x0 + w * 0.6, bot);
  ctx.lineTo(x0, bot);
  ctx.stroke();
}

export const diagrams: Record<string, DiagramFn> = {
  // 1. CodeSnap: 3D-ish repo graph inside an AR glasses frame
  codesnap: (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      // Temple arms angled slightly upward/back
      const [lArmX, lArmY] = p(-0.88, -0.14);
      const [lArmEndX, lArmEndY] = p(-0.98, -0.32);
      drawEdge(ctx, lArmX, lArmY, lArmEndX, lArmEndY);

      const [rArmX, rArmY] = p(0.88, -0.14);
      const [rArmEndX, rArmEndY] = p(0.98, -0.32);
      drawEdge(ctx, rArmX, rArmY, rArmEndX, rArmEndY);

      // Left & right Spectacles lens frames
      ctx.lineWidth = lw * 1.25;
      const [llx, lly] = p(-0.88, -0.34);
      strokeRoundRect(ctx, llx, lly, r(0.76), r(0.68), r(0.18));

      const [rlx, rly] = p(0.12, -0.34);
      strokeRoundRect(ctx, rlx, rly, r(0.76), r(0.68), r(0.18));

      // Nose bridge
      ctx.beginPath();
      const [b1x, b1y] = p(-0.12, -0.06);
      const [b2x, b2y] = p(0, -0.2);
      const [b3x, b3y] = p(0.12, -0.06);
      ctx.moveTo(b1x, b1y);
      ctx.quadraticCurveTo(b2x, b2y, b3x, b3y);
      ctx.stroke();

      // 3D perspective repository graph floating across lenses
      ctx.lineWidth = lw * 0.9;
      const nodes: Array<[number, number, number, boolean]> = [
        [0, -0.46, 0.08, true], // elevated root module above bridge
        [-0.5, -0.1, 0.07, false], // left front cluster
        [-0.3, 0.16, 0.06, false],
        [-0.66, 0.18, 0.05, false],
        [0.48, -0.08, 0.07, true], // right foreground hub
        [0.32, 0.18, 0.055, false],
        [0.68, 0.14, 0.055, false],
        [0.02, 0.44, 0.06, false], // deep shared core node
      ];

      const edges: Array<[number, number]> = [
        [0, 1],
        [0, 4],
        [1, 2],
        [1, 3],
        [2, 7],
        [4, 5],
        [4, 6],
        [5, 7],
        [2, 5],
      ];

      const pts = nodes.map(([nx, ny, nr, filled]) => {
        const [x, y] = p(nx, ny);
        return { x, y, rad: r(nr), filled };
      });

      for (const [a, b] of edges) {
        drawEdge(ctx, pts[a].x, pts[a].y, pts[b].x, pts[b].y);
      }

      for (const pt of pts) {
        drawCircle(ctx, pt.x, pt.y, pt.rad, pt.filled);
        if (pt.filled) {
          drawCircle(ctx, pt.x, pt.y, pt.rad * 1.65, false);
        }
      }
    }),

  // 2. Connect: overlapping calendars -> phone handset
  connect: (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      // Back calendar (upper-left)
      const [c1x, c1y] = p(-0.92, -0.84);
      strokeRoundRect(ctx, c1x, c1y, r(0.76), r(0.68), r(0.08));
      const [h1aX, h1aY] = p(-0.92, -0.62);
      const [h1bX, h1bY] = p(-0.16, -0.62);
      drawEdge(ctx, h1aX, h1aY, h1bX, h1bY);

      // Front overlapping calendar
      const [c2x, c2y] = p(-0.68, -0.58);
      strokeRoundRect(ctx, c2x, c2y, r(0.82), r(0.74), r(0.08));
      const [h2aX, h2aY] = p(-0.68, -0.34);
      const [h2bX, h2bY] = p(0.14, -0.34);
      drawEdge(ctx, h2aX, h2aY, h2bX, h2bY);

      // Binding rings on front calendar
      for (const rx of [-0.46, -0.08]) {
        const [tx, ty] = p(rx, -0.66);
        const [bx, by] = p(rx, -0.5);
        drawEdge(ctx, tx, ty, bx, by);
      }

      // Highlighted overlapping availability slot
      const [sx, sy] = p(-0.52, -0.2);
      ctx.beginPath();
      ctx.roundRect(sx, sy, r(0.24), r(0.18), r(0.03));
      ctx.fill();

      const [lx1, ly1] = p(-0.18, -0.14);
      const [lx2, ly2] = p(0.02, -0.14);
      drawEdge(ctx, lx1, ly1, lx2, ly2);
      const [lx3, ly3] = p(-0.18, -0.02);
      const [lx4, ly4] = p(0.0, -0.02);
      drawEdge(ctx, lx3, ly3, lx4, ly4);

      // Arrow connecting calendars -> phone handset
      ctx.lineWidth = lw * 1.1;
      const [a1x, a1y] = p(0.22, -0.02);
      const [a2x, a2y] = p(0.56, -0.02);
      drawEdge(ctx, a1x, a1y, a2x, a2y);
      const [ah1x, ah1y] = p(0.45, -0.12);
      const [ah2x, ah2y] = p(0.45, 0.08);
      drawEdge(ctx, ah1x, ah1y, a2x, a2y);
      drawEdge(ctx, ah2x, ah2y, a2x, a2y);

      // Phone handset in lower-right
      ctx.lineWidth = lw * 1.25;
      ctx.beginPath();
      const [p1x, p1y] = p(0.18, 0.24);
      const [p2x, p2y] = p(0.32, 0.2);
      const [p3x, p3y] = p(0.38, 0.36);
      const [p4x, p4y] = p(0.3, 0.44);
      const [p5x, p5y] = p(0.56, 0.68);
      const [p6x, p6y] = p(0.64, 0.6);
      const [p7x, p7y] = p(0.8, 0.66);
      const [p8x, p8y] = p(0.76, 0.82);
      const [p9x, p9y] = p(0.28, 0.68);
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.lineTo(p4x, p4y);
      ctx.quadraticCurveTo(p4x, p5y, p5x, p5y);
      ctx.lineTo(p6x, p6y);
      ctx.lineTo(p7x, p7y);
      ctx.lineTo(p8x, p8y);
      ctx.quadraticCurveTo(p9x, p9y, p1x, p1y);
      ctx.closePath();
      ctx.stroke();

      // Call wave arcs
      ctx.lineWidth = lw * 0.95;
      const [wx, wy] = p(0.56, 0.42);
      ctx.beginPath();
      ctx.arc(wx, wy, r(0.24), -Math.PI * 0.45, -Math.PI * 0.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx, wy, r(0.4), -Math.PI * 0.48, 0.02);
      ctx.stroke();
    }),

  // 3. A.R.I.A.: audio waveform + 5-node course/tool cluster
  aria: (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      // Waveform across top half
      const heights = [0.1, 0.22, 0.36, 0.2, 0.46, 0.3, 0.42, 0.24, 0.34, 0.18, 0.1];
      ctx.lineWidth = lw * 1.25;
      heights.forEach((h, i) => {
        const nx = -0.75 + i * 0.15;
        const [tx, ty] = p(nx, -0.4 - h * 0.5);
        const [bx, by] = p(nx, -0.4 + h * 0.5);
        drawEdge(ctx, tx, ty, bx, by);
      });

      // Central advisor hub + 5 course/tool nodes below
      ctx.lineWidth = lw;
      const [hubX, hubY] = p(0, 0.26);
      // Link waveform peak to advisor hub
      const [wPeakX, wPeakY] = p(0, -0.14);
      drawEdge(ctx, wPeakX, wPeakY, hubX, hubY - r(0.14));

      const outer: Array<[number, number]> = [
        [-0.64, 0.16],
        [-0.44, 0.68],
        [0, 0.78],
        [0.44, 0.68],
        [0.64, 0.16],
      ];

      for (const [nx, ny] of outer) {
        const [x, y] = p(nx, ny);
        drawEdge(ctx, hubX, hubY, x, y);
        drawCircle(ctx, x, y, r(0.11), false);
        drawCircle(ctx, x, y, r(0.045), true);
      }

      drawCircle(ctx, hubX, hubY, r(0.15), true);
      drawCircle(ctx, hubX, hubY, r(0.22), false);
    }),

  // 4. Foodsafe: dinner plate with globe of speech bubbles
  foodsafe: (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      // Dinner plate in lower section
      const [pcx, pcy] = p(0, 0.34);
      ctx.lineWidth = lw * 1.15;
      drawCircle(ctx, pcx, pcy, r(0.54), false);
      ctx.lineWidth = lw * 0.85;
      drawCircle(ctx, pcx, pcy, r(0.38), false);

      // Fork (left) and knife (right) silhouettes
      const [fx, fyTop] = p(-0.78, 0.04);
      const [, fyMid] = p(-0.78, 0.24);
      const [, fyBot] = p(-0.78, 0.72);
      drawEdge(ctx, fx, fyMid, fx, fyBot);
      drawEdge(ctx, fx - r(0.06), fyTop, fx - r(0.06), fyMid);
      drawEdge(ctx, fx, fyTop, fx, fyMid);
      drawEdge(ctx, fx + r(0.06), fyTop, fx + r(0.06), fyMid);
      drawEdge(ctx, fx - r(0.06), fyMid, fx + r(0.06), fyMid);

      const [kx, kyTop] = p(0.78, 0.04);
      const [, kyBot] = p(0.78, 0.72);
      drawEdge(ctx, kx, kyTop, kx, kyBot);
      ctx.beginPath();
      ctx.arc(kx, kyTop + r(0.14), r(0.14), -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();

      // Globe resting above the plate center
      const [gx, gy] = p(0, -0.26);
      const gr = r(0.32);
      ctx.lineWidth = lw * 1.1;
      drawCircle(ctx, gx, gy, gr, false);
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.ellipse(gx, gy, gr * 0.48, gr, 0, 0, Math.PI * 2);
      ctx.stroke();
      drawEdge(ctx, gx - gr, gy, gx + gr, gy);

      // Three speech bubbles orbiting the globe
      const bubbles: Array<[number, number, number, number, number, number]> = [
        [-0.86, -0.78, 0.44, 0.28, -0.46, -0.46],
        [0.42, -0.78, 0.44, 0.28, 0.46, -0.46],
        [-0.22, -0.94, 0.44, 0.24, 0, -0.62],
      ];

      for (const [bx, by, bw, bh, tx, ty] of bubbles) {
        const [x, y] = p(bx, by);
        const [tailX, tailY] = p(tx, ty);
        strokeRoundRect(ctx, x, y, r(bw), r(bh), r(0.08));
        drawEdge(ctx, x + r(bw * 0.42), y + r(bh), tailX, tailY);
      }
    }),

  // 5. Shadow Scrim: generic tactical map outline with sites A and B (NOT a Valorant map)
  'shadow-scrim': (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      // Generic outer compound perimeter
      ctx.lineWidth = lw * 1.15;
      const [mx, my] = p(-0.88, -0.78);
      strokeRoundRect(ctx, mx, my, r(1.76), r(1.56), r(0.08));

      // Mid corridor structural walls
      ctx.lineWidth = lw;
      const [w1aX, w1aY] = p(-0.26, -0.78);
      const [w1bX, w1bY] = p(-0.26, -0.24);
      drawEdge(ctx, w1aX, w1aY, w1bX, w1bY);

      const [w2aX, w2aY] = p(0.26, 0.24);
      const [w2bX, w2bY] = p(0.26, 0.78);
      drawEdge(ctx, w2aX, w2aY, w2bX, w2bY);

      // Mid cover blocks
      const [cb1x, cb1y] = p(-0.12, -0.14);
      strokeRoundRect(ctx, cb1x, cb1y, r(0.24), r(0.24), r(0.03));

      const [cb2x, cb2y] = p(-0.62, 0.22);
      strokeRoundRect(ctx, cb2x, cb2y, r(0.24), r(0.2), r(0.03));

      const [cb3x, cb3y] = p(0.4, -0.44);
      strokeRoundRect(ctx, cb3x, cb3y, r(0.22), r(0.22), r(0.03));

      // Site A zone (left) + bold geometric 'A'
      ctx.save();
      ctx.setLineDash([r(0.05), r(0.04)]);
      const [sax, say] = p(-0.78, -0.66);
      strokeRoundRect(ctx, sax, say, r(0.42), r(0.46), r(0.04));

      // Site B zone (right) + bold geometric 'B'
      const [sbx, sby] = p(0.36, 0.2);
      strokeRoundRect(ctx, sbx, sby, r(0.42), r(0.46), r(0.04));

      // Tactical sightline across mid
      const [sl1x, sl1y] = p(-0.42, 0.56);
      const [sl2x, sl2y] = p(0.46, -0.02);
      drawEdge(ctx, sl1x, sl1y, sl2x, sl2y);
      ctx.restore();

      // Player markers
      const [pm1x, pm1y] = p(-0.46, 0.58);
      const [pm2x, pm2y] = p(0.54, -0.06);
      drawCircle(ctx, pm1x, pm1y, r(0.06), true);
      drawCircle(ctx, pm2x, pm2y, r(0.06), false);

      // Bold A and B site labels (~50px tall at 450px box)
      ctx.lineWidth = lw * 1.15;
      const [acx, acy] = p(-0.57, -0.43);
      drawLetterA(ctx, acx, acy, r(0.24));

      const [bcx, bcy] = p(0.57, 0.43);
      drawLetterB(ctx, bcx, bcy, r(0.24));
    }),

  // 6. Resume Studio: page outline with text lines and a highlighted bullet
  'resume-studio': (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      // Document page with dog-eared top-right corner
      ctx.lineWidth = lw * 1.15;
      ctx.beginPath();
      const [tlx, tly] = p(-0.62, -0.84);
      const [f1x, f1y] = p(0.38, -0.84);
      const [f2x, f2y] = p(0.62, -0.6);
      const [brx, bry] = p(0.62, 0.84);
      const [blx, bly] = p(-0.62, 0.84);
      ctx.moveTo(tlx, tly);
      ctx.lineTo(f1x, f1y);
      ctx.lineTo(f2x, f2y);
      ctx.lineTo(brx, bry);
      ctx.lineTo(blx, bly);
      ctx.closePath();
      ctx.stroke();

      // Fold corner crease
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.moveTo(f1x, f1y);
      const [fcx, fcy] = p(0.38, -0.6);
      ctx.lineTo(fcx, fcy);
      ctx.lineTo(f2x, f2y);
      ctx.stroke();

      // Name + subhead lines
      ctx.lineWidth = lw * 1.25;
      const [nh1x, nh1y] = p(-0.44, -0.62);
      const [nh2x, nh2y] = p(0.14, -0.62);
      drawEdge(ctx, nh1x, nh1y, nh2x, nh2y);

      ctx.lineWidth = lw * 0.85;
      const [sh1x, sh1y] = p(-0.44, -0.48);
      const [sh2x, sh2y] = p(0.32, -0.48);
      drawEdge(ctx, sh1x, sh1y, sh2x, sh2y);

      // Regular bullet lines
      const regularRows = [-0.26, -0.1, 0.42, 0.58];
      for (const ry of regularRows) {
        const [bx, by] = p(-0.42, ry);
        drawCircle(ctx, bx, by, r(0.03), false);
        const [la, ] = p(-0.3, ry);
        const [lb, ] = p(0.42, ry);
        drawEdge(ctx, la, by, lb, by);
      }

      // Highlighted selected bullet frame in middle
      ctx.lineWidth = lw * 1.1;
      const [hx, hy] = p(-0.5, 0.04);
      strokeRoundRect(ctx, hx, hy, r(1.0), r(0.24), r(0.05));

      const [hbx, hby] = p(-0.38, 0.16);
      drawCircle(ctx, hbx, hby, r(0.045), true);
      ctx.lineWidth = lw * 1.3;
      const [hla, ] = p(-0.26, 0.16);
      const [hlb, ] = p(0.38, 0.16);
      drawEdge(ctx, hla, hby, hlb, hby);
    }),

  // 7. Claritas Learning: curriculum tree
  claritas: (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      const [rootX, rootY] = p(0, -0.68);
      const units: Array<[number, number]> = [
        [-0.58, -0.12],
        [0, -0.12],
        [0.58, -0.12],
      ];
      const leaves: Array<[number, number, number]> = [
        [-0.76, 0.56, 0],
        [-0.4, 0.56, 0],
        [-0.16, 0.56, 1],
        [0.16, 0.56, 1],
        [0.4, 0.56, 2],
        [0.76, 0.56, 2],
      ];

      ctx.lineWidth = lw;
      // Root -> Unit branches
      for (const [ux, uy] of units) {
        const [x, y] = p(ux, uy);
        ctx.beginPath();
        ctx.moveTo(rootX, rootY + r(0.11));
        ctx.bezierCurveTo(rootX, (rootY + y) * 0.5, x, (rootY + y) * 0.5, x, y - r(0.1));
        ctx.stroke();
      }

      // Unit -> Leaf branches
      for (const [lx, ly, parentIdx] of leaves) {
        const [ux, uy] = p(units[parentIdx][0], units[parentIdx][1]);
        const [x, y] = p(lx, ly);
        ctx.beginPath();
        ctx.moveTo(ux, uy + r(0.1));
        ctx.bezierCurveTo(ux, (uy + y) * 0.5, x, (uy + y) * 0.5, x, y - r(0.09));
        ctx.stroke();
      }

      // Draw root, units, and leaves
      ctx.lineWidth = lw * 1.15;
      drawCircle(ctx, rootX, rootY, r(0.12), true);
      drawCircle(ctx, rootX, rootY, r(0.19), false);

      units.forEach(([ux, uy], i) => {
        const [x, y] = p(ux, uy);
        drawCircle(ctx, x, y, r(0.1), i === 1);
        if (i === 1) {
          drawCircle(ctx, x, y, r(0.16), false);
        }
      });

      leaves.forEach(([lx, ly], i) => {
        const [x, y] = p(lx, ly);
        drawCircle(ctx, x, y, r(0.085), i === 3);
      });
    }),

  // 8. Projects: 3x3 grid of bold iconic project tiles (Connect, A.R.I.A., Foodsafe, Shadow Scrim, Claritas, + smaller builds)
  projects: (ctx, box) =>
    withBox(ctx, box, ({ p, r, lw }) => {
      const cols = [-0.58, 0, 0.58];
      const rows = [-0.58, 0, 0.58];
      const tile = r(0.46);

      ctx.lineWidth = lw * 0.95;
      rows.forEach((ny, ri) => {
        cols.forEach((nx, ci) => {
          const [cx, cy] = p(nx, ny);
          strokeRoundRect(ctx, cx - tile * 0.5, cy - tile * 0.5, tile, tile, r(0.07));
          const idx = ri * 3 + ci;
          const g = tile * 0.24;

          switch (idx) {
            case 0: // Connect: overlapping calendar & phone dot
              strokeRoundRect(ctx, cx - g * 0.75, cy - g * 0.65, g * 1.1, g * 1.0, r(0.02));
              drawCircle(ctx, cx + g * 0.45, cy + g * 0.4, g * 0.34, true);
              break;
            case 1: // A.R.I.A.: 3-bar voice wave
              drawEdge(ctx, cx - g * 0.65, cy - g * 0.35, cx - g * 0.65, cy + g * 0.35);
              drawEdge(ctx, cx, cy - g * 0.85, cx, cy + g * 0.85);
              drawEdge(ctx, cx + g * 0.65, cy - g * 0.5, cx + g * 0.65, cy + g * 0.5);
              break;
            case 2: // Foodsafe: plate + allergen check dot
              drawCircle(ctx, cx, cy, g * 0.72, false);
              drawCircle(ctx, cx, cy, g * 0.25, true);
              break;
            case 3: // Shadow Scrim: tactical diagonal sightline + sites
              drawEdge(ctx, cx - g * 0.7, cy + g * 0.65, cx + g * 0.7, cy - g * 0.65);
              drawCircle(ctx, cx - g * 0.55, cy - g * 0.45, g * 0.22, false);
              drawCircle(ctx, cx + g * 0.55, cy + g * 0.45, g * 0.22, true);
              break;
            case 4: // Claritas: 1-to-2 curriculum tree
              drawCircle(ctx, cx, cy - g * 0.55, g * 0.24, true);
              drawCircle(ctx, cx - g * 0.55, cy + g * 0.5, g * 0.22, false);
              drawCircle(ctx, cx + g * 0.55, cy + g * 0.5, g * 0.22, false);
              drawEdge(ctx, cx, cy - g * 0.32, cx - g * 0.45, cy + g * 0.3);
              drawEdge(ctx, cx, cy - g * 0.32, cx + g * 0.45, cy + g * 0.3);
              break;
            case 5: // Megaminer: pitch divider + goal dot
              drawEdge(ctx, cx, cy - g, cx, cy + g);
              drawCircle(ctx, cx, cy, g * 0.55, false);
              drawCircle(ctx, cx + g * 0.6, cy, g * 0.2, true);
              break;
            case 6: // On Track / EchoPlay: curved route + pin dot
              ctx.beginPath();
              ctx.moveTo(cx - g * 0.75, cy + g * 0.65);
              ctx.quadraticCurveTo(cx, cy - g * 0.9, cx + g * 0.75, cy + g * 0.2);
              ctx.stroke();
              drawCircle(ctx, cx, cy - g * 0.2, g * 0.24, true);
              break;
            case 7: // NN from scratch: 2-1 mini network
              drawCircle(ctx, cx - g * 0.55, cy - g * 0.45, g * 0.22, true);
              drawCircle(ctx, cx - g * 0.55, cy + g * 0.45, g * 0.22, true);
              drawCircle(ctx, cx + g * 0.55, cy, g * 0.25, false);
              drawEdge(ctx, cx - g * 0.35, cy - g * 0.38, cx + g * 0.32, cy);
              drawEdge(ctx, cx - g * 0.35, cy + g * 0.38, cx + g * 0.32, cy);
              break;
            default: // Weather DB: database cylinder ellipse + base
              ctx.beginPath();
              ctx.ellipse(cx, cy - g * 0.45, g * 0.65, g * 0.25, 0, 0, Math.PI * 2);
              ctx.stroke();
              drawEdge(ctx, cx - g * 0.65, cy - g * 0.45, cx - g * 0.65, cy + g * 0.45);
              drawEdge(ctx, cx + g * 0.65, cy - g * 0.45, cx + g * 0.65, cy + g * 0.45);
              ctx.beginPath();
              ctx.arc(cx, cy + g * 0.45, g * 0.65, 0, Math.PI);
              ctx.stroke();
              break;
          }
        });
      });
    }),
};

import { dot, hash, poly, seg, TAU, type Prim, type Scene } from './prims';

/**
 * CodeSnap through Spectacles: a repository graph floating above the floor in AR.
 * Labelled cards hang in 3D around a central module, joined by thin edges, while the
 * viewer slowly walks around it. One card at a time is "selected" in gold.
 */
interface Node3 { x: number; y: number; z: number; w: number; parent: number }

/** Repo → three modules → six files, hung in layers like the AR view. */
const NODES: Node3[] = (() => {
  const n: Node3[] = [{ x: 0, y: 1.12, z: 0, w: 1.3, parent: -1 }];
  for (let m = 0; m < 3; m++) {
    const a = (m / 3) * TAU + 0.4;
    n.push({ x: Math.cos(a) * 0.46, y: 0.72 + hash(m, 5) * 0.12, z: Math.sin(a) * 0.46, w: 1.05, parent: 0 });
  }
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * TAU + 0.4 - 0.45 + hash(f, 8) * 0.3;
    const r = 0.7 + hash(f, 4) * 0.12;
    n.push({ x: Math.cos(a) * r, y: 0.26 + hash(f, 6) * 0.16, z: Math.sin(a) * r, w: 0.75 + hash(f, 7) * 0.35, parent: 1 + Math.floor(f / 2) });
  }
  return n;
})();

const F = 520;
const CAM_DIST = 3.0;
const PITCH = 0.32;
const CX = 200;
const CY = 270;

function project(x: number, y: number, z: number, yaw: number): [number, number, number] {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const x1 = x * c - z * s;
  const z1 = x * s + z * c;
  const cp = Math.cos(PITCH), sp = Math.sin(PITCH);
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp + CAM_DIST;
  return [CX + (x1 * F) / z2, CY - (y2 * F) / z2, z2];
}

function corners(out: Prim[]): void {
  const L = 22, m = 8;
  out.push(poly([m, m + L, m, m, m + L, m], 'faint'));
  out.push(poly([400 - m - L, m, 400 - m, m, 400 - m, m + L], 'faint'));
  out.push(poly([m, 400 - m - L, m, 400 - m, m + L, 400 - m], 'faint'));
  out.push(poly([400 - m - L, 400 - m, 400 - m, 400 - m, 400 - m, 400 - m - L], 'faint'));
}

export const codesnap: Scene = {
  still: 1.5,
  prims(t) {
    const out: Prim[] = [];
    const yaw = t * 0.16;
    corners(out);

    // Floor grid.
    for (let i = -2; i <= 2; i++) {
      const g = i * 0.4;
      const [ax, ay] = project(g, 0, -0.8, yaw);
      const [bx, by] = project(g, 0, 0.8, yaw);
      out.push(seg(ax, ay, bx, by, 'faint', { n: 40, a: 0.8 }));
      const [cx, cy] = project(-0.8, 0, g, yaw);
      const [dx, dy] = project(0.8, 0, g, yaw);
      out.push(seg(cx, cy, dx, dy, 'faint', { n: 40, a: 0.8 }));
    }
    // A table under the root module, like the one in the room.
    {
      const pts: number[] = [];
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * TAU;
        const [x, y] = project(Math.cos(a) * 0.26, 0.28, Math.sin(a) * 0.26, yaw);
        pts.push(x, y);
      }
      out.push(poly(pts, 'faint', true, { n: 40 }));
      const [lx, ly] = project(0, 0.28, 0, yaw);
      const [fx, fy] = project(0, 0, 0, yaw);
      out.push(seg(lx, ly, fx, fy, 'faint', { n: 10 }));
    }

    const proj = NODES.map((n) => project(n.x, n.y + Math.sin(t * 0.9 + n.x * 3) * 0.025, n.z, yaw));

    // Edges.
    NODES.forEach((n, i) => {
      if (n.parent < 0) return;
      const [ax, ay] = proj[i];
      const [bx, by] = proj[n.parent];
      out.push(seg(ax, ay, bx, by, 'faint', { n: 22 }));
    });

    // Cards (billboards), the selected one in gold, far ones faint.
    const selected = 1 + (Math.floor(t / 2.2) % (NODES.length - 1));
    NODES.forEach((n, i) => {
      const [x, y, z] = proj[i];
      const w = (n.w * 0.21 * F) / z;
      const h = (0.075 * F) / z;
      const tone = i === 0 || i === selected ? 'gold' : z < CAM_DIST ? 'line' : 'faint';
      out.push(poly([x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2, y + h / 2, x - w / 2, y + h / 2], tone, true, { n: 44 }));
      out.push(seg(x - w / 2 + 4, y, x + w / 2 - 4 - w * 0.25, y, tone === 'gold' ? 'gold' : 'faint', { n: 9 }));
    });

    // A selection ping on the chosen card.
    const [sx, sy] = proj[selected];
    out.push(dot(sx, sy - (0.075 * F) / proj[selected][2] - 6, 2.6, 'node', { n: 6 }));
    return out;
  },
};

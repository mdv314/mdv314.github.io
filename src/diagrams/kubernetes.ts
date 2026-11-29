import { arc, dot, hash, lerp, poly, roundRect, seg, smooth, span, TAU, type Prim, type Scene } from './prims';

/**
 * A Kubernetes cluster: the control-plane helm turning at the top, three worker nodes
 * below. Requests flow down from the API server, pods roll through restarts, and the
 * third node scales a pod in and out.
 */
const HELM = { x: 200, y: 92, r: 46 };
const NODES = [
  { x: 22, y: 222, w: 108, h: 112 },
  { x: 146, y: 222, w: 108, h: 112 },
  { x: 270, y: 222, w: 108, h: 112 },
];
const POD = 26;
const SLOTS: [number, number][] = [
  [17, 34], [65, 34], [17, 74], [65, 74],
];

/** Pod readiness 0..1 for node n, slot s at time t. */
function ready(n: number, s: number, t: number): number {
  if (n === 2 && s === 3) {
    // HPA: scale out, hold, scale in.
    const p = (t % 10) / 10;
    return span(p, 0.15, 0.25) * (1 - span(p, 0.7, 0.8));
  }
  // Rolling restart: one pod at a time across the cluster.
  const order = n * 4 + s;
  const p = ((t / 1.4 - order) % 14 + 14) % 14;
  if (p < 1) return 1 - smooth(p * 1.6);
  if (p < 2) return smooth((p - 1) * 1.4);
  return 1;
}

export const kubernetes: Scene = {
  still: 3,
  prims(t) {
    const out: Prim[] = [];
    const rot = t * 0.35;

    // Control plane helm: outer wheel, seven spokes, hub.
    out.push(arc(HELM.x, HELM.y, HELM.r, 0, TAU, 'line'));
    for (let i = 0; i < 7; i++) {
      const a = rot + (i / 7) * TAU - Math.PI / 2;
      const c = Math.cos(a), s = Math.sin(a);
      out.push(seg(HELM.x + c * 12, HELM.y + s * 12, HELM.x + c * (HELM.r + 9), HELM.y + s * (HELM.r + 9), 'line'));
      out.push(dot(HELM.x + c * (HELM.r + 9), HELM.y + s * (HELM.r + 9), 2.6, 'line'));
    }
    out.push(dot(HELM.x, HELM.y, 7, 'node'));

    // API server → kubelets.
    NODES.forEach((nd, n) => {
      const x2 = nd.x + nd.w / 2;
      const y1 = HELM.y + HELM.r + 14;
      out.push(seg(HELM.x, y1, x2, nd.y, 'faint'));
      // Two requests in flight per link.
      for (let k = 0; k < 2; k++) {
        const f = ((t * 0.55 + k * 0.5 + n * 0.21) % 1);
        out.push(dot(lerp(HELM.x, x2, f), lerp(y1, nd.y, f), 2.4, 'gold', { a: Math.sin(f * Math.PI) > 0.15 ? 1 : 0, n: 6 }));
      }
    });

    // Worker nodes with pods.
    NODES.forEach((nd, n) => {
      out.push(poly(roundRect(nd.x, nd.y, nd.w, nd.h, 10), 'line', true));
      // kubelet label bar
      out.push(seg(nd.x + 14, nd.y + 16, nd.x + 52, nd.y + 16, 'faint'));
      SLOTS.forEach(([sx, sy], s) => {
        const r = ready(n, s, t);
        const x = nd.x + sx;
        const y = nd.y + sy;
        const grow = n === 2 && s === 3 ? r : 1;
        const half = (POD / 2) * (0.35 + 0.65 * grow);
        const cx = x + POD / 2, cy = y + POD / 2;
        out.push(poly(roundRect(cx - half, cy - half, half * 2, half * 2, 4, 2), r > 0.5 ? 'line' : 'faint', true, { a: n === 2 && s === 3 ? (r > 0.02 ? 1 : 0) : 1, n: 22 }));
        out.push(dot(cx, cy, 4.2, 'node', { a: r, n: 12 }));
      });
    });

    // Ingress traffic along the bottom, fanned into the nodes.
    out.push(seg(30, 368, 370, 368, 'faint'));
    for (let k = 0; k < 4; k++) {
      const f = (t * 0.3 + k / 4) % 1;
      const target = NODES[Math.floor(hash(k, Math.floor(t * 0.3 + k / 4)) * 3)];
      const tx = target.x + target.w / 2;
      const x = f < 0.6 ? lerp(30, tx, f / 0.6) : tx;
      const y = f < 0.6 ? 368 : lerp(368, target.y + target.h, (f - 0.6) / 0.4);
      out.push(dot(x, y, 2.2, 'gold', { a: f < 0.97 ? 1 : 0, n: 5 }));
    }
    return out;
  },
};

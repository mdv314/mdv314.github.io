import { burgers } from './burgers';
import { codesnap } from './codesnap';
import { dipper } from './dipper';
import { kubernetes } from './kubernetes';
import type { Prim, Scene } from './prims';
import { rag } from './rag';
import { resume } from './resume';
import { signals } from './signals';
import { fourier } from './fourier';
import { mergesort } from './mergesort';
import { zeta } from './zeta';

export type { Prim, Scene } from './prims';

/** Scene per section `diagram` key. */
export const scenes: Record<string, Scene> = {
  zeta,
  'equifax-sre': kubernetes,
  'equifax-intern': signals,
  wwt: rag,
  research: burgers,
  'resume-studio': resume,
  codesnap,
  projects: mergesort,
  about: dipper,
  contact: fourier,
};

const TONE_CLASS: Record<Prim['tone'], string> = { line: 'd-line', faint: 'd-faint', gold: 'd-gold', node: 'd-node' };
const n1 = (v: number) => Math.round(v * 10) / 10;

/** Static SVG of a scene at its `still` time — for no-JS and reduced motion. */
export function sceneSvg(scene: Scene): string {
  const parts: string[] = [];
  for (const p of scene.prims(scene.still ?? 0)) {
    if ((p.a ?? 1) < 0.5) continue;
    const cls = TONE_CLASS[p.tone];
    switch (p.k) {
      case 'seg': {
        const f0 = p.from ?? 0, f1 = p.to ?? 1;
        const x1 = p.x1 + (p.x2 - p.x1) * f0, y1 = p.y1 + (p.y2 - p.y1) * f0;
        const x2 = p.x1 + (p.x2 - p.x1) * f1, y2 = p.y1 + (p.y2 - p.y1) * f1;
        parts.push(`<line class="${cls}" x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}"/>`);
        break;
      }
      case 'poly': {
        const pts = [];
        for (let i = 0; i < p.pts.length; i += 2) pts.push(`${n1(p.pts[i])},${n1(p.pts[i + 1])}`);
        parts.push(`<${p.closed ? 'polygon' : 'polyline'} class="${cls}" points="${pts.join(' ')}"/>`);
        break;
      }
      case 'arc': {
        if (Math.abs(p.a1 - p.a0) >= Math.PI * 2 - 1e-3) {
          parts.push(`<circle class="${cls}" cx="${n1(p.cx)}" cy="${n1(p.cy)}" r="${n1(p.r)}"/>`);
        } else {
          const x0 = p.cx + Math.cos(p.a0) * p.r, y0 = p.cy + Math.sin(p.a0) * p.r;
          const x1 = p.cx + Math.cos(p.a1) * p.r, y1 = p.cy + Math.sin(p.a1) * p.r;
          const large = Math.abs(p.a1 - p.a0) > Math.PI ? 1 : 0;
          const sweep = p.a1 > p.a0 ? 1 : 0;
          parts.push(`<path class="${cls}" d="M${n1(x0)} ${n1(y0)}A${n1(p.r)} ${n1(p.r)} 0 ${large} ${sweep} ${n1(x1)} ${n1(y1)}"/>`);
        }
        break;
      }
      case 'dot':
        parts.push(`<circle class="${cls} d-fill" cx="${n1(p.x)}" cy="${n1(p.y)}" r="${n1(Math.max(1.2, p.r * 0.7))}"/>`);
        break;
    }
  }
  return parts.join('');
}

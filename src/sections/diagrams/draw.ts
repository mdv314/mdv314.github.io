import type { DiagramFn } from '../../types';

type Point = [number, number];
type DiagramCanvas = Pick<CanvasRenderingContext2D,
  'beginPath' | 'moveTo' | 'lineTo' | 'arc' | 'roundRect' | 'strokeRect' |
  'fillRect' | 'stroke' | 'setLineDash'>;

export function diagram(draw: (ctx: DiagramCanvas) => void): DiagramFn {
  return (ctx, box) => {
    const scale = Math.min(box.w, box.h) / 450;
    if (scale <= 0) return;

    const left = box.x + (box.w - 450 * scale) / 2;
    const top = box.y + (box.h - 450 * scale) / 2;
    const xAt = (x: number) => left + x * scale;
    const yAt = (y: number) => top + y * scale;

    ctx.save();
    ctx.lineWidth = 5 * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    draw({
      beginPath: () => ctx.beginPath(),
      moveTo: (x, y) => ctx.moveTo(xAt(x), yAt(y)),
      lineTo: (x, y) => ctx.lineTo(xAt(x), yAt(y)),
      arc: (x, y, radius, start, end, reverse) => ctx.arc(xAt(x), yAt(y), radius * scale, start, end, reverse),
      roundRect: (x, y, w, h, radius) => ctx.roundRect(
        xAt(x), yAt(y), w * scale, h * scale, typeof radius === 'number' ? radius * scale : 0,
      ),
      strokeRect: (x, y, w, h) => ctx.strokeRect(xAt(x), yAt(y), w * scale, h * scale),
      fillRect: (x, y, w, h) => ctx.fillRect(xAt(x), yAt(y), w * scale, h * scale),
      stroke: () => ctx.stroke(),
      setLineDash: (segments) => ctx.setLineDash(Array.from(segments, (segment) => segment * scale)),
    });
    ctx.restore();
  };
}

export function line(ctx: DiagramCanvas, first: Point, ...rest: Point[]) {
  ctx.beginPath();
  ctx.moveTo(...first);
  for (const point of rest) ctx.lineTo(...point);
  ctx.stroke();
}

export function ring(ctx: DiagramCanvas, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

export function arrow(ctx: DiagramCanvas, x: number, y: number, endX: number) {
  line(ctx, [x, y], [endX, y]);
  line(ctx, [endX - 13, y - 12], [endX, y], [endX - 13, y + 12]);
}

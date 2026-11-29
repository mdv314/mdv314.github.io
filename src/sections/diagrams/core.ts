import { diagram, line, ring } from './draw';

export const diagrams = {
  home: diagram((ctx) => {
    // A pulse continues across three connected service nodes.
    const xPositions = [99, 225, 351];
    line(ctx, [99, 255], [99, 305], [351, 305], [351, 255]);
    line(ctx, [225, 255], [225, 305]);
    for (const x of xPositions) {
      ring(ctx, x, 200, 53);
      line(ctx, [x - 31, 200], [x - 16, 200], [x - 5, 177], [x + 9, 222], [x + 20, 200], [x + 31, 200]);
    }
  }),
  contact: diagram((ctx) => {
    ring(ctx, 225, 225, 173);
    ring(ctx, 225, 225, 137);
    ring(ctx, 219, 221, 34);
    ctx.beginPath();
    ctx.moveTo(253, 187);
    ctx.lineTo(253, 239);
    ctx.arc(270, 239, 17, Math.PI, 0, true);
    ctx.lineTo(295, 225);
    ctx.arc(225, 225, 70, 0, Math.PI * 0.37, true);
    ctx.stroke();
  }),
};

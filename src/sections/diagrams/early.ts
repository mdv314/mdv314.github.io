import { arrow, diagram, line, ring } from './draw';

export const diagrams = {
  'equifax-intern': diagram((ctx) => {
    // Latency, traffic, errors, and saturation share one cluster dashboard.
    ctx.strokeRect(53, 55, 344, 223);
    line(ctx, [225, 55], [225, 278]);
    line(ctx, [53, 166], [397, 166]);
    ring(ctx, 139, 111, 33);
    line(ctx, [139, 91], [139, 112], [156, 121]);
    for (const [index, height] of [23, 42, 60].entries()) {
      ctx.strokeRect(277 + index * 25, 142 - height, 14, height);
    }
    line(ctx, [117, 200], [161, 244]);
    line(ctx, [161, 200], [117, 244]);
    ctx.strokeRect(263, 207, 97, 30);
    ctx.fillRect(270, 214, 65, 16);

    line(ctx, [225, 278], [225, 331]);
    line(ctx, [105, 315], [345, 315]);
    for (const x of [105, 225, 345]) {
      line(ctx, [x, 315], [x, 351]);
      ring(ctx, x, 361, 10);
      line(ctx, [x - 7, 369], [x - 14, 380]);
      line(ctx, [x + 7, 369], [x + 14, 380]);
      ring(ctx, x - 20, 389, 10);
      ring(ctx, x + 20, 389, 10);
    }
  }),
  wwt: diagram((ctx) => {
    // Client control documents, vector similarity search, mapped framework controls.
    ctx.strokeRect(23, 151, 92, 150);
    for (const y of [185, 212, 239, 266]) line(ctx, [41, y], [96, y]);
    arrow(ctx, 128, 226, 164);
    ring(ctx, 218, 211, 42);
    line(ctx, [247, 241], [269, 267]);
    for (const [x, y] of [[200, 199], [215, 214], [227, 188], [236, 219], [207, 230]]) {
      ring(ctx, x, y, 4);
    }
    arrow(ctx, 273, 226, 307);
    for (const y of [145, 205, 265]) {
      ctx.strokeRect(319, y, 108, 42);
      line(ctx, [330, y + 20], [340, y + 30], [352, y + 12]);
      line(ctx, [364, y + 21], [410, y + 21]);
    }
  }),
  research: diagram((ctx) => {
    // Stacked solution profiles show the wave front steepening with time.
    for (const [index, width] of [74, 47, 19].entries()) {
      const baseline = 154 + 92 * index;
      const peak = 174 + index * 61;
      const points: [number, number][] = [];
      for (let x = 50; x <= 402; x += 4) {
        const spread = x < peak ? 79 : width;
        points.push([x, baseline - 81 * Math.exp(-Math.pow((x - peak) / spread, 2))]);
      }
      const [first, ...rest] = points;
      line(ctx, first, ...rest);
    }
    // A small mesh below the profiles represents the graph discretization.
    const upper: [number, number][] = [[103, 367], [184, 362], [265, 362], [346, 367]];
    const lower: [number, number][] = [[143, 405], [225, 405], [306, 405]];
    line(ctx, upper[0], ...upper.slice(1));
    line(ctx, lower[0], ...lower.slice(1));
    lower.forEach((point, index) => line(ctx, upper[index], point, upper[index + 1]));
  }),
  about: diagram((ctx) => {
    line(ctx, [56, 65], [56, 378], [401, 378]);
    // Illustrative candlesticks for Machine Learning for Trading.
    const candles = [
      [93, 235, 261, 302, 326],
      [145, 191, 218, 270, 293],
      [197, 202, 233, 257, 290],
      [249, 144, 167, 226, 248],
      [301, 151, 177, 201, 235],
      [353, 85, 107, 167, 188],
    ];
    for (const [x, high, top, bottom, low] of candles) {
      line(ctx, [x, high], [x, top]);
      ctx.strokeRect(x - 14, top, 28, bottom - top);
      line(ctx, [x, bottom], [x, low]);
    }
  }),
};

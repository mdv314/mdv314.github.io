import { arrow, diagram, line, ring } from './draw';

export const diagrams = {
  'resume-studio': diagram((ctx) => {
    for (const y of [148, 201, 254]) {
      ctx.strokeRect(30, y, 124, 39);
      ring(ctx, 48, y + 20, 4);
      line(ctx, [65, y + 20], [135, y + 20]);
    }
    arrow(ctx, 172, 221, 220);
    line(ctx, [239, 108], [350, 108], [414, 172], [414, 334], [239, 334], [239, 108]);
    line(ctx, [350, 108], [350, 172], [414, 172]);
    line(ctx, [265, 150], [321, 150]);
    for (const y of [205, 243, 281]) {
      ring(ctx, 269, y, 4);
      line(ctx, [288, y], [387, y]);
    }
  }),
  codesnap: diagram((ctx) => {
    ctx.beginPath();
    ctx.roundRect(36, 141, 172, 151, 28);
    ctx.roundRect(242, 141, 172, 151, 28);
    ctx.stroke();
    line(ctx, [208, 189], [242, 189]);
    line(ctx, [36, 185], [19, 166], [19, 121]);
    line(ctx, [414, 185], [431, 166], [431, 121]);
    line(ctx, [63, 215], [91, 187]);
    line(ctx, [63, 215], [91, 243]);
    line(ctx, [180, 215], [152, 187]);
    line(ctx, [180, 215], [152, 243]);
    line(ctx, [110, 247], [135, 183]);

    // Perspective repository graph with the root above its linked modules.
    line(ctx, [322, 192], [301, 213]);
    line(ctx, [334, 192], [359, 224]);
    line(ctx, [327, 193], [324, 239]);
    line(ctx, [302, 228], [316, 242]);
    line(ctx, [332, 245], [356, 236]);
    line(ctx, [305, 223], [355, 230]);
    for (const [x, y] of [[328, 183], [295, 221], [323, 249], [365, 232]]) {
      ring(ctx, x, y, 9);
    }
  }),
  projects: diagram((ctx) => {
    // Connect calendar, A.R.I.A. microphone, Foodsafe plate, Shadow Scrim map.
    for (const y of [41, 237]) {
      for (const x of [41, 237]) {
        ctx.beginPath();
        ctx.roundRect(x, y, 172, 172, 16);
        ctx.stroke();
      }
    }

    ctx.strokeRect(76, 87, 102, 88);
    line(ctx, [76, 113], [178, 113]);
    line(ctx, [102, 76], [102, 99]);
    line(ctx, [151, 76], [151, 99]);
    line(ctx, [104, 143], [121, 157], [151, 128]);

    ctx.beginPath();
    ctx.roundRect(290, 74, 30, 69, 15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(305, 127, 35, 0, Math.PI);
    ctx.stroke();
    line(ctx, [305, 162], [305, 180]);
    line(ctx, [286, 180], [324, 180]);
    line(ctx, [357, 102], [366, 123], [374, 110], [385, 132]);

    ring(ctx, 127, 323, 52);
    ring(ctx, 127, 323, 35);
    line(ctx, [110, 323], [122, 336], [145, 308]);

    line(ctx, [270, 272], [330, 272], [330, 300], [377, 300], [377, 373], [310, 373], [310, 351], [270, 351], [270, 272]);
    ring(ctx, 292, 301, 8);
    ring(ctx, 355, 347, 8);
    ctx.setLineDash([7, 8]);
    line(ctx, [302, 303], [354, 316], [355, 337]);
    ctx.setLineDash([]);
  }),
};

import { diagram, line, ring } from './draw';

export const diagrams = {
  'equifax-sre': diagram((ctx) => {
    const columns = [93, 225, 357];
    // Each row is a repository. Circles denote matching versions, while
    // the single diamond shows an illustrative upstream version change.
    // Production cluster, internal registry, and upstream release.
    for (const x of [76, 110]) ctx.strokeRect(x - 12, 50, 24, 23);
    ctx.strokeRect(81, 20, 24, 20);
    for (const y of [24, 43, 62]) ctx.strokeRect(200, y, 50, 11);
    line(ctx, [332, 48], [357, 23], [382, 48], [357, 73], [332, 48]);
    ctx.strokeRect(28, 88, 394, 314);
    for (const x of [159, 291]) line(ctx, [x, 88], [x, 402]);

    for (let row = 0; row < 9; row++) {
      const y = 109 + 34 * row;
      for (const x of columns) {
        if (row === 4 && x === 357) {
          line(ctx, [x, y - 14], [x + 18, y], [x, y + 14], [x - 18, y], [x, y - 14]);
        } else {
          ring(ctx, x, y, 9);
        }
      }
    }
  }),
};

import { along, dot, hash, lerp, poly, rect, roundRect, seg, span, type Prim, type Scene } from './prims';

/**
 * Resume Studio at work: a bullet bank on the left, a resume page on the right and a
 * cursor that drags a bullet from the bank onto the page, then clicks into another line
 * and rewrites it — backspacing and retyping with a blinking caret.
 */
const T = 9.5;
const PAGE = { x: 158, y: 26, w: 222, h: 350 };
const LINE_X = PAGE.x + 30;
const LINE_W = 166;
const LINES = 7;
const LINE_Y = (i: number) => PAGE.y + 118 + i * 30;
const BANK = { x: 14, y: 96, w: 112, h: 26, gap: 42 };
const BANK_N = 4;
const BANK_Y = (k: number) => BANK.y + k * BANK.gap;
const REST: [number, number] = [300, 350];

/** Three lengths each line can take; edits rotate through them. */
const VARIANTS = Array.from({ length: LINES }, (_, i) => [0.55 + hash(i, 1) * 0.4, 0.5 + hash(i, 2) * 0.45, 0.6 + hash(i, 3) * 0.35]);

/** Lines touched in cycle c: a drop slot and a retyped line. */
const dropSlot = (c: number) => (c * 3 + 1) % LINES;
const editLine = (c: number) => (c * 3 + 5) % LINES;

/** Number of edits to line i in cycles [0, c). */
function editsBefore(i: number, c: number): number {
  let n = 0;
  for (let k = Math.max(0, c - 21); k < c; k++) {
    if (dropSlot(k) === i) n++;
    if (editLine(k) === i) n++;
  }
  return n;
}

const lenOf = (i: number, edits: number) => VARIANTS[i][edits % 3] * LINE_W;

/** Mouse pointer arrow, tip at (x, y). */
function arrow(x: number, y: number, s = 1.45): number[] {
  const P = [0, 0, 0, 17, 4.5, 13, 7.5, 19.5, 10, 18.5, 7, 12.5, 12.5, 12.5];
  return P.map((v, i) => (i % 2 ? y + v * s : x + v * s));
}

export const resume: Scene = {
  still: 2.6,
  prims(t) {
    const c = Math.floor(t / T);
    const p = t % T;
    const out: Prim[] = [];
    const k = c % BANK_N;
    const slot = dropSlot(c);
    const edit = editLine(c);

    // Page, name, contact line, section rule.
    out.push(poly(rect(PAGE.x, PAGE.y, PAGE.w, PAGE.h), 'line', true));
    out.push(seg(PAGE.x + 30, PAGE.y + 42, PAGE.x + 132, PAGE.y + 42, 'line'));
    out.push(seg(PAGE.x + 30, PAGE.y + 43.5, PAGE.x + 132, PAGE.y + 43.5, 'line'));
    out.push(seg(PAGE.x + 30, PAGE.y + 64, PAGE.x + 176, PAGE.y + 64, 'faint'));
    out.push(seg(PAGE.x + 22, PAGE.y + 88, PAGE.x + PAGE.w - 22, PAGE.y + 88, 'faint'));

    // Bullet lines.
    let caret: [number, number] | null = null;
    for (let i = 0; i < LINES; i++) {
      const y = LINE_Y(i);
      const before = lenOf(i, editsBefore(i, c));
      let len = before;
      let tone: Prim['tone'] = 'faint';
      if (i === slot) {
        const after = lenOf(i, editsBefore(i, c) + 1);
        const f = span(p, 3.3, 3.9);
        len = lerp(before, after, f);
        if (p > 3.3 && p < 4.6) tone = 'gold';
      }
      if (i === edit) {
        const n0 = editsBefore(i, c) + (slot === i ? 1 : 0);
        const from = lenOf(i, n0);
        const to = lenOf(i, n0 + 1);
        const cut = from * 0.28;
        if (p > 5.5 && p < 6.6) len = lerp(from, cut, span(p, 5.5, 6.6));
        else if (p >= 6.6 && p < 7.9) len = lerp(cut, to, span(p, 6.6, 7.9));
        else if (p >= 7.9) len = to;
        else len = from;
        if (p > 5 && p < 8.4) {
          tone = 'line';
          caret = [LINE_X + len + 3, y];
        }
      }
      out.push(dot(PAGE.x + 20, y, 2, 'line', { n: 4 }));
      out.push(seg(LINE_X, y, LINE_X + len, y, tone, { n: 52 }));
    }
    const blink = caret && Math.floor(t * 3) % 2 === 0 ? 1 : 0;
    const [cx, cy] = caret ?? [0, 0];
    out.push(seg(cx, cy - 8, cx, cy + 8, 'gold', { a: blink, n: 7 }));

    // Cursor path.
    const card: [number, number] = [BANK.x + BANK.w * 0.6, BANK_Y(k) + BANK.h / 2];
    const drop: [number, number] = [LINE_X + 40, LINE_Y(slot)];
    const editAt: [number, number] = [LINE_X + lenOf(edit, editsBefore(edit, c) + (slot === edit ? 1 : 0)) * 0.6, LINE_Y(edit)];
    let pos: [number, number];
    if (p < 1.2) pos = along([REST, card], span(p, 0, 1.2));
    else if (p < 1.5) pos = card;
    else if (p < 3.2) pos = along([card, [lerp(card[0], drop[0], 0.5), Math.min(card[1], drop[1]) - 30], drop], span(p, 1.5, 3.2));
    else if (p < 3.6) pos = drop;
    else if (p < 5) pos = along([drop, editAt], span(p, 3.6, 5));
    else if (p < 8) pos = editAt;
    else pos = along([editAt, REST], span(p, 8, 9.3));

    // Bullet bank: the picked card follows the cursor, shrinks into its line, then refills.
    for (let b = 0; b < BANK_N; b++) {
      let x = BANK.x;
      let y = BANK_Y(b);
      let w = BANK.w;
      let h = BANK.h;
      let a = 1;
      let tone: Prim['tone'] = 'line';
      if (b === k) {
        if (p >= 1.2 && p < 3.3) {
          tone = 'gold';
          if (p >= 1.5) {
            x = pos[0] - BANK.w * 0.6;
            y = pos[1] - BANK.h / 2;
          }
        } else if (p >= 3.3 && p < 3.8) {
          const f = span(p, 3.3, 3.8);
          x = lerp(drop[0] - BANK.w * 0.6, LINE_X, f);
          y = lerp(drop[1] - BANK.h / 2, drop[1], f);
          h = lerp(BANK.h, 1, f);
          w = lerp(BANK.w, 60, f);
          tone = 'gold';
          a = 1 - f;
        } else if (p >= 3.8) {
          a = span(p, 8.2, 9.2);
        }
      }
      out.push(poly(roundRect(x, y, w, h, 5, 2), tone, true, { a, n: 64 }));
      out.push(seg(x + 10, y + h / 2, x + w * 0.62, y + h / 2, tone === 'gold' ? 'line' : 'faint', { a: a * (h > 6 ? 1 : 0), n: 14 }));
    }

    // The cursor itself, slightly pressed while dragging.
    const press = p >= 1.2 && p < 3.3 ? 0.92 : 1;
    out.push(poly(arrow(pos[0], pos[1], 1.45 * press), 'gold', true, { n: 34 }));
    return out;
  },
};

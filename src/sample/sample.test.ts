import { afterEach, describe, expect, it, vi } from 'vitest';
import { allocateTargets, computeGroupWeights, mergeSampleBoxes } from './allocate';
import { drawDebugOverlay, isDebugSampleEnabled } from './debug';
import { createSampler, sampleSection } from './index';
import { drawSectionDom } from './text';
import { createVisibility } from './visibility';

function makeRgbaBuffer(
  w: number,
  h: number,
  rects: Array<{ x: number; y: number; w: number; h: number; group: number; alpha?: number }>,
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (const r of rects) {
    const red = (r.group + 1) * 20;
    const alpha = r.alpha ?? 255;
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const i = (y * w + x) * 4;
        buf[i] = red;
        buf[i + 1] = 0;
        buf[i + 2] = 0;
        buf[i + 3] = alpha;
      }
    }
  }
  return buf;
}

describe('computeGroupWeights', () => {
  it('enforces minimum shares for subtitle (16%), button (12%), and cards (10%) when present', () => {
    const weights = computeGroupWeights({
      3: 5000,
      4: 200,
      5: 100,
      6: 10000,
      7: 150,
    });

    expect(weights[4]).toBeGreaterThanOrEqual(0.16 - 1e-6);
    expect(weights[5]).toBeGreaterThanOrEqual(0.12 - 1e-6);
    expect(weights[7]).toBeGreaterThanOrEqual(0.10 - 1e-6);
    expect(weights[6]).toBeGreaterThan(weights[3]);
    const total = Object.values(weights).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 5);
  });

  it('omits absent groups and stays proportional when all exceed min share', () => {
    const weights = computeGroupWeights({
      3: 500,
      4: 500,
    });

    expect(weights[5]).toBeUndefined();
    expect(weights[6]).toBeUndefined();
    expect(weights[7]).toBeUndefined();
    expect(weights[3]).toBeCloseTo(0.5, 5);
    expect(weights[4]).toBeCloseTo(0.5, 5);
  });
});

describe('allocateTargets', () => {
  it('decodes red-channel groups 3..7, applies min shares, parks leftover spares below the fold, and shuffles', () => {
    const w = 200;
    const h = 150;
    const rgba = makeRgbaBuffer(w, h, [
      { x: 10, y: 10, w: 60, h: 30, group: 3 }, // 1800 px
      { x: 10, y: 50, w: 20, h: 10, group: 4 }, // 200 px (boosted to >=16%)
      { x: 10, y: 70, w: 15, h: 8, group: 5 },  // 120 px (boosted to >=12%)
      { x: 100, y: 20, w: 60, h: 50, group: 6 }, // 3000 px
      { x: 10, y: 90, w: 20, h: 10, group: 7 },  // 200 px (boosted to >=10%)
      { x: 0, y: 0, w: 5, h: 5, group: 0 },      // topbar group 0 -> ignored
      { x: 5, y: 0, w: 10, h: 10, group: 3, alpha: 50 }, // low alpha -> ignored
    ]);

    const n = 10000;
    const targets = allocateTargets(rgba, w, h, n);

    expect(targets.n).toBe(n);
    expect(targets.x.length).toBe(n);
    expect(targets.y.length).toBe(n);
    expect(targets.group.length).toBe(n);

    // Total active pixels = 1800+200+120+3000+200 = 5320; activeN = round(5320 * 0.75) = 3990
    const counts: Record<number, number> = { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 255: 0 };
    let transitions = 0;
    let prev = targets.group[0];

    for (let i = 0; i < n; i++) {
      const g = targets.group[i];
      if (g !== prev) {
        transitions++;
        prev = g;
      }
      expect([3, 4, 5, 6, 7, 255]).toContain(g);
      counts[g] = (counts[g] ?? 0) + 1;

      if (g === 255) {
        expect(targets.y[i]).toBe(h + 40);
        expect(targets.x[i]).toBeGreaterThanOrEqual(0);
        expect(targets.x[i]).toBeLessThan(w);
      } else {
        expect(targets.x[i]).toBeGreaterThanOrEqual(0);
        expect(targets.x[i]).toBeLessThan(w);
        expect(targets.y[i]).toBeGreaterThanOrEqual(0);
        expect(targets.y[i]).toBeLessThan(h);
      }
    }

    const activeTotal = n - counts[255];
    expect(activeTotal).toBe(Math.round(5320 * 0.75));
    expect(counts[4] / activeTotal).toBeGreaterThanOrEqual(0.155);
    expect(counts[5] / activeTotal).toBeGreaterThanOrEqual(0.115);
    expect(counts[7] / activeTotal).toBeGreaterThanOrEqual(0.095);
    // Shuffled assignment should produce many group transitions across the array
    expect(transitions).toBeGreaterThan(1000);
  });

  it('parks all particles as group 255 when no pixels are drawn', () => {
    const w = 800;
    const h = 600;
    const targets = allocateTargets(new Uint8ClampedArray(0), w, h, 500);

    expect(targets.n).toBe(500);
    for (let i = 0; i < 500; i++) {
      expect(targets.group[i]).toBe(255);
      expect(targets.y[i]).toBe(h + 40);
      expect(targets.x[i]).toBeGreaterThanOrEqual(0);
      expect(targets.x[i]).toBeLessThan(w);
    }
  });

  it('allocates 60k particles from a 1440x900 buffer quickly (< 25ms)', () => {
    const w = 1440;
    const h = 900;
    const rgba = makeRgbaBuffer(w, h, [
      { x: 60, y: 180, w: 500, h: 80, group: 3 },
      { x: 60, y: 290, w: 420, h: 40, group: 4 },
      { x: 60, y: 370, w: 180, h: 54, group: 5 },
      { x: 800, y: 200, w: 420, h: 420, group: 6 },
    ]);

    const t0 = performance.now();
    const targets = allocateTargets(rgba, w, h, 60000);
    const dt = performance.now() - t0;

    expect(targets.n).toBe(60000);
    expect(dt).toBeLessThan(25);
  });
});

describe('sampleSection & createSampler', () => {
  it('caches per sectionId + (w, h, n) and invalidates properly', async () => {
    const fakeEl = {
      querySelectorAll: () => [],
      querySelector: () => null,
    } as unknown as HTMLElement;

    const sampler = createSampler();
    const p1 = sampler.get('home', fakeEl, undefined, 100, { w: 800, h: 600 });
    const p2 = sampler.get('home', fakeEl, undefined, 100, { w: 800, h: 600 });
    expect(p1).toBe(p2);

    const t1 = await p1;
    expect(t1.n).toBe(100);
    expect(t1.group.every((g) => g === 255)).toBe(true);

    // Changing viewport size invalidates automatically
    const p3 = sampler.get('home', fakeEl, undefined, 100, { w: 1024, h: 768 });
    expect(p3).not.toBe(p1);

    // Explicit invalidate(sectionId) forces new sample
    sampler.invalidate('home');
    const p4 = sampler.get('home', fakeEl, undefined, 100, { w: 1024, h: 768 });
    expect(p4).not.toBe(p3);

    // Explicit invalidate() clears all entries
    sampler.invalidate();
    const p5 = sampler.get('home', fakeEl, undefined, 100, { w: 1024, h: 768 });
    expect(p5).not.toBe(p4);
  });

  it('sampleSection handles missing document gracefully and parks particles', async () => {
    const fakeEl = {
      querySelectorAll: () => [],
      querySelector: () => null,
    } as unknown as HTMLElement;

    const diagram = vi.fn();
    const targets = await sampleSection(fakeEl, diagram, 250, { w: 1200, h: 800 });
    expect(diagram).not.toHaveBeenCalled();
    expect(targets.n).toBe(250);
    expect(targets.y[0]).toBe(840);
    expect(targets.group[0]).toBe(255);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DOM sampling visibility', () => {
  it('keeps only the first summary of a closed details and clips nested overflow', () => {
    interface MockElement {
      tagName: string;
      style: Partial<CSSStyleDeclaration>;
      open: boolean;
      hidden: boolean;
      parentElement: MockElement | null;
      children: MockElement[];
      clientLeft: number;
      clientTop: number;
      clientWidth: number;
      clientHeight: number;
      getBoundingClientRect(): { left: number; top: number };
    }

    function element(tagName: string, style: MockElement['style'] = {}): MockElement {
      return {
        tagName,
        style,
        open: false,
        hidden: false,
        parentElement: null,
        children: [],
        clientLeft: 2,
        clientTop: 3,
        clientWidth: 40,
        clientHeight: 20,
        getBoundingClientRect: () => ({ left: 10, top: 15 }),
      };
    }

    const root = element('DIV', { overflowY: 'hidden' });
    const details = element('DETAILS');
    const summary = element('SUMMARY');
    const detailText = element('P');
    const laterSummary = element('SUMMARY');
    const hiddenContent = element('DIV', { contentVisibility: 'hidden' });
    const insideHiddenContent = element('SPAN');
    details.parentElement = root;
    details.children = [detailText, summary, laterSummary];
    for (const child of details.children) child.parentElement = details;
    hiddenContent.parentElement = summary;
    insideHiddenContent.parentElement = hiddenContent;
    vi.stubGlobal('getComputedStyle', (el: MockElement) => el.style);

    const measure = createVisibility();
    const read = (el: MockElement) => measure(el as unknown as Element);
    expect(read(detailText).visible).toBe(false);
    expect(read(summary).visible).toBe(true);
    expect(read(laterSummary).visible).toBe(false);
    expect(read(insideHiddenContent).visible).toBe(false);
    expect(read(summary).clip).toEqual({ left: -Infinity, top: 18, right: Infinity, bottom: 38 });

    details.open = true;
    expect(createVisibility()(detailText as unknown as Element).visible).toBe(true);
  });
});

describe('drawSectionDom & drawDebugOverlay (mocked DOM)', () => {
  it('draws words via Range.getClientRects() with computed font, baseline, and pill stroke', () => {
    const fillTextCalls: Array<{ text: string; x: number; y: number; font: string; fillStyle: string }> = [];
    const roundRectCalls: Array<{ x: number; y: number; w: number; h: number; r: number; lw: number; strokeStyle: string }> = [];

    const mockCtx = {
      font: '',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      textAlign: 'left',
      textBaseline: 'alphabetic',
      letterSpacing: '0px',
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
      measureText: () =>
        mockCtx.font.includes('80px')
          ? { fontBoundingBoxAscent: 60, fontBoundingBoxDescent: 20 }
          : { fontBoundingBoxAscent: 15, fontBoundingBoxDescent: 5 },
      fillText: (text: string, x: number, y: number) => {
        fillTextCalls.push({ text, x, y, font: mockCtx.font, fillStyle: String(mockCtx.fillStyle) });
      },
      roundRect: (x: number, y: number, w: number, h: number, r: number) => {
        roundRectCalls.push({
          x,
          y,
          w,
          h,
          r,
          lw: mockCtx.lineWidth,
          strokeStyle: String(mockCtx.strokeStyle),
        });
      },
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D;

    const makeElement = (opts: {
      group?: string;
      tagName?: string;
      classes?: string[];
      style?: Partial<CSSStyleDeclaration>;
      rect?: { left: number; top: number; right: number; bottom: number; width: number; height: number };
      textNodes?: Array<{ text: string; rects: Array<{ left: number; top: number; right: number; bottom: number; width: number; height: number }> }>;
    }) => {
      const el: Record<string, unknown> = {
        dataset: opts.group ? { group: opts.group } : {},
        tagName: opts.tagName ?? 'DIV',
        hidden: false,
        parentElement: null,
        classList: { contains: (c: string) => (opts.classes ?? []).includes(c), length: (opts.classes ?? []).length },
        getBoundingClientRect: () =>
          opts.rect ?? { left: 40, top: 380, right: 200, bottom: 434, width: 160, height: 54 },
        closest: (sel: string) => {
          if (sel === 'svg') return null;
          if (sel === '[data-group]') return el;
          return null;
        },
        _style: {
          display: 'block',
          visibility: 'visible',
          position: 'static',
          overflow: 'visible',
          overflowX: 'visible',
          overflowY: 'visible',
          fontStyle: 'italic',
          fontWeight: '400',
          fontSize: '80px',
          fontFamily: '"Instrument Serif", serif',
          letterSpacing: '-1px',
          textTransform: 'none',
          borderTopWidth: '2.5px',
          borderTopLeftRadius: '27px',
          ...opts.style,
        },
        _nodes: [] as unknown[],
      };
      el._nodes = (opts.textNodes ?? []).map((tn) => ({
        nodeValue: tn.text,
        parentElement: el,
        _rects: tn.rects,
      }));
      return el;
    };

    const h1 = makeElement({
      group: '3',
      tagName: 'H1',
      textNodes: [
        {
          text: 'Keep up.',
          rects: [
            { left: 40, top: 100, right: 160, bottom: 180, width: 120, height: 80 },
            { left: 170, top: 100, right: 250, bottom: 180, width: 80, height: 80 },
          ],
        },
      ],
    });
    const pill = makeElement({
      group: '5',
      tagName: 'A',
      classes: ['pill'],
      style: { fontStyle: 'normal', fontWeight: '500', fontSize: '19px', fontFamily: 'Geist, sans-serif' },
      rect: { left: 40, top: 380, right: 200, bottom: 434, width: 160, height: 54 },
      textNodes: [
        {
          text: 'Work',
          rects: [{ left: 66, top: 396, right: 120, bottom: 418, width: 54, height: 22 }],
        },
      ],
    });

    let activeNode: { _rects: Array<Record<string, number>> } | null = null;
    let activeStart = 0;

    vi.stubGlobal('NodeFilter', { SHOW_TEXT: 4 });
    vi.stubGlobal('getComputedStyle', (el: { _style: CSSStyleDeclaration }) => el._style);
    vi.stubGlobal('document', {
      createRange: () => ({
        setStart: (n: { _rects: Array<Record<string, number>> }, s: number) => {
          activeNode = n;
          activeStart = s;
        },
        setEnd: vi.fn(),
        getClientRects: () => {
          if (!activeNode) return [];
          return [activeStart === 0 ? activeNode._rects[0] : activeNode._rects[1] ?? activeNode._rects[0]];
        },
      }),
      createTreeWalker: (el: { _nodes: unknown[] }) => {
        let idx = 0;
        return {
          nextNode: () => (idx < el._nodes.length ? el._nodes[idx++] : null),
        };
      },
    });

    const sectionEl = {
      querySelectorAll: () => [h1, pill],
    } as unknown as HTMLElement;

    const bounds = { minX: 1440, minY: 900, maxX: 0, maxY: 0 };
    drawSectionDom(mockCtx, sectionEl, [], bounds);

    expect(fillTextCalls).toEqual([
      {
        text: 'Keep',
        x: 40,
        y: 160, // rect.top 100 + (80 - 80)*0.5 + ascent 60
        font: 'italic 400 80px "Instrument Serif", serif',
        fillStyle: 'rgb(80,0,0)',
      },
      {
        text: 'up.',
        x: 170,
        y: 160,
        font: 'italic 400 80px "Instrument Serif", serif',
        fillStyle: 'rgb(80,0,0)',
      },
      {
        text: 'Work',
        x: 66,
        y: 412, // rect.top 396 + (22 - 20)*0.5 + 15 = 412
        font: 'normal 500 19px Geist, sans-serif',
        fillStyle: 'rgb(120,0,0)',
      },
    ]);

    expect(roundRectCalls).toEqual([
      {
        x: 41.25,
        y: 381.25,
        w: 157.5,
        h: 51.5,
        r: 25.75,
        lw: 2.5,
        strokeStyle: 'rgb(120,0,0)',
      },
    ]);
  });

  it('draws debug overlay at 50% opacity only when ?debug=sample is set', () => {
    const fillRect = vi.fn();
    const clearRect = vi.fn();
    const setTransform = vi.fn();
    const appended: unknown[] = [];
    const createdCanvas = {
      id: '',
      width: 0,
      height: 0,
      style: {} as Record<string, string>,
      setAttribute: vi.fn(),
      getContext: () => ({ fillStyle: '', fillRect, clearRect, setTransform }),
      remove: vi.fn(),
    };

    vi.stubGlobal('window', {
      location: { search: '?debug=sample' },
      innerWidth: 800,
      innerHeight: 600,
      devicePixelRatio: 1,
    });
    vi.stubGlobal('document', {
      getElementById: () => null,
      createElement: () => createdCanvas,
      body: { appendChild: (el: unknown) => appended.push(el) },
    });

    expect(isDebugSampleEnabled()).toBe(true);
    drawDebugOverlay({
      n: 3,
      x: new Float32Array([10, 20, 30]),
      y: new Float32Array([40, 50, 640]),
      group: new Uint8Array([3, 6, 255]),
    });

    expect(appended.length).toBe(1);
    expect(createdCanvas.style.opacity).toBe('0.5');
    // Only groups 3 and 6 drawn; group 255 skipped
    expect(fillRect).toHaveBeenCalledTimes(2);
  });

  it('mergeSampleBoxes clamps to viewport and merges overlapping regions', () => {
    const merged = mergeSampleBoxes(
      [
        { minX: -10, minY: 10, maxX: 100, maxY: 60 },
        { minX: 90, minY: 50, maxX: 200, maxY: 120 },
        { minX: 800, minY: 100, maxX: 1200, maxY: 500 },
        { minX: 1500, minY: 100, maxX: 1600, maxY: 200 }, // outside w=1440
      ],
      1440,
      900,
    );
    expect(merged).toEqual([
      { minX: 0, minY: 10, maxX: 200, maxY: 120 },
      { minX: 800, minY: 100, maxX: 1200, maxY: 500 },
    ]);
  });

  it('cold sampleSection reads only group bounding boxes (< 25ms at 1440x900) and supports scrollContainer', async () => {
    const W = 1440;
    const H = 900;
    const backing = new Uint8ClampedArray(W * H * 4);
    const getImageDataCalls: Array<{ x: number; y: number; w: number; h: number }> = [];

    const fillRectIntoBacking = (x: number, y: number, w: number, h: number, fillStyle: string) => {
      const m = /rgb\((\d+),/.exec(fillStyle);
      const r = m ? Number(m[1]) : 0;
      const sx = Math.max(0, Math.floor(x));
      const sy = Math.max(0, Math.floor(y));
      const ex = Math.min(W, Math.ceil(x + w));
      const ey = Math.min(H, Math.ceil(y + h));
      for (let py = sy; py < ey; py++) {
        for (let px = sx; px < ex; px++) {
          const i = (py * W + px) * 4;
          backing[i] = r;
          backing[i + 3] = 255;
        }
      }
    };

    const offCtx = {
      canvas: { width: W, height: H },
      getTransform: () => ({ e: 0, f: 0 }),
      font: '',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      letterSpacing: '0px',
      setTransform: vi.fn(),
      clearRect: () => backing.fill(0),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
      measureText: () => ({ fontBoundingBoxAscent: 40, fontBoundingBoxDescent: 10 }),
      fillText: (_text: string, x: number, y: number) => {
        fillRectIntoBacking(x, y - 30, 120, 40, String(offCtx.fillStyle));
      },
      fillRect: (x: number, y: number, w: number, h: number) => {
        fillRectIntoBacking(x, y, w, h, String(offCtx.fillStyle));
      },
      getImageData: (x: number, y: number, w: number, h: number) => {
        getImageDataCalls.push({ x, y, w, h });
        const data = new Uint8ClampedArray(w * h * 4);
        for (let row = 0; row < h; row++) {
          const srcStart = ((y + row) * W + x) * 4;
          data.set(backing.subarray(srcStart, srcStart + w * 4), row * w * 4);
        }
        return { data, width: w, height: h };
      },
    } as unknown as CanvasRenderingContext2D;

    const scrollContainer = {
      scrollTop: 0,
      scrollLeft: 0,
      clientLeft: 0,
      clientTop: 0,
      clientWidth: 520,
      clientHeight: 300,
      parentElement: null as HTMLElement | null,
      getBoundingClientRect: () => ({ left: 40, top: 100, right: 560, bottom: 400, width: 520, height: 300 }),
      contains: (node: unknown) => node === visibleEl || node === scrolledOutEl,
    } as unknown as HTMLElement;

    const makeTextGroupEl = (group: string, top: number) => {
      const el: Record<string, unknown> = {
        dataset: { group },
        tagName: 'DIV',
        hidden: false,
        parentElement: scrollContainer,
        classList: { contains: () => false, length: 0 },
        getBoundingClientRect: () => ({ left: 60, top, right: 260, bottom: top + 50, width: 200, height: 50 }),
        closest: (sel: string) => (sel === '[data-group]' ? el : null),
        querySelectorAll: () => [],
        _style: {
          display: 'block',
          visibility: 'visible',
          position: 'static',
          overflow: 'visible',
          overflowX: 'visible',
          overflowY: 'visible',
          fontStyle: 'normal',
          fontWeight: '400',
          fontSize: '40px',
          fontFamily: 'Geist, sans-serif',
          letterSpacing: '0px',
          textTransform: 'none',
        },
        _nodes: [] as unknown[],
      };
      el._nodes = [
        {
          nodeValue: 'Hello',
          parentElement: el,
          _rect: { left: 60, top, right: 200, bottom: top + 50, width: 140, height: 50 },
        },
      ];
      return el;
    };

    const visibleEl = makeTextGroupEl('3', 140);
    // Scrolled above scrollContainer top (100): bottom=20 < 100, should be clipped/skipped
    const scrolledOutEl = makeTextGroupEl('7', -30);

    const diagramSlot = {
      getBoundingClientRect: () => ({ left: 820, top: 200, right: 1220, bottom: 600, width: 400, height: 400 }),
    };

    let activeRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    vi.stubGlobal('NodeFilter', { SHOW_TEXT: 4 });
    vi.stubGlobal('getComputedStyle', (el: { _style?: CSSStyleDeclaration }) =>
      el._style ?? { overflowX: 'auto', overflowY: 'auto' },
    );
    vi.stubGlobal('document', {
      createElement: () => ({ width: 0, height: 0, getContext: () => offCtx }),
      createRange: () => ({
        setStart: (n: { _rect: typeof activeRect }) => {
          activeRect = n._rect;
        },
        setEnd: vi.fn(),
        getClientRects: () => [activeRect],
      }),
      createTreeWalker: (el: { _nodes: unknown[] }) => {
        let idx = 0;
        return { nextNode: () => (idx < el._nodes.length ? el._nodes[idx++] : null) };
      },
    });

    vi.stubGlobal('window', { scrollY: 0 });
    const sectionEl = {
      id: 'offscreen-sample',
      getBoundingClientRect: () => ({ top: 0, bottom: H }),
      parentElement: null,
      querySelectorAll: () => [visibleEl, scrolledOutEl],
      querySelector: (sel: string) => (sel === '.diagram-slot' ? diagramSlot : null),
    } as unknown as HTMLElement;

    const drawDiagram = (ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }) => {
      ctx.fillRect(box.x + 20, box.y + 20, box.w - 40, box.h - 40);
    };

    const t0 = performance.now();
    const targets = await sampleSection(sectionEl, drawDiagram, 60_000, { w: W, h: H }, { scrollContainer });
    const elapsedMs = performance.now() - t0;

    expect(targets.n).toBe(60_000);
    expect(elapsedMs).toBeLessThan(25);
    // Should NOT issue a full 1440x900 getImageData readback
    expect(getImageDataCalls.length).toBe(2);
    for (const call of getImageDataCalls) {
      expect(call.w * call.h).toBeLessThan(W * H * 0.25);
    }
    // Scrolled-out group 7 must not receive any particles
    expect(Array.from(targets.group).includes(7)).toBe(false);
    expect(Array.from(targets.group).includes(3)).toBe(true);
    expect(Array.from(targets.group).includes(6)).toBe(true);

    // Sampler cache respects scrollContainer.scrollTop changes
    const sampler = createSampler();
    const pA = sampler.get('sre', sectionEl, drawDiagram, 1000, { w: W, h: H }, { scrollContainer });
    const pSame = sampler.get('sre', sectionEl, drawDiagram, 1000, { w: W, h: H }, { scrollContainer });
    expect(pSame).toBe(pA);

    (scrollContainer as unknown as { scrollTop: number }).scrollTop = 120;
    const pScrolled = sampler.get('sre', sectionEl, drawDiagram, 1000, { w: W, h: H }, { scrollContainer });
    expect(pScrolled).not.toBe(pA);
    await pScrolled;
  });
});

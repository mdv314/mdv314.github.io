import type { PixelBounds } from './allocate';

const TEXT_GROUPS = new Set([3, 4, 5, 7]);
const MAX_SVG_CACHE = 64;

interface FontMetrics {
  ascent: number;
  descent: number;
  fontH: number;
}

interface ClipBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PendingSvgDraw {
  group: number;
  rect: DOMRect;
  clip: ClipBox | null;
  image: HTMLImageElement;
}

export interface DrawDomOptions {
  scrollContainer?: HTMLElement;
  boxes?: PixelBounds[];
}

const svgImageCache = new Map<string, HTMLImageElement>();

function groupColor(g: number): string {
  return `rgb(${(g + 1) * 20},0,0)`;
}

function isElementHidden(cs: CSSStyleDeclaration): boolean {
  if (cs.display === 'none' || cs.visibility === 'hidden') return true;
  // Ignore visually-hidden (.sr-only) elements such as diagramAlt
  if (
    cs.position === 'absolute' &&
    cs.overflow === 'hidden' &&
    (cs.width === '1px' || cs.height === '1px')
  ) {
    return true;
  }
  return false;
}

function intersectClipBox(a: ClipBox | null, b: ClipBox): ClipBox {
  if (!a) return b;
  const l = Math.max(a.left, b.left);
  const t = Math.max(a.top, b.top);
  const r = Math.min(a.left + a.width, b.left + b.width);
  const bt = Math.min(a.top + a.height, b.top + b.height);
  return { left: l, top: t, width: Math.max(0, r - l), height: Math.max(0, bt - t) };
}

function getContainerInnerBox(el: HTMLElement): ClipBox {
  const r = el.getBoundingClientRect();
  const left = r.left + (el.clientLeft || 0);
  const top = r.top + (el.clientTop || 0);
  const width = el.clientWidth > 0 ? el.clientWidth : r.width;
  const height = el.clientHeight > 0 ? el.clientHeight : r.height;
  return { left, top, width, height };
}

function rectIntersectsClip(
  left: number,
  top: number,
  right: number,
  bottom: number,
  clip: ClipBox | null,
): boolean {
  if (!clip) return true;
  if (clip.width <= 0 || clip.height <= 0) return false;
  return (
    right > clip.left &&
    left < clip.left + clip.width &&
    bottom > clip.top &&
    top < clip.top + clip.height
  );
}

function getScrollClip(
  el: HTMLElement,
  stopAt: HTMLElement,
  scrollContainer?: HTMLElement,
): ClipBox | null {
  let clip: ClipBox | null = null;
  let sawScrollContainer = false;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== stopAt.parentElement) {
    if (cur === scrollContainer) {
      sawScrollContainer = true;
      clip = intersectClipBox(clip, getContainerInnerBox(cur));
    } else {
      const cs = getComputedStyle(cur);
      const ox = cs.overflowX;
      const oy = cs.overflowY;
      if (ox === 'auto' || ox === 'scroll' || oy === 'auto' || oy === 'scroll') {
        clip = intersectClipBox(clip, getContainerInnerBox(cur));
      }
    }
    if (cur === stopAt && (!scrollContainer || sawScrollContainer)) break;
    cur = cur.parentElement;
  }

  if (
    scrollContainer &&
    !sawScrollContainer &&
    (scrollContainer === el ||
      (typeof scrollContainer.contains === 'function' && scrollContainer.contains(el)))
  ) {
    clip = intersectClipBox(clip, getContainerInnerBox(scrollContainer));
  }

  return clip;
}

function applyTextTransform(word: string, transform: string): string {
  if (transform === 'uppercase') return word.toUpperCase();
  if (transform === 'lowercase') return word.toLowerCase();
  if (transform === 'capitalize') {
    return word.replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());
  }
  return word;
}

function drawRoundedRectStroke(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
  ctx.stroke();
}

function serializeSvgForRaster(svgEl: SVGSVGElement, w: number, h: number): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  clone.style.color = '#000';

  // Preserve CSS-driven stroke/fill (e.g. .flare accent elements) when serialized standalone.
  const srcEls = svgEl.querySelectorAll('*');
  const dstEls = clone.querySelectorAll('*');
  for (let i = 0; i < srcEls.length && i < dstEls.length; i++) {
    const src = srcEls[i];
    if (src.classList.length === 0) continue;
    const dst = dstEls[i];
    const ecs = getComputedStyle(src);
    if (ecs.stroke && ecs.stroke !== 'none' && !dst.hasAttribute('stroke')) {
      dst.setAttribute('stroke', '#000');
    }
    if (ecs.fill && ecs.fill !== 'none' && !dst.hasAttribute('fill')) {
      dst.setAttribute('fill', '#000');
    }
    if (ecs.strokeWidth && !dst.hasAttribute('stroke-width')) {
      dst.setAttribute('stroke-width', ecs.strokeWidth);
    }
  }

  return new XMLSerializer().serializeToString(clone);
}

async function decodeSvgImage(markup: string, w: number, h: number): Promise<HTMLImageElement | null> {
  const key = `${Math.round(w)}x${Math.round(h)}:${markup}`;
  const cached = svgImageCache.get(key);
  if (cached) return cached;

  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  try {
    if (typeof img.decode === 'function') {
      await img.decode();
    } else {
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('SVG image load failed'));
      });
    }
  } catch {
    return null;
  }

  if (svgImageCache.size >= MAX_SVG_CACHE) {
    const oldestKey = svgImageCache.keys().next().value;
    if (oldestKey !== undefined) svgImageCache.delete(oldestKey);
  }
  svgImageCache.set(key, img);
  return img;
}

/**
 * Rasterize all visible inline `<svg>` illustrations inside `[data-group]`
 * elements ahead of the synchronous canvas drawing pass.
 */
export async function prepareSvgDraws(
  sectionEl: HTMLElement,
  options?: { scrollContainer?: HTMLElement },
): Promise<PendingSvgDraw[]> {
  const groupEls = sectionEl.querySelectorAll<HTMLElement>('[data-group]');
  const jobs: Array<{
    group: number;
    rect: DOMRect;
    clip: ClipBox | null;
    markup: string;
  }> = [];

  for (const el of groupEls) {
    const g = Number(el.dataset.group);
    if (!TEXT_GROUPS.has(g)) continue;
    const elCs = getComputedStyle(el);
    if (el.hidden || isElementHidden(elCs)) continue;

    const svgs = el.querySelectorAll('svg');
    if (svgs.length === 0) continue;

    const clip = getScrollClip(el, sectionEl, options?.scrollContainer);
    for (const svgEl of svgs) {
      if (svgEl.closest('[data-group]') !== el) continue;
      const svgCs = getComputedStyle(svgEl);
      if (isElementHidden(svgCs)) continue;
      const rect = svgEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (!rectIntersectsClip(rect.left, rect.top, rect.right, rect.bottom, clip)) continue;
      const markup = serializeSvgForRaster(svgEl, rect.width, rect.height);
      jobs.push({ group: g, rect, clip, markup });
    }
  }

  if (jobs.length === 0) return [];

  const images = await Promise.all(
    jobs.map((job) => decodeSvgImage(job.markup, job.rect.width, job.rect.height)),
  );

  const ready: PendingSvgDraw[] = [];
  for (let i = 0; i < jobs.length; i++) {
    const img = images[i];
    if (img) {
      ready.push({
        group: jobs[i].group,
        rect: jobs[i].rect,
        clip: jobs[i].clip,
        image: img,
      });
    }
  }
  return ready;
}

let svgScratchCanvas: HTMLCanvasElement | null = null;
let svgScratchCtx: CanvasRenderingContext2D | null = null;

function drawTintedSvg(
  ctx: CanvasRenderingContext2D,
  item: PendingSvgDraw,
  bounds: PixelBounds,
  boxes?: PixelBounds[],
): void {
  if (!rectIntersectsClip(item.rect.left, item.rect.top, item.rect.right, item.rect.bottom, item.clip)) {
    return;
  }
  const w = Math.ceil(item.rect.width);
  const h = Math.ceil(item.rect.height);
  if (w <= 0 || h <= 0) return;

  if (!svgScratchCanvas) {
    svgScratchCanvas = document.createElement('canvas');
    svgScratchCtx = svgScratchCanvas.getContext('2d');
  }
  if (!svgScratchCanvas || !svgScratchCtx) return;

  if (svgScratchCanvas.width < w) svgScratchCanvas.width = w;
  if (svgScratchCanvas.height < h) svgScratchCanvas.height = h;

  const sctx = svgScratchCtx;
  sctx.save();
  sctx.globalCompositeOperation = 'source-over';
  sctx.clearRect(0, 0, w, h);
  sctx.drawImage(item.image, 0, 0, item.rect.width, item.rect.height);
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = groupColor(item.group);
  sctx.fillRect(0, 0, w, h);
  sctx.restore();

  ctx.save();
  if (item.clip) {
    ctx.beginPath();
    ctx.rect(item.clip.left, item.clip.top, item.clip.width, item.clip.height);
    ctx.clip();
  }
  ctx.drawImage(
    svgScratchCanvas,
    0,
    0,
    w,
    h,
    item.rect.left,
    item.rect.top,
    w,
    h,
  );
  ctx.restore();

  expandClippedBounds(
    bounds,
    item.rect.left,
    item.rect.top,
    item.rect.right,
    item.rect.bottom,
    2,
    2,
    item.clip,
  );
  if (boxes) {
    const svgBox: PixelBounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    expandClippedBounds(
      svgBox,
      item.rect.left,
      item.rect.top,
      item.rect.right,
      item.rect.bottom,
      2,
      2,
      item.clip,
    );
    if (svgBox.maxX > svgBox.minX && svgBox.maxY > svgBox.minY) {
      boxes.push(svgBox);
    }
  }
}

function expandClippedBounds(
  bounds: PixelBounds,
  left: number,
  top: number,
  right: number,
  bottom: number,
  padX: number,
  padY: number,
  clip: ClipBox | null,
): void {
  let l = left - padX;
  let t = top - padY;
  let r = right + padX;
  let b = bottom + padY;
  if (clip) {
    l = Math.max(l, clip.left);
    t = Math.max(t, clip.top);
    r = Math.min(r, clip.left + clip.width);
    b = Math.min(b, clip.top + clip.height);
    if (r <= l || b <= t) return;
  }
  if (l < bounds.minX) bounds.minX = l;
  if (t < bounds.minY) bounds.minY = t;
  if (r > bounds.maxX) bounds.maxX = r;
  if (b > bounds.maxY) bounds.maxY = b;
}

/**
 * Draw all `[data-group]` (3, 4, 5, 7) DOM text, button pill outlines,
 * and pre-decoded SVG illustrations onto `ctx` using group red-channel encoding.
 */
export function drawSectionDom(
  ctx: CanvasRenderingContext2D,
  sectionEl: HTMLElement,
  svgDraws: PendingSvgDraw[],
  bounds: PixelBounds,
  options?: DrawDomOptions,
): void {
  const groupEls = sectionEl.querySelectorAll<HTMLElement>('[data-group]');
  const metricsCache = new Map<string, FontMetrics>();
  const styleCache = new Map<Element, CSSStyleDeclaration>();
  const range = document.createRange();
  const supportsLetterSpacing = 'letterSpacing' in (ctx as unknown as Record<string, unknown>);
  const boxes = options?.boxes;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const getStyle = (el: Element): CSSStyleDeclaration => {
    let cs = styleCache.get(el);
    if (!cs) {
      cs = getComputedStyle(el);
      styleCache.set(el, cs);
    }
    return cs;
  };

  const getMetrics = (font: string, fontSizePx: number): FontMetrics => {
    let m = metricsCache.get(font);
    if (!m) {
      const tm = ctx.measureText('Hg');
      const ascent = tm.fontBoundingBoxAscent ?? tm.actualBoundingBoxAscent ?? fontSizePx * 0.8;
      const descent = tm.fontBoundingBoxDescent ?? tm.actualBoundingBoxDescent ?? fontSizePx * 0.2;
      m = { ascent, descent, fontH: ascent + descent };
      metricsCache.set(font, m);
    }
    return m;
  };

  for (const el of groupEls) {
    const g = Number(el.dataset.group);
    if (!TEXT_GROUPS.has(g)) continue;

    const elCs = getStyle(el);
    if (el.hidden || isElementHidden(elCs)) continue;

    const clip = getScrollClip(el, sectionEl, options?.scrollContainer);
    if (clip && (clip.width <= 0 || clip.height <= 0)) continue;

    const elBox: PixelBounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

    const drawRunAtRect = (
      text: string,
      rect: DOMRect,
      cs: CSSStyleDeclaration,
      metrics: FontMetrics,
    ): void => {
      if (rect.width <= 0 || rect.height <= 0) return;
      if (!rectIntersectsClip(rect.left - 16, rect.top - 8, rect.right + 16, rect.bottom + 8, clip)) {
        return;
      }
      const baselineY = rect.top + (rect.height - metrics.fontH) * 0.5 + metrics.ascent;
      const ls = cs.letterSpacing;
      if (supportsLetterSpacing) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
          ls && ls !== 'normal' ? ls : '0px';
        ctx.fillText(text, rect.left, baselineY);
      } else if (ls && ls !== 'normal' && ls !== '0px') {
        const lsPx = parseFloat(ls) || 0;
        let cx = rect.left;
        for (const ch of text) {
          ctx.fillText(ch, cx, baselineY);
          cx += ctx.measureText(ch).width + lsPx;
        }
      } else {
        ctx.fillText(text, rect.left, baselineY);
      }
      expandClippedBounds(bounds, rect.left, rect.top, rect.right, rect.bottom, 16, 8, clip);
      if (boxes) {
        expandClippedBounds(elBox, rect.left, rect.top, rect.right, rect.bottom, 16, 8, clip);
      }
    };

    ctx.save();
    if (clip) {
      ctx.beginPath();
      ctx.rect(clip.left, clip.top, clip.width, clip.height);
      ctx.clip();
    }

    const color = groupColor(g);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    let activeFont = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const val = node.nodeValue;
      if (!val || !/\S/.test(val)) continue;

      const parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest('svg')) continue;
      if (parent.closest('[data-group]') !== el) continue;

      const cs = getStyle(parent);
      if (isElementHidden(cs)) continue;

      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if (font !== activeFont) {
        ctx.font = font;
        activeFont = font;
      }
      const metrics = getMetrics(font, parseFloat(cs.fontSize) || 16);

      const wordRe = /\S+/g;
      let match: RegExpExecArray | null;
      while ((match = wordRe.exec(val)) !== null) {
        const start = match.index;
        const end = start + match[0].length;
        range.setStart(node, start);
        range.setEnd(node, end);
        const rects = range.getClientRects();
        if (rects.length === 0) continue;

        if (rects.length === 1) {
          const word = applyTextTransform(match[0], cs.textTransform);
          drawRunAtRect(word, rects[0], cs, metrics);
        } else {
          // Word wrapped or split across inline fragments: draw per code point.
          let rawIdx = start;
          for (const rawChar of match[0]) {
            const step = rawChar.length;
            range.setStart(node, rawIdx);
            range.setEnd(node, rawIdx + step);
            const chRects = range.getClientRects();
            if (chRects.length > 0) {
              const charText =
                cs.textTransform === 'uppercase'
                  ? rawChar.toUpperCase()
                  : cs.textTransform === 'lowercase'
                    ? rawChar.toLowerCase()
                    : cs.textTransform === 'capitalize' && rawIdx === start
                      ? rawChar.toUpperCase()
                      : rawChar;
              drawRunAtRect(charText, chRects[0], cs, metrics);
            }
            rawIdx += step;
          }
        }
      }
    }

    // Buttons (a.pill): also stroke the rounded outline (2.5px).
    if (g === 5 && (el.classList.contains('pill') || el.tagName === 'A' || el.tagName === 'BUTTON')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && rectIntersectsClip(r.left, r.top, r.right, r.bottom, clip)) {
        const lw = parseFloat(elCs.borderTopWidth) || 2.5;
        const br = parseFloat(elCs.borderTopLeftRadius) || Math.min(r.width, r.height) * 0.5;
        const inset = lw * 0.5;
        const rx = Math.max(0, br - inset);
        ctx.lineWidth = lw;
        drawRoundedRectStroke(
          ctx,
          r.left + inset,
          r.top + inset,
          Math.max(0, r.width - lw),
          Math.max(0, r.height - lw),
          rx,
        );
        expandClippedBounds(bounds, r.left, r.top, r.right, r.bottom, 4, 4, clip);
        if (boxes) {
          expandClippedBounds(elBox, r.left, r.top, r.right, r.bottom, 4, 4, clip);
        }
      }
    }

    ctx.restore();

    if (boxes && elBox.maxX > elBox.minX && elBox.maxY > elBox.minY) {
      boxes.push(elBox);
    }
  }

  for (const svgItem of svgDraws) {
    drawTintedSvg(ctx, svgItem, bounds, boxes);
  }
}

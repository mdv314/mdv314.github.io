import type { PixelBounds } from './allocate';
import { applyClip, createVisibility, rectIntersectsClip, type ClipBox } from './visibility';

const TEXT_GROUPS = new Set([3, 4, 5, 7]);
const MAX_SVG_CACHE = 64;

interface FontMetrics {
  ascent: number;
  descent: number;
  fontH: number;
}

export interface PendingSvgDraw {
  group: number;
  element: SVGSVGElement;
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
    const dst = dstEls[i];
    if (!(dst instanceof SVGElement)) continue;
    const ecs = getComputedStyle(src);
    if (ecs.display === 'none' || ecs.contentVisibility === 'hidden') dst.style.display = 'none';
    dst.style.visibility = ecs.visibility;
    if (src.classList.length === 0) continue;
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
  const visibility = createVisibility(options?.scrollContainer);
  const jobs: Array<{
    group: number;
    element: SVGSVGElement;
    rect: DOMRect;
    markup: string;
  }> = [];

  for (const el of groupEls) {
    const g = Number(el.dataset.group);
    if (!TEXT_GROUPS.has(g)) continue;

    const svgs = el.querySelectorAll('svg');
    if (svgs.length === 0) continue;

    for (const svgEl of svgs) {
      if (svgEl.closest('[data-group]') !== el) continue;
      const { visible, childrenSuppressed, clip } = visibility(svgEl);
      if (!visible || childrenSuppressed) continue;
      const rect = svgEl.getBoundingClientRect();
      if (!rectIntersectsClip(rect, clip)) continue;
      const markup = serializeSvgForRaster(svgEl, rect.width, rect.height);
      jobs.push({ group: g, element: svgEl, rect, markup });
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
        element: jobs[i].element,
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
  rect: DOMRect,
  clip: ClipBox | null,
  bounds: PixelBounds,
  boxes?: PixelBounds[],
): void {
  const w = Math.ceil(rect.width);
  const h = Math.ceil(rect.height);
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
  sctx.drawImage(item.image, 0, 0, rect.width, rect.height);
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = groupColor(item.group);
  sctx.fillRect(0, 0, w, h);
  sctx.restore();

  ctx.save();
  applyClip(ctx, clip);
  ctx.drawImage(
    svgScratchCanvas,
    0,
    0,
    w,
    h,
    rect.left,
    rect.top,
    w,
    h,
  );
  ctx.restore();

  expandClippedBounds(
    bounds,
    rect.left,
    rect.top,
    rect.right,
    rect.bottom,
    2,
    2,
    clip,
  );
  if (boxes) {
    const svgBox: PixelBounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    expandClippedBounds(
      svgBox,
      rect.left,
      rect.top,
      rect.right,
      rect.bottom,
      2,
      2,
      clip,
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
    r = Math.min(r, clip.right);
    b = Math.min(b, clip.bottom);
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
  const visibility = createVisibility(options?.scrollContainer);
  const range = document.createRange();
  const supportsLetterSpacing = 'letterSpacing' in (ctx as unknown as Record<string, unknown>);
  const boxes = options?.boxes;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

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

    const { style: elCs, visible, childrenSuppressed, clip } = visibility(el);

    const elBox: PixelBounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

    const drawRunAtRect = (
      text: string,
      rect: DOMRect,
      cs: CSSStyleDeclaration,
      metrics: FontMetrics,
      textClip: ClipBox | null,
    ): void => {
      if (!rectIntersectsClip(rect, textClip)) return;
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
      expandClippedBounds(bounds, rect.left, rect.top, rect.right, rect.bottom, 16, 8, textClip);
      if (boxes) {
        expandClippedBounds(elBox, rect.left, rect.top, rect.right, rect.bottom, 16, 8, textClip);
      }
    };

    ctx.save();

    const color = groupColor(g);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while (!childrenSuppressed && (node = walker.nextNode())) {
      const val = node.nodeValue;
      if (!val || !/\S/.test(val)) continue;

      const parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest('svg')) continue;
      if (parent.closest('[data-group]') !== el) continue;

      const { style: cs, visible: textVisible, childrenSuppressed: textSuppressed, closedDetails, childClip } = visibility(parent);
      if (!textVisible || textSuppressed || closedDetails) continue;

      ctx.save();
      applyClip(ctx, childClip);

      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      ctx.font = font;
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
          drawRunAtRect(word, rects[0], cs, metrics, childClip);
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
              drawRunAtRect(charText, chRects[0], cs, metrics, childClip);
            }
            rawIdx += step;
          }
        }
      }
      ctx.restore();
    }

    // Sample the outline only when the DOM button actually paints a border.
    if (visible && g === 5 && (el.classList.contains('pill') || el.tagName === 'A' || el.tagName === 'BUTTON')) {
      const r = el.getBoundingClientRect();
      const lw = parseFloat(elCs.borderTopWidth) || 0;
      if (lw > 0 && elCs.borderTopStyle !== 'none' && elCs.borderTopStyle !== 'hidden' && rectIntersectsClip(r, clip)) {
        applyClip(ctx, clip);
        const br = parseFloat(elCs.borderTopLeftRadius) || 0;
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
    if (!sectionEl.contains(svgItem.element)) continue;
    const { visible, childrenSuppressed, clip } = visibility(svgItem.element);
    if (!visible || childrenSuppressed) continue;
    const rect = svgItem.element.getBoundingClientRect();
    if (rectIntersectsClip(rect, clip)) drawTintedSvg(ctx, svgItem, rect, clip, bounds, boxes);
  }
}

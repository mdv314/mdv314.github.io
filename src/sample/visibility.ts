export interface ClipBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface VisibilityState {
  style: CSSStyleDeclaration;
  visible: boolean;
  childrenSuppressed: boolean;
  closedDetails: boolean;
  summary?: Element;
  clip: ClipBox | null;
  childClip: ClipBox | null;
}

const CLIPPING_OVERFLOW = new Set(['auto', 'scroll', 'hidden', 'clip']);

export function rectIntersectsClip(rect: DOMRect, clip: ClipBox | null): boolean {
  return rect.width > 0 && rect.height > 0 && (!clip || (
    clip.right > clip.left && clip.bottom > clip.top &&
    rect.left < clip.right && rect.right > clip.left &&
    rect.top < clip.bottom && rect.bottom > clip.top
  ));
}

export function applyClip(ctx: CanvasRenderingContext2D, clip: ClipBox | null): void {
  if (!clip) return;
  ctx.beginPath();
  const transform = ctx.getTransform();
  const left = Math.max(-transform.e, clip.left);
  const top = Math.max(-transform.f, clip.top);
  const right = Math.min(ctx.canvas.width - transform.e, clip.right);
  const bottom = Math.min(ctx.canvas.height - transform.f, clip.bottom);
  ctx.rect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
  ctx.clip();
}

/** Track suppressed subtrees and overflow clips for one synchronous layout pass. */
export function createVisibility(scrollContainer?: HTMLElement) {
  const states = new Map<Element, VisibilityState>();

  function measure(el: Element): VisibilityState {
    const style = getComputedStyle(el);
    const parent = el.parentElement;
    const inherited = parent ? get(parent) : null;
    const closedDetails = el.tagName === 'DETAILS' && !(el as HTMLDetailsElement).open;
    const suppressed = Boolean(
      inherited?.childrenSuppressed ||
      (inherited?.closedDetails && el !== inherited.summary) ||
      (el as HTMLElement).hidden || style.display === 'none' ||
      // The site's screen-reader-only text uses a clipped one-pixel box.
      (style.position === 'absolute' && style.overflow === 'hidden' &&
        (style.width === '1px' || style.height === '1px'))
    );
    const childrenSuppressed = suppressed || style.contentVisibility === 'hidden';
    const visible = !suppressed && style.visibility !== 'hidden' && style.visibility !== 'collapse' &&
      (style.display === 'contents' || (el.checkVisibility?.({ contentVisibilityAuto: true }) ?? true));
    const clip = inherited?.childClip ?? null;
    let childClip = clip;

    const clipX = scrollContainer === el || CLIPPING_OVERFLOW.has(style.overflowX);
    const clipY = scrollContainer === el || CLIPPING_OVERFLOW.has(style.overflowY);
    // Overflow has no effect on ordinary inline boxes or display:contents.
    if (!childrenSuppressed && (clipX || clipY) && style.display !== 'inline' && style.display !== 'contents') {
      const rect = el.getBoundingClientRect();
      const left = rect.left + el.clientLeft;
      const top = rect.top + el.clientTop;
      const minX = Math.max(clip?.left ?? -Infinity, clipX ? left : -Infinity);
      const minY = Math.max(clip?.top ?? -Infinity, clipY ? top : -Infinity);
      const maxX = Math.min(clip?.right ?? Infinity, clipX ? left + el.clientWidth : Infinity);
      const maxY = Math.min(clip?.bottom ?? Infinity, clipY ? top + el.clientHeight : Infinity);
      childClip = { left: minX, top: minY, right: maxX, bottom: maxY };
    }

    return {
      style, visible, childrenSuppressed, closedDetails, clip, childClip,
      summary: closedDetails ? Array.from(el.children).find((child) => child.tagName === 'SUMMARY') : undefined,
    };
  }

  function get(el: Element): VisibilityState {
    let state = states.get(el);
    if (!state) {
      state = measure(el);
      states.set(el, state);
    }
    return state;
  }

  return get;
}

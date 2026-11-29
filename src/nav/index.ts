import type { Section } from '../types';
import { DISSOLVE_COOLDOWN_MS, type TransitionController } from '../transitions';

export interface NavOptions {
  textLayer: HTMLElement;
  topbar: HTMLElement | null;
  sectionsMeta: Section[];
  ownerEmail: string;
  transitions: TransitionController;
  reducedMotion?: boolean;
  onActivity?: () => void;
  onSectionChange?: () => void;
}

export interface NavController {
  readonly currentId: string;
  goTo(id: string, pushHistory?: boolean): void;
  setReducedMotion(reduced: boolean): void;
  destroy(): void;
}

const REDUCED_GESTURE_COOLDOWN_MS = 500;
const REDUCED_KEY_COOLDOWN_MS = 200;
const INNER_SCROLL_GRACE_MS = 350;

async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback.
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  try {
    return Boolean(document.execCommand('copy'));
  } catch {
    return false;
  } finally {
    document.body.removeChild(ta);
  }
}

function isScrollableElement(el: HTMLElement): boolean {
  if (el.scrollHeight <= el.clientHeight + 2) return false;
  const style = window.getComputedStyle(el);
  return style.overflowY === 'auto' || style.overflowY === 'scroll';
}

function isInsideScrollableTile(activeSection: HTMLElement, target: EventTarget | null): boolean {
  const tile = target instanceof Element ? target.closest<HTMLElement>('details.tile[open]') : null;
  if (!tile || !activeSection.contains(tile)) return false;
  const body = tile.querySelector<HTMLElement>('.tile-body');
  return isScrollableElement(tile) || (body !== null && isScrollableElement(body));
}

function canScrollInDir(el: HTMLElement, dir: 1 | -1): boolean {
  if (dir > 0) {
    return el.scrollTop + el.clientHeight < el.scrollHeight - 2;
  }
  return el.scrollTop > 2;
}

function findScrollableFromTarget(
  activeSection: HTMLElement,
  target: EventTarget | null
): HTMLElement | null {
  let cur: Element | null = target instanceof Element ? target : null;
  while (cur) {
    if (cur instanceof HTMLElement && isScrollableElement(cur)) {
      return cur;
    }
    if (cur === activeSection) break;
    cur = cur.parentElement;
  }
  return null;
}

function findAnyScrollableInSection(activeSection: HTMLElement): HTMLElement | null {
  if (isScrollableElement(activeSection)) return activeSection;
  const candidates = activeSection.querySelectorAll<HTMLElement>('*');
  for (const el of candidates) {
    if (isScrollableElement(el)) return el;
  }
  return null;
}

function inferNavGroup(sectionEl: HTMLElement, meta?: Section): Section['navGroup'] {
  const fromData = sectionEl.dataset.navGroup as Section['navGroup'] | undefined;
  if (fromData) return fromData;
  if (meta) return meta.navGroup;
  if (sectionEl.id === 'home') return 'home';
  if (sectionEl.id === 'contact') return 'contact';
  if (sectionEl.id === 'about') return 'about';
  return 'work';
}

function getOrCreateCopyStatus(contactSec: HTMLElement, copyBtn: HTMLElement): HTMLElement {
  let status = contactSec.querySelector<HTMLElement>('.copy-status');
  if (!status) {
    status = document.createElement('p');
    status.className = 'copy-status sr-only';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const actions = copyBtn.closest('.sec-actions') ?? contactSec;
    actions.appendChild(status);
  }
  return status;
}

/**
 * Sets up hash routing, topbar active state (`aria-current`),
 * stepped wheel/swipe/keyboard navigation, focus management, and the Contact "Copy email" button.
 */
export function createNav(options: NavOptions): NavController {
  const { textLayer, topbar, sectionsMeta, ownerEmail, transitions, onActivity } = options;
  let reducedMotion = Boolean(options.reducedMotion);

  const sectionEls = Array.from(textLayer.querySelectorAll<HTMLElement>('section.sec[id]'));
  const railLinks = document.querySelectorAll<HTMLAnchorElement>('nav.rail a[data-rail-for]');
  const elById = new Map<string, HTMLElement>();
  const indexById = new Map<string, number>();
  const metaById = new Map<string, Section>();

  sectionEls.forEach((el, idx) => {
    elById.set(el.id, el);
    indexById.set(el.id, idx);
  });
  for (const s of sectionsMeta) {
    metaById.set(s.id, s);
  }

  const firstId = sectionEls[0]?.id ?? '';
  const initialHash = window.location.hash.replace(/^#/, '');
  let currentId = elById.has(initialHash) ? initialHash : firstId;

  let lastStepTime = -Infinity;
  let lastNavTime = -Infinity;
  let lastInnerScrollTime = -Infinity;
  let copyRequestId = 0;

  interface TouchTrack {
    x: number;
    y: number;
    t: number;
    scrollable: HTMLElement | null;
    startScrollTop: number;
  }
  let touchTrack: TouchTrack | null = null;

  function updateTopbar(activeEl: HTMLElement): void {
    if (!topbar) return;
    const navGroup = inferNavGroup(activeEl, metaById.get(activeEl.id));
    let activeLink: Element | null = null;
    if (navGroup === 'home') {
      activeLink = topbar.querySelector('a[data-group="0"]');
    } else if (navGroup === 'work') {
      activeLink = topbar.querySelector('a[data-group="1"]');
    } else if (navGroup === 'contact') {
      activeLink = topbar.querySelector('a[data-group="2"]');
    } else if (navGroup === 'about') {
      activeLink = topbar.querySelector('a[href="#about"]');
    }

    for (const a of topbar.querySelectorAll('a')) {
      if (a === activeLink) {
        a.setAttribute('aria-current', 'page');
        a.classList.add('is-active');
      } else {
        a.removeAttribute('aria-current');
        a.classList.remove('is-active');
      }
    }
  }

  function activateDom(activeEl: HTMLElement): void {
    // Never leave focus on an element inside a section that is about to become hidden.
    const active = document.activeElement;
    if (active instanceof HTMLElement && textLayer.contains(active)) {
      active.blur();
    }

    for (const el of sectionEls) {
      const isTarget = el === activeEl;
      el.classList.toggle('is-active', isTarget);
      el.hidden = !isTarget;
    }
    const scrollable = findAnyScrollableInSection(activeEl);
    if (scrollable && scrollable.scrollTop !== 0) {
      scrollable.scrollTop = 0;
    }
    updateTopbar(activeEl);
    for (const link of railLinks) {
      if (link.dataset.railFor === activeEl.id) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function focusSectionHeadline(sectionEl: HTMLElement, triggerEl: Element | null): void {
    if (sectionEl.id !== currentId || sectionEl.hidden) return;
    const active = document.activeElement;
    const focusStillOwned =
      !active ||
      active === document.body ||
      active === document.documentElement ||
      active === triggerEl ||
      textLayer.contains(active);
    if (!focusStillOwned) return;

    const heading =
      sectionEl.querySelector<HTMLElement>('[data-group="3"], h1, h2') ?? sectionEl;
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1');
    }
    heading.focus({ preventScroll: true });
  }

  function canStep(now: number, isKeyboard = false): boolean {
    if (transitions.isActive()) return false;
    const cooldown = transitions.isDomOnly()
      ? isKeyboard
        ? REDUCED_KEY_COOLDOWN_MS
        : REDUCED_GESTURE_COOLDOWN_MS
      : DISSOLVE_COOLDOWN_MS;
    if (now - lastNavTime < cooldown || now - lastStepTime < cooldown) return false;
    return true;
  }

  function goTo(id: string, pushHistory = true): void {
    const targetEl = elById.get(id);
    if (!targetEl || id === currentId) return;
    const triggerEl = document.activeElement;
    options.onSectionChange?.();
    currentId = id;
    lastNavTime = performance.now();
    if (pushHistory && window.location.hash !== `#${id}`) {
      history.pushState(null, '', `#${id}`);
    }
    void transitions.begin(
      targetEl,
      () => activateDom(targetEl),
      () => focusSectionHeadline(targetEl, triggerEl)
    );
    onActivity?.();
  }

  function stepSection(dir: 1 | -1): boolean {
    const idx = indexById.get(currentId);
    if (idx === undefined) return false;
    const nextEl = sectionEls[idx + dir];
    if (!nextEl) return false;
    lastStepTime = performance.now();
    goTo(nextEl.id, true);
    return true;
  }

  function handleRouteEvent(): void {
    const hashId = window.location.hash.replace(/^#/, '');
    const nextId = elById.has(hashId) ? hashId : firstId;
    if (nextId && nextId !== currentId) {
      goTo(nextId, false);
    }
  }

  async function handleCopyClick(copyBtn: HTMLElement): Promise<void> {
    const reqId = ++copyRequestId;
    const email = copyBtn.dataset.email || ownerEmail;
    const labelEl = copyBtn.querySelector<HTMLElement>('.pill-label') ?? copyBtn;
    if (!copyBtn.dataset.originalLabel) {
      copyBtn.dataset.originalLabel = labelEl.textContent?.trim() || 'Copy email';
    }

    const copied = await copyToClipboard(email);
    if (reqId !== copyRequestId) return;

    const contactSec = elById.get('contact') ?? copyBtn.closest<HTMLElement>('section.sec');
    if (!contactSec) return;
    const statusEl = getOrCreateCopyStatus(contactSec, copyBtn);

    if (copied) {
      labelEl.textContent = 'Copied';
      copyBtn.setAttribute('aria-label', `Copied ${email}`);
      statusEl.className = 'copy-status sr-only';
      statusEl.textContent = `Copied ${email} to clipboard.`;
      void transitions.pulseGroup5(contactSec, copyBtn);
      onActivity?.();
      return;
    }

    // Clipboard failed: keep original Copy label & mailto link, select email for manual copy.
    labelEl.textContent = copyBtn.dataset.originalLabel;
    copyBtn.removeAttribute('aria-label');

    statusEl.className = 'copy-status';
    statusEl.style.marginTop = '10px';
    statusEl.style.fontFamily = 'var(--font-mono)';
    statusEl.style.fontSize = '13px';
    statusEl.style.color = 'var(--ink-2)';

    const subtitleEl = contactSec.querySelector<HTMLElement>('.sec-subtitle');
    const sel = window.getSelection();
    if (subtitleEl && subtitleEl.textContent?.includes(email) && sel) {
      const range = document.createRange();
      range.selectNodeContents(subtitleEl);
      sel.removeAllRanges();
      sel.addRange(range);
      statusEl.textContent = `Copy unavailable — ${email} is selected to copy, or use the email link.`;
    } else {
      statusEl.textContent = '';
      const prefix = document.createTextNode('Copy unavailable — select address: ');
      const addrSpan = document.createElement('span');
      addrSpan.textContent = email;
      statusEl.append(prefix, addrSpan);
      if (sel) {
        const range = document.createRange();
        range.selectNodeContents(addrSpan);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
    onActivity?.();
  }

  function onDocumentClick(e: MouseEvent): void {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    const target = e.target;
    if (!(target instanceof Element)) return;

    const copyBtn = target.closest<HTMLElement>(
      '#contact [data-group="5"], [data-action="copy-email"]'
    );
    if (copyBtn) {
      e.preventDefault();
      onActivity?.();
      void handleCopyClick(copyBtn);
      return;
    }

    const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    const targetId = href.slice(1);
    if (!elById.has(targetId)) return;
    e.preventDefault();
    goTo(targetId, true);
  }

  function onWheel(e: WheelEvent): void {
    if (e.ctrlKey || Math.abs(e.deltaY) < 4 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) {
      return;
    }
    const activeEl = elById.get(currentId);
    if (!activeEl) return;
    onActivity?.();

    if (isInsideScrollableTile(activeEl, e.target)) return;

    const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
    const scrollable = findScrollableFromTarget(activeEl, e.target);
    const now = performance.now();

    if (scrollable && canScrollInDir(scrollable, dir)) {
      lastInnerScrollTime = now;
      return;
    }

    e.preventDefault();
    if (now - lastInnerScrollTime < INNER_SCROLL_GRACE_MS) return;
    if (!canStep(now)) return;
    stepSection(dir);
  }

  function onTouchStart(e: TouchEvent): void {
    if (e.touches.length !== 1) {
      touchTrack = null;
      return;
    }
    const activeEl = elById.get(currentId);
    if (!activeEl || isInsideScrollableTile(activeEl, e.target)) {
      touchTrack = null;
      return;
    }
    const t = e.touches[0];
    const scrollable = findScrollableFromTarget(activeEl, e.target);
    touchTrack = {
      x: t.clientX,
      y: t.clientY,
      t: performance.now(),
      scrollable,
      startScrollTop: scrollable ? scrollable.scrollTop : 0,
    };
  }

  function onTouchEnd(e: TouchEvent): void {
    const start = touchTrack;
    touchTrack = null;
    if (!start || e.changedTouches.length !== 1) return;

    const t = e.changedTouches[0];
    const activeEl = elById.get(currentId);
    if (activeEl && isInsideScrollableTile(activeEl, document.elementFromPoint(t.clientX, t.clientY))) {
      return;
    }
    const dy = start.y - t.clientY;
    const dx = start.x - t.clientX;
    const now = performance.now();
    const dt = now - start.t;

    if (Math.abs(dy) <= 48 || Math.abs(dy) <= Math.abs(dx) * 1.4 || dt >= 700) {
      return;
    }

    const dir: 1 | -1 = dy > 0 ? 1 : -1;
    if (start.scrollable) {
      if (
        Math.abs(start.scrollable.scrollTop - start.startScrollTop) > 4 ||
        canScrollInDir(start.scrollable, dir)
      ) {
        return;
      }
    }

    onActivity?.();
    if (!canStep(now)) return;
    stepSection(dir);
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target;
    if (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    let dir: 1 | -1 | 0 = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    if (dir === 0) return;

    const activeEl = elById.get(currentId);
    if (!activeEl) return;
    onActivity?.();

    const scrollable =
      findScrollableFromTarget(activeEl, target) ?? findAnyScrollableInSection(activeEl);
    if (scrollable && canScrollInDir(scrollable, dir)) {
      if (!(target instanceof Node) || !scrollable.contains(target)) {
        e.preventDefault();
        const stepPx =
          e.key === 'PageDown' || e.key === 'PageUp' ? scrollable.clientHeight * 0.8 : 80;
        scrollable.scrollBy({
          top: dir * stepPx,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
      return;
    }

    e.preventDefault();
    const now = performance.now();
    if (!canStep(now, true)) return;
    stepSection(dir);
  }

  // Activate initial section immediately without dissolve.
  const initialEl = elById.get(currentId);
  if (initialEl) {
    activateDom(initialEl);
  }

  window.addEventListener('hashchange', handleRouteEvent);
  window.addEventListener('popstate', handleRouteEvent);
  document.addEventListener('click', onDocumentClick);
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('keydown', onKeyDown);

  return {
    get currentId() {
      return currentId;
    },
    goTo,
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
    },
    destroy() {
      window.removeEventListener('hashchange', handleRouteEvent);
      window.removeEventListener('popstate', handleRouteEvent);
      document.removeEventListener('click', onDocumentClick);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}

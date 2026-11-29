const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

let initialized = false;

/**
 * Wires the phone `menu` button and `#mobile-nav-sheet` dialog:
 * open/close, Escape handling, focus trap, focus restoration, and active-section sync.
 */
export function initMobileMenu(): void {
  if (initialized || typeof document === 'undefined') return;

  const menuBtn = document.querySelector<HTMLButtonElement>('.topbar-menu-btn');
  const sheet = document.getElementById('mobile-nav-sheet');
  if (!menuBtn || !sheet) return;
  initialized = true;

  const closeBtn = sheet.querySelector<HTMLButtonElement>('.nav-sheet-close');
  const topbar = document.querySelector<HTMLElement>('header.topbar');
  const main = document.querySelector<HTMLElement>('main.text-layer');
  const rail = document.querySelector<HTMLElement>('nav.rail');
  const statusLine = document.querySelector<HTMLElement>('.status-line');

  const backgroundEls = [topbar, main, rail, statusLine].filter(
    (el): el is HTMLElement => el !== null
  );

  function getActiveSection(): HTMLElement | null {
    return (
      document.querySelector<HTMLElement>('section.sec.is-active') ??
      document.querySelector<HTMLElement>('section.sec')
    );
  }

  function syncActiveLinks(): void {
    const active = getActiveSection();
    const activeId = active?.id ?? '';
    const activeGroup = active?.dataset.navGroup ?? '';

    for (const link of sheet!.querySelectorAll<HTMLAnchorElement>('[data-sheet-section]')) {
      const isCurrent = link.dataset.sheetSection === activeId;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    }

    for (const link of sheet!.querySelectorAll<HTMLAnchorElement>('[data-sheet-group]')) {
      const isCurrent = link.dataset.sheetGroup === activeGroup;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function setBackgroundInert(inert: boolean): void {
    for (const el of backgroundEls) {
      if ('inert' in el) {
        (el as HTMLElement & { inert: boolean }).inert = inert;
      }
      if (inert) {
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.removeAttribute('aria-hidden');
      }
    }
  }

  function getFocusable(): HTMLElement[] {
    return Array.from(sheet!.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (el) => !el.hasAttribute('hidden') && el.getClientRects().length > 0
    );
  }

  function isOpen(): boolean {
    return !sheet!.hidden;
  }

  function openSheet(): void {
    if (isOpen()) return;
    syncActiveLinks();
    sheet!.hidden = false;
    sheet!.scrollTop = 0;
    menuBtn!.setAttribute('aria-expanded', 'true');
    setBackgroundInert(true);

    const firstTarget = closeBtn ?? getFocusable()[0];
    firstTarget?.focus();
  }

  function closeSheet(restoreFocus: boolean): void {
    if (!isOpen()) return;
    sheet!.hidden = true;
    menuBtn!.setAttribute('aria-expanded', 'false');
    setBackgroundInert(false);
    if (restoreFocus) {
      menuBtn!.focus();
    }
  }

  menuBtn.addEventListener('click', () => {
    if (isOpen()) {
      closeSheet(true);
    } else {
      openSheet();
    }
  });

  closeBtn?.addEventListener('click', () => {
    closeSheet(true);
  });

  sheet.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (anchor) {
      const targetId = anchor.getAttribute('href')?.slice(1) ?? '';
      const activeId = getActiveSection()?.id ?? '';
      // If staying on the current section, restore focus to menuBtn; otherwise
      // allow native fragment navigation to move focus to the destination.
      closeSheet(targetId === activeId);
      return;
    }

    if (target === sheet) {
      closeSheet(true);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeSheet(true);
      return;
    }

    if (e.key === 'Tab') {
      const focusable = getFocusable();
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !sheet.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !sheet.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  if (main) {
    const observer = new MutationObserver(() => {
      syncActiveLinks();
    });
    observer.observe(main, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  window.addEventListener('hashchange', syncActiveLinks);
  window.addEventListener('popstate', syncActiveLinks);

  const desktopQuery = window.matchMedia('(min-width: 700px)');
  desktopQuery.addEventListener('change', (e) => {
    if (e.matches && isOpen()) {
      closeSheet(false);
    }
  });

  syncActiveLinks();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initMobileMenu(), { once: true });
  } else {
    initMobileMenu();
  }
}

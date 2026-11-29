/** Navigation (DESIGN.md §7): native scroll, smooth jumps to sections, hash links, active link, progress. */

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Bring a section into view: centred when it fits, otherwise top-aligned under the top bar. */
export function scrollToSection(el: HTMLElement): void {
  const behavior: ScrollBehavior = reduceMotion() ? 'auto' : 'smooth';
  const fits = el.getBoundingClientRect().height <= window.innerHeight * 0.92;
  el.scrollIntoView({ block: fits ? 'center' : 'start', behavior });
}

function targetFor(hash: string): HTMLElement | null {
  if (!hash || hash === '#') return null;
  try {
    return document.querySelector<HTMLElement>(decodeURIComponent(hash));
  } catch {
    return null;
  }
}

export interface Nav {
  /** Feed per-section visibility; updates the active link and progress hairline. */
  update(v: number[]): void;
}

export function initNav(sections: HTMLElement[]): Nav {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav-link')];
  const progress = document.querySelector<HTMLElement>('.progress');

  document.addEventListener('click', (ev) => {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = (ev.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a) return;
    const hash = a.getAttribute('href') ?? '';
    const el = targetFor(hash);
    if (!el) return;
    ev.preventDefault();
    const section = el.closest<HTMLElement>('.sec') ?? el;
    if (hash === '#main') {
      el.focus({ preventScroll: true });
      return;
    }
    if (location.hash !== hash) history.pushState(null, '', hash);
    scrollToSection(section);
  });

  window.addEventListener('popstate', () => {
    const el = targetFor(location.hash) ?? sections[0];
    if (el) scrollToSection(el.closest<HTMLElement>('.sec') ?? el);
  });

  // Copy email.
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-action="copy-email"]')) {
    const label = btn.querySelector<HTMLElement>('.pill-label') ?? btn;
    const original = label.textContent ?? 'Copy email';
    let timer = 0;
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email ?? '';
      try {
        await navigator.clipboard.writeText(email);
        label.textContent = 'Copied';
      } catch {
        window.location.href = `mailto:${email}`;
        return;
      }
      clearTimeout(timer);
      timer = window.setTimeout(() => (label.textContent = original), 2200);
    });
  }

  // Keep one expanded tile per card group.
  document.addEventListener(
    'toggle',
    (ev) => {
      const t = ev.target;
      if (!(t instanceof HTMLDetailsElement) || !t.open) return;
      for (const other of t.parentElement?.querySelectorAll<HTMLDetailsElement>('details[open]') ?? []) {
        if (other !== t) other.open = false;
      }
    },
    true,
  );

  let current = '';
  return {
    update(v) {
      let best = 0;
      for (let i = 1; i < v.length; i++) if (v[i] > v[best]) best = i;
      const group = sections[best]?.dataset.navGroup ?? '';
      if (group !== current) {
        current = group;
        for (const l of links) {
          if (l.dataset.nav === group) l.setAttribute('aria-current', 'true');
          else l.removeAttribute('aria-current');
        }
      }
      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        progress.style.setProperty('--progress', p.toFixed(4));
      }
    },
  };
}

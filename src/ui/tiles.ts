let initialized = false;

/**
 * Ensures only one `<details class="tile">` inside a `.cards` container
 * remains open at a time by closing sibling open tiles on toggle.
 */
export function initTiles(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  document.addEventListener(
    'toggle',
    (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLDetailsElement)) return;
      if (!target.classList.contains('tile') || !target.open) return;

      const container = target.closest('.cards');
      if (!container) return;

      for (const sibling of container.querySelectorAll<HTMLDetailsElement>('details.tile[open]')) {
        if (sibling !== target) {
          sibling.open = false;
        }
      }
    },
    true
  );
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initTiles(), { once: true });
  } else {
    initTiles();
  }
}

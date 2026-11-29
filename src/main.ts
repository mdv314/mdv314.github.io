import { scenes } from './diagrams';
import { initNav } from './nav';
import { Sky } from './sky';
import { JsEngine, wasmEngine, type Engine, visibility } from './sky/physics';
import wasmUrl from './sky/engine.wasm?url';

async function loadEngine(): Promise<Engine> {
  try {
    const res = fetch(wasmUrl);
    const { instance } =
      typeof WebAssembly.instantiateStreaming === 'function'
        ? await WebAssembly.instantiateStreaming(res, {}).catch(async () =>
            WebAssembly.instantiate(await (await fetch(wasmUrl)).arrayBuffer(), {}),
          )
        : await WebAssembly.instantiate(await (await res).arrayBuffer(), {});
    return wasmEngine(instance);
  } catch (err) {
    console.warn('[sky] WebAssembly engine unavailable, using JavaScript', err);
    return new JsEngine();
  }
}

/** Resolve when fonts are ready, but never wait forever. */
function fontsReady(timeout = 2500): Promise<void> {
  if (!document.fonts?.ready) return Promise.resolve();
  return Promise.race([
    document.fonts.ready.then(() => undefined),
    new Promise<void>((r) => setTimeout(r, timeout)),
  ]);
}

async function boot(): Promise<void> {
  const sections = [...document.querySelectorAll<HTMLElement>('main > .sec')];
  const nav = initNav(sections);
  const vh = () => window.innerHeight;
  const staticVisibility = () =>
    nav.update(sections.map((s) => {
      const r = s.getBoundingClientRect();
      return visibility(r.top, r.height, vh());
    }));
  staticVisibility();
  window.addEventListener('scroll', staticVisibility, { passive: true });

  const canvas = document.getElementById('sky') as HTMLCanvasElement | null;
  if (!canvas || !sections.length) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const [engine] = await Promise.all([loadEngine(), fontsReady()]);

  let sky: Sky;
  try {
    sky = new Sky({
      canvas,
      sections,
      scenes,
      engine,
      reducedMotion: motion.matches,
      callbacks: { onVisibility: (v) => nav.update(v) },
    });
  } catch (err) {
    console.warn('[sky] star field disabled', err);
    return;
  }
  window.removeEventListener('scroll', staticVisibility);
  if (!motion.matches) document.documentElement.classList.add('js-stars');
  sky.start();

  motion.addEventListener?.('change', () => sky.setReducedMotion(motion.matches));
  // Fonts that arrive after the timeout change the text's shape: sample again.
  document.fonts?.addEventListener?.('loadingdone', () => sky.resampleAll());

  if (import.meta.env.DEV) (window as unknown as { sky: Sky; engine: Engine }).sky = sky;
  if (import.meta.env.DEV) (window as unknown as { sky: Sky; engine: Engine }).engine = engine;
}

void boot();

import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/cards.css';
import './styles/mask.css';

import { owner, sections } from './content';
import { createEngine } from './engine';
import { illustrations } from './illustrations';
import { createNav } from './nav';
import { createPointer } from './pointer';
import { createRenderer, type Renderer, type RenderUniforms } from './render';
import { createSampler } from './sample';
import { diagrams } from './sections/diagrams';
import { createTransitionController } from './transitions';
import type { Engine, EngineParams, Targets } from './types';
import { initMobileMenu } from './ui/menu';
import { renderSite } from './ui/render';

// Mark JS-enabled immediately so CSS hides non-active sections before first paint.
document.documentElement.classList.add('js');

const DESKTOP_N = 60_000;
const MOBILE_N = 25_000;
const MOBILE_BREAKPOINT = 700;
const IDLE_AFTER_MS = 3000;
const IDLE_FRAME_MS = 1000 / 30;
const RESIZE_DEBOUNCE_MS = 150;
const SCROLL_DEBOUNCE_MS = 120;
const TILE_DEBOUNCE_MS = 80;
const SUBSTEP_MAX_S = 1 / 60;
const FRAME_DT_CAP_S = 0.15;

const STATIC_GROUP_SOLID = new Float32Array([1, 1, 1, 1, 1, 1, 0, 1]);

const ENGINE_BASE_PARAMS = {
  k: 38,
  damp: 0.9,
  R: 126,
  F: 5200,
  innerR: 18,
  pull: 0.55,
  swirl: 0.35,
};

const SNAP_ZERO_PARAMS: EngineParams = {
  k: 0,
  damp: 0,
  R: 0,
  F: 0,
  innerR: 0,
  pull: 0,
  swirl: 0,
  px: -999,
  py: -999,
  pointerOn: false,
};

function snapEngineToTargets(eng: Engine): void {
  eng.step(0.001, SNAP_ZERO_PARAMS);
  eng.step(1.5, SNAP_ZERO_PARAMS);
  eng.step(1.0, { ...SNAP_ZERO_PARAMS, k: 1, damp: 1 });
  eng.step(0.001, SNAP_ZERO_PARAMS);
}

function getParticleCount(width: number): number {
  return width < MOBILE_BREAKPOINT ? MOBILE_N : DESKTOP_N;
}

function getViewport(): { w: number; h: number } {
  return {
    w: Math.max(1, window.innerWidth),
    h: Math.max(1, window.innerHeight),
  };
}

function ensureDomShell(): {
  canvas: HTMLCanvasElement;
  textLayer: HTMLElement;
  topbar: HTMLElement | null;
} {
  if (!document.querySelector('main.text-layer')) {
    const app = document.getElementById('app');
    const html = renderSite(sections, illustrations);
    if (app) {
      app.outerHTML = html;
    } else {
      document.body.insertAdjacentHTML('beforeend', html);
    }
  }

  let canvas = document.getElementById('field') as HTMLCanvasElement | null;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'field';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
  } else {
    canvas.setAttribute('aria-hidden', 'true');
  }

  const textLayer = document.querySelector<HTMLElement>('main.text-layer');
  if (!textLayer) {
    throw new Error('Missing main.text-layer in document');
  }
  const topbar = document.querySelector<HTMLElement>('header.topbar');

  return { canvas, textLayer, topbar };
}

async function waitForFonts(): Promise<boolean> {
  if (!('fonts' in document)) return true;
  const faces = [
    'italic 400 80px "Instrument Serif"',
    '400 17px "Geist"',
    '500 20px "Geist"',
    '800 22px "Geist"',
    '400 14px "IBM Plex Mono"',
  ];
  try {
    let settled = false;
    await Promise.race([
      Promise.allSettled(faces.map((f) => document.fonts.load(f)))
        .then(() => document.fonts.ready)
        .then(() => {
          settled = true;
        }),
      new Promise<void>((resolve) => setTimeout(resolve, 2500)),
    ]);
    return settled;
  } catch {
    return true;
  }
}

async function boot(): Promise<void> {
  const { canvas, textLayer, topbar } = ensureDomShell();
  initMobileMenu();

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;
  const forceNoGl = new URLSearchParams(window.location.search).has('nogl');

  let viewport = getViewport();
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let activeN = getParticleCount(viewport.w);
  let maxRendererN = DESKTOP_N;

  let simTimeMs = performance.now();
  let lastTime = simTimeMs;
  let lastDrawTime = simTimeMs;
  let lastActivityTime = simTimeMs;

  let engine: Engine | null = null;
  let renderer: Renderer | null = null;
  let contextLost = false;
  let isScrolling = false;
  let staticDirty = false;
  let lastTargets: Targets | null = null;
  let staticBuf = new Float32Array(0);
  let scrollHiddenGroups = new Uint8Array(0);

  let rafId = 0;

  const sampler = createSampler();

  // Keep mask disabled until WebGL renderer and initial targets are ready.
  const pointer = createPointer({
    textLayer: null,
    reducedMotion,
    onActivity: () => markActivity(),
  });

  function disableMask(): void {
    pointer.setMaskTarget(null);
    textLayer.classList.remove('has-particle-mask');
  }

  function enableMask(): void {
    if (!renderer || !lastTargets || contextLost || reducedMotion) return;
    pointer.setMaskTarget(textLayer);
    pointer.setMaskSuspended(isScrolling);
    textLayer.classList.add('has-particle-mask');
  }

  function fillStaticBuffer(targets: Targets): void {
    const needed = targets.n * 4;
    if (staticBuf.length < needed) {
      staticBuf = new Float32Array(needed);
    }
    for (let i = 0; i < targets.n; i++) {
      const base = i * 4;
      staticBuf[base] = targets.x[i];
      staticBuf[base + 1] = targets.y[i];
      staticBuf[base + 2] = 0;
      staticBuf[base + 3] = 0;
    }
    staticDirty = true;
  }

  function ensureTick(): void {
    if (document.hidden || rafId) return;
    const needsLoop =
      transitions.isActive() ||
      (renderer !== null && !contextLost && (!reducedMotion || staticDirty));
    if (!needsLoop) return;
    lastTime = performance.now();
    lastDrawTime = lastTime;
    rafId = requestAnimationFrame(tick);
  }

  function markActivity(): void {
    lastActivityTime = performance.now();
    ensureTick();
  }

  const transitions = createTransitionController({
    engine: null,
    renderer: null,
    sampler,
    diagrams,
    textLayer,
    reducedMotion,
    getViewport: () => viewport,
    getActiveN: () => activeN,
    now: () => simTimeMs,
    onTargetsApplied(targets, meta) {
      lastTargets = targets;
      if (reducedMotion) {
        if (engine) snapEngineToTargets(engine);
        fillStaticBuffer(targets);
      } else if (isScrolling && meta.reason === 'resample') {
        if (engine) snapEngineToTargets(engine);
        isScrolling = false;
        pointer.setMaskSuspended(false);
      }
      if (!isScrolling && renderer && !contextLost && !reducedMotion) {
        enableMask();
      }
      markActivity();
    },
    onActivity: markActivity,
  });

  let scrollTimer: number | undefined;
  let tileTimer: number | undefined;

  // Register navigation FIRST so hash/link/wheel/keyboard work immediately even if WebGL fails.
  const nav = createNav({
    textLayer,
    topbar,
    sectionsMeta: sections,
    ownerEmail: owner.email,
    transitions,
    reducedMotion,
    onActivity: markActivity,
    onSectionChange() {
      cancelPendingScroll();
      window.clearTimeout(tileTimer);
    },
  });

  function cancelPendingScroll(): void {
    if (scrollTimer !== undefined) {
      window.clearTimeout(scrollTimer);
      scrollTimer = undefined;
    }
    if (isScrolling) {
      isScrolling = false;
      pointer.setMaskSuspended(false);
    }
  }

  async function resampleCurrentSection(invalidate: boolean): Promise<void> {
    if (!renderer || contextLost) return;
    const activeEl = document.getElementById(nav.currentId);
    if (!activeEl) return;
    await transitions.resample(activeEl, { invalidate });
  }

  textLayer.addEventListener(
    'scroll',
    (e: Event) => {
      if (!renderer || contextLost || transitions.isActive()) return;
      const activeEl = document.getElementById(nav.currentId);
      if (!activeEl || !(e.target instanceof Node) || !activeEl.contains(e.target)) return;

      if (!isScrolling) {
        isScrolling = true;
        pointer.setMaskSuspended(true);
        // Hide text particles immediately while scrolling; keep diagram group 6 visible.
        if (lastTargets && lastTargets.n > 0) {
          if (scrollHiddenGroups.length < lastTargets.n) {
            scrollHiddenGroups = new Uint8Array(lastTargets.n);
          }
          for (let i = 0; i < lastTargets.n; i++) {
            scrollHiddenGroups[i] = lastTargets.group[i] === 6 ? 6 : 255;
          }
          renderer.setGroups(scrollHiddenGroups, lastTargets.n);
        }
      }

      // Invalidate any in-flight sample taken at an older scroll offset.
      transitions.invalidateSampling();
      markActivity();

      if (scrollTimer !== undefined) {
        window.clearTimeout(scrollTimer);
      }
      scrollTimer = window.setTimeout(() => {
        scrollTimer = undefined;
        if (!renderer || contextLost || transitions.isActive()) {
          isScrolling = false;
          pointer.setMaskSuspended(false);
          return;
        }
        void resampleCurrentSection(true);
      }, SCROLL_DEBOUNCE_MS);
    },
    { capture: true, passive: true }
  );

  // Native details toggle events do not bubble.
  textLayer.addEventListener('toggle', (e) => {
    const tile = e.target;
    if (!(tile instanceof HTMLDetailsElement) || !tile.classList.contains('tile')) return;
    const section = tile.closest<HTMLElement>('section.sec.is-active');
    if (!section || section.id !== nav.currentId) return;

    window.clearTimeout(tileTimer);
    tileTimer = window.setTimeout(() => {
      if (section.id === nav.currentId) void resampleCurrentSection(true);
    }, TILE_DEBOUNCE_MS);
  }, { capture: true });

  const onMotionChange = (e: MediaQueryListEvent): void => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      disableMask();
      if (engine && lastTargets) {
        snapEngineToTargets(engine);
        fillStaticBuffer(lastTargets);
      }
    } else {
      if (engine && lastTargets) {
        snapEngineToTargets(engine);
      }
      if (renderer && !contextLost && !isScrolling) {
        enableMask();
      }
    }
    pointer.setReducedMotion(reducedMotion);
    transitions.setReducedMotion(reducedMotion);
    nav.setReducedMotion(reducedMotion);
    markActivity();
  };
  motionQuery.addEventListener('change', onMotionChange);

  const stepParams: EngineParams = {
    ...ENGINE_BASE_PARAMS,
    px: pointer.state.x,
    py: pointer.state.y,
    pointerOn: false,
  };

  const drawUniforms: RenderUniforms = {
    pointer: [pointer.state.x, pointer.state.y],
    pointerOn: false,
    holeInner: 50,
    holeOuter: 92,
    groupSolid: transitions.groupSolid,
    hotSpeed: 150,
    pointSize: 1.5,
    trail: 0.42,
    trailsOn: !reducedMotion,
  };

  function tick(now: number): void {
    if (document.hidden) {
      rafId = 0;
      return;
    }

    const rawDt = Math.max(0, (now - lastTime) / 1000);
    const frameDt = Math.min(rawDt, FRAME_DT_CAP_S);

    // WebGL unavailable or context lost: only run rAF during active 200ms DOM cross-fades.
    if (!renderer || contextLost) {
      lastTime = now;
      lastDrawTime = now;
      simTimeMs += frameDt * 1000;
      transitions.update(simTimeMs);
      if (transitions.isActive()) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
      return;
    }

    // Reduced motion: static settled targets, 200ms DOM cross-fade only, zero particle animation.
    if (reducedMotion) {
      lastTime = now;
      lastDrawTime = now;
      simTimeMs += frameDt * 1000;
      transitions.update(simTimeMs);

      if (staticDirty && lastTargets) {
        const count = Math.min(activeN, lastTargets.n);
        drawUniforms.pointer[0] = -999;
        drawUniforms.pointer[1] = -999;
        drawUniforms.pointerOn = false;
        drawUniforms.groupSolid = STATIC_GROUP_SOLID;
        drawUniforms.trailsOn = false;
        renderer.draw(staticBuf, count, drawUniforms);
        staticDirty = false;
      }

      if (transitions.isActive() || staticDirty) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
      return;
    }

    // Normal WebGL simulation mode: single simulation clock + bounded physics substeps.
    rafId = requestAnimationFrame(tick);

    const idle = !transitions.isActive() && !isScrolling && now - lastActivityTime > IDLE_AFTER_MS;
    if (idle && now - lastDrawTime < IDLE_FRAME_MS) {
      return;
    }

    lastTime = now;
    lastDrawTime = now;
    simTimeMs += frameDt * 1000;

    if (engine) {
      const pointerOn = !isScrolling && pointer.state.on;
      stepParams.px = pointer.state.x;
      stepParams.py = pointer.state.y;
      stepParams.pointerOn = pointerOn;

      const substeps = Math.max(1, Math.ceil(frameDt / SUBSTEP_MAX_S));
      const subDt = frameDt / substeps;
      for (let s = 0; s < substeps; s++) {
        engine.step(subDt, stepParams);
      }

      transitions.update(simTimeMs);

      drawUniforms.pointer[0] = pointer.state.x;
      drawUniforms.pointer[1] = pointer.state.y;
      drawUniforms.pointerOn = pointerOn;
      drawUniforms.groupSolid = isScrolling ? STATIC_GROUP_SOLID : transitions.groupSolid;
      drawUniforms.trailsOn = true;

      renderer.draw(engine.pos(), activeN, drawUniforms);
    } else {
      transitions.update(simTimeMs);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      lastTime = performance.now();
      lastDrawTime = lastTime;
      markActivity();
    }
  });

  if (forceNoGl) {
    canvas.hidden = true;
    canvas.style.display = 'none';
    disableMask();
    transitions.setBackend(null, null);
    return;
  }

  // Start fonts + engine concurrently while nav and initial DOM are already live.
  const [loadedEngine, fontsSettled] = await Promise.all([
    createEngine().catch(() => null),
    waitForFonts(),
  ]);

  let loadedRenderer: Renderer | null = null;
  if (loadedEngine) {
    try {
      loadedRenderer = createRenderer(canvas, Math.min(loadedEngine.max, DESKTOP_N), {
        onLost() {
          contextLost = true;
          cancelPendingScroll();
          disableMask();
          transitions.setBackend(engine, null);
        },
        onRestored() {
          contextLost = false;
          if (!engine || !renderer) return;
          renderer.resize(viewport.w, viewport.h, dpr);
          transitions.setBackend(engine, renderer);
          if (lastTargets) {
            renderer.setTargets(lastTargets);
          }
          if (!reducedMotion && !isScrolling) {
            enableMask();
          }
          staticDirty = true;
          markActivity();
          void resampleCurrentSection(true);
        },
      });
    } catch {
      loadedRenderer = null;
    }
  }

  if (!loadedEngine || !loadedRenderer) {
    canvas.hidden = true;
    canvas.style.display = 'none';
    disableMask();
    transitions.setBackend(null, null);
    return;
  }

  engine = loadedEngine;
  renderer = loadedRenderer;
  maxRendererN = Math.min(engine.max, DESKTOP_N);
  activeN = Math.min(getParticleCount(viewport.w), maxRendererN);
  renderer.resize(viewport.w, viewport.h, dpr);

  transitions.setBackend(engine, renderer);

  // Sample active section (could have navigated during async boot).
  if (!transitions.isActive()) {
    await resampleCurrentSection(false);
  }
  if (!lastTargets && !transitions.isActive()) {
    engine.seed(activeN, viewport.w, viewport.h);
  }

  if (!reducedMotion && !contextLost && !isScrolling) {
    enableMask();
  }
  markActivity();

  // If font loading timed out at 2.5s, invalidate and resample once fonts finish arriving.
  if (!fontsSettled && 'fonts' in document) {
    void document.fonts.ready.then(() => {
      if (!renderer || contextLost) return;
      sampler.invalidate();
      if (!transitions.isActive()) {
        void resampleCurrentSection(false);
      }
    });
  }

  let resizeTimer: number | undefined;
  window.addEventListener('resize', () => {
    if (resizeTimer !== undefined) {
      window.clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(() => {
      viewport = getViewport();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      activeN = Math.min(getParticleCount(viewport.w), maxRendererN);
      if (renderer && !contextLost) {
        renderer.resize(viewport.w, viewport.h, dpr);
      }
      sampler.invalidate();
      pointer.syncMask();
      markActivity();
      if (!transitions.isActive()) {
        void resampleCurrentSection(false);
      }
    }, RESIZE_DEBOUNCE_MS);
  });
}

void boot();

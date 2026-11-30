/**
 * The night sky (DESIGN.md §6): one set of stars for the whole visit. Sections assemble
 * from the sky as they near the centre of the screen and drift back as you scroll on.
 * Text stars come from sampling the DOM; diagram stars follow animated scenes.
 */
import type { Scene } from '../diagrams/prims';
import { BUDGET, mulberry32, planSection } from './allocate';
import { diagramBuffers, planDiagram, updateDiagram, type DiagramBuffers } from './diagram';
import { C_BODY, C_COOL, C_GOLD, C_IDLE, C_PEAK, C_STAR, C_TRAVEL, createRenderer, type PointRenderer } from './draw';
import { assembly, type Engine, TUNE, visibility, wrap } from './physics';
import { G_BODY, G_BUTTON, G_DIAGRAM, G_HEAD, sampleSection, type SectionSample } from './sample';

/** Pointer hole radius for solid text (matches the CSS mask's outer edge). */
const HOLE = 90;
const GOLD_SPEED2 = 30_000;
/** Pointer over any of these: no magnet, so stars never crowd what you're trying to use. */
const INTERACTIVE = 'a, button, summary, details, input, label, [role="button"], .card, .pill, .topbar';

interface SectionState {
  el: HTMLElement;
  inner: HTMLElement;
  fig: HTMLElement | null;
  scene: Scene | null;
  /**
   * Text breaks into stars: the hero always, the first work section only on its top edge
   * (the hand-off from the hero). Everywhere else only the diagram reforms.
   */
  dissolve: boolean;
  enterOnly: boolean;
  /** An enter-only section that is past centre: its text stays solid DOM. */
  leaving: boolean;
  /** Document-space top and height of the section; offset of .sec-inner from the section. */
  top: number;
  height: number;
  innerDx: number;
  innerDy: number;
  /** Diagram box: top-left relative to the section (x in viewport coords) and px per scene unit. */
  box: { x: number; y: number; scale: number };
  sample: SectionSample | null;
  start: number;
  count: number;
  dStart: number;
  dCount: number;
  /** Diagram targets were updated last frame, so stars can be carried with them. */
  live: boolean;
  v: number;
  solid: number;
  /** Last values written to CSS, to avoid redundant style work. */
  cssSolid: number;
  cssV: number;
  masked: boolean;
}

export interface SkyCallbacks {
  /** Called every frame (or scroll, when static) with each section's visibility. */
  onVisibility(v: number[]): void;
}

export interface SkyOptions {
  canvas: HTMLCanvasElement;
  sections: HTMLElement[];
  scenes: Record<string, Scene>;
  engine: Engine;
  reducedMotion: boolean;
  callbacks: SkyCallbacks;
}

export class Sky {
  private readonly e: Engine;
  private readonly r: PointRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly secs: SectionState[];
  private readonly cb: SkyCallbacks;
  private reduced: boolean;

  /** Per-index star attributes; stable for the whole visit so re-layouts never move the sky. */
  private readonly group: Uint8Array;
  private readonly twRate: Float32Array;
  private readonly twPhase: Float32Array;
  private readonly size: Float32Array;
  private readonly cool: Uint8Array;
  private readonly d: DiagramBuffers;
  private points: Float32Array;

  private n = 0;
  private vw = 1;
  private vh = 1;
  private dpr = 1;
  private ptr = { x: -9999, y: -9999, on: false, ui: false };
  private raf = 0;
  private last = 0;
  private lastSy = 0;
  private frame = 0;
  private activeUntil = 0;
  private started = false;
  private resampleTimer = 0;
  private dirty = new Set<number>();
  private ro: ResizeObserver | null = null;
  private lastWidth = 0;
  /** The next re-layout comes from a width change, so star budgets may change too. */
  private widthChanged = false;
  private magnetScale = 1;

  constructor(o: SkyOptions) {
    this.e = o.engine;
    this.canvas = o.canvas;
    const r = createRenderer(o.canvas);
    if (!r) throw new Error('No canvas renderer');
    this.r = r;
    this.cb = o.callbacks;
    this.reduced = o.reducedMotion;
    this.secs = o.sections.map((el) => {
      const fig = el.querySelector<HTMLElement>('[data-diagram]');
      return {
        el,
        inner: el.querySelector<HTMLElement>('.sec-inner') ?? el,
        fig,
        scene: (fig && o.scenes[fig.dataset.diagram ?? '']) || null,
        dissolve: el.hasAttribute('data-dissolve'),
        enterOnly: el.dataset.dissolve === 'enter',
        leaving: false,
        top: 0, height: 0, innerDx: 0, innerDy: 0,
        box: { x: 0, y: 0, scale: 0 },
        sample: null, start: 0, count: 0, dStart: 0, dCount: 0, live: false,
        v: 0, solid: 0, cssSolid: -1, cssV: -1, masked: false,
      };
    });
    if (this.secs.length > this.e.maxSec) throw new Error('Too many sections for the engine');

    const max = this.e.max;
    const rnd = mulberry32(0x5eed);
    this.group = new Uint8Array(max);
    this.twRate = new Float32Array(max);
    this.twPhase = new Float32Array(max);
    this.size = new Float32Array(max);
    this.cool = new Uint8Array(max);
    this.d = diagramBuffers(max);
    for (let i = 0; i < max; i++) {
      this.e.homeX[i] = rnd();
      this.e.homeY[i] = rnd();
      this.e.seedS[i] = rnd();
      this.twRate[i] = 0.6 + rnd() * 2.2;
      this.twPhase[i] = rnd() * Math.PI * 2;
      this.size[i] = rnd() < 0.9 ? 1.1 : 1.6;
      this.cool[i] = rnd() < 0.2 ? 1 : 0;
    }
    this.points = new Float32Array(0);
  }

  /** Sample every section, place the stars where they belong right now and start the loop. */
  start(): void {
    this.measureViewport();
    this.lastWidth = this.vw;
    this.measureSections();
    for (const s of this.secs) s.sample = s.dissolve ? sampleSection(s.el) : null;
    this.layout(true);

    // Sections already in view start solid, so the hand-off from DOM text is invisible.
    const sy = window.scrollY;
    for (const s of this.secs) {
      s.v = this.reduced ? 1 : visibility(s.top - sy, s.height, this.vh);
      s.leaving = this.isLeaving(s, s.top - sy);
      s.solid = s.v > TUNE.solidAt || s.leaving ? 1 : 0;
    }
    this.writeCss();
    this.started = true;

    window.addEventListener('resize', this.onResize);
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    window.addEventListener('pointerdown', this.onPointer, { passive: true });
    window.addEventListener('pointerup', this.onPointerEnd, { passive: true });
    window.addEventListener('pointercancel', this.onPointerEnd, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.onPointerEnd);
    window.addEventListener('blur', this.onPointerEnd);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.ro = new ResizeObserver((entries) => {
      if (!this.started) return;
      for (const entry of entries) {
        const i = this.secs.findIndex((s) => s.el === entry.target);
        if (i >= 0 && this.secs[i].sample && Math.abs(this.secs[i].sample!.h - entry.contentRect.height) > 0.5) this.dirty.add(i);
      }
      this.measureSections();
      this.scheduleResample(120);
    });
    for (const s of this.secs) this.ro.observe(s.el, { box: 'border-box' });

    this.wake();
    this.resume();
  }

  /** Re-sample every section (fonts finished loading late, etc.). */
  resampleAll(): void {
    for (let i = 0; i < this.secs.length; i++) this.dirty.add(i);
    this.scheduleResample(0);
  }

  setReducedMotion(reduced: boolean): void {
    if (reduced === this.reduced) return;
    this.reduced = reduced;
    document.documentElement.classList.toggle('js-stars', !reduced);
    if (!reduced) {
      // Resume from wherever things are: put every star at its current blended target.
      this.placeAll();
      this.resume();
    } else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.drawStatic();
    }
    this.onScroll();
  }

  /** Scale the magnet force (e.g. half strength while a drawer is open). */
  setMagnetScale(s: number): void {
    this.magnetScale = s;
  }

  // ---------- layout ----------

  private measureViewport(): void {
    this.vw = document.documentElement.clientWidth || window.innerWidth;
    this.vh = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${this.vw}px`;
    this.canvas.style.height = `${this.vh}px`;
    this.r.resize(this.vw, this.vh, this.dpr);
  }

  private measureSections(): void {
    const sy = window.scrollY;
    for (const s of this.secs) {
      const r = s.el.getBoundingClientRect();
      const ir = s.inner.getBoundingClientRect();
      s.top = r.top + sy;
      s.height = r.height;
      s.innerDx = ir.left;
      s.innerDy = ir.top - r.top;
      if (s.fig) {
        const f = s.fig.getBoundingClientRect();
        const size = Math.min(f.width, f.height);
        s.box.x = f.left + (f.width - size) / 2;
        s.box.y = f.top - r.top + (f.height - size) / 2;
        s.box.scale = size / 400;
      }
    }
  }

  /**
   * Assign index ranges and targets. Free sky stars take indices [0, sky) and sections
   * follow in order (text stars, then diagram stars), so a section that changes size only
   * shifts indices after it — and because homes, thresholds and positions are per index,
   * stars at home never move.
   */
  private layout(initial: boolean): void {
    const e = this.e;
    // Same width (a tile opened, fonts settled): keep every section's star counts so index
    // ranges never shift and stars elsewhere on the page stay put.
    const keep = !initial && !this.widthChanged;
    this.widthChanged = false;
    const sy = window.scrollY;
    let i = 0;
    for (; i < BUDGET.sky; i++) {
      e.sec[i] = -1;
      this.group[i] = 0;
    }
    this.secs.forEach((s, si) => {
      const plan = s.sample ? (keep ? planSection(s.sample, 1000 + si, s.count) : planSection(s.sample, 1000 + si)) : null;
      const count = Math.min(plan?.count ?? 0, e.max - i);
      // Text that is showing as DOM hides its stars; move them straight to their new spots
      // instead of letting them fly there in view.
      const snap = !initial && (s.solid > TUNE.solidAt || s.leaving);
      s.start = i;
      s.count = count;
      for (let q = 0; q < count; q++, i++) {
        e.sec[i] = si;
        e.tx[i] = plan!.tx[q];
        e.ty[i] = plan!.ty[q];
        this.group[i] = plan!.group[q];
        if (snap) this.placeAt(i, [e.tx[i], e.ty[i] + s.top - sy]);
      }
      s.dStart = i;
      const dPlan = s.scene && s.box.scale > 0 ? planDiagram(s.scene, s.box.scale, 2000 + si, this.d, i, e.max - i) : 0;
      s.dCount = keep ? Math.min(dPlan, s.dCount) : dPlan;
      for (let q = 0; q < s.dCount; q++, i++) {
        e.sec[i] = si;
        this.group[i] = G_DIAGRAM;
      }
      s.live = false;
      if (s.scene) this.updateDiagram(s, performance.now() / 1000);
    });
    const oldN = this.n;
    this.n = i;
    if (this.points.length < this.n * 4) this.points = new Float32Array(this.n * 4);
    if (initial) this.placeAll();
    else for (let q = oldN; q < this.n; q++) this.placeAt(q, this.homeXY(q));
  }

  private updateDiagram(s: SectionState, t: number): void {
    if (!s.scene || !s.dCount) return;
    const e = this.e;
    updateDiagram(s.scene, t, s.box, this.d, s.dStart, s.dCount, e.tx, e.ty, e.posX, e.posY, e.ease, s.live);
    s.live = true;
  }

  private homeXY(i: number): [number, number] {
    const par = this.reduced ? 0 : window.scrollY * TUNE.parallax;
    return [this.e.homeX[i] * this.vw, wrap(this.e.homeY[i] * this.vh - par, this.vh)];
  }

  private placeAt(i: number, [x, y]: [number, number]): void {
    this.e.posX[i] = x;
    this.e.posY[i] = y;
    this.e.velX[i] = 0;
    this.e.velY[i] = 0;
  }

  /** Put every star exactly where the current scroll position says it should be. */
  private placeAll(): void {
    const sy = window.scrollY;
    this.lastSy = sy;
    const e = this.e;
    for (const s of this.secs) s.v = visibility(s.top - sy, s.height, this.vh);
    for (let i = 0; i < this.n; i++) {
      let [x, y] = this.homeXY(i);
      const si = e.sec[i];
      e.ease[i] = 0;
      if (si >= 0) {
        const s = this.secs[si];
        const a = assembly(s.v, e.seedS[i]);
        x += (e.tx[i] - x) * a;
        y += (e.ty[i] + s.top - sy - y) * a;
        e.ease[i] = a;
      }
      this.placeAt(i, [x, y]);
    }
  }

  private scheduleResample(delay: number): void {
    clearTimeout(this.resampleTimer);
    this.resampleTimer = window.setTimeout(() => {
      if (!this.dirty.size) return;
      this.measureSections();
      for (const i of this.dirty) if (this.secs[i].dissolve) this.secs[i].sample = sampleSection(this.secs[i].el);
      this.dirty.clear();
      this.layout(false);
      if (this.reduced) this.drawStatic();
      this.wake();
    }, delay);
  }

  // ---------- events ----------

  private onResize = (): void => {
    this.measureViewport();
    this.measureSections();
    const w = this.vw;
    if (w !== this.lastWidth) {
      this.lastWidth = w;
      this.widthChanged = true;
      for (let i = 0; i < this.secs.length; i++) this.dirty.add(i);
      this.scheduleResample(200);
    }
    if (this.reduced) this.drawStatic();
    this.wake();
  };

  private onScroll = (): void => {
    this.wake();
    // Content moves under a still pointer: re-check what it's over.
    if (this.ptr.on) this.ptr.ui = this.overUi(document.elementFromPoint(this.ptr.x, this.ptr.y));
    if (this.reduced) {
      const sy = window.scrollY;
      this.cb.onVisibility(this.secs.map((s) => visibility(s.top - sy, s.height, this.vh)));
    }
  };

  private onPointer = (ev: PointerEvent): void => {
    this.ptr.x = ev.clientX;
    this.ptr.y = ev.clientY;
    // Mouse and pen hover attract; a finger attracts only while it is down.
    this.ptr.on = ev.pointerType !== 'touch' || ev.type === 'pointerdown' || ev.buttons > 0;
    this.ptr.ui = this.overUi(ev.target);
    this.wake();
  };

  private onPointerEnd = (ev: Event): void => {
    if (ev.type === 'pointerup' && (ev as PointerEvent).pointerType !== 'touch') return;
    this.ptr.on = false;
    this.ptr.x = this.ptr.y = -9999;
    this.wake();
  };

  private isLeaving(s: SectionState, off: number): boolean {
    return s.enterOnly && off + s.height / 2 < this.vh / 2;
  }

  private overUi(t: EventTarget | null): boolean {
    return t instanceof Element && t.closest(INTERACTIVE) !== null;
  }

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else {
      this.resume();
    }
  };

  private wake(): void {
    this.activeUntil = performance.now() + 3000;
  }

  private resume(): void {
    if (this.reduced) {
      this.drawStatic();
      this.onScroll();
      return;
    }
    if (this.raf) return;
    this.last = performance.now();
    this.lastSy = window.scrollY;
    this.raf = requestAnimationFrame(this.tick);
  }

  // ---------- frame ----------

  private tick = (t: number): void => {
    this.raf = requestAnimationFrame(this.tick);
    this.frame++;
    // Drop to ~30 fps once nothing has moved for 3 s.
    if (t > this.activeUntil && this.frame % 2) return;
    const dt = Math.min(Math.max((t - this.last) / 1000, 0), 1 / 30);
    this.last = t;

    const sy = window.scrollY;
    const dsy = sy - this.lastSy;
    this.lastSy = sy;
    const e = this.e;
    const vis: number[] = [];
    let transitioning = false;
    for (let si = 0; si < this.secs.length; si++) {
      const s = this.secs[si];
      const off = s.top - sy;
      s.v = visibility(off, s.height, this.vh);
      s.leaving = this.isLeaving(s, off);
      s.solid = s.leaving ? 1 : s.v > TUNE.solidAt ? Math.min(1, s.solid + dt * TUNE.solidRate) : 0;
      if ((s.v > 0 && s.v < 1) || (s.solid > 0 && s.solid < 1)) transitioning = true;
      // Animated diagrams only run while their section is on stage.
      if (s.v > 0 && s.scene) {
        this.updateDiagram(s, t / 1000);
        transitioning = true;
      } else {
        s.live = false;
      }
      e.secOff[si] = off;
      e.secVis[si] = s.v;
      vis.push(s.v);
    }
    if (transitioning) this.wake();

    const mag = this.ptr.on && !this.ptr.ui;
    const px = this.ptr.x;
    const py = this.ptr.y;
    e.step({
      n: this.n, dt, w: this.vw, h: this.vh, par: sy * TUNE.parallax,
      px, py, mag, r: TUNE.radius, f: TUNE.force * this.magnetScale,
      kAsm: TUNE.kAssemble, kIdle: TUNE.kIdle, damp: Math.pow(TUNE.damping, dt * 60),
      dsy, parRate: TUNE.parallax,
    });

    const count = this.collect(t, sy, mag, px, py);
    this.r.draw(this.points, count);
    this.writeCss();
    this.cb.onVisibility(vis);
  };

  /** Decide which stars to draw and in what colour (DESIGN.md §3, §6.3, §6.6). */
  private collect(t: number, sy: number, mag: boolean, px: number, py: number): number {
    const e = this.e;
    const { group, size, cool, twRate, twPhase, points, d } = this;
    const { posX, posY, velX, velY, ease, sec, seedS, tx, ty } = e;
    const vw = this.vw + 4;
    const vh = this.vh + 4;
    const hole2 = HOLE * HOLE * 0.8;
    const ts = t * 0.001;
    let moving = false;
    let c = 0;
    for (let i = 0; i < this.n; i++) {
      const x = posX[i];
      const y = posY[i];
      const sp = velX[i] * velX[i] + velY[i] * velY[i];
      if (sp > 100) moving = true;
      if (x < -4 || y < -4 || x > vw || y > vh) continue;
      const si = sec[i];
      const a = ease[i];
      const g = group[i];
      if (si >= 0) {
        // Enter-only text past centre stays DOM; its stars wait out of sight.
        if (g >= G_HEAD && g <= G_BUTTON && this.secs[si].leaving) continue;
        // Solid text shows the DOM copy; skip its settled stars unless they're under the pointer.
        if (g >= G_HEAD && g <= G_BUTTON && this.secs[si].solid > TUNE.solidAt) {
          const gy = ty[i] + this.secs[si].top - sy;
          const ox = x - tx[i];
          const oy = y - gy;
          if (ox * ox + oy * oy < 9) {
            const hx = tx[i] - px;
            const hy = gy - py;
            if (!mag || hx * hx + hy * hy > hole2) continue;
          }
        }
        // Hidden until needed: most section stars at home are invisible.
        if (a < 0.02 && seedS[i] > BUDGET.alwaysVisible && sp < 400) continue;
        // Diagram shapes that are switched off in the current frame of their animation.
        if (g === G_DIAGRAM && a >= 0.02 && d.hide[i]) continue;
      }
      let col: number;
      let z = size[i];
      if (g === G_DIAGRAM && a > 0.98) {
        col = sp > GOLD_SPEED2 ? C_GOLD : d.colour[i];
        if (d.big[i]) z = 1.9;
      } else if (sp > GOLD_SPEED2) {
        col = C_GOLD;
      } else if (a > 0.98) {
        col = g === G_BODY ? C_BODY : C_STAR;
      } else if (a > 0.02) {
        col = C_TRAVEL;
      } else {
        const tl = 0.5 + 0.5 * Math.sin(ts * twRate[i] + twPhase[i]);
        col = cool[i] ? C_COOL : tl > 0.75 ? C_PEAK : C_IDLE;
      }
      const o = c * 4;
      points[o] = x;
      points[o + 1] = y;
      points[o + 2] = z;
      points[o + 3] = col;
      c++;
    }
    if (moving) this.wake();
    return c;
  }

  /** Reduced motion: a static, sparse field — free sky stars and the always-visible subset, at home. */
  private drawStatic(): void {
    const e = this.e;
    let c = 0;
    if (this.points.length < this.n * 4) this.points = new Float32Array(this.n * 4);
    for (let i = 0; i < this.n; i++) {
      if (e.sec[i] >= 0 && e.seedS[i] > BUDGET.alwaysVisible) continue;
      const o = c * 4;
      this.points[o] = e.homeX[i] * this.vw;
      this.points[o + 1] = e.homeY[i] * this.vh;
      this.points[o + 2] = this.size[i];
      this.points[o + 3] = this.cool[i] ? C_COOL : C_IDLE;
      c++;
    }
    this.r.draw(this.points, c);
  }

  /** Push --solid, --v and the pointer hole into CSS for sections that changed. */
  private writeCss(): void {
    const sy = window.scrollY;
    const mag = this.ptr.on && !this.ptr.ui && !this.reduced;
    for (const s of this.secs) {
      const solid = Math.round(s.solid * 100) / 100;
      if (solid !== s.cssSolid) {
        s.el.style.setProperty('--solid', String(solid));
        s.cssSolid = solid;
      }
      const v = Math.round(s.v * 50) / 50;
      if (v !== s.cssV) {
        s.el.style.setProperty('--v', String(v));
        s.cssV = v;
      }
      const near = mag && s.dissolve && s.v > 0 && this.ptr.y > s.top - sy - HOLE && this.ptr.y < s.top - sy + s.height + HOLE;
      if (near) {
        s.inner.style.setProperty('--px', `${this.ptr.x - s.innerDx}px`);
        s.inner.style.setProperty('--py', `${this.ptr.y - (s.top - sy + s.innerDy)}px`);
        s.masked = true;
      } else if (s.masked) {
        s.inner.style.removeProperty('--px');
        s.inner.style.removeProperty('--py');
        s.masked = false;
      }
    }
  }
}

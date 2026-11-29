import { describe, expect, it } from 'vitest';
import { owner, sections } from './content';
import { scenes } from './diagrams';
import { escapeHtml, renderSite } from './render';

const html = renderSite(sections, scenes, owner);

describe('renderSite', () => {
  it('renders every section with its headline, subtitle and constellation', () => {
    expect(sections.map((s) => s.id)).toEqual([
      'home', 'equifax-sre', 'equifax-intern', 'wwt', 'research', 'resume-studio', 'codesnap', 'projects', 'about', 'contact',
    ]);
    for (const s of sections) {
      expect(html).toContain(`id="${s.id}"`);
      expect(html).toContain(escapeHtml(s.headline));
      if (s.subtitle) expect(html).toContain(escapeHtml(s.subtitle));
      expect(scenes[s.diagram], s.diagram).toBeDefined();
      expect(html).toContain(escapeHtml(s.diagramAlt));
    }
  });

  it('keeps every card, stat and bullet', () => {
    for (const s of sections) {
      for (const c of s.cards ?? []) {
        expect(html).toContain(escapeHtml(c.text));
        if (c.stat) expect(html).toContain(escapeHtml(c.stat));
        if (c.statLabel) expect(html).toContain(escapeHtml(c.statLabel));
        for (const d of c.details ?? []) expect(html).toContain(escapeHtml(d));
      }
    }
  });

  it('has the top bar, nav and copy-email button', () => {
    expect(html).toContain('class="brand"');
    for (const n of ['about', 'work', 'contact']) expect(html).toContain(`data-nav="${n}"`);
    expect(html).toContain('data-action="copy-email"');
    expect(html).toContain(`data-email="${owner.email}"`);
  });

  it('never mentions the next employer and ships no TODO copy', () => {
    expect(html).not.toMatch(/capital one/i);
    expect(html).not.toMatch(/TODO/);
  });

  it('keeps every scene stable over time and inside the box', () => {
    for (const [key, scene] of Object.entries(scenes)) {
      const shape = (t: number) => scene.prims(t).map((p) => (p.k === 'poly' ? `poly${p.pts.length}` : p.k));
      const base = shape(0);
      for (const t of [0.37, 1.9, 4.2, 7.7, 13.3, 61.5]) {
        expect(shape(t), `${key} @ ${t}s`).toEqual(base);
        for (const p of scene.prims(t)) {
          const xs = p.k === 'seg' ? [p.x1, p.x2] : p.k === 'poly' ? p.pts.filter((_, i) => i % 2 === 0) : p.k === 'arc' ? [p.cx] : [p.x];
          const ys = p.k === 'seg' ? [p.y1, p.y2] : p.k === 'poly' ? p.pts.filter((_, i) => i % 2 === 1) : p.k === 'arc' ? [p.cy] : [p.y];
          for (const v of [...xs, ...ys]) {
            expect(Number.isFinite(v), `${key} finite`).toBe(true);
            expect(v, `${key} @ ${t}s in box`).toBeGreaterThan(-20);
            expect(v, `${key} @ ${t}s in box`).toBeLessThan(420);
          }
        }
      }
    }
  });
});

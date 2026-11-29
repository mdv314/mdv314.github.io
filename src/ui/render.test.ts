import { describe, expect, it } from 'vitest';
import { sections, owner } from '../content';
import { illustrations } from '../illustrations';
import { diagrams } from '../sections/diagrams';
import type { IllustrationFn, Section } from '../types';
import { renderSite } from './render';

describe('site content and renderSite', () => {
  it('starts with home and ends with contact', () => {
    expect(sections.length).toBeGreaterThanOrEqual(3);
    expect(sections[0].id).toBe('home');
    expect(sections[sections.length - 1].id).toBe('contact');
  });

  it('keeps owner email intact, omits phone numbers, and renders rail + shell', () => {
    expect(owner.email).toBe('maanavdamaraju@gmail.com');
    const html = renderSite(sections, illustrations);
    expect(html).not.toMatch(/TODO/i);
    expect(html).toContain('header class="topbar"');
    expect(html).toContain('data-group="0"');
    expect(html).toContain('data-group="1"');
    expect(html).toContain('data-group="2"');
    expect(html).toContain('<main class="text-layer"');
    expect(html).toContain('class="sec is-active" id="home"');
    expect(html).toContain('<nav class="rail" aria-label="Sections">');
    for (const section of sections) {
      expect(html).toContain(`data-rail-for="${section.id}"`);
    }
    expect(html).toContain('data-rail-for="home" aria-current="true"');
    expect(html).toContain('data-action="copy-email"');
    expect(html).toContain('SRE · St. Louis');
    expect(html).toContain('class="topbar-menu-btn"');
    expect(html).toContain('id="mobile-nav-sheet"');
    expect(html).toContain(
      '<h2 class="sec-headline" data-group="3">Site Reliability Engineer</h2>\n' +
      '    <p class="sec-context" data-group="4">Equifax Workforce Solutions · Feb 2026–Present</p>'
    );
    expect(html).toContain('data-rail-for="equifax-sre" aria-label="Site Reliability Engineer"');
    expect(html).toContain('<span class="nav-sheet-meta">Equifax Workforce Solutions · Feb 2026–Present</span>');
    expect(html).toContain('<details class="tile additional-work" data-group="7">\n  <summary>Also</summary>');

  });

  it('resolves every card illustration and section diagram', () => {
    for (const section of sections) {
      for (const card of section.cards ?? []) {
        expect(typeof illustrations[card.illustration]).toBe('function');
        const svg = illustrations[card.illustration]();
        expect(svg).toContain('<svg');
      }
      expect(typeof diagrams[section.diagram]).toBe('function');
    }
  });

  it('renders expandable tiles and dynamic work href for 10-section layout', () => {
    const mockIllus: Record<string, IllustrationFn> = {
      'test/icon': () => '<svg viewBox="0 0 120 80"><circle cx="60" cy="40" r="20" /></svg>',
    };
    const mockSections: Section[] = [
      {
        id: 'home',
        navGroup: 'home',
        headline: 'I keep systems up.',
        subtitle: 'SRE today.',
        button: { label: 'See the work', href: '#equifax-sre' },
        diagram: 'home',
        diagramAlt: 'Service cluster',
      },
      {
        id: 'equifax-sre',
        navGroup: 'work',
        eyebrow: 'Equifax · SRE',
        headline: 'Reliability at scale.',
        subtitle: 'Six chapters of platform work.',
        button: { label: 'Next', href: '#contact' },
        cards: Array.from({ length: 6 }, (_, i) => ({
          id: `tile-${i + 1}`,
          illustration: 'test/icon',
          title: `Chapter ${i + 1}`,
          stat: `${i + 1}x`,
          statLabel: 'impact',
          text: 'Short summary under ninety chars.',
          details: ['First detail sentence.', 'Second detail sentence.'],
        })),
        diagram: 'equifax-sre',
        diagramAlt: 'Cluster diagram',
      },
      {
        id: 'contact',
        navGroup: 'contact',
        headline: 'Say hi.',
        subtitle: 'maanavdamaraju@gmail.com',
        button: { label: 'Copy email', href: 'mailto:maanavdamaraju@gmail.com' },
        diagram: 'contact',
        diagramAlt: 'At sign',
      },
    ];

    const html = renderSite(mockSections, mockIllus);
    expect(html).toContain('class="topbar-link" data-group="1" href="#equifax-sre"');
    expect(html).toContain('class="cards cards--tiles"');
    expect(html).toContain('<details class="card tile" id="tile-1" data-group="7">');
    expect(html).toContain('<summary class="tile-summary">');
    expect(html).toContain('<h3 class="tile-title">Chapter 1</h3>');
    expect(html).toContain('<ul class="tile-details">');
    expect(html).toContain('<li>First detail sentence.</li>');
    expect(html).toContain('data-rail-for="equifax-sre"');
  });
});

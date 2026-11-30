import type { BulletCard, Section } from './types';
import { BOX, type Scene } from './diagrams/prims';
import { sceneSvg } from './diagrams';

/** Star groups encoded into the sampler (DESIGN.md §6.1): 3 heading, 4 body, 5 button, 6 lines, 7 nodes. */
const G_HEAD = 3;
const G_BODY = 4;
const G_BUTTON = 5;

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const lines = (...parts: (string | false | undefined | null)[]): string => parts.filter(Boolean).join('\n');

function renderDiagram(scene: Scene): string {
  return `<svg viewBox="0 0 ${BOX} ${BOX}" aria-hidden="true" focusable="false">${sceneSvg(scene)}</svg>`;
}

function renderCard(card: BulletCard): string {
  const stat = card.stat ? `<p class="card-stat" data-g="${G_HEAD}">${escapeHtml(card.stat)}</p>` : '';
  const statLabel = card.statLabel ? `<p class="card-label" data-g="${G_BODY}">${escapeHtml(card.statLabel)}</p>` : '';
  const title = card.title ? `<h3 class="card-title" data-g="${G_HEAD}">${escapeHtml(card.title)}</h3>` : '';
  const text = `<p class="card-text" data-g="${G_BODY}">${escapeHtml(card.text)}</p>`;

  if (card.details && card.details.length > 0) {
    const items = card.details.map((d) => `<li data-g="${G_BODY}">${escapeHtml(d)}</li>`).join('\n');
    return lines(
      `<details class="card card--tile" id="${escapeHtml(card.id)}">`,
      '<summary class="card-summary">',
      title,
      stat,
      statLabel,
      text,
      '<span class="card-toggle" aria-hidden="true"></span>',
      '</summary>',
      `<ul class="card-details">\n${items}\n</ul>`,
      '</details>',
    );
  }
  return lines(`<article class="card" id="${escapeHtml(card.id)}">`, title, stat, statLabel, text, '</article>');
}

function renderLinks(links: NonNullable<Section['links']>): string {
  const items = links
    .map((link) => {
      if (link.href === null) {
        return `<li><span class="text-link is-disabled" aria-disabled="true" title="Link coming soon" data-g="${G_BODY}">${escapeHtml(link.label)}</span></li>`;
      }
      const external = !link.href.startsWith('#');
      const rel = external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<li><a class="text-link" href="${escapeHtml(link.href)}"${rel} data-g="${G_BODY}">${escapeHtml(link.label)}</a></li>`;
    })
    .join('\n');
  return `<ul class="links">\n${items}\n</ul>`;
}

function renderButton(section: Section, email: string): string {
  if (!section.button) return '';
  const label = escapeHtml(section.button.label);
  if (section.id === 'contact') {
    return `<button type="button" class="pill" data-action="copy-email" data-email="${escapeHtml(email)}" data-g="${G_BUTTON}"><span class="pill-label">${label}</span></button>`;
  }
  return `<a class="pill" href="${escapeHtml(section.button.href)}" data-g="${G_BUTTON}"><span class="pill-label">${label} <span aria-hidden="true">→</span></span></a>`;
}

function renderSubtitle(section: Section): string {
  if (!section.subtitle) return '';
  const text = escapeHtml(section.subtitle);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(section.subtitle)) {
    return `<p class="sub sub--email"><a href="mailto:${text}" data-g="${G_BODY}">${text}</a></p>`;
  }
  return `<p class="sub" data-g="${G_BODY}">${text}</p>`;
}

function renderSection(section: Section, index: number, scenes: Record<string, Scene>, email: string): string {
  const tag = index === 0 ? 'h1' : 'h2';
  const hasCards = Boolean(section.cards?.length);
  const scene = scenes[section.diagram];
  const links = section.links?.length ? renderLinks(section.links) : '';
  const button = renderButton(section, email);
  const actions = links || button ? lines('<div class="actions">', links, button, '</div>') : '';

  const copy = lines(
    '<div class="sec-copy fade">',
    section.eyebrow && `<p class="eyebrow" data-g="${G_BODY}">${escapeHtml(section.eyebrow)}</p>`,
    `<${tag} class="headline" data-g="${G_HEAD}">${escapeHtml(section.headline)}</${tag}>`,
    renderSubtitle(section),
    !hasCards && actions,
    '</div>',
  );

  const figure = scene
    ? lines(
        `<figure class="sky-fig" data-diagram="${escapeHtml(section.diagram)}">`,
        renderDiagram(scene),
        `<figcaption class="sr-only">${escapeHtml(section.diagramAlt)}</figcaption>`,
        '</figure>',
      )
    : '';

  const cards = hasCards
    ? lines(
        `<div class="cards fade${section.cards!.some((c) => c.details?.length) ? ' cards--tiles' : ''}">`,
        section.cards!.map(renderCard).join('\n'),
        '</div>',
      )
    : '';

  return lines(
    `<section class="sec sec--${escapeHtml(section.id)}" id="${escapeHtml(section.id)}"${index === 0 ? ' data-dissolve' : index === 1 ? ' data-dissolve="enter"' : ''} data-nav-group="${section.navGroup}" aria-labelledby="${escapeHtml(section.id)}-h">`,
    '<div class="sec-inner">',
    '<div class="sec-head">',
    copy.replace(`<${tag} class="headline"`, `<${tag} id="${escapeHtml(section.id)}-h" class="headline"`),
    figure,
    '</div>',
    cards,
    hasCards && actions && `<div class="sec-foot fade">${actions}</div>`,
    '</div>',
    '</section>',
  );
}

export interface Owner {
  name: string;
  email: string;
}

export function renderSite(sections: Section[], scenes: Record<string, Scene>, owner: Owner): string {
  const firstWork = sections.find((s) => s.navGroup === 'work');
  const hrefFor = (group: Section['navGroup']) => {
    const s = group === 'work' ? firstWork : sections.find((x) => x.navGroup === group);
    return s ? `#${s.id}` : '#';
  };
  const navLink = (group: 'about' | 'work' | 'contact') =>
    `<a class="nav-link" data-nav="${group}" href="${hrefFor(group)}">${group}</a>`;

  const topbar = lines(
    '<header class="topbar">',
    `<a class="brand" href="#${sections[0]?.id ?? ''}">${escapeHtml(owner.name)}</a>`,
    '<nav class="nav" aria-label="Primary">',
    navLink('about'),
    navLink('work'),
    navLink('contact'),
    '</nav>',
    '</header>',
  );

  return lines(
    '<a class="skip" href="#main">Skip to content</a>',
    topbar,
    '<div class="progress" aria-hidden="true"><span class="progress-mark"></span></div>',
    '<main id="main">',
    sections.map((s, i) => renderSection(s, i, scenes, owner.email)).join('\n'),
    '</main>',
  );
}

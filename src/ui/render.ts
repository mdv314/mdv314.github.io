import type { BulletCard, IllustrationFn, Section } from '../types';

const PROJECT_HASHES = new Set([
  '#codesnap',
  '#connect',
  '#aria',
  '#foodsafe',
  '#shadow-scrim',
  '#resume-studio',
  '#claritas',
  '#more-projects',
]);

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderDetailList(items: string[]): string {
  return [
    '  <div class="tile-body">',
    '    <ul class="tile-details">',
    ...items.map((item) => `      <li>${escapeHtml(item)}</li>`),
    '    </ul>',
    '  </div>',
  ].join('\n');
}

function renderCard(
  card: BulletCard,
  illustrations: Record<string, IllustrationFn>
): string {
  const drawIllus = illustrations[card.illustration];
  const svg = drawIllus ? drawIllus() : '';

  if (card.details && card.details.length > 0) {
    const statValueHtml = card.stat
      ? `<span class="card-stat-value">${escapeHtml(card.stat)}</span>`
      : '';
    const titleHtml = card.title
      ? `<h3 class="tile-title">${escapeHtml(card.title)}</h3>`
      : '';
    const statLabelHtml = card.statLabel
      ? `<p class="card-stat-label">${escapeHtml(card.statLabel)}</p>`
      : '';

    return [
      `<details class="card tile" id="${escapeHtml(card.id)}" data-group="7">`,
      '  <summary class="tile-summary">',
      '    <div class="tile-top">',
      svg ? `      <div class="card-illus" aria-hidden="true">${svg}</div>` : '',
      statValueHtml ? `      ${statValueHtml}` : '',
      '      <span class="tile-toggle" aria-hidden="true"></span>',
      '    </div>',
      titleHtml ? `    ${titleHtml}` : '',
      statLabelHtml ? `    ${statLabelHtml}` : '',
      `    <p class="card-text">${escapeHtml(card.text)}</p>`,
      '  </summary>',
      renderDetailList(card.details),
      '</details>',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const titleHtml = card.title
    ? `<h3 class="card-title">${escapeHtml(card.title)}</h3>`
    : '';

  const statHtml = card.stat
    ? `<div class="card-stat"><span class="card-stat-value">${escapeHtml(card.stat)}</span>${
        card.statLabel
          ? `<span class="card-stat-label">${escapeHtml(card.statLabel)}</span>`
          : ''
      }</div>`
    : '';

  return [
    `<article class="card" id="${escapeHtml(card.id)}" data-group="7">`,
    svg ? `  <div class="card-illus" aria-hidden="true">${svg}</div>` : '',
    '  <div class="card-body">',
    titleHtml ? `    ${titleHtml}` : '',
    statHtml ? `    ${statHtml}` : '',
    `    <p class="card-text">${escapeHtml(card.text)}</p>`,
    '  </div>',
    '</article>',
  ]
    .filter(Boolean)
    .join('\n');
}

function renderWorkIndex(links: NonNullable<Section['links']>): string {
  const experience = links.filter((link) => !link.href || !PROJECT_HASHES.has(link.href));
  const projects = links.filter((link) => link.href && PROJECT_HASHES.has(link.href));

  const renderGroup = (title: string, items: typeof links): string => {
    const listItems = items
      .map((item) =>
        item.href
          ? `<li><a class="work-link" href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></li>`
          : `<li><span class="work-link is-disabled" aria-disabled="true">${escapeHtml(item.label)}</span></li>`
      )
      .join('\n        ');

    return [
      '  <div class="work-col">',
      `    <h3 class="work-col-title">${escapeHtml(title)}</h3>`,
      '    <ul class="work-list">',
      `        ${listItems}`,
      '    </ul>',
      '  </div>',
    ].join('\n');
  };

  return [
    '<div class="work-index" data-group="7">',
    renderGroup('Experience', experience),
    renderGroup('Projects', projects),
    '</div>',
  ].join('\n');
}

function renderLinks(links: NonNullable<Section['links']>): string {
  const items = links
    .map((link) => {
      if (link.href === null) {
        return `<li><span class="sec-link is-disabled" aria-disabled="true" title="Link coming soon">${escapeHtml(link.label)}</span></li>`;
      }
      const isInternal = link.href.startsWith('#');
      const relAttrs = isInternal ? '' : ' target="_blank" rel="noopener noreferrer"';
      return `<li><a class="sec-link" href="${escapeHtml(link.href)}"${relAttrs}>${escapeHtml(link.label)}</a></li>`;
    })
    .join('\n      ');

  return `<ul class="sec-links" data-group="7">\n      ${items}\n    </ul>`;
}

function renderSection(
  section: Section,
  index: number,
  illustrations: Record<string, IllustrationFn>
): string {
  const isFirst = index === 0;
  const headingTag = section.id === 'home' || isFirst ? 'h1' : 'h2';

  const eyebrowHtml = section.eyebrow
    ? `<p class="sec-eyebrow" data-group="4">${escapeHtml(section.eyebrow)}</p>`
    : '';

  const hasCards = Boolean(section.cards && section.cards.length > 0);
  const hasTiles = Boolean(
    section.cards?.some((card) => Boolean(card.details && card.details.length > 0))
  );
  const cardsClasses = ['cards'];
  if (hasCards) {
    if (hasTiles || section.cards!.length >= 6) {
      cardsClasses.push('cards--tiles');
      if (section.cards!.length === 4) cardsClasses.push('cards--headliners');
    } else if (section.cards!.length >= 3) {
      cardsClasses.push('cards--grid');
    }
    if (section.id === 'more-projects' || (!hasTiles && section.cards!.length >= 5)) {
      cardsClasses.push('cards--compact');
    }
  }

  const cardsHtml = hasCards
    ? `<div class="${cardsClasses.join(' ')}">\n${section.cards!
        .map((card) => renderCard(card, illustrations))
        .join('\n')}\n</div>`
    : '';

  const additionalWorkHtml = section.additionalWork?.length
    ? [
        '<details class="tile additional-work" data-group="7">',
        '  <summary>Also</summary>',
        renderDetailList(section.additionalWork),
        '</details>',
      ].join('\n')
    : '';

  const linksHtml =
    section.links && section.links.length > 0
      ? section.id === 'work'
        ? renderWorkIndex(section.links)
        : renderLinks(section.links)
      : '';

  const buttonHtml = section.button
    ? `<div class="sec-actions"><a class="pill" data-group="5" href="${escapeHtml(
        section.button.href
      )}"${section.id === 'contact' ? ' data-action="copy-email"' : ''}>${escapeHtml(
        section.button.label
      )}</a></div>`
    : '';

  return [
    `<section class="sec${isFirst ? ' is-active' : ''}" id="${escapeHtml(
      section.id
    )}" data-diagram="${escapeHtml(section.diagram)}" data-nav-group="${escapeHtml(
      section.navGroup
    )}">`,
    '  <div class="sec-copy">',
    eyebrowHtml ? `    ${eyebrowHtml}` : '',
    `    <${headingTag} class="sec-headline" data-group="3">${escapeHtml(
      section.headline
    )}</${headingTag}>`,
    section.context ? `    <p class="sec-context" data-group="4">${escapeHtml(section.context)}</p>` : '',
    section.subtitle ? `    <p class="sec-subtitle" data-group="4">${escapeHtml(section.subtitle)}</p>` : '',
    cardsHtml ? `    ${cardsHtml}` : '',
    additionalWorkHtml ? `    ${additionalWorkHtml}` : '',
    linksHtml ? `    ${linksHtml}` : '',
    buttonHtml ? `    ${buttonHtml}` : '',
    '  </div>',
    '  <div class="sec-visual">',
    `    <div class="diagram-slot"><span class="sr-only">${escapeHtml(
      section.diagramAlt
    )}</span></div>`,
    '  </div>',
    '</section>',
  ]
    .filter(Boolean)
    .join('\n');
}

function renderRail(sections: Section[]): string {
  const items = sections
    .map((section, index) => {
      const activeAttr = index === 0 ? ' aria-current="true"' : '';
      return [
        '    <li>',
        `      <a class="rail-link" href="#${escapeHtml(section.id)}" data-rail-for="${escapeHtml(
          section.id
        )}"${activeAttr} aria-label="${escapeHtml(section.headline)}">`,
        `        <span class="rail-label" aria-hidden="true">${escapeHtml(section.headline)}</span>`,
        '        <span class="rail-tick" aria-hidden="true"></span>',
        '      </a>',
        '    </li>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<nav class="rail" aria-label="Sections">',
    '  <ul class="rail-list">',
    items,
    '  </ul>',
    '</nav>',
  ].join('\n');
}

export function renderSite(
  sections: Section[],
  illustrations: Record<string, IllustrationFn>
): string {
  const firstWorkSection =
    sections.find((section) => section.id === 'work') ??
    sections.find((section) => section.navGroup === 'work');
  const workHref = firstWorkSection ? `#${firstWorkSection.id}` : '#equifax-sre';
  const aboutHref = sections.some((section) => section.id === 'about') ? '#about' : workHref;
  const contactHref = sections.some((section) => section.id === 'contact') ? '#contact' : workHref;

  const topbar = [
    '<header class="topbar">',
    '  <a class="topbar-brand" data-group="0" href="#home">Maanav Damaraju</a>',
    '  <nav class="topbar-nav" aria-label="Primary">',
    `    <a class="topbar-link" data-group="1" href="${escapeHtml(workHref)}">work</a>`,
    `    <a class="topbar-link" data-group="2" href="${escapeHtml(contactHref)}">contact</a>`,
    '  </nav>',
    '  <button type="button" class="topbar-menu-btn" aria-expanded="false" aria-controls="mobile-nav-sheet">menu</button>',
    '</header>',
  ].join('\n');

  const sheetSections = sections
    .map((section) => {
      const context = section.context ?? section.eyebrow;
      const meta = context ? `<span class="nav-sheet-meta">${escapeHtml(context)}</span>` : '';
      return [
        '      <li>',
        `        <a class="nav-sheet-item" href="#${escapeHtml(section.id)}" data-sheet-section="${escapeHtml(section.id)}">`,
        `          <span class="nav-sheet-item-title">${escapeHtml(section.headline)}</span>`,
        meta ? `          ${meta}` : '',
        '        </a>',
        '      </li>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const navSheet = [
    '<div class="nav-sheet" id="mobile-nav-sheet" role="dialog" aria-modal="true" aria-label="Site navigation" hidden>',
    '  <div class="nav-sheet-inner">',
    '    <div class="nav-sheet-head">',
    '      <span class="nav-sheet-title">Maanav Damaraju</span>',
    '      <button type="button" class="nav-sheet-close" aria-label="Close navigation menu">close</button>',
    '    </div>',
    '    <nav class="nav-sheet-primary" aria-label="Primary sections">',
    `      <a class="nav-sheet-primary-link" href="${escapeHtml(workHref)}" data-sheet-group="work">work</a>`,
    `      <a class="nav-sheet-primary-link" href="${escapeHtml(aboutHref)}" data-sheet-group="about">about</a>`,
    `      <a class="nav-sheet-primary-link" href="${escapeHtml(contactHref)}" data-sheet-group="contact">contact</a>`,
    '    </nav>',
    '    <div class="nav-sheet-list-wrap">',
    '      <p class="nav-sheet-label">All sections</p>',
    '      <ul class="nav-sheet-sections">',
    sheetSections,
    '      </ul>',
    '    </div>',
    '  </div>',
    '</div>',
  ].join('\n');

  const sectionsHtml = sections
    .map((section, index) => renderSection(section, index, illustrations))
    .join('\n');

  const railHtml = renderRail(sections);

  // TODO(owner): confirm status line wording ("SRE · St. Louis")
  const statusLine =
    '<div class="status-line" aria-label="Status: SRE · St. Louis"><span class="status-dot" aria-hidden="true"></span><span>SRE · St. Louis</span></div>';

  return [
    topbar,
    '<main class="text-layer" id="main">',
    sectionsHtml,
    '</main>',
    railHtml,
    statusLine,
    navSheet,
  ].join('\n');
}

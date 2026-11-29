import type { IllustrationFn } from '../types';

const wrapSvg = (body: string): string =>
  `<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const illustrations: Record<string, IllustrationFn> = {
  'early/sre-intern-4gs': () =>
    wrapSvg(
      `<path d="M22 33a12 12 0 1 1 20 0"/><path d="M32 25l6-5"/><circle cx="32" cy="25" r="2"/>` +
        `<path d="M78 33a12 12 0 1 1 20 0"/><path d="M88 25l-6-4"/><circle cx="88" cy="25" r="2"/>` +
        `<path d="M22 68a12 12 0 1 1 20 0"/><path d="M32 60l7 2"/><circle cx="32" cy="60" r="2"/>` +
        `<path d="M78 68a12 12 0 1 1 20 0"/><path class="flare" d="M88 60l8-6"/><circle cx="88" cy="60" r="2"/>`,
    ),

  'early/sre-intern-noise': () =>
    wrapSvg(
      `<path d="M8 40l6-22 6 38 6-30 6 24 6-14 6 8"/>` +
        `<path d="M46 18l16 14v16l-16 14z"/>` +
        `<path d="M62 40h18l4-8 4 8h24"/>` +
        `<circle class="flare" cx="84" cy="32" r="2.5"/>`,
    ),

  'early/sre-intern-jenkins': () =>
    wrapSvg(
      `<rect x="10" y="28" width="22" height="24" rx="4"/>` +
        `<path d="M16 36h10M16 44h6"/>` +
        `<path d="M32 40h14"/><path d="M42 36l4 4-4 4"/>` +
        `<rect x="49" y="28" width="22" height="24" rx="4"/>` +
        `<circle cx="60" cy="40" r="5"/>` +
        `<path d="M71 40h14"/><path d="M81 36l4 4-4 4"/>` +
        `<rect x="88" y="28" width="22" height="24" rx="4"/>` +
        `<path class="flare" d="M92 42h4l3-7 3 12 3-5h3"/>`,
    ),

  'early/sre-intern-chatbot': () =>
    wrapSvg(
      `<path d="M14 18h46a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H34l-10 10v-10H14a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z"/>` +
        `<path d="M22 30l6 5-6 5M34 40h12"/>` +
        `<path d="M66 35h14"/>` +
        `<rect x="80" y="18" width="30" height="44" rx="3"/>` +
        `<path d="M87 28h16M87 36h16M87 44h11"/>` +
        `<circle class="flare" cx="56" cy="27" r="2.5"/>`,
    ),

  'early/sre-intern-slos': () =>
    wrapSvg(
      `<circle cx="44" cy="40" r="24"/>` +
        `<circle cx="44" cy="40" r="14"/>` +
        `<circle cx="44" cy="40" r="4"/>` +
        `<path d="M76 22h32v36H76z"/>` +
        `<path d="M82 32h20M82 40h14"/>` +
        `<path class="flare" d="M44 40l26-18M64 21l6 1-2 6"/>`,
    ),

  'early/wwt-platform': () =>
    wrapSvg(
      `<rect x="14" y="18" width="30" height="40" rx="3"/>` +
        `<path d="M20 28h18M20 36h18M20 44h12"/>` +
        `<path d="M44 38h18"/><path d="M58 34l4 4-4 4"/>` +
        `<path d="M84 16l22 8v16c0 14-9 22-22 26-13-4-22-12-22-26V24l22-8z"/>` +
        `<path class="flare" d="M76 39l6 6 12-13"/>`,
    ),

  'early/wwt-retrieval': () =>
    wrapSvg(
      `<ellipse cx="26" cy="24" rx="14" ry="5"/>` +
        `<path d="M12 24v32c0 2.8 6.3 5 14 5s14-2.2 14-5V24"/>` +
        `<path d="M12 40c0 2.8 6.3 5 14 5s14-2.2 14-5"/>` +
        `<circle cx="70" cy="20" r="4"/><circle cx="102" cy="24" r="4"/>` +
        `<circle cx="84" cy="42" r="4"/><circle cx="68" cy="60" r="4"/><circle cx="104" cy="58" r="4"/>` +
        `<path d="M74 21l24 3M72 24l10 14M99 27L87 39M81 45L71 57M88 44l13 11"/>` +
        `<path class="flare" d="M40 36l40 5"/>`,
    ),

  'early/wwt-workflow': () =>
    wrapSvg(
      `<path d="M12 20c14 0 12 20 26 20s12-20 24-20"/>` +
        `<path d="M12 40c16 0 14-18 26-18s10 38 24 38"/>` +
        `<path d="M12 60c14 0 14-12 26-12s12-8 24-8"/>` +
        `<path d="M68 24h36M68 40h36M68 56h36"/>` +
        `<path class="flare" d="M98 34l8 6-8 6"/>`,
    ),

  'early/research-pinn-memory': () =>
    wrapSvg(
      `<circle cx="20" cy="24" r="4"/><circle cx="20" cy="40" r="4"/><circle cx="20" cy="56" r="4"/>` +
        `<circle cx="52" cy="30" r="4"/><circle cx="52" cy="50" r="4"/>` +
        `<circle cx="84" cy="40" r="5"/>` +
        `<path d="M24 24l24 6M24 40l24-10M24 40l24 10M24 56l24-6M56 30l23 8M56 50l23-8"/>` +
        `<path class="flare" d="M84 35c0-17-32-20-32-9"/>` +
        `<path d="M90 40h20M96 48c4-12 10-12 14-2"/>`,
    ),

  'early/research-hpc-bench': () =>
    wrapSvg(
      `<rect x="12" y="18" width="32" height="12" rx="2"/>` +
        `<rect x="12" y="34" width="32" height="12" rx="2"/>` +
        `<rect x="12" y="50" width="32" height="12" rx="2"/>` +
        `<path d="M18 24h8M18 40h8M18 56h8"/>` +
        `<path d="M56 16v48h52"/>` +
        `<path d="M62 24c10 14 22 20 42 22"/>` +
        `<path class="flare" d="M62 26c8 22 18 30 42 32"/>`,
    ),

  'early/research-burgers-gcae': () =>
    wrapSvg(
      `<path d="M14 18l30 16v12L14 62z"/>` +
        `<path d="M106 18L76 34v12l30 16z"/>` +
        `<circle cx="24" cy="30" r="2"/><circle cx="24" cy="50" r="2"/><circle cx="34" cy="40" r="2"/>` +
        `<path d="M24 30l10 10-10 10M24 30v20"/>` +
        `<circle class="flare" cx="60" cy="40" r="6"/>` +
        `<path d="M44 40h10M66 40h10"/>` +
        `<path d="M84 52c8-2 10-20 16-24"/>`,
    ),

  'early/research-mgno': () =>
    wrapSvg(
      `<circle cx="20" cy="58" r="3"/><circle cx="42" cy="58" r="3"/><circle cx="64" cy="58" r="3"/><circle cx="86" cy="58" r="3"/><circle cx="104" cy="58" r="3"/>` +
        `<circle cx="31" cy="38" r="4"/><circle cx="75" cy="38" r="4"/>` +
        `<circle cx="53" cy="18" r="5"/>` +
        `<path d="M20 55l11-13M42 55l-11-13M64 55l11-13M86 55l-11-13M104 55L75 42"/>` +
        `<path d="M31 34l18-13M75 34L57 21"/>` +
        `<path class="flare" d="M20 55C34 22 72 22 104 55"/>`,
    ),

  'early/about-omscs': () =>
    wrapSvg(
      `<path d="M12 28l24-10 24 10-24 10-24-10z"/>` +
        `<path d="M22 33v13c0 4 6 7 14 7s14-3 14-7V33"/>` +
        `<path d="M56 30v16"/>` +
        `<path d="M68 60h40M68 20v40"/>` +
        `<path d="M72 52l10-10 8 5 14-18"/>` +
        `<circle class="flare" cx="104" cy="29" r="3"/>`,
    ),

  'early/about-mst': () =>
    wrapSvg(
      `<path d="M18 62V26l22-10 22 10v36"/>` +
        `<path d="M12 62h56M28 62V44a12 12 0 0 1 24 0v18"/>` +
        `<path d="M78 22h-6v36h6M102 22h6v36h-6"/>` +
        `<path d="M84 32h12M84 40h12M84 48h12"/>` +
        `<circle class="flare" cx="40" cy="26" r="3"/>`,
    ),

  'early/about-skills': () =>
    wrapSvg(
      `<rect x="14" y="14" width="92" height="52" rx="5"/>` +
        `<path d="M14 26h92"/>` +
        `<circle cx="22" cy="20" r="1.5"/><circle cx="29" cy="20" r="1.5"/><circle cx="36" cy="20" r="1.5"/>` +
        `<path d="M26 38l8 6-8 6"/>` +
        `<path class="flare" d="M40 50h14"/>` +
        `<rect x="64" y="34" width="32" height="7" rx="2"/>` +
        `<rect x="64" y="45" width="32" height="7" rx="2"/>`,
    ),
};

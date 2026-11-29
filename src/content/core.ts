import type { Section } from '../types';

export const sections: Section[] = [
  {
    id: 'home',
    navGroup: 'home',
    headline: 'I keep systems up.',
    subtitle: 'Site reliability engineer at Equifax Workforce Solutions.',
    button: { label: 'See the work', href: '#equifax-sre' },
    diagram: 'home',
    diagramAlt: 'A small four-star constellation that drifts gently while a shooting star crosses it.',
  },
  {
    id: 'contact',
    navGroup: 'contact',
    eyebrow: 'Contact',
    headline: 'Say hi.',
    subtitle: 'maanavdamaraju@gmail.com',
    button: { label: 'Copy email', href: '#home' },
    links: [
      /* TODO(owner) */
      { label: 'GitHub', href: null },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/maanavdamaraju' },
      /* TODO(owner) */
      { label: 'Resume PDF', href: null },
    ],
    diagram: 'contact',
    diagramAlt: 'A five-star constellation sending rings outward from its brightest star.',
  },
];

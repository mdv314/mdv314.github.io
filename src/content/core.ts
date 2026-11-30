import type { Section } from '../types';

export const sections: Section[] = [
  {
    id: 'home',
    navGroup: 'home',
    eyebrow: 'Infrastructure software engineering',
    headline: 'Maanav',
    subtitle: 'SRE at Equifax · M.S. CS at Georgia Tech',
    button: { label: 'See the work', href: '#equifax-sre' },
    diagram: 'zeta',
    diagramAlt: 'The Riemann zeta function on the critical line, tracing loops through the complex plane and passing through the origin at each zero.',
  },
  {
    id: 'contact',
    navGroup: 'contact',
    eyebrow: 'Contact',
    headline: 'Say hi.',
    subtitle: 'maanavdamaraju@gmail.com',
    button: { label: 'Copy email', href: '#home' },
    links: [
      { label: 'GitHub', href: 'https://github.com/mdv314' },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/maanavdamaraju' },
    ],
    diagram: 'contact',
    diagramAlt: 'A continuous Fourier transform: a signal wound around a circle at a sweeping frequency, its centre of mass tracing out a spectrum that peaks at each component frequency.',
  },
];

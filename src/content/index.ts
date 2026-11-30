import type { Section } from '../types';
import { sections as coreSections } from './core';
import { sections as sreASections } from './sre-a';
import { sections as sreBSections } from './sre-b';
import { sections as earlySections } from './early';
import { sections as projectsSections } from './projects';

const coreById = new Map(coreSections.map((section) => [section.id, section]));
const earlyById = new Map(earlySections.map((section) => [section.id, section]));

const pick = (map: Map<string, Section>, ids: string[]): Section[] =>
  ids.map((id) => map.get(id)).filter((s): s is Section => Boolean(s));

export const sections: Section[] = [
  ...pick(coreById, ['home']),
  ...sreASections,
  ...sreBSections,
  ...pick(earlyById, ['equifax-intern', 'wwt', 'research']),
  ...projectsSections,
  ...pick(earlyById, ['about']),
  ...pick(coreById, ['contact']),
];

export const owner = {
  name: 'Maanav',
  email: 'maanavdamaraju@gmail.com',
  linkedin: 'https://linkedin.com/in/maanavdamaraju',
  github: 'https://github.com/mdv314' as string | null,
};

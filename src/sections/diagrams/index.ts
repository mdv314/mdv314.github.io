import type { DiagramFn } from '../../types';
import { diagrams as coreDiagrams } from './core';
import { diagrams as sreADiagrams } from './sre-a';
import { diagrams as sreBDiagrams } from './sre-b';
import { diagrams as earlyDiagrams } from './early';
import { diagrams as projectsDiagrams } from './projects';

export const diagrams: Record<string, DiagramFn> = {
  ...coreDiagrams,
  ...sreADiagrams,
  ...sreBDiagrams,
  ...earlyDiagrams,
  ...projectsDiagrams,
};

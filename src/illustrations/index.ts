import type { IllustrationFn } from '../types';
import { illustrations as coreIllustrations } from './core';
import { illustrations as sreAIllustrations } from './sre-a';
import { illustrations as sreBIllustrations } from './sre-b';
import { illustrations as earlyIllustrations } from './early';
import { illustrations as projectsIllustrations } from './projects';

export const illustrations: Record<string, IllustrationFn> = {
  ...coreIllustrations,
  ...sreAIllustrations,
  ...sreBIllustrations,
  ...earlyIllustrations,
  ...projectsIllustrations,
};

import { TrackId } from './types';

export interface TrackTheme {
  surfaceBg: string;
  surfaceBorder: string;
  inkColor: string;
  barColor: string;
  worldLabel: string;
  chapterNum: string;
  inkName: string;
}

export const TRACK_THEMES: Record<TrackId, TrackTheme> = {
  'python-basics': {
    surfaceBg: 'var(--sage-container)',
    surfaceBorder: 'var(--sage-border)',
    inkColor: 'var(--sage-ink)',
    barColor: 'var(--sage-primary)',
    worldLabel: 'Python Meadow',
    chapterNum: '01',
    inkName: 'Botanical Emerald',
  },
  'data-handling': {
    surfaceBg: 'var(--indigo-container)',
    surfaceBorder: 'var(--accent-border)',
    inkColor: 'var(--indigo-ink)',
    barColor: 'var(--accent-primary)',
    worldLabel: 'Data Orchard',
    chapterNum: '02',
    inkName: 'Cobalt Blueprint',
  },
  statistics: {
    surfaceBg: 'var(--sand-container)',
    surfaceBorder: 'var(--sand-border)',
    inkColor: 'var(--sand-ink)',
    barColor: 'var(--sand-primary)',
    worldLabel: 'Signal Cove',
    chapterNum: '03',
    inkName: 'Ochre Highlight',
  },
  'machine-learning': {
    surfaceBg: 'var(--coral-container)',
    surfaceBorder: 'var(--coral-border)',
    inkColor: 'var(--coral-ink)',
    barColor: 'var(--coral-primary)',
    worldLabel: 'Model Workshop',
    chapterNum: '04',
    inkName: 'Vermilion Stamp',
  },
  'deep-learning': {
    surfaceBg: 'var(--indigo-container)',
    surfaceBorder: 'var(--accent-border)',
    inkColor: 'var(--indigo-ink)',
    barColor: 'var(--accent-primary)',
    worldLabel: 'Neural Canopy',
    chapterNum: '05',
    inkName: 'Cobalt Blueprint',
  },
  projects: {
    surfaceBg: 'var(--sage-container)',
    surfaceBorder: 'var(--sage-border)',
    inkColor: 'var(--sage-ink)',
    barColor: 'var(--sage-primary)',
    worldLabel: 'Maker Studio',
    chapterNum: '06',
    inkName: 'Botanical Emerald',
  },
};

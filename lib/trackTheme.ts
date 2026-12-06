import { TrackId } from './types';

export interface TrackTheme {
  surfaceBg: string;
  surfaceBorder: string;
  inkColor: string;
  barColor: string;
  worldLabel: string;
}

export const TRACK_THEMES: Record<TrackId, TrackTheme> = {
  'python-basics': {
    surfaceBg: 'var(--sage-container)',
    surfaceBorder: 'var(--sage-border)',
    inkColor: 'var(--sage-ink)',
    barColor: 'var(--sage-primary)',
    worldLabel: 'World 1 · Python Meadow',
  },
  'data-handling': {
    surfaceBg: 'var(--indigo-container)',
    surfaceBorder: 'var(--accent-border)',
    inkColor: 'var(--indigo-ink)',
    barColor: 'var(--accent-primary)',
    worldLabel: 'World 2 · Data Orchard',
  },
  statistics: {
    surfaceBg: 'var(--sand-container)',
    surfaceBorder: 'var(--sand-border)',
    inkColor: 'var(--sand-ink)',
    barColor: 'var(--sand-primary)',
    worldLabel: 'World 3 · Signal Cove',
  },
  'machine-learning': {
    surfaceBg: 'var(--coral-container)',
    surfaceBorder: 'var(--coral-border)',
    inkColor: 'var(--coral-ink)',
    barColor: 'var(--coral-primary)',
    worldLabel: 'World 4 · Model Workshop',
  },
  'deep-learning': {
    surfaceBg: 'var(--indigo-container)',
    surfaceBorder: 'var(--accent-border)',
    inkColor: 'var(--indigo-ink)',
    barColor: 'var(--accent-primary)',
    worldLabel: 'World 5 · Neural Canopy',
  },
  projects: {
    surfaceBg: 'var(--sage-container)',
    surfaceBorder: 'var(--sage-border)',
    inkColor: 'var(--sage-ink)',
    barColor: 'var(--sage-primary)',
    worldLabel: 'World 6 · Maker Studio',
  },
};

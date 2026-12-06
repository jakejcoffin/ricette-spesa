import type { Aisle } from './types';

export const DEFAULT_AISLES: Aisle[] = [
  { id: 'frutta-verdura', name: 'Frutta e verdura', emoji: '🥬', order: 0 },
  { id: 'panetteria', name: 'Pane e forno', emoji: '🥖', order: 1 },
  { id: 'carne', name: 'Carne e salumi', emoji: '🥩', order: 2 },
  { id: 'pesce', name: 'Pesce', emoji: '🐟', order: 3 },
  { id: 'latticini', name: 'Latticini e uova', emoji: '🧀', order: 4 },
  { id: 'dispensa', name: 'Dispensa', emoji: '🥫', order: 5 },
  { id: 'colazione', name: 'Colazione e dolci', emoji: '☕', order: 6 },
  { id: 'surgelati', name: 'Surgelati', emoji: '🧊', order: 7 },
  { id: 'bevande', name: 'Bevande', emoji: '🥤', order: 8 },
  { id: 'casa', name: 'Casa e igiene', emoji: '🧴', order: 9 },
  { id: 'altro', name: 'Altro', emoji: '🛒', order: 10 },
];

export const FALLBACK_AISLE = 'altro';

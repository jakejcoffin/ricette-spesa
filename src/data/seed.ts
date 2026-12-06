import type { Aisle } from './types';

/** Reparti nello stesso ordine delle sezioni della lista "Spesa" di Promemoria. */
export const DEFAULT_AISLES: Aisle[] = [
  { id: 'bevande', name: 'Bibite', emoji: '🥤', order: 0 },
  { id: 'te-caffe', name: 'Tè e Caffè', emoji: '☕', order: 1 },
  { id: 'persona', name: 'Persona', emoji: '🧼', order: 2 },
  { id: 'casa', name: 'Casa e Pulizia', emoji: '🧽', order: 3 },
  { id: 'dolci', name: 'Dolci e merende', emoji: '🍪', order: 4 },
  { id: 'farine', name: 'Farine e Pasticceria', emoji: '🌾', order: 5 },
  { id: 'panetteria', name: 'Panificati', emoji: '🥖', order: 6 },
  { id: 'pasta', name: 'Pasta', emoji: '🍝', order: 7 },
  { id: 'spezie', name: 'Spezie e condimenti', emoji: '🧂', order: 8 },
  { id: 'legumi', name: 'Legumi e scatolame', emoji: '🫘', order: 9 },
  { id: 'salse', name: 'Passate e salse', emoji: '🥫', order: 10 },
  { id: 'snack', name: 'Snack', emoji: '🍿', order: 11 },
  { id: 'latte-uova', name: 'Latte e uova', emoji: '🥛', order: 12 },
  { id: 'frutta-verdura', name: 'Frutta e Verdura', emoji: '🥬', order: 13 },
  { id: 'vegan', name: 'Vegan', emoji: '🌱', order: 14 },
  { id: 'frigo', name: 'Frigo', emoji: '🧀', order: 15 },
  { id: 'carne', name: 'Carne', emoji: '🥩', order: 16 },
  { id: 'surgelati', name: 'Surgelati', emoji: '🧊', order: 17 },
  { id: 'altro', name: 'Altro', emoji: '🛒', order: 18 },
];

/** Reparti delle versioni precedenti e dove sono confluiti. */
export const RETIRED_AISLES: Record<string, string> = {
  pesce: 'carne',
  latticini: 'frigo',
  dispensa: 'legumi',
  colazione: 'dolci',
};

export const FALLBACK_AISLE = 'altro';

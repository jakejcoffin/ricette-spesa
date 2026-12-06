export interface Aisle {
  id: string;
  name: string;
  emoji: string;
  order: number;
}

export interface Item {
  id: string;
  name: string;
  nameKey: string;
  emoji: string;
  aisleId: string;
  qty?: string;
  note?: string;
  checked: boolean;
  checkedAt?: number | null;
  createdAt: number;
  createdBy?: string;
  checkedBy?: string | null;
}

export interface CatalogEntry {
  id: string;
  name: string;
  nameKey: string;
  emoji: string;
  aisleId: string;
  useCount: number;
  lastUsed: number;
}

export type Category = 'pranzo' | 'cena' | 'dolci';
export type Difficulty = 'facile' | 'media' | 'difficile';

export interface Ingredient {
  name: string;
  nameKey: string;
  qty: string;
  unit: string;
  emoji: string;
}

export interface Step {
  text: string;
  minutes?: number | null;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  category: Category;
  servings: number;
  prepMin: number;
  cookMin: number;
  restMin: number;
  difficulty: Difficulty;
  cooking: { method: string; tempC?: number | null; notes: string };
  restNotes?: string;
  ingredients: Ingredient[];
  steps: Step[];
  imageId?: string | null;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export type BarcodeFormat = 'ean13' | 'ean8' | 'code128' | 'code39' | 'upca' | 'qrcode' | 'itf14';

export interface LoyaltyCard {
  id: string;
  store: string;
  number: string;
  format: BarcodeFormat;
  color: string;
  emoji: string;
  order: number;
  note?: string;
  /** Store website: its icon is used as the card logo. */
  site?: string;
  /** Uploaded logo (small data URL); wins over `site`. */
  logo?: string;
}

export interface StoredImage {
  id: string;
  data: string; // data URL
  createdAt: number;
}

export interface Household {
  id: string;
  name: string;
  members: string[];
  memberNames: Record<string, string>;
  inviteCode: string;
}

export interface AppUser {
  uid: string;
  name: string;
  photo?: string | null;
}

export const COLLECTIONS = ['items', 'catalog', 'aisles', 'recipes', 'cards', 'images'] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

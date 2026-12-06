import type { CollectionName } from './types';

export type Doc = { id: string } & Record<string, unknown>;

export type Op =
  | { type: 'set'; col: CollectionName; id: string; data: Record<string, unknown> }
  | { type: 'update'; col: CollectionName; id: string; data: Record<string, unknown> }
  | { type: 'remove'; col: CollectionName; id: string };

/**
 * Minimal storage abstraction: the app talks only to this interface.
 * Implementations: LocalBackend (browser only) and FirebaseBackend (shared, synced).
 * Writes are fire-and-forget: the UI updates from the subscriptions (works offline).
 */
export interface Backend {
  subscribe(col: CollectionName, cb: (docs: Doc[]) => void): () => void;
  subscribeDoc(col: CollectionName, id: string, cb: (doc: Doc | null) => void): () => void;
  getAll(col: CollectionName): Promise<Doc[]>;
  newId(): string;
  set(col: CollectionName, id: string, data: Record<string, unknown>): void;
  update(col: CollectionName, id: string, data: Record<string, unknown>): void;
  remove(col: CollectionName, id: string): void;
  batch(ops: Op[]): void;
}

export function randomId(len = 20): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const arr = crypto.getRandomValues(new Uint8Array(len));
  let s = '';
  for (const n of arr) s += chars[n % chars.length];
  return s;
}

/** Strips the id and undefined values before persisting. */
export function clean(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === 'id' || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

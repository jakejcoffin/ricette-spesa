import { clean, randomId, type Backend, type Doc, type Op } from './backend';
import type { CollectionName } from './types';

const PREFIX = 'rs-local:';

/** Browser-only storage (localStorage). Used when Firebase is not configured yet. */
export class LocalBackend implements Backend {
  private cache = new Map<CollectionName, Record<string, Record<string, unknown>>>();
  private listeners = new Map<CollectionName, Set<() => void>>();

  constructor() {
    window.addEventListener('storage', (e) => {
      if (!e.key?.startsWith(PREFIX)) return;
      const col = e.key.slice(PREFIX.length) as CollectionName;
      this.cache.delete(col);
      this.emit(col);
    });
  }

  private read(col: CollectionName) {
    let data = this.cache.get(col);
    if (!data) {
      try {
        data = JSON.parse(localStorage.getItem(PREFIX + col) || '{}');
      } catch {
        data = {};
      }
      this.cache.set(col, data!);
    }
    return data!;
  }

  private write(col: CollectionName, data: Record<string, Record<string, unknown>>) {
    this.cache.set(col, data);
    try {
      localStorage.setItem(PREFIX + col, JSON.stringify(data));
    } catch (err) {
      console.error(err);
      alert('Spazio locale esaurito: configura Firebase o elimina qualche immagine.');
    }
  }

  private emit(col: CollectionName) {
    this.listeners.get(col)?.forEach((fn) => fn());
  }

  private list(col: CollectionName): Doc[] {
    return Object.entries(this.read(col)).map(([id, d]) => ({ ...d, id }));
  }

  subscribe(col: CollectionName, cb: (docs: Doc[]) => void) {
    const fn = () => cb(this.list(col));
    if (!this.listeners.has(col)) this.listeners.set(col, new Set());
    this.listeners.get(col)!.add(fn);
    queueMicrotask(fn);
    return () => this.listeners.get(col)?.delete(fn);
  }

  subscribeDoc(col: CollectionName, id: string, cb: (doc: Doc | null) => void) {
    const fn = () => {
      const d = this.read(col)[id];
      cb(d ? { ...d, id } : null);
    };
    if (!this.listeners.has(col)) this.listeners.set(col, new Set());
    this.listeners.get(col)!.add(fn);
    queueMicrotask(fn);
    return () => this.listeners.get(col)?.delete(fn);
  }

  async getAll(col: CollectionName) {
    return this.list(col);
  }

  newId() {
    return randomId();
  }

  private apply(op: Op, touched: Set<CollectionName>) {
    const data = { ...this.read(op.col) };
    if (op.type === 'set') data[op.id] = clean(op.data);
    else if (op.type === 'update') {
      if (!data[op.id]) return;
      data[op.id] = { ...data[op.id], ...clean(op.data) };
    } else delete data[op.id];
    this.write(op.col, data);
    touched.add(op.col);
  }

  batch(ops: Op[]) {
    const touched = new Set<CollectionName>();
    ops.forEach((op) => this.apply(op, touched));
    touched.forEach((c) => this.emit(c));
  }

  set(col: CollectionName, id: string, data: Record<string, unknown>) {
    this.batch([{ type: 'set', col, id, data }]);
  }
  update(col: CollectionName, id: string, data: Record<string, unknown>) {
    this.batch([{ type: 'update', col, id, data }]);
  }
  remove(col: CollectionName, id: string) {
    this.batch([{ type: 'remove', col, id }]);
  }
}

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { clean, type Backend, type Doc, type Op } from './backend';
import type { CollectionName } from './types';

const report = (err: unknown) => {
  console.error(err);
  window.dispatchEvent(new CustomEvent('rs-error', { detail: String((err as Error)?.message || err) }));
};

/** Shared storage on Firestore under households/{hid}/{collection}. Offline-first via persistent cache. */
export class FirebaseBackend implements Backend {
  constructor(private db: Firestore, private hid: string) {}

  private col(col: CollectionName) {
    return collection(this.db, 'households', this.hid, col);
  }

  subscribe(col: CollectionName, cb: (docs: Doc[]) => void) {
    return onSnapshot(
      this.col(col),
      (snap) => cb(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
      report,
    );
  }

  subscribeDoc(col: CollectionName, id: string, cb: (doc: Doc | null) => void) {
    return onSnapshot(
      doc(this.col(col), id),
      (d) => cb(d.exists() ? { ...d.data(), id: d.id } : null),
      report,
    );
  }

  async getAll(col: CollectionName) {
    const snap = await getDocs(this.col(col));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  }

  newId() {
    return doc(this.col('items')).id;
  }

  set(col: CollectionName, id: string, data: Record<string, unknown>) {
    setDoc(doc(this.col(col), id), clean(data)).catch(report);
  }

  update(col: CollectionName, id: string, data: Record<string, unknown>) {
    updateDoc(doc(this.col(col), id), clean(data)).catch(report);
  }

  remove(col: CollectionName, id: string) {
    deleteDoc(doc(this.col(col), id)).catch(report);
  }

  batch(ops: Op[]) {
    // Firestore batches are limited to 500 writes.
    for (let i = 0; i < ops.length; i += 450) {
      const b = writeBatch(this.db);
      for (const op of ops.slice(i, i + 450)) {
        const ref = doc(this.col(op.col), op.id);
        if (op.type === 'set') b.set(ref, clean(op.data));
        else if (op.type === 'update') b.update(ref, clean(op.data));
        else b.delete(ref);
      }
      b.commit().catch(report);
    }
  }
}

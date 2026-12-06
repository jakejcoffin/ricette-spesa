import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Backend, Doc, Op } from './backend';
import { useSession } from './session';
import { FALLBACK_AISLE } from './seed';
import type { Aisle, CatalogEntry, Ingredient, Item, LoyaltyCard, Recipe, StoredImage } from './types';
import { capitalize, keyId, nameKey, sameProduct } from '../lib/normalize';
import { guess } from '../lib/emoji';

interface Data {
  ready: boolean;
  items: Item[];
  catalog: CatalogEntry[];
  aisles: Aisle[];
  recipes: Recipe[];
  cards: LoyaltyCard[];
}

const DataCtx = createContext<Data | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { backend } = useSession();
  const [state, setState] = useState<Data>({ ready: false, items: [], catalog: [], aisles: [], recipes: [], cards: [] });

  useEffect(() => {
    if (!backend) return;
    const seen = new Set<string>();
    const cols = ['items', 'catalog', 'aisles', 'recipes', 'cards'] as const;
    const unsubs = cols.map((col) =>
      backend.subscribe(col, (docs: Doc[]) => {
        seen.add(col);
        setState((s) => ({ ...s, [col]: docs, ready: seen.size === cols.length }));
      }),
    );
    return () => unsubs.forEach((u) => u());
  }, [backend]);

  const value = useMemo(() => {
    const aisles = [...(state.aisles as Aisle[])].sort((a, b) => a.order - b.order);
    return { ...state, aisles };
  }, [state]);

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData() {
  const d = useContext(DataCtx);
  if (!d) throw new Error('DataProvider mancante');
  return d;
}

/** Subscribes to a single stored image (kept in its own collection to keep lists light). */
export function useImage(id?: string | null) {
  const { backend } = useSession();
  const [img, setImg] = useState<string | null>(null);
  useEffect(() => {
    setImg(null);
    if (!backend || !id) return;
    return backend.subscribeDoc('images', id, (d) => setImg((d as unknown as StoredImage | null)?.data ?? null));
  }, [backend, id]);
  return img;
}

/* ------------------------------------------------------------------ */
/* Ingredient ↔ shopping-list status                                   */
/* ------------------------------------------------------------------ */
export type IngredientStatus = { state: 'missing' | 'taken' | 'none'; item?: Item };

export function ingredientStatus(ing: Ingredient, items: Item[]): IngredientStatus {
  const key = ing.nameKey || nameKey(ing.name);
  const matches = items.filter((i) => sameProduct(i.nameKey, key));
  const open = matches.find((i) => !i.checked);
  if (open) return { state: 'missing', item: open };
  if (matches.length) return { state: 'taken', item: matches[0] };
  return { state: 'none' };
}

/* ------------------------------------------------------------------ */
/* Actions                                                              */
/* ------------------------------------------------------------------ */
export function useActions() {
  const { backend, user } = useSession();
  const { items, catalog, aisles } = useData();
  const b = backend as Backend;
  const uid = user?.uid;

  const validAisle = useCallback(
    (id?: string) => (id && aisles.some((a) => a.id === id) ? id : aisles.find((a) => a.id === FALLBACK_AISLE)?.id ?? aisles[0]?.id ?? FALLBACK_AISLE),
    [aisles],
  );

  /** Suggested emoji/aisle for a name: catalog memory first, then dictionary. */
  const suggest = useCallback(
    (name: string) => {
      const key = nameKey(name);
      const known = catalog.find((c) => c.nameKey === key);
      if (known) return { emoji: known.emoji, aisleId: validAisle(known.aisleId) };
      const g = guess(name);
      return { emoji: g?.emoji ?? '🛒', aisleId: validAisle(g?.aisleId) };
    },
    [catalog, validAisle],
  );

  const remember = useCallback(
    (name: string, emoji: string, aisleId: string) => {
      const key = nameKey(name);
      if (!key) return;
      const id = keyId(key);
      const prev = catalog.find((c) => c.id === id);
      b.set('catalog', id, {
        name: capitalize(name),
        nameKey: key,
        emoji,
        aisleId,
        useCount: (prev?.useCount ?? 0) + 1,
        lastUsed: Date.now(),
      });
    },
    [b, catalog],
  );

  /** Adds an item, or re-opens it if already present (checked). Returns the item id. */
  const addItem = useCallback(
    (input: { name: string; qty?: string; emoji?: string; aisleId?: string }) => {
      const name = capitalize(input.name);
      const key = nameKey(name);
      if (!key) return null;
      const s = suggest(name);
      const emoji = input.emoji || s.emoji;
      const aisleId = validAisle(input.aisleId || s.aisleId);
      remember(name, emoji, aisleId);
      const existing = items.find((i) => i.nameKey === key);
      if (existing) {
        b.update('items', existing.id, {
          checked: false,
          checkedAt: null,
          checkedBy: null,
          qty: input.qty ?? existing.qty,
          createdAt: Date.now(),
        });
        return existing.id;
      }
      const id = b.newId();
      b.set('items', id, {
        name,
        nameKey: key,
        emoji,
        aisleId,
        qty: input.qty || '',
        checked: false,
        checkedAt: null,
        createdAt: Date.now(),
        createdBy: uid,
      });
      return id;
    },
    [b, items, remember, suggest, uid, validAisle],
  );

  return {
    suggest,
    addItem,
    toggleItem(item: Item) {
      const checked = !item.checked;
      b.update('items', item.id, { checked, checkedAt: checked ? Date.now() : null, checkedBy: checked ? uid : null });
    },
    updateItem(item: Item, patch: Partial<Item>) {
      const next = { ...item, ...patch };
      if (patch.name) {
        next.name = capitalize(patch.name);
        next.nameKey = nameKey(patch.name);
      }
      b.update('items', item.id, { ...patch, name: next.name, nameKey: next.nameKey });
      if (patch.emoji || patch.aisleId || patch.name) remember(next.name, next.emoji, next.aisleId);
    },
    removeItem(item: Item) {
      b.remove('items', item.id);
    },
    /**
     * Adds many items at once (e.g. pasted from another app). Items already on the list are skipped,
     * except that importing them as "to buy" re-opens checked ones. Returns how many were added/re-opened.
     */
    importItems(lines: { name: string; qty?: string; note?: string }[], checked: boolean) {
      const now = Date.now();
      const ops: Op[] = [];
      const seen = new Set<string>();
      const catalogById = new Map(catalog.map((c) => [c.id, c]));
      let count = 0;
      lines.forEach((line, i) => {
        const name = capitalize(line.name);
        const key = nameKey(name);
        if (!key || seen.has(key)) return;
        seen.add(key);
        const existing = items.find((it) => it.nameKey === key);
        if (existing) {
          if (!checked && existing.checked) {
            ops.push({ type: 'update', col: 'items', id: existing.id, data: { checked: false, checkedAt: null, checkedBy: null, createdAt: now } });
            count++;
          }
          return;
        }
        const { emoji, aisleId } = suggest(name);
        const cid = keyId(key);
        const prev = catalogById.get(cid);
        ops.push({
          type: 'set',
          col: 'catalog',
          id: cid,
          data: { name, nameKey: key, emoji, aisleId, useCount: (prev?.useCount ?? 0) + 1, lastUsed: now - i },
        });
        ops.push({
          type: 'set',
          col: 'items',
          id: b.newId(),
          data: {
            name,
            nameKey: key,
            emoji,
            aisleId,
            qty: line.qty || '',
            note: line.note || '',
            checked,
            // A day back, so imported history folds straight into "Già presi" instead of looking just ticked.
            checkedAt: checked ? now - 86_400_000 - i : null,
            checkedBy: checked ? uid : null,
            createdAt: now - i,
            createdBy: uid,
          },
        });
        count++;
      });
      if (ops.length) b.batch(ops);
      return count;
    },
    /**
     * Re-guesses emoji and aisle for items left in "Altro", and for produce that is really a shelf product
     * ("pomodoro passata" → Dispensa), e.g. after the dictionary learned new words.
     */
    regroupOther() {
      const ops: Op[] = [];
      for (const it of items) {
        const g = guess(it.name);
        if (!g || g.aisleId === FALLBACK_AISLE) continue;
        const fromOther = it.aisleId === FALLBACK_AISLE;
        const shelfProduce = it.aisleId === 'frutta-verdura' && g.aisleId === 'dispensa';
        if (!fromOther && !shelfProduce) continue;
        const aisleId = validAisle(g.aisleId);
        ops.push({ type: 'update', col: 'items', id: it.id, data: { emoji: g.emoji, aisleId } });
        const c = catalog.find((x) => x.nameKey === it.nameKey);
        if (c) ops.push({ type: 'update', col: 'catalog', id: c.id, data: { emoji: g.emoji, aisleId } });
      }
      if (ops.length) b.batch(ops);
      return ops.filter((o) => o.col === 'items').length;
    },
    clearChecked() {
      b.batch(items.filter((i) => i.checked).map((i) => ({ type: 'remove' as const, col: 'items' as const, id: i.id })));
    },
    forgetCatalog(entry: CatalogEntry) {
      b.remove('catalog', entry.id);
    },

    /* Aisles */
    saveAisle(a: Aisle) {
      b.set('aisles', a.id, { ...a });
    },
    addAisle(name: string, emoji: string) {
      const id = b.newId();
      b.set('aisles', id, { name, emoji, order: aisles.length ? Math.max(...aisles.map((a) => a.order)) + 1 : 0 });
    },
    moveAisle(id: string, dir: -1 | 1) {
      const list = [...aisles];
      const i = list.findIndex((a) => a.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      b.batch(list.map((a, order) => ({ type: 'update' as const, col: 'aisles' as const, id: a.id, data: { order } })));
    },
    removeAisle(id: string) {
      const target = aisles.find((a) => a.id !== id && a.id === FALLBACK_AISLE) ?? aisles.find((a) => a.id !== id);
      b.batch([
        ...items
          .filter((i) => i.aisleId === id)
          .map((i) => ({ type: 'update' as const, col: 'items' as const, id: i.id, data: { aisleId: target?.id ?? FALLBACK_AISLE } })),
        { type: 'remove' as const, col: 'aisles' as const, id },
      ]);
    },

    /* Recipes */
    saveRecipe(r: Recipe, imageData?: string | null) {
      const id = r.id || b.newId();
      let imageId = r.imageId ?? null;
      if (imageData !== undefined) {
        if (imageId) b.remove('images', imageId);
        imageId = null;
        if (imageData) {
          imageId = b.newId();
          b.set('images', imageId, { data: imageData, createdAt: Date.now() });
        }
      }
      b.set('recipes', id, {
        ...r,
        imageId,
        ingredients: r.ingredients.map((i) => ({ ...i, nameKey: nameKey(i.name) })),
        updatedAt: Date.now(),
        createdAt: r.createdAt || Date.now(),
        createdBy: r.createdBy || uid,
      });
      return id;
    },
    toggleFavorite(r: Recipe) {
      b.update('recipes', r.id, { favorite: !r.favorite });
    },
    removeRecipe(r: Recipe) {
      if (r.imageId) b.remove('images', r.imageId);
      b.remove('recipes', r.id);
    },
    addIngredientsToList(ings: Ingredient[]) {
      for (const ing of ings) addItem({ name: ing.name, qty: [ing.qty, ing.unit].filter(Boolean).join(' '), emoji: ing.emoji });
    },

    /* Cards */
    saveCard(c: LoyaltyCard) {
      const id = c.id || b.newId();
      b.set('cards', id, { ...c });
      return id;
    },
    removeCard(c: LoyaltyCard) {
      b.remove('cards', c.id);
    },
  };
}

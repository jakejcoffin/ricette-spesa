import { useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from '../data/session';
import { useActions, useData } from '../data/store';
import type { Aisle, Item } from '../data/types';
import { EmojiPicker, Icon, Sheet, toast, useFlip } from '../components/ui';
import { capitalize, nameKey, parseQty, plain } from '../lib/normalize';

type View = 'columns' | 'list';

export default function ShoppingList() {
  const { items, aisles } = useData();
  const actions = useActions();
  const [view, setView] = useState<View>(() => (localStorage.getItem('rs-view') as View) || 'columns');
  const [editing, setEditing] = useState<Item | null>(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    localStorage.setItem('rs-view', view);
  }, [view]);

  const groups = useMemo(() => {
    const byAisle = new Map<string, Item[]>();
    for (const it of items) {
      const key = aisles.some((a) => a.id === it.aisleId) ? it.aisleId : '__other';
      if (!byAisle.has(key)) byAisle.set(key, []);
      byAisle.get(key)!.push(it);
    }
    const sortItems = (list: Item[]) =>
      list.sort((a, b) =>
        a.checked !== b.checked ? Number(a.checked) - Number(b.checked) : a.checked ? (b.checkedAt ?? 0) - (a.checkedAt ?? 0) : a.name.localeCompare(b.name),
      );
    const out: { aisle: Aisle; items: Item[] }[] = aisles
      .filter((a) => byAisle.has(a.id))
      .map((a) => ({ aisle: a, items: sortItems(byAisle.get(a.id)!) }));
    if (byAisle.has('__other')) out.push({ aisle: { id: '__other', name: 'Altro', emoji: '🛒', order: 999 }, items: sortItems(byAisle.get('__other')!) });
    return out;
  }, [items, aisles]);

  const open = items.filter((i) => !i.checked).length;
  const done = items.length - open;

  return (
    <div className="shop">
      <header className="shop-head">
        <div>
          <h1 className="title">Lista spesa</h1>
          <p className="muted small">
            {open ? `${open} da prendere` : items.length ? 'Tutto preso! 🎉' : 'La lista è vuota'}
            {done > 0 && ` · ${done} nel carrello`}
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="icon-btn" aria-label="Cambia vista" onClick={() => setView(view === 'columns' ? 'list' : 'columns')}>
            {view === 'columns' ? <Icon.rows /> : <Icon.columns />}
          </button>
          <button className="icon-btn" aria-label="Altro" onClick={() => setMenu(true)}>
            <Icon.more />
          </button>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="empty">
          <div className="big">🧺</div>
          <p>Scrivi qui sotto cosa devi comprare.</p>
          <p className="small">Emoji e reparto vengono suggeriti in automatico.</p>
        </div>
      ) : view === 'columns' ? (
        <div className="columns">
          {groups.map((g) => (
            <AisleColumn key={g.aisle.id} aisle={g.aisle} items={g.items} onEdit={setEditing} />
          ))}
        </div>
      ) : (
        <div className="stack">
          {groups.map((g) => (
            <AisleColumn key={g.aisle.id} aisle={g.aisle} items={g.items} onEdit={setEditing} flat />
          ))}
        </div>
      )}

      <AddBar />

      <ItemEditor item={editing} onClose={() => setEditing(null)} />

      <Sheet open={menu} onClose={() => setMenu(false)} title="Lista spesa">
        <div className="list">
          <button
            className="btn soft block"
            disabled={!done}
            onClick={() => {
              actions.clearChecked();
              setMenu(false);
              toast(`Rimossi ${done} articoli presi`);
            }}
          >
            Svuota gli articoli presi ({done})
          </button>
          <a className="btn soft block" href="#/impostazioni" onClick={() => setMenu(false)}>
            Gestisci reparti e corsie
          </a>
        </div>
      </Sheet>
    </div>
  );
}

function AisleColumn({ aisle, items, onEdit, flat }: { aisle: Aisle; items: Item[]; onEdit: (i: Item) => void; flat?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFlip(ref);
  const open = items.filter((i) => !i.checked).length;
  return (
    <section className={'aisle' + (flat ? ' flat' : '') + (open === 0 ? ' all-done' : '')}>
      <header className="aisle-head">
        <span className="aisle-emoji">{aisle.emoji}</span>
        <span className="aisle-name">{aisle.name}</span>
        <span className="aisle-count">{open || '✓'}</span>
      </header>
      <div className="aisle-items" ref={ref}>
        {items.map((it) => (
          <ItemRow key={it.id} item={it} onEdit={() => onEdit(it)} />
        ))}
      </div>
    </section>
  );
}

function ItemRow({ item, onEdit }: { item: Item; onEdit: () => void }) {
  const { toggleItem } = useActions();
  const { household, user } = useSession();
  const who = item.checked ? item.checkedBy : item.createdBy;
  const showWho = household && household.members.length > 1 && who && who !== user?.uid;
  const initial = showWho ? (household!.memberNames[who!] || '?')[0].toUpperCase() : null;
  return (
    <div className={'item' + (item.checked ? ' checked' : '')} data-flip={item.id}>
      <button className="item-main" onClick={() => toggleItem(item)}>
        <span className="item-check">{item.checked && <Icon.check />}</span>
        <span className="item-emoji">{item.emoji}</span>
        <span className="item-text">
          <span className="item-name">{item.name}</span>
          {item.qty && <span className="item-qty">{item.qty}</span>}
        </span>
        {initial && (
          <span className="who" title={household!.memberNames[who!]}>
            {initial}
          </span>
        )}
      </button>
      <button className="item-more" aria-label="Modifica" onClick={onEdit}>
        <Icon.more />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bottom search / add bar                                             */
/* ------------------------------------------------------------------ */
function AddBar() {
  const { items, catalog, aisles } = useData();
  const { addItem, suggest, forgetCatalog } = useActions();
  const [text, setText] = useState('');
  const [focus, setFocus] = useState(false);
  const [draft, setDraft] = useState<{ emoji: string; aisleId: string } | null>(null);
  const [pickEmoji, setPickEmoji] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const kb = useKeyboardOffset();

  const parsed = parseQty(text);
  const q = plain(parsed.name);
  const key = nameKey(parsed.name);

  const suggestions = useMemo(() => {
    if (!q) {
      // No text: show most used items not already on the list.
      const onList = new Set(items.filter((i) => !i.checked).map((i) => i.nameKey));
      return [...catalog]
        .filter((c) => !onList.has(c.nameKey))
        .sort((a, b) => b.useCount - a.useCount || b.lastUsed - a.lastUsed)
        .slice(0, 8);
    }
    return catalog
      .map((c) => {
        const p = plain(c.name);
        const score = p.startsWith(q) ? 3 : p.split(' ').some((w) => w.startsWith(q)) ? 2 : p.includes(q) ? 1 : 0;
        return { c, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || b.c.useCount - a.c.useCount)
      .slice(0, 6)
      .map((x) => x.c);
  }, [q, catalog, items]);

  const exact = catalog.find((c) => c.nameKey === key);
  const auto = q ? suggest(parsed.name) : null;
  const newEmoji = draft?.emoji ?? auto?.emoji ?? '🛒';
  const newAisle = draft?.aisleId ?? auto?.aisleId ?? 'altro';

  useEffect(() => {
    setDraft(null);
  }, [key]);

  const status = (k: string) => {
    const it = items.find((i) => i.nameKey === k);
    return it ? (it.checked ? 'preso' : 'in lista') : null;
  };

  const add = (name: string, opts: { emoji?: string; aisleId?: string } = {}) => {
    const st = status(nameKey(name));
    addItem({ name, qty: parsed.qty, ...opts });
    toast(st === 'in lista' ? `${capitalize(name)} è già in lista` : `Aggiunto: ${capitalize(name)}`);
    setText('');
    setDraft(null);
    inputRef.current?.focus();
  };

  const submit = () => {
    if (!q) return;
    if (exact) add(exact.name);
    else add(parsed.name, { emoji: newEmoji, aisleId: newAisle });
  };

  const showPanel = focus && (q || suggestions.length > 0);

  return (
    <>
      {showPanel && <div className="addbar-scrim" onMouseDown={() => inputRef.current?.blur()} />}
      <div className="addbar" style={kb > 0 ? { bottom: kb + 10 } : undefined}>
        {showPanel && (
          <div className="addbar-panel" onMouseDown={(e) => e.preventDefault()}>
            {!q && <p className="label" style={{ padding: '4px 6px 8px' }}>Aggiunti spesso</p>}
            {suggestions.map((c) => {
              const st = status(c.nameKey);
              return (
                <div key={c.id} className="sugg">
                  <button className="sugg-main" onClick={() => add(c.name)}>
                    <span className="item-emoji">{c.emoji}</span>
                    <span className="grow">{c.name}</span>
                    {st && <span className={'badge ' + (st === 'in lista' ? 'b-pink' : 'b-green')}>{st}</span>}
                    <span className="sugg-plus">
                      <Icon.plus />
                    </span>
                  </button>
                  {!q && (
                    <button className="sugg-x" aria-label="Dimentica" onClick={() => forgetCatalog(c)}>
                      <Icon.close />
                    </button>
                  )}
                </div>
              );
            })}
            {q && !exact && (
              <div className="sugg-new">
                <button className="sugg-main" onClick={submit}>
                  <span className="item-emoji">{newEmoji}</span>
                  <span className="grow">
                    Aggiungi “<b>{capitalize(parsed.name)}</b>”{parsed.qty && <span className="muted"> · {parsed.qty}</span>}
                  </span>
                  <span className="sugg-plus dark">
                    <Icon.plus />
                  </span>
                </button>
                <div className="sugg-opts">
                  <button className="chip sm" onClick={() => setPickEmoji(true)}>
                    {newEmoji} Emoji
                  </button>
                  <select
                    className="chip sm"
                    value={newAisle}
                    onChange={(e) => setDraft({ emoji: newEmoji, aisleId: e.target.value })}
                  >
                    {aisles.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.emoji} {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        )}
        <form
          className="addbar-input"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Icon.search />
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => !pickEmoji && setFocus(false)}
            placeholder="Cerca o aggiungi… (es. 2 kg patate)"
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
          />
          {text && (
            <button type="button" className="addbar-clear" aria-label="Cancella" onMouseDown={(e) => e.preventDefault()} onClick={() => setText('')}>
              <Icon.close />
            </button>
          )}
          <button type="submit" className="addbar-go" disabled={!q} aria-label="Aggiungi" onMouseDown={(e) => e.preventDefault()}>
            <Icon.plus />
          </button>
        </form>
      </div>
      <Sheet open={pickEmoji} onClose={() => { setPickEmoji(false); inputRef.current?.focus(); }} title="Scegli emoji">
        <EmojiPicker
          value={newEmoji}
          onChange={(e) => {
            setDraft({ emoji: e, aisleId: newAisle });
            setPickEmoji(false);
            inputRef.current?.focus();
          }}
        />
      </Sheet>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Edit sheet                                                           */
/* ------------------------------------------------------------------ */
function ItemEditor({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const { aisles } = useData();
  const { updateItem, removeItem } = useActions();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [emoji, setEmoji] = useState('');
  const [aisleId, setAisleId] = useState('');
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!item) return;
    setName(item.name);
    setQty(item.qty || '');
    setEmoji(item.emoji);
    setAisleId(item.aisleId);
    setPicking(false);
  }, [item]);

  if (!item) return null;

  const save = () => {
    updateItem(item, { name: name.trim() || item.name, qty: qty.trim(), emoji, aisleId });
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title="Modifica articolo">
      <div className="row" style={{ marginBottom: 14 }}>
        <button className="emoji-btn" onClick={() => setPicking(!picking)} aria-label="Cambia emoji">
          {emoji}
        </button>
        <input className="input grow" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" style={{ width: 96 }} placeholder="Q.tà" value={qty} onChange={(e) => setQty(e.target.value)} />
      </div>
      {picking && (
        <div style={{ marginBottom: 16 }}>
          <EmojiPicker value={emoji} onChange={(e) => { setEmoji(e); setPicking(false); }} />
        </div>
      )}
      <p className="label" style={{ marginBottom: 8 }}>Reparto / corsia</p>
      <div className="aisle-pick">
        {aisles.map((a) => (
          <button key={a.id} className={'chip sm' + (a.id === aisleId ? ' active' : '')} onClick={() => setAisleId(a.id)}>
            {a.emoji} {a.name}
          </button>
        ))}
      </div>
      <p className="muted tiny" style={{ margin: '10px 4px 18px' }}>Emoji e reparto verranno ricordati per le prossime volte.</p>
      <div className="row">
        <button
          className="btn danger"
          onClick={() => {
            removeItem(item);
            onClose();
          }}
        >
          <Icon.trash />
        </button>
        <button className="btn grow" onClick={save}>
          Salva
        </button>
      </div>
    </Sheet>
  );
}

/** Height of the on-screen keyboard (iOS keeps fixed elements behind it). */
function useKeyboardOffset() {
  const [kb, setKb] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    return () => {
      vv.removeEventListener('resize', on);
      vv.removeEventListener('scroll', on);
    };
  }, []);
  return kb > 80 ? kb : 0;
}

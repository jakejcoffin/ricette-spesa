import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useActions, useData, useImage } from '../data/store';
import type { Category, Difficulty, Ingredient, Recipe, Step } from '../data/types';
import { EmojiPicker, Icon, Sheet, toast } from '../components/ui';
import ImageGenerator from '../components/ImageGenerator';
import { guessEmoji } from '../lib/emoji';
import { CATEGORIES } from './Recipes';

const UNITS = ['g', 'kg', 'ml', 'l', 'pz', 'cucchiai', 'cucchiaini', 'tazze', 'spicchi', 'fette', 'foglie', 'rametti', 'pizzico', 'q.b.'];
const METHODS = ['Forno statico', 'Forno ventilato', 'Forno grill', 'Padella', 'Pentola', 'Pentola a pressione', 'Griglia', 'Vapore', 'Friggitrice ad aria', 'Frittura', 'Microonde', 'Bimby', 'Nessuna cottura'];

const emptyIng = (): Ingredient => ({ name: '', nameKey: '', qty: '', unit: '', emoji: '🥄' });

function blank(cat: Category): Recipe {
  return {
    id: '',
    title: '',
    description: '',
    category: cat,
    servings: 2,
    prepMin: 0,
    cookMin: 0,
    restMin: 0,
    difficulty: 'facile',
    cooking: { method: '', tempC: null, notes: '' },
    restNotes: '',
    ingredients: [emptyIng()],
    steps: [{ text: '', minutes: null }],
    imageId: null,
    favorite: false,
    createdAt: 0,
    updatedAt: 0,
  };
}

export default function RecipeEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { recipes } = useData();
  const actions = useActions();
  const nav = useNavigate();
  const existing = recipes.find((r) => r.id === id);
  const storedImage = useImage(existing?.imageId);

  const [r, setR] = useState<Recipe>(() => existing ?? blank((params.get('cat') as Category) || 'pranzo'));
  const [imageData, setImageData] = useState<string | null | undefined>(undefined);
  const [emojiFor, setEmojiFor] = useState<number | null>(null);
  const [manualEmoji, setManualEmoji] = useState<Set<number>>(new Set());
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (existing && !r.id) setR(existing);
  }, [existing]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Recipe>(k: K, v: Recipe[K]) => setR((p) => ({ ...p, [k]: v }));
  const setIng = (i: number, patch: Partial<Ingredient>) =>
    setR((p) => {
      const ingredients = [...p.ingredients];
      ingredients[i] = { ...ingredients[i], ...patch };
      if (patch.name !== undefined && !manualEmoji.has(i)) ingredients[i].emoji = guessEmoji(patch.name, '🥄');
      return { ...p, ingredients };
    });
  const setStep = (i: number, patch: Partial<Step>) =>
    setR((p) => {
      const steps = [...p.steps];
      steps[i] = { ...steps[i], ...patch };
      return { ...p, steps };
    });
  const moveStep = (i: number, d: -1 | 1) =>
    setR((p) => {
      const steps = [...p.steps];
      const j = i + d;
      if (j < 0 || j >= steps.length) return p;
      [steps[i], steps[j]] = [steps[j], steps[i]];
      return { ...p, steps };
    });

  const num = (v: string) => Math.max(0, parseInt(v, 10) || 0);
  const shownImage = imageData !== undefined ? imageData : storedImage;

  const save = () => {
    if (!r.title.trim()) {
      toast('Dai un nome alla ricetta');
      return;
    }
    const clean: Recipe = {
      ...r,
      title: r.title.trim(),
      ingredients: r.ingredients.filter((i) => i.name.trim()).map((i) => ({ ...i, name: i.name.trim() })),
      steps: r.steps.filter((s) => s.text.trim()),
    };
    const newId = actions.saveRecipe(clean, imageData);
    toast('Ricetta salvata');
    nav(`/ricette/${newId}`, { replace: true });
  };

  return (
    <div className="page no-nav editor">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Indietro">
          <Icon.back />
        </button>
        <h1 className="title" style={{ fontSize: 22 }}>
          {existing ? 'Modifica ricetta' : 'Nuova ricetta'}
        </h1>
        <span />
      </div>

      <div className="chips" style={{ marginBottom: 18 }}>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={'chip' + (r.category === c.id ? ' active' : '')} onClick={() => set('category', c.id)}>
            {c.emoji} {c.label}
          </button>
        ))}
      </div>

      <div className="field">
        <label>Nome</label>
        <input className="input" value={r.title} onChange={(e) => set('title', e.target.value)} placeholder="Es. Lasagne alla bolognese" />
      </div>
      <div className="field">
        <label>Descrizione</label>
        <textarea className="textarea" rows={2} value={r.description} onChange={(e) => set('description', e.target.value)} placeholder="Due righe per raccontarla…" />
      </div>

      <div className="field">
        <label>Illustrazione</label>
        <ImageGenerator image={shownImage ?? null} title={r.title} onChange={setImageData} />
      </div>

      <div className="grid-2">
        <div className="field">
          <label>Porzioni</label>
          <input className="input" inputMode="numeric" value={r.servings || ''} onChange={(e) => set('servings', num(e.target.value))} />
        </div>
        <div className="field">
          <label>Difficoltà</label>
          <select className="select" value={r.difficulty} onChange={(e) => set('difficulty', e.target.value as Difficulty)}>
            <option value="facile">Facile</option>
            <option value="media">Media</option>
            <option value="difficile">Difficile</option>
          </select>
        </div>
      </div>

      <p className="label" style={{ marginBottom: 6 }}>Tempi (minuti)</p>
      <div className="grid-3">
        <div className="field">
          <input className="input" inputMode="numeric" placeholder="0" value={r.prepMin || ''} onChange={(e) => set('prepMin', num(e.target.value))} />
          <span className="tiny muted" style={{ paddingLeft: 4 }}>🔪 Preparazione</span>
        </div>
        <div className="field">
          <input className="input" inputMode="numeric" placeholder="0" value={r.cookMin || ''} onChange={(e) => set('cookMin', num(e.target.value))} />
          <span className="tiny muted" style={{ paddingLeft: 4 }}>🔥 Cottura</span>
        </div>
        <div className="field">
          <input className="input" inputMode="numeric" placeholder="0" value={r.restMin || ''} onChange={(e) => set('restMin', num(e.target.value))} />
          <span className="tiny muted" style={{ paddingLeft: 4 }}>⏳ Riposo</span>
        </div>
      </div>

      <div className="editor-box">
        <p className="h2" style={{ fontSize: 16, marginBottom: 12 }}>🔥 Cottura</p>
        <div className="row" style={{ marginBottom: 10 }}>
          <input className="input grow" list="methods" placeholder="Metodo (es. Forno ventilato)" value={r.cooking.method} onChange={(e) => set('cooking', { ...r.cooking, method: e.target.value })} />
          <div className="unit-input">
            <input className="input" inputMode="numeric" placeholder="—" value={r.cooking.tempC ?? ''} onChange={(e) => set('cooking', { ...r.cooking, tempC: e.target.value ? num(e.target.value) : null })} />
            <span>°C</span>
          </div>
        </div>
        <textarea className="textarea" rows={2} placeholder="Note di cottura (ripiano, a metà girare, ecc.)" value={r.cooking.notes} onChange={(e) => set('cooking', { ...r.cooking, notes: e.target.value })} />
        <p className="h2" style={{ fontSize: 16, margin: '16px 0 12px' }}>⏳ Riposo</p>
        <textarea className="textarea" rows={2} placeholder="Note di riposo (in frigo coperto, a temperatura ambiente…)" value={r.restNotes ?? ''} onChange={(e) => set('restNotes', e.target.value)} />
      </div>
      <datalist id="methods">
        {METHODS.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <datalist id="units">
        {UNITS.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>

      <h2 className="h2 section-title">Ingredienti</h2>
      <div className="list" style={{ gap: 8 }}>
        {r.ingredients.map((ing, i) => (
          <div key={i} className="ing-edit">
            <button className="emoji-btn sm" onClick={() => setEmojiFor(i)} aria-label="Emoji">
              {ing.emoji}
            </button>
            <input className="input grow" placeholder="Ingrediente" value={ing.name} onChange={(e) => setIng(i, { name: e.target.value })} />
            <input className="input qty" placeholder="Q.tà" inputMode="decimal" value={ing.qty} onChange={(e) => setIng(i, { qty: e.target.value })} />
            <input className="input unit" placeholder="unità" list="units" value={ing.unit} onChange={(e) => setIng(i, { unit: e.target.value })} />
            <button className="icon-btn ghost sm" aria-label="Rimuovi" onClick={() => set('ingredients', r.ingredients.filter((_, j) => j !== i))}>
              <Icon.close />
            </button>
          </div>
        ))}
      </div>
      <button className="btn soft sm" style={{ marginTop: 10 }} onClick={() => set('ingredients', [...r.ingredients, emptyIng()])}>
        <Icon.plus /> Ingrediente
      </button>

      <h2 className="h2 section-title">Passaggi</h2>
      <div className="list" style={{ gap: 10 }}>
        {r.steps.map((s, i) => (
          <div key={i} className="step-edit card">
            <div className="step-edit-head">
              <span className="step-n">{i + 1}</span>
              <div className="unit-input" style={{ width: 120 }}>
                <input className="input" inputMode="numeric" placeholder="min" value={s.minutes ?? ''} onChange={(e) => setStep(i, { minutes: e.target.value ? num(e.target.value) : null })} />
                <span>⏱</span>
              </div>
              <span className="grow" />
              <button className="icon-btn ghost sm" onClick={() => moveStep(i, -1)} aria-label="Su"><Icon.up /></button>
              <button className="icon-btn ghost sm" onClick={() => moveStep(i, 1)} aria-label="Giù"><Icon.down /></button>
              <button className="icon-btn ghost sm" onClick={() => set('steps', r.steps.filter((_, j) => j !== i))} aria-label="Elimina"><Icon.close /></button>
            </div>
            <textarea className="textarea" rows={3} placeholder="Descrivi il passaggio…" value={s.text} onChange={(e) => setStep(i, { text: e.target.value })} />
          </div>
        ))}
      </div>
      <button className="btn soft sm" style={{ marginTop: 10 }} onClick={() => set('steps', [...r.steps, { text: '', minutes: null }])}>
        <Icon.plus /> Passaggio
      </button>

      {existing && (
        <button className="btn danger block" style={{ marginTop: 34 }} onClick={() => setConfirmDel(true)}>
          Elimina ricetta
        </button>
      )}

      <div className="sticky-cta">
        <button className="btn block" onClick={save}>
          Salva ricetta
        </button>
      </div>

      <Sheet open={emojiFor !== null} onClose={() => setEmojiFor(null)} title="Emoji ingrediente">
        <EmojiPicker
          value={emojiFor !== null ? r.ingredients[emojiFor]?.emoji : ''}
          onChange={(e) => {
            if (emojiFor === null) return;
            setManualEmoji(new Set(manualEmoji).add(emojiFor));
            setIng(emojiFor, { emoji: e });
            setEmojiFor(null);
          }}
        />
      </Sheet>
      <Sheet open={confirmDel} onClose={() => setConfirmDel(false)} title="Eliminare la ricetta?">
        <p className="muted" style={{ marginBottom: 18 }}>“{r.title}” verrà eliminata anche per gli altri membri della Casa.</p>
        <div className="row">
          <button className="btn soft grow" onClick={() => setConfirmDel(false)}>Annulla</button>
          <button
            className="btn grow"
            style={{ background: 'var(--danger)' }}
            onClick={() => {
              if (existing) actions.removeRecipe(existing);
              nav('/ricette', { replace: true });
            }}
          >
            Elimina
          </button>
        </div>
      </Sheet>
    </div>
  );
}

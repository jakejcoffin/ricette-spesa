import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useData, useImage } from '../data/store';
import type { Category, Recipe } from '../data/types';
import { Icon, minutesLabel } from '../components/ui';
import { plain } from '../lib/normalize';

export const CATEGORIES: { id: Category; label: string; emoji: string; tint: string }[] = [
  { id: 'pranzo', label: 'Pranzo', emoji: '🍝', tint: 'var(--p-peach)' },
  { id: 'cena', label: 'Cena', emoji: '🍽️', tint: 'var(--p-aqua)' },
  { id: 'dolci', label: 'Dolci', emoji: '🍰', tint: 'var(--p-pink)' },
];
export const catOf = (c: Category) => CATEGORIES.find((x) => x.id === c) ?? CATEGORIES[0];
export const totalMin = (r: Recipe) => (r.prepMin || 0) + (r.cookMin || 0) + (r.restMin || 0);
export const DIFFICULTY: Record<string, string> = { facile: 'Facile', media: 'Media', difficile: 'Difficile' };

type Filter = 'tutte' | 'preferite' | Category;

export default function Recipes() {
  const { recipes } = useData();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = (params.get('cat') as Filter) || 'tutte';
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const query = plain(q);
    return recipes
      .filter((r) => (filter === 'tutte' ? true : filter === 'preferite' ? r.favorite : r.category === filter))
      .filter(
        (r) =>
          !query ||
          plain(r.title).includes(query) ||
          r.ingredients.some((i) => plain(i.name).includes(query)),
      )
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [recipes, filter, q]);

  const setFilter = (f: Filter) => setParams(f === 'tutte' ? {} : { cat: f }, { replace: true });

  return (
    <div className="page">
      <div className="topbar">
        <span />
        <h1 className="title">Tutte le ricette</h1>
        <span />
      </div>
      <label className="search" style={{ marginBottom: 16 }}>
        <Icon.search />
        <input placeholder="Cerca ricetta o ingrediente" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="chips" style={{ marginBottom: 20 }}>
        <button className={'chip' + (filter === 'tutte' ? ' active' : '')} onClick={() => setFilter('tutte')}>
          Tutte
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={'chip' + (filter === c.id ? ' active' : '')} onClick={() => setFilter(c.id)}>
            {c.label}
          </button>
        ))}
        <button className={'chip' + (filter === 'preferite' ? ' active' : '')} onClick={() => setFilter('preferite')}>
          ♥ Preferite
        </button>
      </div>

      {list.length ? (
        <div className="list">
          {list.map((r) => (
            <RecipeRow key={r.id} recipe={r} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="big">📖</div>
          <p>{recipes.length ? 'Nessuna ricetta trovata.' : 'Ancora nessuna ricetta.'}</p>
          {!recipes.length && <p className="small">Tocca + per scrivere la prima.</p>}
        </div>
      )}

      <button className="fab" aria-label="Nuova ricetta" onClick={() => nav('/ricette/nuova' + (CATEGORIES.some((c) => c.id === filter) ? `?cat=${filter}` : ''))}>
        <Icon.plus />
      </button>
    </div>
  );
}

export function RecipeThumb({ recipe, className = 'thumb' }: { recipe: Recipe; className?: string }) {
  const img = useImage(recipe.imageId);
  const cat = catOf(recipe.category);
  return (
    <div className={className} style={{ background: cat.tint }}>
      {img ? <img src={img} alt="" /> : <span>{recipe.ingredients[0]?.emoji || cat.emoji}</span>}
    </div>
  );
}

export function RecipeRow({ recipe }: { recipe: Recipe }) {
  const t = totalMin(recipe);
  return (
    <Link to={`/ricette/${recipe.id}`} className="list-row">
      <RecipeThumb recipe={recipe} />
      <div className="grow" style={{ minWidth: 0 }}>
        <p className="name ellipsis">{recipe.title}</p>
        <div className="meta">
          <Icon.clock />
          <span>{minutesLabel(t)}</span>
          <span className="dot" />
          <span>{DIFFICULTY[recipe.difficulty]}</span>
          {recipe.favorite && (
            <>
              <span className="dot" />
              <span style={{ color: 'var(--danger)' }}>♥</span>
            </>
          )}
        </div>
      </div>
      <Icon.chev />
    </Link>
  );
}

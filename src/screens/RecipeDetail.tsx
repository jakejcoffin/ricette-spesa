import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ingredientStatus, useActions, useData, useImage } from '../data/store';
import type { Ingredient } from '../data/types';
import { Icon, Sheet, minutesLabel, toast } from '../components/ui';
import { DIFFICULTY, catOf } from './Recipes';

export default function RecipeDetail() {
  const { id } = useParams();
  const { recipes, items, ready } = useData();
  const actions = useActions();
  const nav = useNavigate();
  const recipe = recipes.find((r) => r.id === id);
  const img = useImage(recipe?.imageId);
  const [picker, setPicker] = useState(false);

  if (!recipe)
    return (
      <div className="page">
        <div className="empty">{ready ? 'Ricetta non trovata.' : '…'}</div>
      </div>
    );

  const cat = catOf(recipe.category);
  const statuses = recipe.ingredients.map((ing) => ({ ing, st: ingredientStatus(ing, items) }));
  const missing = statuses.filter((s) => s.st.state === 'missing');
  const notListed = statuses.filter((s) => s.st.state === 'none');
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav('/ricette', { replace: true }));

  return (
    <div className="detail">
      <div className="hero" style={{ background: cat.tint }}>
        {img ? <img src={img} alt={recipe.title} /> : <span className="hero-emoji">{recipe.ingredients[0]?.emoji || cat.emoji}</span>}
        <button className="icon-btn hero-btn left" onClick={back} aria-label="Indietro">
          <Icon.back />
        </button>
        <div className="hero-btn right row" style={{ gap: 10 }}>
          <button className="icon-btn" onClick={() => nav(`/ricette/${recipe.id}/modifica`)} aria-label="Modifica">
            <Icon.edit />
          </button>
          <button className="icon-btn" onClick={() => actions.toggleFavorite(recipe)} aria-label="Preferita">
            <Icon.heart filled={recipe.favorite} />
          </button>
        </div>
      </div>

      <div className="detail-body">
        <span className="badge b-lav" style={{ marginBottom: 10 }}>
          {cat.emoji} {cat.label}
        </span>
        <h1 className="detail-title">{recipe.title}</h1>
        {recipe.description && <p className="detail-desc">{recipe.description}</p>}

        <div className="info-boxes">
          <div className="info-box">
            <Icon.timer />
            <span className="muted small">Tempo totale</span>
            <b>{minutesLabel(recipe.prepMin + recipe.cookMin + recipe.restMin)}</b>
          </div>
          <div className="info-box">
            <Icon.chef />
            <span className="muted small">Difficoltà</span>
            <b>{DIFFICULTY[recipe.difficulty]}</b>
          </div>
          <div className="info-box">
            <Icon.people />
            <span className="muted small">Porzioni</span>
            <b>
              {recipe.servings} <span className="light">persone</span>
            </b>
          </div>
        </div>

        <div className="times">
          {recipe.prepMin > 0 && <span className="badge b-green">🔪 Preparazione {minutesLabel(recipe.prepMin)}</span>}
          {recipe.cookMin > 0 && <span className="badge b-peach">🔥 Cottura {minutesLabel(recipe.cookMin)}</span>}
          {recipe.restMin > 0 && <span className="badge b-aqua">⏳ Riposo {minutesLabel(recipe.restMin)}</span>}
        </div>

        {(recipe.cooking?.method || recipe.cooking?.tempC || recipe.cooking?.notes) && (
          <div className="spec card">
            <div className="spec-icon b-peach">
              <Icon.flame />
            </div>
            <div className="grow">
              <p className="spec-title">
                Cottura{recipe.cooking.method && `: ${recipe.cooking.method}`}
                {recipe.cooking.tempC ? ` · ${recipe.cooking.tempC} °C` : ''}
                {recipe.cookMin ? ` · ${minutesLabel(recipe.cookMin)}` : ''}
              </p>
              {recipe.cooking.notes && <p className="muted small pre">{recipe.cooking.notes}</p>}
            </div>
          </div>
        )}
        {(recipe.restMin > 0 || recipe.restNotes) && (
          <div className="spec card">
            <div className="spec-icon b-aqua">
              <Icon.moon />
            </div>
            <div className="grow">
              <p className="spec-title">Riposo{recipe.restMin ? ` · ${minutesLabel(recipe.restMin)}` : ''}</p>
              {recipe.restNotes && <p className="muted small pre">{recipe.restNotes}</p>}
            </div>
          </div>
        )}

        <h2 className="h2 section-title">Ingredienti ({recipe.ingredients.length})</h2>
        {missing.length > 0 && (
          <div className="alert">
            <span>🛒</span>
            <p>
              <b>{missing.length === 1 ? '1 ingrediente è' : `${missing.length} ingredienti sono`} nella lista della spesa</b>
              <br />
              <span className="small">quindi {missing.length === 1 ? 'manca' : 'mancano'} in casa.</span>
            </p>
          </div>
        )}
        <div className="list">
          {statuses.map(({ ing, st }, i) => (
            <div className="ing card" key={i}>
              <div className="ing-emoji">{ing.emoji}</div>
              <div className="grow" style={{ minWidth: 0 }}>
                <p className="ing-name">{ing.name}</p>
                <p className="muted small">{[ing.qty, ing.unit].filter(Boolean).join(' ') || 'q.b.'}</p>
              </div>
              {st.state === 'missing' ? (
                <span className="badge b-pink">Manca · in lista</span>
              ) : st.state === 'taken' ? (
                <span className="badge b-green">✓ Preso</span>
              ) : (
                <button
                  className="ing-add"
                  aria-label="Aggiungi alla lista"
                  onClick={() => {
                    actions.addIngredientsToList([ing]);
                    toast(`${ing.name} aggiunto alla lista`);
                  }}
                >
                  <Icon.plus />
                </button>
              )}
            </div>
          ))}
        </div>

        {recipe.steps.length > 0 && (
          <>
            <h2 className="h2 section-title">Preparazione</h2>
            <ol className="steps">
              {recipe.steps.map((s, i) => (
                <li key={i} className="step card">
                  <span className="step-n">{i + 1}</span>
                  <div className="grow">
                    <p className="pre">{s.text}</p>
                    {s.minutes ? <span className="badge b-yellow" style={{ marginTop: 8 }}>⏱ {minutesLabel(s.minutes)}</span> : null}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      {notListed.length > 0 && (
        <div className="sticky-cta">
          <button className="btn block" onClick={() => setPicker(true)}>
            🛒 Aggiungi ingredienti alla lista
          </button>
        </div>
      )}

      <AddIngredientsSheet open={picker} onClose={() => setPicker(false)} ingredients={notListed.map((s) => s.ing)} />
    </div>
  );
}

function AddIngredientsSheet({ open, onClose, ingredients }: { open: boolean; onClose: () => void; ingredients: Ingredient[] }) {
  const { addIngredientsToList } = useActions();
  const [sel, setSel] = useState<Set<number>>(new Set());
  const toggle = (i: number) => {
    const s = new Set(sel);
    if (s.has(i)) s.delete(i);
    else s.add(i);
    setSel(s);
  };
  const allOn = sel.size === ingredients.length;
  return (
    <Sheet open={open} onClose={onClose} title="Cosa ti manca?">
      <p className="muted small" style={{ marginTop: -8, marginBottom: 14 }}>
        Seleziona gli ingredienti che non hai in casa.
      </p>
      <button className="chip sm" style={{ marginBottom: 12 }} onClick={() => setSel(allOn ? new Set() : new Set(ingredients.map((_, i) => i)))}>
        {allOn ? 'Deseleziona tutti' : 'Seleziona tutti'}
      </button>
      <div className="list" style={{ gap: 8, marginBottom: 18 }}>
        {ingredients.map((ing, i) => (
          <button key={i} className={'pick-row' + (sel.has(i) ? ' on' : '')} onClick={() => toggle(i)}>
            <span className="item-check">{sel.has(i) && <Icon.check />}</span>
            <span style={{ fontSize: 22 }}>{ing.emoji}</span>
            <span className="grow" style={{ textAlign: 'left' }}>
              {ing.name}
            </span>
            <span className="muted small">{[ing.qty, ing.unit].filter(Boolean).join(' ')}</span>
          </button>
        ))}
      </div>
      <button
        className="btn block"
        disabled={!sel.size}
        onClick={() => {
          addIngredientsToList(ingredients.filter((_, i) => sel.has(i)));
          toast(`${sel.size} ingredienti aggiunti alla lista`);
          setSel(new Set());
          onClose();
        }}
      >
        Aggiungi {sel.size || ''} alla lista
      </button>
    </Sheet>
  );
}

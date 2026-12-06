import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useActions, useData } from '../data/store';
import type { LoyaltyCard } from '../data/types';
import { CardForm, CardFullscreen, CardTile } from '../components/LoyaltyCards';
import { Icon, toast } from '../components/ui';

export default function Cards() {
  const { cards } = useData();
  const { saveCard, removeCard } = useActions();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const [editing, setEditing] = useState<LoyaltyCard | null>(null);
  const formOpen = params.has('nuova') || !!editing;

  const sorted = [...cards].sort((a, b) => a.order - b.order);
  const shown = id ? cards.find((c) => c.id === id) : null;

  const closeForm = () => {
    setEditing(null);
    if (params.has('nuova')) setParams({}, { replace: true });
  };

  return (
    <div className="page">
      <div className="topbar">
        <span />
        <h1 className="title">Carte fedeltà</h1>
        <span />
      </div>

      {sorted.length ? (
        <div className="cards-grid">
          {sorted.map((c) => (
            <CardTile key={c.id} card={c} onClick={() => nav(`/carte/${c.id}`)} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="big">💳</div>
          <p>Aggiungi le carte dei tuoi supermercati.</p>
          <p className="small">Le trovi sempre in Home, pronte da mostrare alla cassa.</p>
        </div>
      )}

      <button className="fab" aria-label="Nuova carta" onClick={() => setParams({ nuova: '1' }, { replace: true })}>
        <Icon.plus />
      </button>

      {shown && !editing && <CardFullscreen card={shown} onClose={() => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav('/carte', { replace: true }))} onEdit={() => setEditing(shown)} />}

      <CardForm
        open={formOpen}
        card={editing}
        onClose={closeForm}
        onSave={(c) => {
          saveCard(c);
          toast('Carta salvata');
          closeForm();
        }}
        onDelete={(c) => {
          removeCard(c);
          setEditing(null);
          toast('Carta eliminata');
          nav('/carte', { replace: true });
        }}
      />
    </div>
  );
}

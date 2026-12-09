import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../data/session';
import { useData } from '../data/store';
import { Icon } from '../components/ui';
import { CardTile } from '../components/LoyaltyCards';
import { RecipeRow } from './Recipes';

export default function Home() {
  const { user, household, mode } = useSession();
  const { items, recipes, cards } = useData();
  const nav = useNavigate();
  const toBuy = items.filter((i) => !i.checked).sort((a, b) => b.createdAt - a.createdAt);
  const recent = [...recipes].sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt).slice(0, 3);
  const sortedCards = [...cards].sort((a, b) => a.order - b.order);
  const others = household ? Object.entries(household.memberNames).filter(([uid]) => uid !== user?.uid).map(([, n]) => n) : [];

  return (
    <div className="page">
      <header className="home-head">
        <div>
          <p className="muted small">{mode === 'firebase' && others.length ? `Casa con ${others.join(', ')}` : 'Bentornato'}</p>
          <h1 className="title">Ciao{user?.name ? ` ${user.name}` : ''} 👋</h1>
        </div>
        <Link to="/impostazioni" className="icon-btn" aria-label="Impostazioni">
          <Icon.gear />
        </Link>
      </header>

      <div className="home-tiles">
        <Link to="/spesa" className="tile tile-dark">
          <span className="tile-emoji">🛒</span>
          <div>
            <p className="tile-num">{toBuy.length}</p>
            <p className="tile-label">da comprare</p>
          </div>
          <div className="tile-peek">
            {toBuy.slice(0, 6).map((i) => (
              <span key={i.id}>{i.emoji}</span>
            ))}
          </div>
          <p className="tile-title">Lista spesa</p>
        </Link>
        <Link to="/ricette" className="tile tile-green">
          <span className="tile-emoji">🍲</span>
          <div>
            <p className="tile-num">{recipes.length}</p>
            <p className="tile-label">ricette</p>
          </div>
          <div className="tile-peek" style={{ fontSize: 13.5, opacity: 0.65 }}>Pranzo · Cena · Dolci</div>
          <p className="tile-title">Ricette</p>
        </Link>
      </div>

      <div className="section-head">
        <h2 className="h2">Carte fedeltà</h2>
        <Link to="/carte">Tutte</Link>
      </div>
      <div className="card-strip">
        {sortedCards.map((c) => (
          <CardTile key={c.id} card={c} onClick={() => nav(`/carte/${c.id}`)} compact />
        ))}
        <button className="card-tile add compact" onClick={() => nav('/carte?nuova=1')}>
          <span style={{ fontSize: 26 }}>＋</span>
          <span className="small">Aggiungi</span>
        </button>
      </div>

      {recent.length > 0 && (
        <>
          <div className="section-head">
            <h2 className="h2">Ricette</h2>
            <Link to="/ricette">Vedi tutte</Link>
          </div>
          <div className="list">
            {recent.map((r) => (
              <RecipeRow key={r.id} recipe={r} />
            ))}
          </div>
        </>
      )}

      {mode === 'local' && (
        <p className="local-note small">
          Modalità locale: i dati restano su questo dispositivo. Configura Firebase (vedi README) per condividere tutto con altre persone.
        </p>
      )}
    </div>
  );
}

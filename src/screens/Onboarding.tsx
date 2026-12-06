import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSession } from '../data/session';
import { Spinner } from '../components/ui';

function Hero({ children }: { children: React.ReactNode }) {
  return (
    <div className="center-screen">
      <div style={{ width: '100%', maxWidth: 380 }}>
        <img src="./icon.svg" alt="" width={84} height={84} style={{ margin: '0 auto 22px', borderRadius: 22 }} />
        {children}
      </div>
    </div>
  );
}

export function SignIn() {
  const { signIn, error } = useSession();
  return (
    <Hero>
      <h1 className="title">Ricette &amp; Spesa</h1>
      <p className="muted" style={{ margin: '10px 0 28px' }}>
        Lista della spesa, ricette e carte fedeltà condivise in famiglia.
      </p>
      <button className="btn block" onClick={signIn}>
        Accedi con Google
      </button>
      {error && <p className="small" style={{ color: 'var(--danger)', marginTop: 14 }}>{error}</p>}
    </Hero>
  );
}

export function SetupHousehold() {
  const { user, createHousehold, joinHousehold, signOut } = useSession();
  const [code, setCode] = useState(sessionStorage.getItem('rs-join') || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      sessionStorage.removeItem('rs-join');
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Hero>
      <h1 className="title">Ciao {user?.name} 👋</h1>
      <p className="muted" style={{ margin: '10px 0 26px' }}>
        Hai ricevuto un codice di invito? Inseriscilo per entrare nella Casa condivisa.
      </p>
      <div className="row">
        <input
          className="input grow"
          placeholder="Codice (es. K7M2QX)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          style={{ textAlign: 'center', letterSpacing: '.2em', fontWeight: 600 }}
        />
        <button className="btn" disabled={busy || code.trim().length < 4} onClick={() => run(() => joinHousehold(code))}>
          Entra
        </button>
      </div>
      <p className="muted small" style={{ margin: '26px 0 12px' }}>
        oppure
      </p>
      <button className="btn light block" disabled={busy} onClick={() => run(() => createHousehold('Casa'))}>
        {busy ? <Spinner dark /> : 'Crea una nuova Casa'}
      </button>
      {err && <p className="small" style={{ color: 'var(--danger)', marginTop: 14 }}>{err}</p>}
      <button className="small muted" style={{ marginTop: 30 }} onClick={signOut}>
        Esci
      </button>
    </Hero>
  );
}

export function Join() {
  const { code = '' } = useParams();
  const { status, signIn, joinHousehold, household, mode } = useSession();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  sessionStorage.setItem('rs-join', code.toUpperCase());

  const join = async () => {
    setBusy(true);
    setErr(null);
    try {
      await joinHousehold(code);
      sessionStorage.removeItem('rs-join');
      nav('/', { replace: true });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Hero>
      <h1 className="title">Invito 🏡</h1>
      <p className="muted" style={{ margin: '10px 0 8px' }}>Sei stato invitato in una Casa condivisa.</p>
      <p style={{ fontSize: 26, fontWeight: 600, letterSpacing: '.2em', margin: '6px 0 26px' }}>{code.toUpperCase()}</p>
      {mode === 'local' ? (
        <p className="muted small">Questa installazione non ha Firebase configurato: la condivisione non è disponibile.</p>
      ) : status === 'loading' ? (
        <Spinner dark />
      ) : status === 'signedOut' ? (
        <button className="btn block" onClick={signIn}>
          Accedi con Google per entrare
        </button>
      ) : (
        <>
          {household && (
            <p className="muted small" style={{ marginBottom: 14 }}>
              Attenzione: lascerai la Casa attuale “{household.name}”.
            </p>
          )}
          <button className="btn block" disabled={busy} onClick={join}>
            {busy ? <Spinner /> : 'Entra nella Casa'}
          </button>
        </>
      )}
      {err && <p className="small" style={{ color: 'var(--danger)', marginTop: 14 }}>{err}</p>}
      <button className="small muted" style={{ marginTop: 30 }} onClick={() => nav('/', { replace: true })}>
        Annulla
      </button>
    </Hero>
  );
}

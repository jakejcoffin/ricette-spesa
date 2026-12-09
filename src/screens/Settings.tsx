import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../data/session';
import { useActions, useData } from '../data/store';
import type { Aisle } from '../data/types';
import { COLLECTIONS } from '../data/types';
import { EmojiPicker, Icon, Sheet, Spinner, toast } from '../components/ui';
import { DEFAULT_MODEL, geminiSettings, listImageModels } from '../lib/gemini';

export default function Settings() {
  const nav = useNavigate();
  return (
    <div className="page settings">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Indietro">
          <Icon.back />
        </button>
        <h1 className="title" style={{ fontSize: 24 }}>Impostazioni</h1>
        <span />
      </div>
      <HouseSection />
      <AislesSection />
      <GeminiSection />
      <BackupSection />
    </div>
  );
}

function HouseSection() {
  const s = useSession();
  const [name, setName] = useState(s.user?.name ?? '');
  if (s.mode === 'local') {
    return (
      <section className="set-card">
        <h2 className="h2">👤 Profilo</h2>
        <div className="field" style={{ marginTop: 12 }}>
          <label>Il tuo nome</label>
          <div className="row">
            <input className="input grow" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn sm" style={{ height: 46 }} onClick={() => { s.setLocalName(name.trim()); toast('Salvato'); }}>Salva</button>
          </div>
        </div>
        <p className="small muted">
          <b>Modalità locale</b>: i dati sono salvati solo in questo browser. Per condividere lista, ricette e carte con altre persone
          bisogna configurare Firebase (gratuito): trovi la guida nel file README del progetto.
        </p>
      </section>
    );
  }
  const h = s.household!;
  const link = `${location.origin}${location.pathname}#/join/${h.inviteCode}`;
  const share = async () => {
    const text = `Entra nella nostra Casa su Ricette & Spesa: ${link}`;
    if (navigator.share) await navigator.share({ title: 'Ricette & Spesa', text, url: link }).catch(() => {});
    else {
      await navigator.clipboard.writeText(link);
      toast('Link copiato');
    }
  };
  return (
    <section className="set-card">
      <h2 className="h2">🏡 {h.name}</h2>
      <p className="label" style={{ margin: '14px 0 8px' }}>Membri</p>
      <div className="members">
        {h.members.map((uid) => (
          <span key={uid} className="member">
            <span className="who big">{(h.memberNames[uid] || '?')[0].toUpperCase()}</span>
            {h.memberNames[uid] || 'Membro'}
            {uid === s.user?.uid && <span className="muted small"> (tu)</span>}
          </span>
        ))}
      </div>
      <p className="label" style={{ margin: '16px 0 8px' }}>Invita qualcuno</p>
      <div className="invite">
        <span className="invite-code">{h.inviteCode}</span>
        <button className="btn sm" onClick={share}>Condividi link</button>
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>Chi apre il link (o inserisce il codice) e accede con Google entra nella Casa e vede tutto.</p>
      <div className="row" style={{ marginTop: 18 }}>
        <span className="small muted grow">Accesso come {s.user?.name}</span>
        <button className="btn sm soft" onClick={s.signOut}>Esci</button>
      </div>
    </section>
  );
}

function AislesSection() {
  const { aisles, items } = useData();
  const { saveAisle, addAisle, moveAisle, removeAisle } = useActions();
  const [edit, setEdit] = useState<Aisle | null>(null);
  const [newName, setNewName] = useState('');
  const [pick, setPick] = useState(false);

  return (
    <section className="set-card">
      <h2 className="h2">🧭 Reparti e corsie</h2>
      <p className="small muted" style={{ margin: '6px 0 14px' }}>
        Mettili nell’ordine in cui li incontri nel supermercato: la lista seguirà lo stesso percorso.
      </p>
      <div className="aisle-list">
        {aisles.map((a, i) => (
          <div key={a.id} className="aisle-line">
            <button className="emoji-btn sm" onClick={() => { setEdit(a); setPick(true); }}>{a.emoji}</button>
            <input
              className="input grow"
              defaultValue={a.name}
              onBlur={(e) => e.target.value.trim() && e.target.value !== a.name && saveAisle({ ...a, name: e.target.value.trim() })}
            />
            <button className="icon-btn ghost sm" disabled={i === 0} onClick={() => moveAisle(a.id, -1)} aria-label="Su"><Icon.up /></button>
            <button className="icon-btn ghost sm" disabled={i === aisles.length - 1} onClick={() => moveAisle(a.id, 1)} aria-label="Giù"><Icon.down /></button>
            <button
              className="icon-btn ghost sm"
              aria-label="Elimina"
              onClick={() => {
                const n = items.filter((it) => it.aisleId === a.id).length;
                if (confirm(`Eliminare il reparto “${a.name}”?${n ? ` I ${n} articoli verranno spostati in “Altro”.` : ''}`)) removeAisle(a.id);
              }}
            >
              <Icon.trash />
            </button>
          </div>
        ))}
      </div>
      <form
        className="row"
        style={{ marginTop: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!newName.trim()) return;
          addAisle(newName.trim(), '🛒');
          setNewName('');
        }}
      >
        <input className="input grow" placeholder="Nuovo reparto o corsia (es. Corsia 5)" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn sm" style={{ height: 46 }} disabled={!newName.trim()}>Aggiungi</button>
      </form>
      <Sheet open={pick} onClose={() => setPick(false)} title="Emoji del reparto">
        <EmojiPicker value={edit?.emoji ?? ''} onChange={(e) => { if (edit) saveAisle({ ...edit, emoji: e }); setPick(false); }} />
      </Sheet>
    </section>
  );
}

function GeminiSection() {
  const [key, setKey] = useState(geminiSettings.key);
  const [model, setModel] = useState(geminiSettings.model);
  const [models, setModels] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = () => {
    geminiSettings.key = key;
    geminiSettings.model = model;
    toast('Impostazioni Gemini salvate');
  };
  const test = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const list = await listImageModels(key.trim());
      setModels(list);
      setMsg(list.length ? `Chiave valida ✓ — ${list.length} modelli immagine disponibili.` : 'Chiave valida, ma nessun modello immagine disponibile.');
      geminiSettings.key = key;
    } catch (e) {
      setMsg('⚠️ ' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="set-card">
      <h2 className="h2">✨ Illustrazioni (Gemini)</h2>
      <p className="small muted" style={{ margin: '6px 0 14px' }}>
        Crea una chiave gratuita su <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Google AI Studio</a>.
        La chiave resta salvata solo su questo dispositivo.
      </p>
      <div className="field">
        <label>Chiave API</label>
        <input className="input" type="password" autoComplete="off" placeholder="AIza…" value={key} onChange={(e) => setKey(e.target.value)} />
      </div>
      <div className="field">
        <label>Modello</label>
        <input className="input" list="gemini-models" value={model} onChange={(e) => setModel(e.target.value)} placeholder={DEFAULT_MODEL} />
        <datalist id="gemini-models">
          {(models ?? []).map((m) => <option key={m} value={m} />)}
        </datalist>
      </div>
      {models && models.length > 0 && (
        <div className="chips" style={{ marginBottom: 12, flexWrap: 'wrap', margin: '0 0 12px', padding: 0 }}>
          {models.map((m) => (
            <button key={m} className={'chip sm' + (m === model ? ' active' : '')} onClick={() => setModel(m)}>{m}</button>
          ))}
        </div>
      )}
      {msg && <p className="small" style={{ marginBottom: 12 }}>{msg}</p>}
      <div className="row">
        <button className="btn sm soft" disabled={!key.trim() || busy} onClick={test}>{busy ? <Spinner dark /> : 'Verifica chiave'}</button>
        <button className="btn sm" onClick={save}>Salva</button>
      </div>
    </section>
  );
}

function BackupSection() {
  const { backend } = useSession();
  const file = useRef<HTMLInputElement>(null);

  const exportJson = async () => {
    if (!backend) return;
    const out: Record<string, unknown[]> = {};
    for (const c of COLLECTIONS) out[c] = await backend.getAll(c);
    const blob = new Blob([JSON.stringify({ app: 'ricette-spesa', version: 1, exportedAt: new Date().toISOString(), data: out }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ricette-spesa-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (f?: File) => {
    if (!f || !backend) return;
    try {
      const json = JSON.parse(await f.text());
      const data = json.data as Record<string, { id: string }[]>;
      if (!data) throw new Error('File non valido');
      const n = Object.values(data).reduce((s, l) => s + l.length, 0);
      if (!confirm(`Importare ${n} elementi? Quelli con lo stesso identificativo verranno sovrascritti.`)) return;
      const ops = COLLECTIONS.flatMap((c) => (data[c] ?? []).map((d) => ({ type: 'set' as const, col: c, id: d.id, data: d as Record<string, unknown> })));
      backend.batch(ops);
      toast('Importazione completata');
    } catch (e) {
      toast('⚠️ ' + (e as Error).message);
    }
  };

  return (
    <section className="set-card">
      <h2 className="h2">💾 Backup</h2>
      <p className="small muted" style={{ margin: '6px 0 14px' }}>Esporta tutto (lista, ricette con immagini, carte) in un file, o importalo da un backup.</p>
      <div className="row">
        <button className="btn sm soft" onClick={exportJson}>Esporta JSON</button>
        <button className="btn sm soft" onClick={() => file.current?.click()}>Importa JSON</button>
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { importJson(e.target.files?.[0]); e.target.value = ''; }} />
    </section>
  );
}

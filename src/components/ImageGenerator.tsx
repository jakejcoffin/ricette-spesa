import { useRef, useState } from 'react';
import { compress, fileToDataUrl } from '../lib/image';
import { generateIllustration, geminiSettings, stylePrompt } from '../lib/gemini';
import { Icon, Spinner, toast } from './ui';

interface Props {
  image: string | null;
  title: string;
  onChange: (dataUrl: string | null) => void;
}

/** Reference photo → Gemini flat illustration, with manual fallbacks. */
export default function ImageGenerator({ image, title, onChange }: Props) {
  const [ref, setRef] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const refInput = useRef<HTMLInputElement>(null);
  const manualInput = useRef<HTMLInputElement>(null);
  const hasKey = !!geminiSettings.key;

  const pickRef = async (file?: File) => {
    if (!file) return;
    setErr(null);
    const small = await compress(await fileToDataUrl(file), 1024, 900_000);
    setRef(small);
    if (hasKey) generate(small);
  };

  const generate = async (src = ref) => {
    if (!src) return;
    setBusy(true);
    setErr(null);
    try {
      const out = await generateIllustration(src, title);
      onChange(await compress(out));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const manual = async (file?: File) => {
    if (!file) return;
    onChange(await compress(await fileToDataUrl(file)));
  };

  return (
    <div className="imggen">
      <div className="imggen-preview">
        {busy ? (
          <div className="imggen-busy">
            <Spinner dark />
            <span className="small muted">Sto disegnando l’illustrazione…</span>
          </div>
        ) : image ? (
          <img src={image} alt="" />
        ) : (
          <div className="imggen-empty">
            <span style={{ fontSize: 34 }}>🖼️</span>
            <span className="small muted">Nessuna illustrazione</span>
          </div>
        )}
        {ref && !busy && (
          <img className="imggen-ref" src={ref} alt="Foto di riferimento" title="Foto di riferimento" />
        )}
      </div>

      <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn sm" disabled={busy} onClick={() => refInput.current?.click()}>
          <Icon.camera /> {ref ? 'Cambia foto' : 'Foto di riferimento'}
        </button>
        {ref && (
          <button type="button" className="btn sm light" disabled={busy || !hasKey} onClick={() => generate()}>
            <Icon.sparkle /> {image ? 'Rigenera' : 'Genera'}
          </button>
        )}
        {image && !busy && (
          <button type="button" className="btn sm danger" onClick={() => onChange(null)}>
            Rimuovi
          </button>
        )}
      </div>

      {!hasKey && (
        <p className="small muted" style={{ marginTop: 10 }}>
          Per generare in automatico inserisci la chiave Gemini in <a href="#/impostazioni" style={{ textDecoration: 'underline' }}>Impostazioni</a>.
        </p>
      )}
      {err && <p className="small" style={{ color: 'var(--danger)', marginTop: 10 }}>{err}</p>}

      <details className="imggen-more">
        <summary className="small muted">Alternativa manuale</summary>
        <p className="small muted" style={{ margin: '8px 0' }}>
          Copia il prompt, incollalo in Gemini o ChatGPT insieme alla foto, poi carica qui l’immagine ottenuta.
        </p>
        <div className="row">
          <button
            type="button"
            className="btn sm soft"
            onClick={async () => {
              await navigator.clipboard.writeText(stylePrompt(title));
              toast('Prompt copiato');
            }}
          >
            Copia prompt
          </button>
          <button type="button" className="btn sm soft" onClick={() => manualInput.current?.click()}>
            Carica immagine
          </button>
        </div>
      </details>

      <input ref={refInput} type="file" accept="image/*" hidden onChange={(e) => { pickRef(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={manualInput} type="file" accept="image/*" hidden onChange={(e) => { manual(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
}

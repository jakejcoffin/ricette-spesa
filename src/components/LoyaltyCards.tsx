import { useEffect, useRef, useState } from 'react';
import type { BarcodeFormat, LoyaltyCard } from '../data/types';
import { Icon, Sheet } from './ui';
import { compress, fileToDataUrl } from '../lib/image';

export const CARD_COLORS = ['#1F3A2E', '#E5484D', '#F28C28', '#F6C445', '#3F9B5B', '#2F6FDB', '#6E56CF', '#D6409F', '#1E1F22', '#8A6A4F'];

export const FORMATS: { id: BarcodeFormat; label: string; bcid: string }[] = [
  { id: 'ean13', label: 'EAN-13 (barre, 13 cifre)', bcid: 'ean13' },
  { id: 'code128', label: 'Code 128 (barre)', bcid: 'code128' },
  { id: 'ean8', label: 'EAN-8', bcid: 'ean8' },
  { id: 'code39', label: 'Code 39', bcid: 'code39' },
  { id: 'upca', label: 'UPC-A', bcid: 'upca' },
  { id: 'itf14', label: 'ITF', bcid: 'interleaved2of5' },
  { id: 'qrcode', label: 'QR code', bcid: 'qrcode' },
];

function textColor(bg: string) {
  const n = parseInt(bg.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#1d2320' : '#ffffff';
}

/** Known chains → website, used to fetch the logo automatically from the store name. */
const KNOWN_SITES: [RegExp, string][] = [
  [/\bcoop\b/i, 'coop.it'],
  [/esselunga/i, 'esselunga.it'],
  [/conad/i, 'conad.it'],
  [/carrefour/i, 'carrefour.it'],
  [/\blidl\b/i, 'lidl.it'],
  [/eurospin/i, 'eurospin.it'],
  [/\baldi\b/i, 'aldi.it'],
  [/\bpenny\b/i, 'penny.it'],
  [/\bpam\b/i, 'pampanorama.it'],
  [/despar|eurospar|\bspar\b/i, 'despar.it'],
  [/famila/i, 'famila.it'],
  [/bennet/i, 'bennet.com'],
  [/\biper\b/i, 'iper.it'],
  [/\bali\b|aliper/i, 'alisupermercati.it'],
  [/\bpoli\b/i, 'gruppopoli.it'],
  [/lafarmacia/i, 'lafarmacia.it'],
  [/ikea/i, 'ikea.com'],
  [/\buci\b/i, 'ucicinemas.it'],
  [/decathlon/i, 'decathlon.it'],
  [/tigot/i, 'tigota.it'],
  [/acqua\s*&?\s*sapone/i, 'acquaesapone.it'],
  [/leroy/i, 'leroymerlin.it'],
  [/mediaworld/i, 'mediaworld.it'],
  [/unieuro/i, 'unieuro.it'],
  [/feltrinelli/i, 'lafeltrinelli.it'],
  [/sephora/i, 'sephora.it'],
  [/douglas/i, 'douglas.it'],
  [/\bobi\b/i, 'obi-italia.it'],
];

export function guessSite(store: string) {
  return KNOWN_SITES.find(([re]) => re.test(store))?.[1] ?? '';
}

function cleanSite(site: string) {
  return site.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '');
}

export function logoSrc(card: Pick<LoyaltyCard, 'logo' | 'site'>) {
  if (card.logo) return card.logo;
  const site = card.site && cleanSite(card.site);
  return site ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(site)}&sz=128` : null;
}

/** Store logo in a white circle; falls back to the emoji (or initial) if there is none or it fails to load. */
export function CardLogo({ card, size = 40 }: { card: LoyaltyCard; size?: number }) {
  const src = logoSrc(card);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <span className="card-logo" style={{ width: size, height: size, fontSize: size * 0.55 }}>
      {src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : card.emoji || card.store[0]?.toUpperCase()}
    </span>
  );
}

export function CardTile({ card, onClick, compact }: { card: LoyaltyCard; onClick: () => void; compact?: boolean }) {
  return (
    <button className={'card-tile' + (compact ? ' compact' : '')} style={{ background: card.color, color: textColor(card.color) }} onClick={onClick}>
      <CardLogo card={card} size={compact ? 34 : 40} />
      <span className="card-tile-store">{card.store}</span>
      {!compact && <span className="card-tile-num">•••• {card.number.slice(-4)}</span>}
    </button>
  );
}

/* ---------------- Barcode rendering (bwip-js, lazy-loaded) ---------------- */
export function Barcode({ card }: { card: Pick<LoyaltyCard, 'number' | 'format'> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setErr(null);
    import('bwip-js/browser').then(({ default: bwip }) => {
      if (!alive || !ref.current) return;
      const fmt = FORMATS.find((f) => f.id === card.format) ?? FORMATS[1];
      try {
        bwip.toCanvas(ref.current, {
          bcid: fmt.bcid,
          text: card.number.replace(/\s/g, ''),
          scale: 3,
          // bwip-js rejects an explicit `height: undefined`, so QR codes must not carry the key at all.
          ...(fmt.id === 'qrcode' ? {} : { height: 14 }),
          includetext: false,
          paddingwidth: 6,
          paddingheight: 6,
          backgroundcolor: 'FFFFFF',
        });
      } catch (e) {
        setErr(String((e as Error).message || e).replace(/^.*?: /, ''));
      }
    });
    return () => {
      alive = false;
    };
  }, [card.number, card.format]);
  return (
    <div className="barcode">
      <canvas ref={ref} style={{ display: err ? 'none' : 'block' }} />
      {err && <p className="small" style={{ color: 'var(--danger)' }}>Codice non valido per questo formato: {err}</p>}
    </div>
  );
}

export function CardFullscreen({ card, onClose, onEdit }: { card: LoyaltyCard; onClose: () => void; onEdit: () => void }) {
  // Keep the screen awake while showing the card at the checkout, where supported.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {});
    return () => {
      lock?.release().catch(() => {});
    };
  }, []);
  return (
    <div className="card-full">
      <div className="card-full-head" style={{ background: card.color, color: textColor(card.color) }}>
        <button className="icon-btn" onClick={onClose} aria-label="Chiudi">
          <Icon.close />
        </button>
        <div className="card-full-title">
          <CardLogo card={card} size={56} />
          <h1>{card.store}</h1>
        </div>
        <button className="icon-btn" onClick={onEdit} aria-label="Modifica">
          <Icon.edit />
        </button>
      </div>
      <div className="card-full-body">
        <Barcode card={card} />
        <p className="card-full-number">{card.number}</p>
        {card.note && <p className="muted">{card.note}</p>}
        <p className="muted small" style={{ marginTop: 22 }}>💡 Alza la luminosità dello schermo per una lettura più facile.</p>
      </div>
    </div>
  );
}

/* ---------------- Camera scanner ---------------- */
type Detected = { number: string; format: BarcodeFormat };

const NATIVE_MAP: Record<string, BarcodeFormat> = {
  ean_13: 'ean13', ean_8: 'ean8', code_128: 'code128', code_39: 'code39', upc_a: 'upca', itf: 'itf14', qr_code: 'qrcode',
};

export function Scanner({ onResult, onClose }: { onResult: (d: Detected) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let stop = () => {};
    let done = false;
    const finish = (d: Detected) => {
      if (done) return;
      done = true;
      stop();
      onResult(d);
    };
    (async () => {
      try {
        const W = window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string; format: string }[]> } };
        if (W.BarcodeDetector) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          const v = video.current!;
          v.srcObject = stream;
          await v.play();
          const det = new W.BarcodeDetector({ formats: Object.keys(NATIVE_MAP) });
          let raf = 0;
          const tick = async () => {
            if (done) return;
            try {
              const codes = await det.detect(v);
              if (codes[0]) return finish({ number: codes[0].rawValue, format: NATIVE_MAP[codes[0].format] ?? 'code128' });
            } catch {
              /* frame not ready */
            }
            raf = window.setTimeout(tick, 200);
          };
          tick();
          stop = () => {
            clearTimeout(raf);
            stream.getTracks().forEach((t) => t.stop());
          };
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          const { BarcodeFormat: ZF } = await import('@zxing/library');
          const map: Partial<Record<number, BarcodeFormat>> = {
            [ZF.EAN_13]: 'ean13', [ZF.EAN_8]: 'ean8', [ZF.CODE_128]: 'code128', [ZF.CODE_39]: 'code39', [ZF.UPC_A]: 'upca', [ZF.ITF]: 'itf14', [ZF.QR_CODE]: 'qrcode',
          };
          const reader = new BrowserMultiFormatReader();
          const controls = await reader.decodeFromVideoDevice(undefined, video.current!, (res) => {
            if (res) finish({ number: res.getText(), format: map[res.getBarcodeFormat()] ?? 'code128' });
          });
          stop = () => controls.stop();
        }
      } catch (e) {
        setErr('Fotocamera non disponibile: ' + ((e as Error).message || e));
      }
    })();
    return () => {
      done = true;
      stop();
    };
  }, [onResult]);

  return (
    <div className="scanner">
      <video ref={video} playsInline muted />
      <div className="scanner-frame" />
      <p className="scanner-hint">{err ?? 'Inquadra il codice a barre della carta'}</p>
      <button className="icon-btn scanner-close" onClick={onClose} aria-label="Chiudi">
        <Icon.close />
      </button>
    </div>
  );
}

/* ---------------- Add / edit form ---------------- */
export function CardForm({ card, open, onClose, onSave, onDelete }: {
  card: LoyaltyCard | null;
  open: boolean;
  onClose: () => void;
  onSave: (c: LoyaltyCard) => void;
  onDelete?: (c: LoyaltyCard) => void;
}) {
  const [c, setC] = useState<LoyaltyCard>(() => card ?? newCard());
  const [scan, setScan] = useState(false);
  useEffect(() => {
    if (open) setC(card ?? newCard());
  }, [open, card]);

  const set = (patch: Partial<LoyaltyCard>) => setC((p) => ({ ...p, ...patch }));

  return (
    <>
      <Sheet open={open && !scan} onClose={onClose} title={card ? 'Modifica carta' : 'Nuova carta fedeltà'}>
        <div className="field">
          <label>Supermercato / negozio</label>
          <input
            className="input"
            placeholder="Es. Esselunga"
            value={c.store}
            onChange={(e) => {
              const store = e.target.value;
              // Follow the store name with a known website until the user types their own.
              setC((p) => ({ ...p, store, site: !p.site || p.site === guessSite(p.store) ? guessSite(store) : p.site }));
            }}
          />
        </div>
        <div className="field">
          <label>Logo</label>
          <div className="row">
            <CardLogo card={c} size={46} />
            <input
              className="input grow"
              inputMode="url"
              placeholder="Sito del negozio, es. coop.it"
              value={c.site ?? ''}
              onChange={(e) => set({ site: e.target.value })}
            />
            <label className="btn sm soft" style={{ height: 46 }}>
              {c.logo ? 'Cambia' : 'Carica'}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) set({ logo: await compress(await fileToDataUrl(f), 160, 40_000) });
                }}
              />
            </label>
          </div>
          {c.logo && (
            <button className="small muted" style={{ alignSelf: 'flex-start', padding: '2px 4px' }} onClick={() => set({ logo: '' })}>
              Usa il logo del sito invece dell’immagine caricata
            </button>
          )}
        </div>
        <div className="field">
          <label>Numero carta</label>
          <div className="row">
            <input className="input grow" inputMode="text" placeholder="Numero sotto il codice a barre" value={c.number} onChange={(e) => set({ number: e.target.value })} />
            <button className="btn sm" style={{ height: 46 }} onClick={() => setScan(true)}>
              <Icon.camera /> Scansiona
            </button>
          </div>
        </div>
        <div className="field">
          <label>Formato del codice</label>
          <select className="select" value={c.format} onChange={(e) => set({ format: e.target.value as BarcodeFormat })}>
            {FORMATS.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Colore</label>
          <div className="colors">
            {CARD_COLORS.map((col) => (
              <button key={col} className={'color' + (c.color === col ? ' sel' : '')} style={{ background: col }} onClick={() => set({ color: col })} aria-label={col} />
            ))}
          </div>
        </div>
        <div className="field">
          <label>Nota (facoltativa)</label>
          <input className="input" placeholder="Es. intestata a un familiare" value={c.note ?? ''} onChange={(e) => set({ note: e.target.value })} />
        </div>
        {c.number.trim() && (
          <div style={{ marginBottom: 16 }}>
            <Barcode card={c} />
          </div>
        )}
        <div className="row">
          {card && onDelete && (
            <button className="btn danger" onClick={() => onDelete(card)} aria-label="Elimina">
              <Icon.trash />
            </button>
          )}
          <button className="btn grow" disabled={!c.store.trim() || !c.number.trim()} onClick={() => onSave({ ...c, store: c.store.trim(), number: c.number.trim() })}>
            Salva carta
          </button>
        </div>
      </Sheet>
      {open && scan && (
        <Scanner
          onClose={() => setScan(false)}
          onResult={(d) => {
            set({ number: d.number, format: d.format });
            setScan(false);
          }}
        />
      )}
    </>
  );
}

function newCard(): LoyaltyCard {
  return { id: '', store: '', number: '', format: 'ean13', color: CARD_COLORS[Math.floor(Math.random() * CARD_COLORS.length)], emoji: '🛒', order: Date.now() };
}

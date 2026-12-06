import { splitDataUrl } from './image';

const API = 'https://generativelanguage.googleapis.com/v1beta';
export const DEFAULT_MODEL = 'gemini-2.5-flash-image';

/** Settings are stored only in this browser (never synced, never committed). */
export const geminiSettings = {
  get key() {
    return localStorage.getItem('rs-gemini-key') || '';
  },
  set key(v: string) {
    localStorage.setItem('rs-gemini-key', v.trim());
  },
  get model() {
    return localStorage.getItem('rs-gemini-model') || DEFAULT_MODEL;
  },
  set model(v: string) {
    localStorage.setItem('rs-gemini-model', v.trim() || DEFAULT_MODEL);
  },
};

export function stylePrompt(title?: string) {
  return [
    'Redraw the dish in the attached reference photo as a flat illustration for a recipe app.',
    title ? `The dish is: "${title}".` : '',
    'Style: modern flat vector illustration, soft pastel colour palette, simple clean shapes, gentle subtle shading,',
    'no harsh outlines, slightly rounded friendly forms, faithful to the real ingredients, plating and colours of the photo.',
    'Composition: the plate or dish centred, seen from a three-quarter top view, filling about 70% of the frame,',
    'on a plain uniform very light warm grey background (#F2F3F5). Landscape 4:3 format.',
    'No text, no letters, no logos, no watermark, no hands, no people.',
  ]
    .filter(Boolean)
    .join(' ');
}

async function call(path: string, key: string, init?: RequestInit) {
  const res = await fetch(`${API}/${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, ...(init?.headers || {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message || `Errore ${res.status}`;
    if (res.status === 429) throw new Error('Quota gratuita esaurita per ora (429). Riprova più tardi o usa “Copia prompt”. ' + msg);
    throw new Error(msg);
  }
  return json;
}

/** Sends the reference photo + style prompt to Gemini and returns the generated image as data URL. */
export async function generateIllustration(referenceDataUrl: string, title?: string): Promise<string> {
  const key = geminiSettings.key;
  if (!key) throw new Error('Inserisci la chiave API di Gemini nelle Impostazioni.');
  const { mimeType, data } = splitDataUrl(referenceDataUrl);
  const json = await call(`models/${encodeURIComponent(geminiSettings.model)}:generateContent`, key, {
    method: 'POST',
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: stylePrompt(title) }, { inlineData: { mimeType, data } }] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
    }),
  });
  const parts: { inlineData?: { mimeType: string; data: string }; inline_data?: { mime_type: string; data: string }; text?: string }[] =
    json?.candidates?.[0]?.content?.parts ?? [];
  for (const p of parts) {
    if (p.inlineData?.data) return `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`;
    if (p.inline_data?.data) return `data:${p.inline_data.mime_type};base64,${p.inline_data.data}`;
  }
  const text = parts.find((p) => p.text)?.text;
  const reason = json?.candidates?.[0]?.finishReason || json?.promptFeedback?.blockReason;
  throw new Error('Nessuna immagine restituita' + (reason ? ` (${reason})` : '') + (text ? `: ${text.slice(0, 160)}` : ''));
}

/** Lists the models available to this key that can produce images. */
export async function listImageModels(key = geminiSettings.key): Promise<string[]> {
  const json = await call('models?pageSize=1000', key);
  return ((json.models ?? []) as { name: string; supportedGenerationMethods?: string[] }[])
    .filter((m) => /image/i.test(m.name) && (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''));
}

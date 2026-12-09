# Ricette & Spesa

Web app mobile-first per **lista della spesa**, **ricette** e **carte fedeltà**, da condividere con chi vive con te.
Gratuita: si ospita su GitHub Pages e salva i dati su Firebase (piano gratuito Spark).

- **Lista spesa** a colonne per reparto/corsia, checklist (gli articoli presi scendono in fondo), barra in basso che
  suggerisce ciò che hai già comprato in passato e assegna da sola emoji e reparto ai nuovi articoli
  (si può scrivere anche "2 kg patate").
- **Ricette** divise in Pranzo / Cena / Dolci, con ingredienti e quantità, passaggi, cottura, riposo e
  un'illustrazione generata con Gemini partendo da una tua foto. Aprendo una ricetta vedi subito quali ingredienti
  sono nella lista della spesa (= mancano in casa) e puoi aggiungere quelli che ti mancano.
- **Carte fedeltà** sempre raggiungibili dalla Home, con codice a barre a schermo intero e scansione con la fotocamera.
- Funziona **offline** e si può installare sul telefono come app.

---

## 1. Provarla sul computer

Serve [Node.js](https://nodejs.org) (versione LTS).

```powershell
npm install
npm run dev
```

Apri http://localhost:5199. Senza Firebase l'app gira in **modalità locale**: i dati restano solo in quel browser.

## 2. Configurare Firebase (serve per condividere i dati)

1. Vai su <https://console.firebase.google.com> → **Aggiungi progetto** (Google Analytics non serve).
2. **Build → Authentication → Inizia → Metodo di accesso → Google → Abilita** → Salva.
3. **Build → Firestore Database → Crea database** → scegli una località europea (es. `eur3`) → modalità produzione.
4. In Firestore apri la scheda **Regole**, incolla tutto il contenuto del file [`firestore.rules`](firestore.rules) e premi **Pubblica**.
5. **Impostazioni progetto (⚙️) → Le tue app → icona Web `</>`** → registra l'app (senza Hosting) e copia l'oggetto `firebaseConfig`.
6. Incollalo in [`src/firebase.config.ts`](src/firebase.config.ts) al posto di `null`, ad esempio:

   ```ts
   export const firebaseConfig: FirebaseOptions | null = {
     apiKey: '...',
     authDomain: 'tuo-progetto.firebaseapp.com',
     projectId: 'tuo-progetto',
     storageBucket: 'tuo-progetto.firebasestorage.app',
     messagingSenderId: '...',
     appId: '...',
   };
   ```

   Questi valori non sono segreti: l'accesso ai dati è protetto dalle regole del punto 4
   (solo i membri della Casa leggono e scrivono i propri dati).

## 3. Pubblicarla su GitHub Pages

1. Crea un repository su GitHub (anche privato va bene se hai GitHub Pro; altrimenti pubblico).
2. Carica il progetto:

   ```powershell
   git init
   git add .
   git commit -m "Prima versione"
   git branch -M main
   git remote add origin https://github.com/TUO-UTENTE/ricette-spesa.git
   git push -u origin main
   ```

3. Su GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   Il workflow in `.github/workflows/deploy.yml` costruisce e pubblica l'app a ogni push su `main`.
4. L'indirizzo sarà `https://TUO-UTENTE.github.io/ricette-spesa/`.
5. In Firebase: **Authentication → Impostazioni → Domini autorizzati → Aggiungi dominio** → `TUO-UTENTE.github.io`.

## 4. Primo accesso e invito

1. Apri l'app, accedi con Google e tocca **Crea una nuova Casa**.
2. In **Impostazioni** (rotellina in Home) compare il **codice di invito**: tocca **Condividi link** e mandalo a chi vuoi invitare.
3. La persona invitata apre il link, accede con il suo account Google e tocca **Entra nella Casa**.
   Da quel momento lista, ricette e carte sono condivise e si aggiornano in tempo reale.

Per installarla sul telefono: dal browser, menu → **Aggiungi a schermata Home**.

## 5. Illustrazioni con Gemini

1. Crea una chiave su <https://aistudio.google.com/apikey>.
2. In **Impostazioni → Illustrazioni** incollala, premi **Verifica chiave** (mostra i modelli che generano immagini
   disponibili per la tua chiave) e **Salva**. La chiave resta solo su quel dispositivo.
3. Nell'editor di una ricetta tocca **Foto di riferimento**: l'app manda la foto a Gemini e ti restituisce
   un'illustrazione flat in stile pastello. **Rigenera** per un'altra versione.

La quota gratuita per le immagini dipende dal modello e da Google: se finisce, usa **Alternativa manuale → Copia prompt**,
incollalo in Gemini o ChatGPT insieme alla foto e carica il risultato con **Carica immagine**.

## Backup

**Impostazioni → Backup → Esporta JSON** salva tutto (anche le immagini) in un file; **Importa JSON** lo ripristina.

## Struttura

```
src/
  data/        sessione (login, Casa), archivio Firebase/locale, azioni
  lib/         emoji e reparti automatici, normalizzazione nomi, Gemini, immagini
  screens/     Home, Lista spesa, Ricette, Dettaglio, Editor, Carte, Impostazioni
  components/  elementi UI, carte fedeltà, generatore illustrazioni
firestore.rules  regole di sicurezza da pubblicare su Firebase
```

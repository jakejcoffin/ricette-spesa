import type { FirebaseOptions } from 'firebase/app';

/**
 * Configurazione web del progetto Firebase "ricette-spesa"
 * (Console Firebase → Impostazioni progetto → Le tue app → Ricette Spesa Web).
 * Non è un segreto: la sicurezza è garantita dalle regole in firestore.rules.
 *
 * Impostandola a `null` l'app torna in "modalità locale" (dati solo su questo dispositivo).
 */
export const firebaseConfig: FirebaseOptions | null = {
  apiKey: 'AIzaSyAG_x1YGeU4aNL6uUfmv4ykUvcMvrMuHT8',
  authDomain: 'ricette-spesa.firebaseapp.com',
  projectId: 'ricette-spesa',
  storageBucket: 'ricette-spesa.firebasestorage.app',
  messagingSenderId: '754531411862',
  appId: '1:754531411862:web:779ace78fd861216f0dfb7',
};

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type Auth,
} from 'firebase/auth';
import {
  arrayUnion,
  doc,
  getDoc,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { firebaseConfig } from '../firebase.config';
import type { Backend } from './backend';
import { FirebaseBackend } from './firebaseBackend';
import { LocalBackend } from './localBackend';
import { DEFAULT_AISLES } from './seed';
import type { AppUser, Household } from './types';

export type Status = 'loading' | 'signedOut' | 'noHousehold' | 'ready';

export interface Session {
  mode: 'local' | 'firebase';
  status: Status;
  user: AppUser | null;
  household: Household | null;
  backend: Backend | null;
  error: string | null;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  createHousehold(name: string): Promise<void>;
  joinHousehold(code: string): Promise<void>;
  renameHousehold(name: string): Promise<void>;
  setLocalName(name: string): void;
}

const Ctx = createContext<Session | null>(null);

export const useSession = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('SessionProvider mancante');
  return s;
};

let fb: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;
function getFirebase() {
  if (!firebaseConfig) return null;
  if (!fb) {
    // getApps()/getFirestore() keep this safe when the module is re-evaluated (hot reload).
    const app = getApps()[0] ?? initializeApp(firebaseConfig);
    let db: Firestore;
    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        ignoreUndefinedProperties: true,
      });
    } catch {
      db = getFirestore(app);
    }
    fb = { app, auth: getAuth(app), db };
  }
  return fb;
}

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeInviteCode() {
  const arr = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(arr, (n) => INVITE_ALPHABET[n % INVITE_ALPHABET.length]).join('');
}

function seedAisles(backend: Backend) {
  backend.batch(
    DEFAULT_AISLES.map((a) => ({ type: 'set' as const, col: 'aisles' as const, id: a.id, data: { ...a } })),
  );
}

export function SessionProvider({ children }: { children: ReactNode }) {
  return firebaseConfig ? <FirebaseSession>{children}</FirebaseSession> : <LocalSession>{children}</LocalSession>;
}

/* ------------------------------------------------------------------ */
/* Local mode: everything in this browser, no login.                   */
/* ------------------------------------------------------------------ */
function LocalSession({ children }: { children: ReactNode }) {
  const backend = useMemo(() => new LocalBackend(), []);
  const [name, setName] = useState(() => localStorage.getItem('rs-local-name') || '');

  useEffect(() => {
    if (!localStorage.getItem('rs-local-seeded')) {
      seedAisles(backend);
      localStorage.setItem('rs-local-seeded', '1');
    }
  }, [backend]);

  const value: Session = {
    mode: 'local',
    status: 'ready',
    user: { uid: 'local', name },
    household: { id: 'local', name: 'Casa', members: ['local'], memberNames: { local: name || 'Io' }, inviteCode: '' },
    backend,
    error: null,
    signIn: async () => {},
    signOut: async () => {},
    createHousehold: async () => {},
    joinHousehold: async () => {
      throw new Error('Per condividere con altre persone serve configurare Firebase (vedi README).');
    },
    renameHousehold: async () => {},
    setLocalName: (n) => {
      localStorage.setItem('rs-local-name', n);
      setName(n);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ------------------------------------------------------------------ */
/* Firebase mode: Google login + shared household.                    */
/* ------------------------------------------------------------------ */
function FirebaseSession({ children }: { children: ReactNode }) {
  const { auth, db } = getFirebase()!;
  const [user, setUser] = useState<AppUser | null | undefined>(undefined);
  const [hid, setHid] = useState<string | null | undefined>(undefined);
  const [household, setHousehold] = useState<Household | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [userRetry, setUserRetry] = useState(0);
  const [hhRetry, setHhRetry] = useState(0);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser((prev) =>
          u
            ? prev?.uid === u.uid
              ? prev
              : { uid: u.uid, name: u.displayName?.split(' ')[0] || u.email || 'Tu', photo: u.photoURL }
            : null,
        );
      }),
    [auth],
  );

  // A new user or household starts with a fresh retry budget.
  useEffect(() => setUserRetry(0), [user?.uid]);
  useEffect(() => setHhRetry(0), [hid]);

  useEffect(() => {
    if (!user) {
      setHid(user === null ? null : undefined);
      return;
    }
    let timer: number | undefined;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (d) => setHid((d.data()?.householdId as string) || null),
      (e) => {
        // A listener dies on error (e.g. auth token not yet propagated right after login): retry a few times.
        if (userRetry < 4) timer = window.setTimeout(() => setUserRetry((n) => n + 1), 1000 * (userRetry + 1));
        else {
          setError(e.message);
          setHid(null);
        }
      },
    );
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [db, user, userRetry]);

  useEffect(() => {
    if (!user || !hid) {
      setHousehold(hid === null ? null : undefined);
      return;
    }
    let timer: number | undefined;
    const unsub = onSnapshot(
      doc(db, 'households', hid),
      (d) => {
        const data = d.data();
        if (!data || !(data.members as string[]).includes(user.uid)) return setHousehold(null);
        setHousehold({ id: d.id, ...(data as Omit<Household, 'id'>) });
      },
      () => {
        // Right after creating/joining, the server may not have applied the write yet → permission denied. Retry.
        if (hhRetry < 4) timer = window.setTimeout(() => setHhRetry((n) => n + 1), 1000 * (hhRetry + 1));
        else setHousehold(null);
      },
    );
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [db, user, hid, hhRetry]);

  const backend = useMemo(() => (household ? new FirebaseBackend(db, household.id) : null), [db, household?.id]);

  let status: Status = 'loading';
  if (user === null) status = 'signedOut';
  else if (user && hid === null) status = 'noHousehold';
  else if (user && hid && household === null) status = 'noHousehold';
  else if (user && household) status = 'ready';

  const value: Session = {
    mode: 'firebase',
    status,
    user: user ?? null,
    household: household ?? null,
    backend,
    error,
    async signIn() {
      setError(null);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        await signInWithPopup(auth, provider);
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider);
        } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
          setError((e as Error).message);
        }
      }
    },
    async signOut() {
      await fbSignOut(auth);
    },
    async createHousehold(name: string) {
      if (!user) return;
      const ref = doc(db, 'households', crypto.randomUUID().replace(/-/g, '').slice(0, 20));
      const code = makeInviteCode();
      const b = writeBatch(db);
      b.set(ref, {
        name: name || 'Casa',
        members: [user.uid],
        memberNames: { [user.uid]: user.name },
        inviteCode: code,
        createdAt: Date.now(),
      });
      b.set(doc(db, 'invites', code), { householdId: ref.id });
      b.set(doc(db, 'users', user.uid), { householdId: ref.id, displayName: user.name }, { merge: true });
      await b.commit();
      seedAisles(new FirebaseBackend(db, ref.id));
    },
    async joinHousehold(raw: string) {
      if (!user) throw new Error('Accedi prima con Google.');
      const code = raw.trim().toUpperCase();
      const inv = await getDoc(doc(db, 'invites', code));
      if (!inv.exists()) throw new Error('Codice di invito non valido.');
      const householdId = inv.data().householdId as string;
      await updateDoc(doc(db, 'households', householdId), {
        members: arrayUnion(user.uid),
        [`memberNames.${user.uid}`]: user.name,
        lastJoinCode: code,
      });
      await setDoc(doc(db, 'users', user.uid), { householdId, displayName: user.name }, { merge: true });
    },
    async renameHousehold(name: string) {
      if (household) await updateDoc(doc(db, 'households', household.id), { name });
    },
    setLocalName: () => {},
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

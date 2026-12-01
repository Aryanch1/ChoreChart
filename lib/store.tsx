import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  auth,
  db,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from './firebase';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from './firebase';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { fairSplitRemote } from './ai';
import { firebaseConfigured } from './config';
import { seedChores, seedMembers } from './data';
import type { SplitResult } from './demoSplit';
import { signInWithGoogle } from './google';
import type { Chore, Difficulty, Frequency, HistoryEntry, Member, WeekDay } from './types';
import { deckChores, doneTodayCount, todayIso, todayProgress, weekdayOf } from './types';

const CHORES_KEY = 'chorechart:chores:v1';
const MEMBERS_KEY = 'chorechart:members:v1';
const HISTORY_KEY = 'chorechart:history:v1';
const SEEDED_KEY = 'chorechart:seeded:v1';
const HISTORY_LIMIT = 40;

export interface AuthUser {
  uid: string;
  name: string | null;
  email: string | null;
  photo: string | null;
  /** 'google.com' or 'password' — how this account signs in. */
  provider: string | null;
}

export interface NewChoreInput {
  name: string;
  room: string;
  difficulty: Difficulty;
  minutes: number;
  effort: number;
  tools: string[];
  frequency: Frequency;
  assigneeId: string;
  day: WeekDay;
}

export interface AppState {
  members: Member[];
  chores: Chore[];
  todayDeck: Chore[];
  doneToday: number;
  progressToday: number;
  showDemoData: boolean;
  setShowDemoData: (show: boolean) => void;
  history: HistoryEntry[];
  user: AuthUser | null;
  authReady: boolean;
  guest: boolean;
  signIn: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  setAvatarData: (dataUrl: string) => Promise<void>;
  sendPasswordReset: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  markDone: (choreId: string) => void;
  snoozeChore: (choreId: string) => void;
  addChore: (input: NewChoreInput) => Chore;
  deleteChore: (id: string) => void;
  redoChore: (choreId: string) => void;
  splitResult: SplitResult | null;
  splitBusy: boolean;
  requestSplit: () => Promise<void>;
  applySplit: () => void;
  recordHistory: (entry: Omit<HistoryEntry, 'id' | 'at'>) => void;
  clearHistory: () => void;
  clearDemoData: () => void;
  memberById: (id: string) => Member | undefined;
  choreById: (id: string) => Chore | undefined;
}

const AppContext = createContext<AppState | null>(null);

function loadJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function tomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * New-day rollover: a chore done on an earlier day is undone again
 * (daily chores come back every morning), and a snooze that has
 * passed is cleared. A member whose last done day is older than
 * yesterday has broken their streak.
 */
function rollover(chores: Chore[], members: Member[]): { chores: Chore[]; members: Member[] } {
  const today = todayIso();
  const yesterday = yesterdayIso();
  const nextChores = chores.map((c) => {
    let next = c;
    if (c.done && c.doneAt !== today) {
      next = { ...next, done: false, doneAt: null };
    }
    if (c.snoozedTo && c.snoozedTo < today) {
      next = { ...next, snoozedTo: null };
    }
    return next;
  });
  const nextMembers = members.map((m) => {
    if (m.lastDoneDay && m.lastDoneDay < yesterday && m.streak > 0) {
      return { ...m, streak: 0 };
    }
    return m;
  });
  return { chores: nextChores, members: nextMembers };
}

async function upsertProfile(u: User): Promise<void> {
  if (!firebaseConfigured) return;
  try {
    const ref = doc(db, 'users', u.uid);
    const snap = await getDoc(ref);
    const base = {
      displayName: u.displayName ?? '',
      email: u.email ?? '',
      photoURL: u.photoURL ?? '',
      lastLoginAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    } else {
      await setDoc(ref, base, { merge: true });
    }
  } catch {
    // Sync is best-effort; the app keeps working offline.
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [chores, setChores] = useState<Chore[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showDemoData, setShowDemoDataState] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guest, setGuest] = useState(false);
  const [splitResult, setSplitResult] = useState<SplitResult | null>(null);
  const [splitBusy, setSplitBusy] = useState(false);
  const choresRef = useRef<Chore[]>([]);
  const membersRef = useRef<Member[]>([]);
  const historyRef = useRef<HistoryEntry[]>([]);
  const historyLoadedRef = useRef(false);
  const unsubsRef = useRef<(() => void)[]>([]);

  // Local data loads once at startup; first launch seeds the demo household.
  useEffect(() => {
    void (async () => {
      const [cRaw, mRaw, hRaw, seeded] = await Promise.all([
        AsyncStorage.getItem(CHORES_KEY),
        AsyncStorage.getItem(MEMBERS_KEY),
        AsyncStorage.getItem(HISTORY_KEY),
        AsyncStorage.getItem(SEEDED_KEY),
      ]);
      const c = loadJson<Chore[]>(cRaw);
      const m = loadJson<Member[]>(mRaw);
      if (c && c.length > 0) {
        const rolled = rollover(c, m ?? seedMembers());
        setChores(rolled.chores);
        setMembers(rolled.members);
        setHistory(loadJson<HistoryEntry[]>(hRaw) ?? []);
      } else if (!seeded) {
        setChores(seedChores());
        setMembers(seedMembers());
        setHistory([]);
        await AsyncStorage.setItem(SEEDED_KEY, '1');
      } else {
        setMembers(m ?? []);
        setHistory(loadJson<HistoryEntry[]>(hRaw) ?? []);
      }
      historyLoadedRef.current = true;
    })();
  }, []);

  // Local mirrors.
  useEffect(() => {
    choresRef.current = chores;
    AsyncStorage.setItem(CHORES_KEY, JSON.stringify(chores)).catch(() => undefined);
  }, [chores]);
  useEffect(() => {
    membersRef.current = members;
    AsyncStorage.setItem(MEMBERS_KEY, JSON.stringify(members)).catch(() => undefined);
  }, [members]);
  useEffect(() => {
    historyRef.current = history;
    if (!historyLoadedRef.current) return;
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => undefined);
  }, [history]);

  // Auth state: profile write, cloud subscriptions.
  // Readiness waits for Firebase to finish restoring any persisted
  // session from storage — the gate must not decide "signed out" (and
  // show Welcome) before the saved session has had its chance to load.
  useEffect(() => {
    let alive = true;
    void auth.authStateReady().then(() => {
      if (alive) setAuthReady(true);
    });
    const unsub = onAuthStateChanged(auth, (u) => {
      for (const fn of unsubsRef.current) fn();
      unsubsRef.current = [];
      if (!u) {
        setUser(null);
        return;
      }
      setUser({
        uid: u.uid,
        name: u.displayName,
        email: u.email,
        photo: u.photoURL,
        provider: u.providerData[0]?.providerId ?? null,
      });
      void upsertProfile(u);
      if (!firebaseConfigured) return;

      const subscribe = <T,>(
        colName: string,
        apply: (items: T[]) => void,
        local: () => T[],
        idOf: (item: T) => string,
      ) => {
        const col = collection(db, 'users', u.uid, colName);
        unsubsRef.current.push(
          onSnapshot(
            col,
            (snap) => {
              apply(snap.docs.map((d) => d.data() as T));
            },
            () => undefined,
          ),
        );
        // One-time merge: anything saved locally before sign-in joins the account.
        void (async () => {
          try {
            const cloud = await getDocs(col);
            const cloudIds = new Set(cloud.docs.map((d) => d.id));
            for (const item of local()) {
              const id = idOf(item);
              if (!cloudIds.has(id)) {
                await setDoc(
                  doc(db, 'users', u.uid, colName, id),
                  item as unknown as Record<string, unknown>,
                );
              }
            }
          } catch {
            // Best-effort merge only.
          }
        })();
      };
      subscribe<Chore>('chores', setChores, () => choresRef.current, (e) => e.id);
      subscribe<Member>('members', setMembers, () => membersRef.current, (e) => e.id);
      subscribe<HistoryEntry>('history', setHistory, () => historyRef.current, (h) => h.id);

      // Profile doc: a custom avatar / edited name stored there overrides
      // the auth copy.
      void (async () => {
        try {
          const snap = await getDoc(doc(db, 'users', u.uid));
          if (snap.exists()) {
            const data = snap.data();
            setUser((prev) =>
              prev && prev.uid === u.uid
                ? {
                    ...prev,
                    name: (data.displayName as string) || prev.name,
                    photo: (data.photoData as string) || prev.photo,
                  }
                : prev,
            );
          }
        } catch {
          // Keep the auth profile.
        }
      })();
    });
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const visibleChores = useMemo(
    () => (showDemoData ? chores : chores.filter((c) => !c.isDemo)),
    [chores, showDemoData],
  );

  const todayDeck = useMemo(() => deckChores(visibleChores), [visibleChores]);
  const doneToday = useMemo(() => doneTodayCount(visibleChores), [visibleChores]);
  const progressToday = useMemo(() => todayProgress(visibleChores), [visibleChores]);

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = name.trim();
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
        setUser({
          uid: cred.user.uid,
          name: cleanName,
          email: cred.user.email,
          photo: null,
          provider: 'password',
        });
        void upsertProfile({ ...cred.user, displayName: cleanName } as User);
      }
    },
    [],
  );

  const updateDisplayName = useCallback(async (name: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const clean = name.trim();
    await updateProfile(currentUser, { displayName: clean });
    if (firebaseConfigured) {
      await setDoc(doc(db, 'users', currentUser.uid), { displayName: clean }, { merge: true });
    }
    setUser((prev) => (prev ? { ...prev, name: clean } : prev));
  }, []);

  const setAvatarData = useCallback(async (dataUrl: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    if (firebaseConfigured) {
      await setDoc(doc(db, 'users', currentUser.uid), { photoData: dataUrl }, { merge: true });
    }
    setUser((prev) => (prev ? { ...prev, photo: dataUrl } : prev));
  }, []);

  const sendPasswordReset = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser?.email) return;
    await sendPasswordResetEmail(auth, currentUser.email);
  }, []);

  const resetPasswordForEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    // Back to the welcome screen — the gate routes there as soon as the
    // user is signed out and not a guest.
    setGuest(false);
  }, []);

  const continueAsGuest = useCallback(() => {
    // Deliberately NOT persisted: guest lasts for this visit only, so the
    // next open asks for sign-in again. A signed-in user, by contrast,
    // stays signed in (Firebase Auth persistence).
    setGuest(true);
  }, []);

  const syncDoc = useCallback(
    (colName: string, id: string, data: unknown) => {
      if (!user || !firebaseConfigured) return;
      void setDoc(doc(db, 'users', user.uid, colName, id), data).catch(() => undefined);
    },
    [user],
  );

  const recordHistory = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'at'>) => {
      const full: HistoryEntry = { ...entry, id: uid('h'), at: Date.now() };
      setHistory((prev) => [full, ...prev].slice(0, HISTORY_LIMIT));
      syncDoc('history', full.id, full);
    },
    [syncDoc],
  );

  /** Bump a member's streak when they complete a chore. */
  const bumpStreak = useCallback(
    (memberId: string) => {
      const today = todayIso();
      const yesterday = yesterdayIso();
      setMembers((prev) =>
        prev.map((m) => {
          if (m.id !== memberId) return m;
          if (m.lastDoneDay === today) return m;
          const streak = m.lastDoneDay === yesterday ? m.streak + 1 : 1;
          const next = { ...m, streak, lastDoneDay: today };
          syncDoc('members', m.id, next);
          return next;
        }),
      );
    },
    [syncDoc],
  );

  const markDone = useCallback(
    (choreId: string) => {
      const today = todayIso();
      const chore = choresRef.current.find((c) => c.id === choreId);
      if (!chore || chore.done) return;
      const next: Chore = { ...chore, done: true, doneAt: today, snoozedTo: null };
      setChores((prev) => prev.map((c) => (c.id === choreId ? next : c)));
      syncDoc('chores', choreId, next);
      bumpStreak(chore.assigneeId);
      recordHistory({
        kind: 'done',
        title: `${chore.name} done`,
        choreId,
        memberId: chore.assigneeId,
        minutes: chore.minutes,
      });
    },
    [syncDoc, bumpStreak, recordHistory],
  );

  const snoozeChore = useCallback(
    (choreId: string) => {
      const chore = choresRef.current.find((c) => c.id === choreId);
      if (!chore || chore.done) return;
      const next: Chore = { ...chore, snoozedTo: tomorrowIso() };
      setChores((prev) => prev.map((c) => (c.id === choreId ? next : c)));
      syncDoc('chores', choreId, next);
      recordHistory({
        kind: 'snooze',
        title: `${chore.name} snoozed to tomorrow`,
        choreId,
        memberId: chore.assigneeId,
        minutes: 0,
      });
    },
    [syncDoc, recordHistory],
  );

  const addChore = useCallback(
    (input: NewChoreInput): Chore => {
      const full: Chore = {
        ...input,
        id: uid('chore'),
        name: input.name.trim(),
        room: input.room.trim() || 'Home',
        done: false,
        doneAt: null,
        snoozedTo: null,
        isDemo: false,
      };
      setChores((prev) => [full, ...prev]);
      syncDoc('chores', full.id, full);
      return full;
    },
    [syncDoc],
  );

  const deleteChore = useCallback(
    (id: string) => {
      setChores((prev) => prev.filter((c) => c.id !== id));
      if (user && firebaseConfigured) {
        void deleteDoc(doc(db, 'users', user.uid, 'chores', id)).catch(() => undefined);
      }
    },
    [user],
  );

  /** One-tap re-do: a completed chore goes back on the deck. */
  const redoChore = useCallback(
    (choreId: string) => {
      const chore = choresRef.current.find((c) => c.id === choreId);
      if (!chore) return;
      const next: Chore = { ...chore, done: false, doneAt: null, snoozedTo: null, day: weekdayOf(new Date()) };
      setChores((prev) => prev.map((c) => (c.id === choreId ? next : c)));
      syncDoc('chores', choreId, next);
      recordHistory({
        kind: 'redo',
        title: `${chore.name} put back on the rota`,
        choreId,
        memberId: chore.assigneeId,
        minutes: 0,
      });
    },
    [syncDoc, recordHistory],
  );

  const requestSplit = useCallback(async () => {
    setSplitBusy(true);
    try {
      const historyMinutes = historyRef.current
        .filter((h) => h.kind === 'done' && h.memberId)
        .map((h) => ({ memberId: h.memberId as string, minutes: h.minutes }));
      const result = await fairSplitRemote(membersRef.current, choresRef.current, historyMinutes);
      setSplitResult(result);
    } finally {
      setSplitBusy(false);
    }
  }, []);

  const applySplit = useCallback(() => {
    if (!splitResult) return;
    const byId = new Map(splitResult.assignments.map((a) => [a.choreId, a.memberId]));
    setChores((prev) =>
      prev.map((c) => {
        const nextAssignee = byId.get(c.id);
        if (!nextAssignee || nextAssignee === c.assigneeId) return c;
        const next = { ...c, assigneeId: nextAssignee };
        syncDoc('chores', c.id, next);
        return next;
      }),
    );
    recordHistory({
      kind: 'split',
      title: `Fair split applied — fairness ${splitResult.fairnessScore}/100`,
      choreId: null,
      memberId: null,
      minutes: 0,
    });
  }, [splitResult, syncDoc, recordHistory]);

  const clearHistory = useCallback(() => {
    setHistory([]);
    if (user && firebaseConfigured) {
      void (async () => {
        try {
          const snap = await getDocs(collection(db, 'users', user.uid, 'history'));
          await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
        } catch {
          // The subscription will reconcile the visible list.
        }
      })();
    }
  }, [user]);

  const clearDemoData = useCallback(() => {
    setChores((prev) => prev.filter((c) => !c.isDemo));
    setHistory((prev) => prev.filter((h) => h.choreId == null || !choresRef.current.find((c) => c.id === h.choreId && c.isDemo)));
    if (user && firebaseConfigured) {
      for (const chore of choresRef.current.filter((c) => c.isDemo)) {
        void deleteDoc(doc(db, 'users', user.uid, 'chores', chore.id)).catch(() => undefined);
      }
    }
  }, [user]);

  const setShowDemoData = useCallback((show: boolean) => {
    setShowDemoDataState(show);
  }, []);

  const memberById = useCallback(
    (id: string) => membersRef.current.find((m) => m.id === id),
    [],
  );

  const choreById = useCallback(
    (id: string) => choresRef.current.find((c) => c.id === id),
    [],
  );

  const value = useMemo<AppState>(
    () => ({
      members,
      chores: visibleChores,
      todayDeck,
      doneToday,
      progressToday,
      showDemoData,
      setShowDemoData,
      history,
      user,
      authReady,
      guest,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      updateDisplayName,
      setAvatarData,
      sendPasswordReset,
      resetPasswordForEmail,
      signOut,
      continueAsGuest,
      markDone,
      snoozeChore,
      addChore,
      deleteChore,
      redoChore,
      splitResult,
      splitBusy,
      requestSplit,
      applySplit,
      recordHistory,
      clearHistory,
      clearDemoData,
      memberById,
      choreById,
    }),
    [
      members,
      visibleChores,
      todayDeck,
      doneToday,
      progressToday,
      showDemoData,
      setShowDemoData,
      history,
      user,
      authReady,
      guest,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      updateDisplayName,
      setAvatarData,
      sendPasswordReset,
      resetPasswordForEmail,
      signOut,
      continueAsGuest,
      markDone,
      snoozeChore,
      addChore,
      deleteChore,
      redoChore,
      splitResult,
      splitBusy,
      requestSplit,
      applySplit,
      recordHistory,
      clearHistory,
      clearDemoData,
      memberById,
      choreById,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

// Re-exported so screens can show the same numbers the store uses.
export { todayProgress };

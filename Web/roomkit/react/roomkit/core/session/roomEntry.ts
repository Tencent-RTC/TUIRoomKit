import { createEntryAbortError } from '../abort';

export type RoomEntryStep = 'login' | 'profile' | 'joining';
export type RoomEntryPhase = 'idle' | RoomEntryStep | 'password';
export type RoomEntryKind = 'join' | 'create';

/** Module scoped so the kit and the conference overlays share one entry flow. */
export interface RoomEntrySnapshot {
  phase: RoomEntryPhase;
  kind: RoomEntryKind;
  isPasswordIncorrect: boolean;
}

let snapshot: RoomEntrySnapshot = { phase: 'idle', kind: 'join', isPasswordIncorrect: false };
const listeners = new Set<() => void>();

function update(patch: Partial<RoomEntrySnapshot>): void {
  const next = { ...snapshot, ...patch };
  if (next.phase === snapshot.phase && next.kind === snapshot.kind && next.isPasswordIncorrect === snapshot.isPasswordIncorrect) {
    return;
  }
  snapshot = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): RoomEntrySnapshot {
  return snapshot;
}

let passwordWaiter: {
  resolve: (password: string) => void;
  reject: (reason: unknown) => void;
} | null = null;

function cancelPassword(): void {
  const waiter = passwordWaiter;
  passwordWaiter = null;
  waiter?.reject(createEntryAbortError());
}

function begin(nextKind: RoomEntryKind = 'join', nextStep: RoomEntryStep = 'joining'): void {
  finish();
  update({ kind: nextKind, phase: nextStep });
}

function setStep(nextStep: RoomEntryStep): void {
  update({ phase: nextStep });
}

function finish(): void {
  cancelPassword();
  update({ isPasswordIncorrect: false, phase: 'idle' });
}

function requestPassword(signal: AbortSignal, isIncorrect = false): Promise<string> {
  if (signal.aborted) {
    return Promise.reject(createEntryAbortError());
  }
  cancelPassword();
  return new Promise((resolve, reject) => {
    const removeAbortListener = () => signal.removeEventListener('abort', cancelPassword);
    passwordWaiter = {
      resolve: (password) => {
        removeAbortListener();
        resolve(password);
      },
      reject: (reason) => {
        removeAbortListener();
        reject(reason);
      },
    };
    signal.addEventListener('abort', cancelPassword, { once: true });
    update({ isPasswordIncorrect: isIncorrect, phase: 'password' });
  });
}

function submitPassword(password: string): void {
  const waiter = passwordWaiter;
  if (!waiter) {
    return;
  }
  passwordWaiter = null;
  update({ isPasswordIncorrect: false, phase: 'joining' });
  waiter.resolve(password);
}

/**
 * Headless entry phase machine. The kit drives the steps; the app reads
 * `phase` / `isPasswordIncorrect` and maps them to copy. React components
 * subscribe with `useSyncExternalStore(roomEntry.subscribe, roomEntry.getSnapshot)`.
 *
 * A singleton rather than a `use*` hook: it holds no per-caller state and its
 * main caller is the `RoomKit` class, which runs outside any component setup.
 */
export const roomEntry = {
  get phase(): RoomEntryPhase {
    return snapshot.phase;
  },
  get kind(): RoomEntryKind {
    return snapshot.kind;
  },
  get isPasswordIncorrect(): boolean {
    return snapshot.isPasswordIncorrect;
  },
  subscribe,
  getSnapshot,
  begin,
  setStep,
  finish,
  requestPassword,
  submitPassword,
  cancelPassword,
};

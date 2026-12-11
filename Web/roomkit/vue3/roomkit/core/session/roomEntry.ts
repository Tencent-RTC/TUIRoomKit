import { readonly, ref } from 'vue';
import { createEntryAbortError } from '../abort';

export type RoomEntryStep = 'login' | 'profile' | 'joining';
export type RoomEntryPhase = 'idle' | RoomEntryStep | 'password';
export type RoomEntryKind = 'join' | 'create';

/** Module scoped so the kit and the conference overlays share one entry flow. */
const phase = ref<RoomEntryPhase>('idle');
const kind = ref<RoomEntryKind>('join');
/** The last password was wrong, so the prompt asks for it again. */
const isPasswordIncorrect = ref(false);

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
  kind.value = nextKind;
  phase.value = nextStep;
}

function setStep(nextStep: RoomEntryStep): void {
  phase.value = nextStep;
}

function finish(): void {
  cancelPassword();
  isPasswordIncorrect.value = false;
  phase.value = 'idle';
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
    isPasswordIncorrect.value = isIncorrect;
    phase.value = 'password';
  });
}

function submitPassword(password: string): void {
  const waiter = passwordWaiter;
  if (!waiter) {
    return;
  }
  passwordWaiter = null;
  isPasswordIncorrect.value = false;
  phase.value = 'joining';
  waiter.resolve(password);
}

/**
 * Headless entry phase machine. The kit drives the steps; the app reads
 * `phase` / `isPasswordIncorrect` and maps them to copy.
 *
 * A singleton rather than a `use*` hook: it holds no per-caller state and its
 * main caller is the `RoomKit` class, which runs outside any component setup.
 */
export const roomEntry = {
  phase: readonly(phase),
  kind: readonly(kind),
  isPasswordIncorrect: readonly(isPasswordIncorrect),
  begin,
  setStep,
  finish,
  requestPassword,
  submitPassword,
  cancelPassword,
};

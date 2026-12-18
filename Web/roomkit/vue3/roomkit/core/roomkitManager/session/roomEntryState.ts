import { readonly, ref } from 'vue';
import type { InjectionKey } from 'vue';

export enum RoomEntryStatus {
  Idle = 'idle',
  LoggingIn = 'loggingIn',
  UpdatingProfile = 'updatingProfile',
  JoiningRoom = 'joiningRoom',
  WaitingForPassword = 'waitingForPassword',
}

export type RoomEntryKind = 'join' | 'createAndJoin';

export function createRoomEntryState() {
  const status = ref(RoomEntryStatus.LoggingIn);
  /** The last password was wrong, so the prompt asks for it again. */
  const passwordIncorrect = ref(false);

  let finishPasswordRequest: ((password?: string) => void) | undefined;

  function cancelPassword(): void {
    finishPasswordRequest?.();
  }

  function resetEntryState(): void {
    cancelPassword();
    status.value = RoomEntryStatus.Idle;
  }

  function requestPassword(isPasswordIncorrect = false): Promise<string> {
    cancelPassword();
    const resumeStatus = status.value === RoomEntryStatus.Idle ? RoomEntryStatus.Idle : RoomEntryStatus.JoiningRoom;
    return new Promise((resolve, reject) => {
      finishPasswordRequest = (password) => {
        finishPasswordRequest = undefined;
        passwordIncorrect.value = false;
        status.value = resumeStatus;
        if (password === undefined) {
          reject(new DOMException('Password entry was cancelled.', 'AbortError'));
        } else {
          resolve(password);
        }
      };
      passwordIncorrect.value = isPasswordIncorrect;
      status.value = RoomEntryStatus.WaitingForPassword;
    });
  }

  return {
    status: readonly(status),
    isPasswordIncorrect: readonly(passwordIncorrect),
    setStatus(next: RoomEntryStatus.UpdatingProfile | RoomEntryStatus.JoiningRoom) {
      status.value = next;
    },
    resetEntryState,
    requestPassword,
    submitPassword(password: string) {
      finishPasswordRequest?.(password);
    },
    cancelPassword,
  };
}

export type RoomEntryState = ReturnType<typeof createRoomEntryState>;
type RoomEntryView = Pick<RoomEntryState, 'status' | 'isPasswordIncorrect' | 'submitPassword' | 'cancelPassword'>;
export const roomEntryKey: InjectionKey<RoomEntryView> = Symbol('roomEntry');

import { createContext } from 'react';

export enum RoomEntryStatus {
  Idle = 'idle',
  LoggingIn = 'loggingIn',
  UpdatingProfile = 'updatingProfile',
  JoiningRoom = 'joiningRoom',
  WaitingForPassword = 'waitingForPassword',
}

export type RoomEntryKind = 'join' | 'createAndJoin';

export function createRoomEntryState(initialStatus = RoomEntryStatus.LoggingIn) {
  let snapshot = { status: initialStatus, isPasswordIncorrect: false };
  const listeners = new Set<() => void>();
  let finishPasswordRequest: ((password?: string) => void) | undefined;

  function update(status: RoomEntryStatus, isPasswordIncorrect = false) {
    snapshot = { status, isPasswordIncorrect };
    listeners.forEach(listener => listener());
  }

  function cancelPassword() {
    finishPasswordRequest?.();
  }

  function requestPassword(incorrect = false): Promise<string> {
    cancelPassword();
    const resume = snapshot.status === RoomEntryStatus.Idle ? RoomEntryStatus.Idle : RoomEntryStatus.JoiningRoom;
    return new Promise((resolve, reject) => {
      finishPasswordRequest = (password) => {
        finishPasswordRequest = undefined;
        update(resume);
        if (password === undefined) {
          reject(new DOMException('Password entry was cancelled.', 'AbortError'));
        } else {
          resolve(password);
        }
      };
      update(RoomEntryStatus.WaitingForPassword, incorrect);
    });
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    setStatus(next: RoomEntryStatus.UpdatingProfile | RoomEntryStatus.JoiningRoom) {
      update(next);
    },
    resetEntryState() {
      cancelPassword();
      update(RoomEntryStatus.Idle);
    },
    requestPassword,
    submitPassword(password: string) {
      finishPasswordRequest?.(password);
    },
    cancelPassword,
  };
}

export type RoomEntryState = ReturnType<typeof createRoomEntryState>;
export const RoomEntryContext = createContext(createRoomEntryState(RoomEntryStatus.Idle));

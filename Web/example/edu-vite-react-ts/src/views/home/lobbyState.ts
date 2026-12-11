import { useSyncExternalStore } from 'react';
import { getPlatform } from '@tencentcloud/universal-api';
import type { ClassRole } from '@tencentcloud/roomkit-web-react';

const ROLE_STORAGE_KEY = 'tuiRoom-classRole';
const RESUME_ROOM_STORAGE_KEY = 'tuiRoom-resumeRoomId';

/** H5 defaults to student; on PC the tab keeps the last pick and a fresh tab starts as a teacher. */
function readInitialRole(): ClassRole {
  if (getPlatform() !== 'pc') return 'student';
  const storedRole = sessionStorage.getItem(ROLE_STORAGE_KEY);
  if (storedRole === 'teacher' || storedRole === 'assistant' || storedRole === 'student') {
    return storedRole;
  }
  return 'teacher';
}

/**
 * HomeView records the class on enter and clears it on any `exited`, so a record
 * that survives into the lobby means this tab was refreshed while in class.
 */
let lobbyState = {
  role: readInitialRole(),
  resumeRoomId: sessionStorage.getItem(RESUME_ROOM_STORAGE_KEY) || '',
};
const listeners = new Set<() => void>();

function updateLobbyState(next: Partial<typeof lobbyState>) {
  lobbyState = { ...lobbyState, ...next };
  listeners.forEach(listener => listener());
}

export function switchClassRole(role: ClassRole) {
  sessionStorage.setItem(ROLE_STORAGE_KEY, role);
  updateLobbyState({ role });
}

export function rememberResumeRoom(roomId: string) {
  sessionStorage.setItem(RESUME_ROOM_STORAGE_KEY, roomId);
}

export function forgetResumeRoom() {
  sessionStorage.removeItem(RESUME_ROOM_STORAGE_KEY);
  updateLobbyState({ resumeRoomId: '' });
}

export function useLobbyState() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, () => lobbyState);
}

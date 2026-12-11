import { ref } from 'vue';
import { getPlatform } from '@tencentcloud/universal-api';

export type ClassRole = 'teacher' | 'assistant' | 'student';

const ROLE_STORAGE_KEY = 'tuiRoom-classRole';
const RESUME_ROOM_STORAGE_KEY = 'tuiRoom-resumeRoomId';

export const isPC = getPlatform() === 'pc';

/** H5 is student-only; on PC the tab keeps the last pick and a fresh tab starts as a teacher. */
function readInitialRole(): ClassRole {
  if (!isPC) {
    return 'student';
  }
  const storedRole = sessionStorage.getItem(ROLE_STORAGE_KEY);
  if (storedRole === 'teacher' || storedRole === 'assistant' || storedRole === 'student') {
    return storedRole;
  }
  return 'teacher';
}

export const classRole = ref<ClassRole>(readInitialRole());

export function switchClassRole(role: ClassRole) {
  classRole.value = role;
  sessionStorage.setItem(ROLE_STORAGE_KEY, role);
}

/**
 * HomeView records the class on enter and clears it on any `exited`, so a record
 * that survives into the lobby means this tab was refreshed while in class.
 */
export const resumeRoomId = ref(sessionStorage.getItem(RESUME_ROOM_STORAGE_KEY) || '');

export function rememberResumeRoom(roomId: string) {
  sessionStorage.setItem(RESUME_ROOM_STORAGE_KEY, roomId);
}

export function forgetResumeRoom() {
  sessionStorage.removeItem(RESUME_ROOM_STORAGE_KEY);
  resumeRoomId.value = '';
}

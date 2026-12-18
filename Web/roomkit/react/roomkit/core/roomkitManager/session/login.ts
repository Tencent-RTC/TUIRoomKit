import { loginClient, LoginStatus } from 'tuikit-atomicx-react/room';
import { atomicState, releaseAtomicState } from '../../atomicState';
import type { RoomKitCredentials } from '../types';

export function createRoomLogin(credentials: RoomKitCredentials) {
  function isCurrentUserLoggedIn(): boolean {
    return atomicState.loginStatus === LoginStatus.LOGINED && atomicState.loginUserId === credentials.userId;
  }

  async function ensureLoggedIn(signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    if (isCurrentUserLoggedIn()) {
      return;
    }
    try {
      await loginClient.login({ ...credentials });
    } catch (error) {
      signal.throwIfAborted();
      if (!isCurrentUserLoggedIn()) {
        throw error;
      }
    }
  }

  async function syncUserProfile(): Promise<void> {
    const { userName, avatarUrl } = credentials;
    if (userName !== undefined || avatarUrl !== undefined) {
      await loginClient.setSelfInfo({ userName, avatarUrl });
    }
  }

  async function logout(): Promise<void> {
    try {
      if (isCurrentUserLoggedIn()) {
        await loginClient.logout();
      }
    } finally {
      releaseAtomicState();
    }
  }

  return {
    get currentUserId() {
      return atomicState.loginUserId;
    },
    ensureLoggedIn,
    syncUserProfile,
    logout,
  };
}

import { effectScope } from 'vue';
import type { EffectScope } from 'vue';
import { loginActions, LoginStatus, useLoginState } from 'tuikit-atomicx-vue3/room';
import type { LoginStateReturn } from 'tuikit-atomicx-vue3/room';
import type { RoomKitCredentials } from '../types';

export function createRoomLogin(credentials: RoomKitCredentials) {
  let subscription: { scope: EffectScope; state: LoginStateReturn } | undefined;

  function getLoginState(): LoginStateReturn {
    if (!subscription) {
      const scope = effectScope(true);
      subscription = { scope, state: scope.run(useLoginState)! };
    }
    return subscription.state;
  }

  function isCurrentUserLoggedIn(): boolean {
    const { loginStatus, loginUserInfo } = getLoginState();
    return loginStatus.value === LoginStatus.LOGINED && loginUserInfo.value?.userId === credentials.userId;
  }

  async function ensureLoggedIn(signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    if (isCurrentUserLoggedIn()) {
      return;
    }
    try {
      await loginActions.login(credentials);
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
      await loginActions.setSelfInfo({ userName, avatarUrl });
    }
  }

  async function logout(): Promise<void> {
    try {
      if (isCurrentUserLoggedIn()) {
        await loginActions.logout();
      }
    } finally {
      subscription?.scope.stop();
      subscription = undefined;
    }
  }

  return {
    get currentUserId() {
      return getLoginState().loginUserInfo.value?.userId;
    },
    ensureLoggedIn,
    syncUserProfile,
    logout,
  };
}

import { RoomKit } from '@tencentcloud/roomkit-electron-vue3';
import type { Credentials } from '@tencentcloud/roomkit-electron-vue3';
import { LoginStore } from 'tuikit-atomicx-vue3-electron';

let credentials: Credentials | null = null;

export function setCredentials(value: Credentials): void {
  credentials = value;
}

export function hasCredentials(): boolean {
  return !!credentials;
}

export function getCredentials(): Credentials {
  if (!credentials) {
    throw new Error('未登录：缺少 SDKAppID/UserID/UserSig 凭据');
  }
  return credentials;
}

/** RoomKit 单例：凭据变化时 getInstance 内部会退役旧实例。 */
export function getRoomKit(): RoomKit {
  return RoomKit.getInstance({ ...getCredentials() });
}

/** 登录引擎（首页预约列表等会外能力依赖登录态）。 */
export async function login(): Promise<void> {
  const value = getCredentials();
  await LoginStore.login(value.sdkAppId, value.userId, value.userSig);
}

export async function logout(): Promise<void> {
  credentials = null;
  // destroyInstance leaves the room and logs out the current user.
  await RoomKit.destroyInstance();
}

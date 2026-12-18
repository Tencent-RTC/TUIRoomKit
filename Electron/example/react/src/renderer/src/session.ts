import type { Credentials } from '@tencentcloud/roomkit-electron-react';
import { RoomKit } from '@tencentcloud/roomkit-electron-react';
import { LoginStore } from 'tuikit-atomicx-react-electron';

/** Same key the hybrid React demo uses; the login guard reads it directly. */
export const USER_INFO_KEY = 'tuiRoom-userInfo';

export interface StoredUserInfo {
  SDKAppID: number;
  userID: string;
  userSig: string;
}

export function writeUserInfo(info: StoredUserInfo): void {
  sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(info));
}

export function readUserInfo(): StoredUserInfo | null {
  const raw = sessionStorage.getItem(USER_INFO_KEY);
  if (!raw) {
    return null;
  }
  try {
    const value = JSON.parse(raw) as Partial<StoredUserInfo>;
    if (!value.userID || !value.userSig) {
      return null;
    }
    return {
      SDKAppID: Number(value.SDKAppID) || 0,
      userID: value.userID,
      userSig: value.userSig,
    };
  } catch {
    return null;
  }
}

export function hasCredentials(): boolean {
  return readUserInfo() !== null;
}

export function readCredentials(): Credentials {
  const info = readUserInfo();
  if (!info) {
    throw new Error('Not logged in: missing SDKAppID / userID / userSig credentials.');
  }
  return { sdkAppId: info.SDKAppID, userId: info.userID, userSig: info.userSig };
}

export function clearUserInfo(): void {
  sessionStorage.removeItem(USER_INFO_KEY);
}

/** The singleton retires a previous instance when the credentials change. */
export function getRoomKit(): RoomKit {
  return RoomKit.getInstance(readCredentials());
}

/** Sign in the engine so pre-conference list / invitation events work. */
export async function login(): Promise<void> {
  const credentials = readCredentials();
  await LoginStore.login(credentials.sdkAppId, credentials.userId, credentials.userSig);
}

export async function logout(): Promise<void> {
  clearUserInfo();
  // destroyInstance leaves the room and logs out the current user.
  await RoomKit.destroyInstance();
}

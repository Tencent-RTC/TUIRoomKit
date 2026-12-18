import type { LoginModel, LoginOptions, LoginUserInfo } from './types';

interface AutoLoginRecord {
  SDKAppID: number;
  loginModel: LoginModel;
  userID: string;
  token: string;
  expiresAt: number;
}

export type SessionEndReason = 'logout' | 'kicked' | 'expired';

const SESSION_KEY = 'tuiRoom-userInfo';
const AUTO_LOGIN_KEY = 'tuiRoom-autoLogin';
const AUTO_LOGIN_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

// Module state, so only a page reload lifts it.
let isAutoLoginSuppressed = false;

export function getSession(): LoginUserInfo | null {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

export function hasSession(): boolean {
  return getSession() !== null;
}

/**
 * Call only after the SDK login succeeds, so a failed login never leaves a session or an auto login
 * record behind. `expiresAt` carries over from a resumed record: the 30 days count from the manual login.
 */
export function startSession(userInfo: LoginUserInfo, options: LoginOptions & { expiresAt?: number }): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(userInfo));
  if (!options.remember) {
    clearAutoLoginRecord();
    return;
  }
  const record: AutoLoginRecord = {
    SDKAppID: userInfo.SDKAppID,
    loginModel: options.loginModel,
    userID: userInfo.userID,
    token: userInfo.token || '',
    expiresAt: options.expiresAt ?? Date.now() + AUTO_LOGIN_DURATION_MS,
  };
  localStorage.setItem(AUTO_LOGIN_KEY, JSON.stringify(record));
}

/**
 * A remote ending (kicked offline, expired) keeps the auto login record, so other tabs can still auto
 * login later, but stops this page from logging straight back in and kicking the other side again.
 */
export function endSession(reason: SessionEndReason): void {
  sessionStorage.removeItem(SESSION_KEY);
  if (reason === 'logout') {
    clearAutoLoginRecord();
  } else {
    isAutoLoginSuppressed = true;
  }
}

/** Returns the unexpired record left by a login with "auto login" checked; drops an expired or malformed one. */
export function readAutoLoginRecord(SDKAppID: number): AutoLoginRecord | null {
  if (isAutoLoginSuppressed) {
    return null;
  }
  try {
    const record: AutoLoginRecord | null = JSON.parse(localStorage.getItem(AUTO_LOGIN_KEY) || 'null');
    if (
      record
      && record.SDKAppID === SDKAppID
      && (record.loginModel === 'phone' || record.loginModel === 'userID')
      && record.expiresAt > Date.now()
    ) {
      return record;
    }
  } catch {
    // A malformed record is treated as none.
  }
  clearAutoLoginRecord();
  return null;
}

export function clearAutoLoginRecord(): void {
  localStorage.removeItem(AUTO_LOGIN_KEY);
}

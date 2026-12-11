import { useRef } from 'react';
import type { LoginHandler, LoginUserInfo } from '../types';

type LoginModel = 'phone' | 'userID';

interface AutoLoginRecord {
  SDKAppID: number;
  loginModel: LoginModel;
  userID: string;
  token: string;
  expiresAt: number;
}

const AUTO_LOGIN_KEY = 'tuiRoom-autoLogin';
const AUTO_LOGIN_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

// Module state, so only a page reload lifts it.
let isAutoLoginSuppressed = false;

/**
 * Keeps the record but stops this page from logging straight back in. Used when the session is ended
 * remotely (kicked offline, expired): clearing would also sign out other tabs still online, and
 * auto login would kick the other side right back.
 */
export function suppressAutoLogin(): void {
  isAutoLoginSuppressed = true;
}

export function clearAutoLoginRecord(): void {
  localStorage.removeItem(AUTO_LOGIN_KEY);
}

/** Returns the unexpired record left by a login with "auto login" checked; drops an expired one. */
export function readAutoLoginRecord(SDKAppID: number): AutoLoginRecord | null {
  try {
    const record: AutoLoginRecord | null = JSON.parse(localStorage.getItem(AUTO_LOGIN_KEY) || 'null');
    if (record && record.SDKAppID === SDKAppID && record.expiresAt > Date.now()) {
      return record;
    }
  } catch {
    // A malformed record is treated as none.
  }
  clearAutoLoginRecord();
  return null;
}

function initialAutoLoginRecord(SDKAppID: number, loginModel: LoginModel): AutoLoginRecord | null {
  const record = isAutoLoginSuppressed ? null : readAutoLoginRecord(SDKAppID);
  return record?.loginModel === loginModel ? record : null;
}

export function useLoginSession(SDKAppID: number, loginModel: LoginModel, onLogin: LoginHandler) {
  const autoLoginRecordRef = useRef<AutoLoginRecord | null | undefined>(undefined);
  if (autoLoginRecordRef.current === undefined) {
    autoLoginRecordRef.current = initialAutoLoginRecord(SDKAppID, loginModel);
  }

  function forgetAutoLogin(): void {
    autoLoginRecordRef.current = null;
    clearAutoLoginRecord();
  }

  async function login(userInfo: LoginUserInfo, isAutoLoginChecked: boolean): Promise<void> {
    if (isAutoLoginChecked) {
      // An auto login keeps the original expiry, so the 30 days count from the manual login.
      const record: AutoLoginRecord = {
        SDKAppID,
        loginModel,
        userID: userInfo.userID,
        token: userInfo.token || '',
        expiresAt: autoLoginRecordRef.current?.expiresAt ?? Date.now() + AUTO_LOGIN_DURATION_MS,
      };
      localStorage.setItem(AUTO_LOGIN_KEY, JSON.stringify(record));
    } else {
      clearAutoLoginRecord();
    }
    try {
      await onLogin(userInfo);
    } catch (error) {
      console.error(error);
    }
  }

  return {
    autoLoginRecord: () => autoLoginRecordRef.current ?? null,
    login,
    forgetAutoLogin,
  };
}

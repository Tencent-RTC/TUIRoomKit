import { genTestUserSig } from '@tencentcloud/roomkit-electron-react';
import { EXPIRETIME, SDKAPPID, SDKSECRETKEY } from './basic-info-config';

/**
 * Application used by the demo. Falls back to the public sample application when
 * SDKAPPID is left at 0, same default as the web demo.
 */
export const SDKAppID = SDKAPPID || 0;

/**
 * Whether the app credentials were filled in `basic-info-config.ts`.
 * The login page keeps them out of the UI, so it must check this before signing.
 */
export function isCredentialsConfigured(): boolean {
  return SDKAPPID > 0 && !!SDKSECRETKEY;
}

/**
 * Signs UserSig locally with the configured secret key.
 * Only call it after `isCredentialsConfigured()` returns true.
 */
export function generateUserSig(userId: string): string {
  return genTestUserSig({
    sdkAppId: SDKAppID,
    userId,
    secretKey: SDKSECRETKEY,
    expireTime: EXPIRETIME,
  }).userSig;
}

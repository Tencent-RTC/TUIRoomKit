/*
 * Template of the demo application credentials.
 * Copy it to `basic-info-config.ts` (the real file is git-ignored because it holds a secret key)
 * and fill in your own values:
 *   cp src/renderer/src/config/basic-info-config.example.ts src/renderer/src/config/basic-info-config.ts
 * `npm run dev` / `npm run build` create the file from this template automatically when it is missing.
 */

/**
 * Tencent Cloud SDKAppId of your application.
 * Create one in the TRTC console (https://console.cloud.tencent.com/trtc) and paste it here.
 */
export const SDKAPPID = 0;

/**
 * Secret key used to sign UserSig locally.
 * TRTC console → your application → Quick Start → "View Secret Key".
 *
 * Debug only: keep the key out of any client build. In production the UserSig must be
 * issued by your business server.
 * Document: https://intl.cloud.tencent.com/document/product/647/35166#Server
 */
export const SDKSECRETKEY = '';

/** UserSig validity in seconds. Default: 7 * 24 * 60 * 60 = 604800 (7 days). */
export const EXPIRETIME = 604800;

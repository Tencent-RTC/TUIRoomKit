/**
 * URL policy for links leaving the Electron window.
 *
 * This module has no Electron runtime imports on purpose, so the policy can be
 * unit tested in a plain Node environment. The main process owns the side
 * effect (shell.openExternal) and never creates another Electron window.
 */

export type ExternalLinkVerdict =
  | { kind: 'internal' }
  | { kind: 'external'; url: string }
  | { kind: 'blocked'; reason: string };

export interface ExternalLinkOptions {
  /** 'file://' for packaged builds, otherwise the dev server origin. */
  appOrigin: string;
  platform: string;
}

/** OS privacy panes opened by the kit device-fault dialog. Keep in sync with
 *  roomkit/features/Device/useDeviceFault.ts getPermissionSettingsUrl(). */
export const MACOS_SETTINGS_LINKS = [
  'x-apple.systempreferences:com.apple.preference.security?Privacy_Camera',
  'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone',
  'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
];

export const WINDOWS_SETTINGS_LINKS = [
  'ms-settings:privacy-microphone',
  'ms-settings:privacy-webcam',
];

/** Deterministic origin of the app's own document. */
export function computeAppOrigin(devServerUrl?: string): string {
  if (!devServerUrl) {
    return 'file://';
  }
  try {
    return new URL(devServerUrl).origin;
  } catch {
    return 'file://';
  }
}

/** Reject loopback, private, carrier-grade and internal corporate ranges so an
 *  external link cannot be used to reach local or intranet services. */
function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost')) {
    return true;
  }
  // This demo needs no public IPv6 literal; reject the whole family.
  if (host.includes(':')) {
    return true;
  }
  const parts = host.split('.').map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }
  const [first, second] = parts;
  if ([0, 9, 10, 11, 21, 30, 100, 127].includes(first)) {
    return true;
  }
  if (first === 169 && second === 254) {
    return true;
  }
  if (first === 172 && second >= 16 && second <= 31) {
    return true;
  }
  if (first === 192 && second === 168) {
    return true;
  }
  if (first >= 224) {
    return true;
  }
  return false;
}

export function classifyExternalUrl(rawUrl: string, options: ExternalLinkOptions): ExternalLinkVerdict {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { kind: 'blocked', reason: 'malformed url' };
  }

  // The app's own document must keep navigating inside the Electron window.
  if (options.appOrigin === 'file://') {
    if (parsed.protocol === 'file:') {
      return { kind: 'internal' };
    }
  } else if (parsed.origin === options.appOrigin) {
    return { kind: 'internal' };
  }

  if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
    if (isPrivateHost(parsed.hostname)) {
      return { kind: 'blocked', reason: 'private or loopback host' };
    }
    return { kind: 'external', url: parsed.toString() };
  }

  let settingsLinks: readonly string[] = [];
  if (options.platform === 'darwin') {
    settingsLinks = MACOS_SETTINGS_LINKS;
  } else if (options.platform === 'win32') {
    settingsLinks = WINDOWS_SETTINGS_LINKS;
  }
  if (settingsLinks.includes(rawUrl)) {
    return { kind: 'external', url: rawUrl };
  }

  return { kind: 'blocked', reason: `unsupported protocol: ${parsed.protocol}` };
}

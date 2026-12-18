export interface ScreenSource {
  id: string;
  kind: 'screen' | 'window';
  name: string;
  thumbnail: string;
  appIcon?: string;
}

export type ScreenPermissionStatus = 'granted' | 'denied' | 'unknown';

interface ElectronScreenShareBridge {
  readonly platform: string;
  getSources(): Promise<ScreenSource[]>;
  selectSource(id: string): Promise<void>;
  getPermissionStatus?(): Promise<ScreenPermissionStatus>;
  openPermissionSettings?(): Promise<void>;
}

declare global {
  interface Window {
    __roomkitElectron__?: ElectronScreenShareBridge;
  }
}

export function getElectronScreenShareBridge(): ElectronScreenShareBridge | undefined {
  return typeof window === 'undefined' ? undefined : window.__roomkitElectron__;
}

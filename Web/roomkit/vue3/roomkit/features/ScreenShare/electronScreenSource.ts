import { getScreenSourceProvider, setScreenSourceProvider } from '../../core/screenSourceProvider';

/**
 * All renderer-side electron glue for screen sharing lives here; `electron/preload.cjs` is
 * the host-side half. The share control that runs inside an electron host calls this once
 * at mount (today the education classroom's own control in `useClassroomBoard`), which is
 * the web-or-electron routing point; everything downstream then only knows the generic
 * `ScreenSourceProvider`.
 */
export function registerElectronScreenSourceProvider(): void {
  if (typeof window === 'undefined') {
    return;
  }
  const bridge = window.__roomkitElectron__;
  // The bridge only exists when the host deliberately installed `electron/preload.cjs`, so its
  // presence is an explicit opt-in; an already-registered provider wins.
  if (!bridge || getScreenSourceProvider()) {
    return;
  }
  setScreenSourceProvider({
    getSources: () => bridge.getSources(),
    selectSource: source => bridge.selectSource(source.id),
    ...(bridge.getPermissionStatus ? { getPermissionStatus: () => bridge.getPermissionStatus() } : {}),
    ...(bridge.openPermissionSettings ? { openPermissionSettings: () => bridge.openPermissionSettings() } : {}),
  });
}

/**
 * The native app RoomKit runs inside, when it runs in a web-view rather than a browser: device
 * faults then point at the app's system permission instead of browser site settings.
 *
 * The app names itself in the page URL, e.g. `index.html?tuikit_host=uniapp-x`. The query
 * outlives hash routing and reloads, so it is read once. A page opened without it is a browser page.
 */
export interface AppHost {
  /** Asks the app to open its own page in system settings. */
  openAppSettings(): void;
}

/** What the uni-app x web-view injects into its page for posting to the app. */
type UniAppXWindow = Window & {
  __uniapp_x_postMessage?: (message: { data: unknown }) => void;
  __uniapp_x_?: { postMessage: (message: string) => void };
};

/** The `tuikit-web-view` uni-app x component, which answers `{ action: 'openAppSettings' }`. */
const uniAppXHost: AppHost = {
  openAppSettings() {
    const shell = window as UniAppXWindow;
    const message = { data: { action: 'openAppSettings' } };
    if (shell.__uniapp_x_postMessage) {
      shell.__uniapp_x_postMessage(message);
    } else {
      shell.__uniapp_x_?.postMessage(JSON.stringify(message));
    }
  },
};

const HOST_QUERY_KEY = 'tuikit_host';

export const appHost: AppHost | null
  = new URLSearchParams(window.location.search).get(HOST_QUERY_KEY) === 'uniapp-x' ? uniAppXHost : null;

import { app, dialog, shell, systemPreferences } from 'electron';

// macOS media permissions: query them at startup and ask for access when the user has
// not decided yet. Without an explicit request the system prompt only appears when the
// TRTC SDK starts capturing, which may never happen before joining a room.
type MediaType = 'microphone' | 'camera';

const MEDIA_TYPES: MediaType[] = ['microphone', 'camera'];

interface MediaCopy {
  deviceNames: Record<MediaType, string>;
  joinWord: string;
  title: string;
  message: (devices: string) => string;
  openSettings: string;
  later: string;
}

const COPY: Record<'zh' | 'en', MediaCopy> = {
  zh: {
    deviceNames: { microphone: '麦克风', camera: '摄像头' },
    joinWord: '、',
    title: '需要设备权限',
    message: (devices) => `未获得${devices}权限，音视频通话将无法使用。请在「系统设置 → 隐私与安全性」中允许后重启应用。`,
    openSettings: '打开系统设置',
    later: '稍后',
  },
  en: {
    deviceNames: { microphone: 'Microphone', camera: 'Camera' },
    joinWord: ' / ',
    title: 'Device access required',
    message: (devices) => `${devices} access was not granted, so audio/video calls will not work. Allow it in "System Settings → Privacy & Security" and restart the app.`,
    openSettings: 'Open System Settings',
    later: 'Later',
  },
};

// System Settings privacy panes reachable through the x-apple.systempreferences scheme.
const SETTINGS_PANE: Record<MediaType, string> = {
  microphone: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone',
  camera: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Camera',
};

// Info.plist holds the English usage text; the localized InfoPlist.strings files cover
// other languages, so this only picks the wording of our own dialog.
function pickCopy(): MediaCopy {
  const locale = (app.getSystemLocale?.() ?? app.getLocale()) || 'en';
  return locale.toLowerCase().startsWith('zh') ? COPY.zh : COPY.en;
}

// Current TCC status per media type, e.g. { microphone: 'granted', camera: 'denied' }.
export function queryMediaAccess(): Record<MediaType, string> {
  const status = {} as Record<MediaType, string>;
  for (const type of MEDIA_TYPES) {
    status[type] = systemPreferences.getMediaAccessStatus(type);
  }
  return status;
}

// Asks for microphone and camera access one after another (a single system prompt is
// shown at a time), then guides the user to System Settings when access was refused.
export async function ensureMediaAccess(): Promise<void> {
  if (process.platform !== 'darwin') {
    return;
  }

  const denied: MediaType[] = [];
  for (const type of MEDIA_TYPES) {
    const status = systemPreferences.getMediaAccessStatus(type);
    console.log(`[media-access] ${type}: ${status}`);

    if (status === 'not-determined') {
      const granted = await systemPreferences.askForMediaAccess(type);
      console.log(`[media-access] ${type} request: ${granted ? 'granted' : 'denied'}`);
    }

    if (systemPreferences.getMediaAccessStatus(type) !== 'granted') {
      denied.push(type);
    }
  }

  if (denied.length === 0) {
    return;
  }

  const copy = pickCopy();
  const devices = denied.map((type) => copy.deviceNames[type]).join(copy.joinWord);
  const { response } = await dialog.showMessageBox({
    type: 'warning',
    title: copy.title,
    message: copy.title,
    detail: copy.message(devices),
    buttons: [copy.openSettings, copy.later],
    defaultId: 0,
    cancelId: 1,
  });

  if (response === 0) {
    await shell.openExternal(SETTINGS_PANE[denied[0]]);
  }
}

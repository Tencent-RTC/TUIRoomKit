import TUIRoomEngine from '@tencentcloud/tuiroom-engine-js';
import type { MetricsKey } from './MetricsKey';

/** Keys reported before the engine is ready; `null` once it is. */
let pendingKeys: MetricsKey[] | null = [];

function sendCount(key: MetricsKey): void {
  try {
    TUIRoomEngine.callExperimentalAPI(JSON.stringify({ api: 'KeyMetricsStats', params: { key } }));
  } catch (error) {
    console.warn('Report count failed:', error);
  }
}

TUIRoomEngine.once('ready', () => {
  pendingKeys?.forEach(sendCount);
  pendingKeys = null;
});

export const dataReport = {
  reportCount(key: MetricsKey): void {
    if (pendingKeys) {
      pendingKeys.push(key);
    } else {
      sendCount(key);
    }
  },
};

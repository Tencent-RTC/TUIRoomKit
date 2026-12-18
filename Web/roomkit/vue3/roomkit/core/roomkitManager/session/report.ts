import TUIRoomEngine from '@tencentcloud/tuiroom-engine-js';
import { RoomKitScene } from '../types';

const sceneEntryMetricKeys: Record<RoomKitScene, number> = {
  [RoomKitScene.conference]: 192490,
  [RoomKitScene.education]: 192491,
};

let pendingMetricKeys: number[] | null = [];

function reportMetricCount(key: number): void {
  try {
    TUIRoomEngine.callExperimentalAPI(JSON.stringify({ api: 'KeyMetricsStats', params: { key } }));
  } catch (error) {
    console.warn('Report count failed:', error);
  }
}

TUIRoomEngine.once('ready', () => {
  pendingMetricKeys?.forEach(reportMetricCount);
  pendingMetricKeys = null;
});

export function reportSceneEntry(scene: RoomKitScene): void {
  const key = sceneEntryMetricKeys[scene];
  if (pendingMetricKeys) {
    pendingMetricKeys.push(key);
  } else {
    reportMetricCount(key);
  }
}

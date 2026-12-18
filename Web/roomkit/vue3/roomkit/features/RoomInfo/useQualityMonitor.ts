import { computed, shallowRef, watch } from 'vue';
import { TRTCVideoStreamType as Stream } from '@tencentcloud/tuiroom-engine-js';
import { DeviceStatus, NetworkQuality, useDeviceState, useRoomEngine, useRoomParticipantState, useRoomState } from 'tuikit-atomicx-vue3/room';

const NETWORK_STATUS_BY_QUALITY = {
  [NetworkQuality.Excellent]: { level: 'stability', label: 'Network.Stability' },
  [NetworkQuality.Good]: { level: 'stability', label: 'Network.Stability' },
  [NetworkQuality.Poor]: { level: 'fluctuation', label: 'Network.Fluctuation' },
  [NetworkQuality.Bad]: { level: 'lag', label: 'Network.Lag' },
  [NetworkQuality.VeryBad]: { level: 'lag', label: 'Network.Lag' },
  [NetworkQuality.Down]: { level: 'disconnected', label: 'Network.Disconnected' },
} as const;

export const STABLE_NETWORK_STATUS = NETWORK_STATUS_BY_QUALITY[NetworkQuality.Good];

function displayMetric(value?: number, digits = 2) {
  return value !== undefined && Number.isFinite(value) ? Number(value.toFixed(digits)) : undefined;
}

function metricTone(kind: 'latency' | 'loss', value: number | undefined): 'warn' | 'bad' | '' {
  if (value === undefined) return '';
  if (kind === 'latency') {
    if (value >= 200) return 'bad';
    if (value >= 100) return 'warn';
  } else {
    if (value >= 8) return 'bad';
    if (value >= 2) return 'warn';
  }
  return '';
}

export function useLocalNetworkStatus() {
  const { networkInfo } = useDeviceState();
  return computed(() => {
    const info = networkInfo.value;
    const quality = info?.quality ?? NetworkQuality.Unknown;
    const status = NETWORK_STATUS_BY_QUALITY[quality as keyof typeof NETWORK_STATUS_BY_QUALITY] ?? null;
    const delay = quality === NetworkQuality.Down ? undefined : displayMetric(info?.delay, 0);
    const loss = [info?.upLoss, info?.downLoss].map((raw, index) => {
      const value = displayMetric(raw);
      return { direction: index === 0 ? 'up' : 'down', value, tone: metricTone('loss', value) };
    });
    return { status, delay, delayTone: metricTone('latency', delay), loss };
  });
}

interface StreamStats {
  streamType: Stream;
  width: number;
  height: number;
  frameRate: number;
  videoBitrate: number;
  audioBitrate: number;
}

interface Statistics {
  sentBytes: number;
  receivedBytes: number;
  localStatisticsArray: StreamStats[];
  remoteStatisticsArray: (StreamStats & { userId: string })[];
}

function bitrate(bytes: number, previous: number | undefined, elapsed: number) {
  if (previous === undefined || elapsed <= 0 || !Number.isFinite(bytes) || bytes < previous) return undefined;
  return Math.round((bytes - previous) * 8 / elapsed);
}

function frameRateTone(fps?: number) {
  if (fps === undefined || fps >= 10) return '';
  return fps <= 7 ? 'bad' : 'warn';
}

function streamRow(label: string, direction: 'up' | 'down', video?: StreamStats) {
  const fps = displayMetric(video?.frameRate);
  return {
    label,
    direction,
    resolution: video && video.width > 0 && video.height > 0 ? `${video.width}×${video.height}` : undefined,
    fps,
    fpsTone: frameRateTone(fps),
    kbps: displayMetric(video?.videoBitrate),
  };
}

export function useQualityMonitor() {
  const engine = useRoomEngine();
  const { currentRoom } = useRoomState();
  const { localParticipant, participantListWithVideo, participantWithScreen } = useRoomParticipantState();
  const localNetwork = useLocalNetworkStatus();
  const sample = shallowRef<{ stats: Statistics; upload?: number; download?: number }>();

  // atomicx gap: only TRTC exposes byte counters and per-stream media statistics.
  watch(() => currentRoom.value?.roomId, (roomId, _, onCleanup) => {
    sample.value = undefined;
    if (!roomId) return;
    const cloud = engine.instance?.getTRTCCloud();
    let lastTime = 0;
    function onStatistics(stats: Statistics) {
      const now = performance.now();
      const previous = sample.value?.stats;
      sample.value = {
        stats,
        upload: bitrate(stats.sentBytes, previous?.sentBytes, now - lastTime),
        download: bitrate(stats.receivedBytes, previous?.receivedBytes, now - lastTime),
      };
      lastTime = now;
    }
    cloud?.on('onStatistics', onStatistics);
    onCleanup(() => cloud?.off('onStatistics', onStatistics));
  }, { immediate: true });

  const network = computed(() => ({
    ...localNetwork.value,
    usage: [
      { label: 'QualityMonitor.UpUsage', value: sample.value?.upload },
      { label: 'QualityMonitor.DownUsage', value: sample.value?.download },
    ],
  }));

  const audio = computed(() => {
    const stats = sample.value?.stats;
    // TRTC repeats a user's audio bitrate on every video stream.
    const perUser = new Map(stats?.remoteStatisticsArray.map(row => [row.userId, row.audioBitrate]));
    const total = Array.from(perUser.values()).reduce((sum, value) => sum + value, 0);
    return [
      { label: 'QualityMonitor.AudioUp', direction: 'up', value: displayMetric(stats?.localStatisticsArray[0]?.audioBitrate) },
      { label: 'QualityMonitor.AudioDown', direction: 'down', value: perUser.size ? displayMetric(total) : undefined },
    ];
  });

  const tables = computed(() => {
    const local = sample.value?.stats.localStatisticsArray ?? [];
    const remote = sample.value?.stats.remoteStatisticsArray ?? [];
    const sub = Stream.TRTCVideoStreamTypeSub;
    const sharing = localParticipant.value?.screenShareStatus === DeviceStatus.On;
    const sharerId = participantWithScreen.value?.userId;
    const sentScreen = sharing ? local.find(row => row.streamType === sub) : undefined;
    const receivedScreen = !sharing && sharerId && sharerId !== localParticipant.value?.userId
      ? remote.find(row => row.streamType === sub && row.userId === sharerId)
      : undefined;
    const cameraUsers = new Set(participantListWithVideo.value.map(user => user.userId));
    const localCameras = localParticipant.value?.cameraStatus === DeviceStatus.On ? local : [];
    const cameras = remote.filter(row => row.streamType !== sub && (row.width > 0 || cameraUsers.has(row.userId)));
    const received = cameras.reduce((sum, row) => sum + row.videoBitrate, 0);
    return [
      {
        title: 'Settings.TabVideo',
        rows: [
          streamRow('QualityMonitor.MeMain', 'up', localCameras.find(row => row.streamType === Stream.TRTCVideoStreamTypeBig)),
          streamRow('QualityMonitor.MeSmall', 'up', localCameras.find(row => row.streamType === Stream.TRTCVideoStreamTypeSmall)),
          { ...streamRow('QualityMonitor.Receive', 'down'), kbps: cameras.length ? displayMetric(received) : undefined },
        ],
      },
      {
        title: 'QualityMonitor.ScreenShare',
        rows: [
          streamRow('QualityMonitor.Send', 'up', sentScreen),
          streamRow('QualityMonitor.Receive', 'down', receivedScreen),
        ],
      },
    ];
  });

  return { network, audio, tables };
}

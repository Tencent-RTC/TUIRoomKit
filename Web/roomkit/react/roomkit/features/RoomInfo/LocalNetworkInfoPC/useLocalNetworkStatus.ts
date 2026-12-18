import { useEffect, useState } from 'react';
import { TRTCVideoStreamType as Stream } from '@tencentcloud/tuiroom-engine-js';
import { DeviceStatus, NetworkQuality, useDeviceState, useRoomEngine, useRoomParticipantState, useRoomState } from 'tuikit-atomicx-react/room';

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
  const info = networkInfo;
  const quality = info?.quality ?? NetworkQuality.Unknown;
  const status = NETWORK_STATUS_BY_QUALITY[quality as keyof typeof NETWORK_STATUS_BY_QUALITY] ?? null;
  const delay = quality === NetworkQuality.Down ? undefined : displayMetric(info?.delay, 0);
  const loss = [info?.upLoss, info?.downLoss].map((raw, index) => {
    const value = displayMetric(raw);
    return { direction: index === 0 ? 'up' : 'down', value, tone: metricTone('loss', value) };
  });
  return { status, delay, delayTone: metricTone('latency', delay), loss };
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
  const { instance } = useRoomEngine();
  const { currentRoom } = useRoomState();
  const roomId = currentRoom?.roomId;
  const { localParticipant, participantListWithVideo, participantWithScreen } = useRoomParticipantState();
  const localNetwork = useLocalNetworkStatus();
  const [latest, setLatest] = useState<{ roomId: string; stats: Statistics; upload?: number; download?: number }>();

  useEffect(() => {
    setLatest(undefined);
    if (!roomId || !instance) return undefined;
    const cloud = instance.getTRTCCloud();
    let previous: Statistics | undefined;
    let lastTime = 0;
    const onStatistics = (stats: Statistics) => {
      const now = performance.now();
      setLatest({
        roomId,
        stats,
        upload: bitrate(stats.sentBytes, previous?.sentBytes, now - lastTime),
        download: bitrate(stats.receivedBytes, previous?.receivedBytes, now - lastTime),
      });
      previous = stats;
      lastTime = now;
    };
    cloud?.on('onStatistics', onStatistics);
    return () => {
      cloud?.off('onStatistics', onStatistics);
    };
  }, [instance, roomId]);

  const sample = latest?.roomId === roomId ? latest : undefined;
  const network = {
    ...localNetwork,
    usage: [
      { label: 'QualityMonitor.UpUsage', value: sample?.upload },
      { label: 'QualityMonitor.DownUsage', value: sample?.download },
    ],
  };
  const local = sample?.stats.localStatisticsArray ?? [];
  const remote = sample?.stats.remoteStatisticsArray ?? [];
  const audioByUser = new Map(remote.map(row => [row.userId, row.audioBitrate]));
  const total = Array.from(audioByUser.values()).reduce((sum, value) => sum + value, 0);
  const audio = [
    { label: 'QualityMonitor.AudioUp', direction: 'up', value: displayMetric(local[0]?.audioBitrate) },
    { label: 'QualityMonitor.AudioDown', direction: 'down', value: audioByUser.size ? displayMetric(total) : undefined },
  ];

  const sub = Stream.TRTCVideoStreamTypeSub;
  const sharing = localParticipant?.screenShareStatus === DeviceStatus.On;
  const sharerId = participantWithScreen?.userId;
  const sentScreen = sharing ? local.find(row => row.streamType === sub) : undefined;
  const receivedScreen = !sharing && sharerId && sharerId !== localParticipant?.userId
    ? remote.find(row => row.streamType === sub && row.userId === sharerId)
    : undefined;
  const cameraUsers = new Set(participantListWithVideo.map(user => user.userId));
  const localCameras = localParticipant?.cameraStatus === DeviceStatus.On ? local : [];
  const cameras = remote.filter(row => row.streamType !== sub && (row.width > 0 || cameraUsers.has(row.userId)));
  const received = cameras.reduce((sum, row) => sum + row.videoBitrate, 0);
  const tables = [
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

  return { network, audio, tables };
}

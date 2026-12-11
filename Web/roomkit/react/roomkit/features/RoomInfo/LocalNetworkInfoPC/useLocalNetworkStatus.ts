import { NetworkQuality, useDeviceState } from 'tuikit-atomicx-react/room';

/**
 * Four steps, as in the previous RoomKit: a dropped connection reads differently from
 * a bad one. Lit bars stand for the level; the rest stay in place at low opacity.
 */
const NETWORK_STATUS_BY_QUALITY = {
  [NetworkQuality.Excellent]: { level: 'stability', label: 'Network.Stability' },
  [NetworkQuality.Good]: { level: 'stability', label: 'Network.Stability' },
  [NetworkQuality.Poor]: { level: 'fluctuation', label: 'Network.Fluctuation' },
  [NetworkQuality.Bad]: { level: 'lag', label: 'Network.Lag' },
  [NetworkQuality.VeryBad]: { level: 'lag', label: 'Network.Lag' },
  [NetworkQuality.Down]: { level: 'disconnected', label: 'Network.Disconnected' },
} as const;

export type LocalNetworkStatus = (typeof NETWORK_STATUS_BY_QUALITY)[keyof typeof NETWORK_STATUS_BY_QUALITY];

/** Shown while the engine has no quality report yet. */
export const STABLE_NETWORK_STATUS = NETWORK_STATUS_BY_QUALITY[NetworkQuality.Good];

/** Local network status; null while the engine reports Unknown. */
export function useLocalNetworkStatus(): LocalNetworkStatus | null {
  const { networkInfo } = useDeviceState();
  const quality = networkInfo?.quality ?? NetworkQuality.Unknown;
  return NETWORK_STATUS_BY_QUALITY[quality as keyof typeof NETWORK_STATUS_BY_QUALITY] ?? null;
}

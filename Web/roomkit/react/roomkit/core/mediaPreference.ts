import { RoomParticipantRole, deviceClient, roomParticipantClient } from 'tuikit-atomicx-react/room';
import { atomicState } from './mount';
import type { MediaPreference } from './types';

const LOCAL_ROLE_WAIT_MS = 5000;

/** The local participant is fetched after the join resolves, so an admin role can arrive late. */
async function isHostOrAdmin(): Promise<boolean> {
  const { loginUserId, currentRoom } = atomicState;
  if (loginUserId && currentRoom?.roomOwner?.userId === loginUserId) {
    return true;
  }
  let stop = () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    new Promise<void>((resolve) => {
      if (atomicState.localParticipantRole !== undefined) {
        resolve();
        return;
      }
      stop = atomicState.subscribe(() => {
        if (atomicState.localParticipantRole !== undefined) {
          resolve();
        }
      });
    }),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, LOCAL_ROLE_WAIT_MS);
    }),
  ]);
  stop();
  clearTimeout(timer);
  return atomicState.localParticipantRole === RoomParticipantRole.Admin;
}

/** A preference, not a guarantee: never rejects, and failures stay in the device state. */
export async function applyMediaPreference(preference: MediaPreference | undefined, signal: AbortSignal): Promise<void> {
  async function openDevice(isPreferred: boolean | undefined, isAllDisabled: boolean | undefined, open: () => Promise<void>) {
    if (!isPreferred || (isAllDisabled && !await isHostOrAdmin()) || signal.aborted) {
      return;
    }
    await open();
  }

  const warn = (error: unknown) => console.warn('[RoomKit.mediaPreference]', error);
  await Promise.all([
    openDevice(preference?.preferMicrophoneOn, atomicState.currentRoom?.isAllMicrophoneDisabled, async () => {
      await deviceClient.openLocalMicrophone();
      await roomParticipantClient.unmuteMicrophone();
    }).catch(warn),
    openDevice(preference?.preferCameraOn, atomicState.currentRoom?.isAllCameraDisabled, async () => {
      await deviceClient.openLocalCamera();
    }).catch(warn),
  ]);
}

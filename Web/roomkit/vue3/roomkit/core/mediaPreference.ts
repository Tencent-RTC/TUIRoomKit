import { watch } from 'vue';
import {
  RoomParticipantRole,
  useDeviceState,
  useLoginState,
  useRoomParticipantState,
  useRoomState,
} from 'tuikit-atomicx-vue3/room';
import type { MediaPreference } from './types';

const LOCAL_ROLE_WAIT_MS = 5000;

/** The local participant is fetched after the join resolves, so an admin role can arrive late. */
async function isHostOrAdmin(): Promise<boolean> {
  const { loginUserInfo } = useLoginState();
  const { currentRoom } = useRoomState();
  const { localParticipant } = useRoomParticipantState();
  if (loginUserInfo.value?.userId && currentRoom.value?.roomOwner?.userId === loginUserInfo.value.userId) {
    return true;
  }
  let stop = () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    new Promise<void>((resolve) => {
      stop = watch(localParticipant, participant => participant && resolve(), { immediate: true });
    }),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, LOCAL_ROLE_WAIT_MS);
    }),
  ]);
  stop();
  clearTimeout(timer);
  return localParticipant.value?.role === RoomParticipantRole.Admin;
}

/** A preference, not a guarantee: never rejects, and failures stay in the device state. */
export async function applyMediaPreference(preference: MediaPreference | undefined, signal: AbortSignal): Promise<void> {
  const { currentRoom } = useRoomState();
  const { openLocalMicrophone, openLocalCamera } = useDeviceState();
  const { unmuteMicrophone } = useRoomParticipantState();
  async function openDevice(isPreferred: boolean | undefined, isAllDisabled: boolean | undefined, open: () => Promise<void>) {
    if (!isPreferred || (isAllDisabled && !await isHostOrAdmin()) || signal.aborted) {
      return;
    }
    await open();
  }

  const warn = (error: unknown) => console.warn('[RoomKit.mediaPreference]', error);
  await Promise.all([
    openDevice(preference?.preferMicrophoneOn, currentRoom.value?.isAllMicrophoneDisabled, async () => {
      await openLocalMicrophone();
      await unmuteMicrophone();
    }).catch(warn),
    openDevice(preference?.preferCameraOn, currentRoom.value?.isAllCameraDisabled, () => openLocalCamera()).catch(warn),
  ]);
}

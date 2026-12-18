<template>
  <div ref="conferenceRoot" class="conference-page" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { t } from '@tencentcloud/roomkit-electron-vue3';
import {
  CallRejectionReason,
  ParticipantRole,
  RoomEvent,
  useDeviceStore,
  useLoginStore,
  useRoomParticipantStore,
  useRoomStore,
} from 'tuikit-atomicx-vue3-electron';
import { getCredentials, getRoomKit } from '../session';
import { parseIncomingInvitation } from './invitation';
import { listenForSidePanelVisibility } from './side-panel-window';

const route = useRoute();
const router = useRouter();
const roomState = useRoomStore();
const { loginState } = useLoginStore();
const conferenceRoot = ref<HTMLElement | null>(null);
let unsubscribeExited: (() => void) | undefined;
let stopSidePanelWindow: (() => void) | undefined;
let isConferenceActive = true;

function genRoomId(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function onCallReceived(payload: unknown) {
  const invitation = parseIncomingInvitation(payload);
  if (!invitation || !roomState.roomState.value.currentRoom?.roomID) {
    return;
  }
  void roomState.rejectCall(
    invitation.roomId,
    CallRejectionReason.IN_OTHER_ROOM,
  ).catch((error: unknown) => {
    console.warn('[ConferencePage] Failed to reject busy invitation:', error);
  });
}

onMounted(async () => {
  if (!conferenceRoot.value) {
    router.replace('/home');
    return;
  }
  stopSidePanelWindow = listenForSidePanelVisibility();
  roomState.subscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);
  const kit = getRoomKit();
  unsubscribeExited = kit.on('exited', () => {
    router.replace('/home');
  });

  const mode = String(route.query.mode || 'join');
  // Apply the prejoin device intent from HomeView after joining, aligned with Web.
  const openCamera = route.query.camera === '1';
  const openMicrophone = route.query.microphone === '1';
  try {
    if (mode === 'create') {
      const { userId } = getCredentials();
      const name = [...(loginState.value.loginUserInfo?.nickname || userId)].slice(0, 10).join('');
      await kit.createAndJoin({
        roomId: genRoomId(),
        roomName: t('Schedule.DefaultTopic', { name }),
        container: { appendTo: conferenceRoot.value },
      });
    } else {
      await kit.join({
        roomId: String(route.query.roomId || ''),
        container: { appendTo: conferenceRoot.value },
      });
    }
    if (!isConferenceActive) {
      return;
    }
    const { openLocalCamera, openLocalMicrophone } = useDeviceStore();
    const { roomParticipantState, unmuteMicrophone } = useRoomParticipantStore();
    const currentRoom = roomState.roomState.value.currentRoom;
    const userId = loginState.value.loginUserInfo?.userID;
    const localRole = roomParticipantState.value.localParticipant?.role;
    // Missing ownership or role information must not bypass room restrictions.
    const canOpenDisabledDevices = (!!userId && currentRoom?.roomOwner?.userID === userId)
      || localRole === ParticipantRole.OWNER
      || localRole === ParticipantRole.ADMIN;
    const isCameraDisabled = !!currentRoom?.isAllCameraDisabled && !canOpenDisabledDevices;
    const isMicrophoneDisabled = !!currentRoom?.isAllMicrophoneDisabled && !canOpenDisabledDevices;
    if (openCamera && !isCameraDisabled) {
      if (!isConferenceActive) {
        return;
      }
      await openLocalCamera(true).catch(error => console.warn('[ConferencePage] openLocalCamera failed:', error));
    }
    if (openMicrophone && !isMicrophoneDisabled) {
      if (!isConferenceActive) {
        return;
      }
      // Match MicButton: opening the microphone must be followed by unmuteMicrophone.
      await openLocalMicrophone()
        .then(() => {
          if (isConferenceActive) {
            return unmuteMicrophone(currentRoom?.roomID ?? '');
          }
          return undefined;
        })
        .catch(error => console.warn('[ConferencePage] openLocalMicrophone failed:', error));
    }
  } catch (error) {
    // RoomKit already surfaces EnterFailed; return home without another toast.
    console.error('[ConferencePage] enter room failed:', error);
    router.replace('/home');
  }
});

onBeforeUnmount(() => {
  isConferenceActive = false;
  stopSidePanelWindow?.();
  roomState.unsubscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);
  unsubscribeExited?.();
  // Leave on route exit; leave is idempotent after an in-room exit has already completed.
  void getRoomKit().leave();
});
</script>

<style scoped>
.conference-page {
  width: 100%;
  height: 100%;
}
</style>

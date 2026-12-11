<template>
  <!--
    Self-wrapped in RoomKitProvider like the scene views: hosts render this
    page anywhere in their tree (iframe included), so the education token
    pack and the overlay host must come with it.
  -->
  <RoomKitProvider :scene="scene" class="device-detect-shell">
    <component
      :is="platformView"
      :is-student="isStudent"
      :is-entering="isEntering"
      :scheduled-start-time="scheduledStartTime"
      @back="emit('close')"
      @confirm="enterClass"
    />
  </RoomKitProvider>
</template>

<script setup lang="ts">
import { getPlatform } from '@tencentcloud/universal-api';
import { onMounted, ref } from 'vue';
import { useDeviceState, useLoginState, useRoomState } from 'tuikit-atomicx-vue3/room';
import { RoomKitProvider } from '../../../base';
import DeviceDetectMobile from './DeviceDetectMobile.vue';
import DeviceDetectPC from './DeviceDetectPC.vue';

defineOptions({ name: 'DeviceDetect' });

const props = withDefaults(defineProps<{
  /** The class this page is about to enter; it drives the countdown. */
  roomId: string;
  /** Scene token pack for the page chrome; `auto` mirrors the active scene. */
  scene?: string;
}>(), {
  scene: 'education',
});

const emit = defineEmits<{
  /** The user backed out; the host returns to the lobby. */
  close: [];
  /** The user confirmed. Tests are already stopped; the host runs the join with
   * this preference and unmounts the page. */
  enter: [preference: { preferCameraOn: boolean; preferMicrophoneOn: boolean }];
}>();

/* Same static platform pick as the scene views. */
const platformView = getPlatform() === 'pc' ? DeviceDetectPC : DeviceDetectMobile;

const scheduledStartTime = ref<number>();
/* Stays set after confirm: the host unmounts the page, so the button never re-enables mid-exit. */
const isEntering = ref(false);
/* Students are the safe default: their hint stays true for everyone while the owner is unknown. */
const isStudent = ref(true);
const { loginUserInfo } = useLoginState();

const {
  isCameraTesting,
  isMicrophoneTesting,
  isSpeakerTesting,
  stopCameraTest,
  stopMicrophoneTest,
  stopSpeakerTest,
} = useDeviceState();

async function enterClass() {
  if (isEntering.value) {
    return;
  }
  isEntering.value = true;
  const preference = {
    preferCameraOn: isCameraTesting.value,
    preferMicrophoneOn: isMicrophoneTesting.value,
  };
  // Tests hold the devices; stop them before the join opens camera and mic.
  await Promise.allSettled([
    preference.preferCameraOn ? stopCameraTest() : Promise.resolve(),
    preference.preferMicrophoneOn ? stopMicrophoneTest() : Promise.resolve(),
    isSpeakerTesting.value ? stopSpeakerTest() : Promise.resolve(),
  ]);
  emit('enter', preference);
}

onMounted(() => {
  // The countdown needs the booked start; unknown rooms simply hide it.
  useRoomState().getRoomInfo({ roomId: props.roomId })
    .then((info) => {
      scheduledStartTime.value = info?.scheduledStartTime;
      // The classroom treats the room owner as the teacher and everyone else as a
      // student, so the hint follows that same line instead of any lobby-side pick.
      if (info?.roomOwner?.userId) {
        isStudent.value = info.roomOwner.userId !== loginUserInfo.value?.userId;
      }
    })
    .catch(() => {});
});
</script>

<style scoped lang="scss">
.device-detect-shell {
  position: absolute;
  inset: 0;
  min-height: 0;
}
</style>

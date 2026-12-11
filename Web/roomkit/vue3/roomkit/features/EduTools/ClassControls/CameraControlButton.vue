<template>
  <component
    :is="canControl ? 'button' : 'span'"
    :type="canControl ? 'button' : undefined"
    :class="{ 'is-on': isCameraOn }"
    :title="label"
    :aria-label="label"
    @click="canControl && toggleCam(participant)"
  >
    <IconCam v-if="isCameraOn" :size="size" />
    <IconCamOff v-else :size="size" />
  </component>
</template>

<script setup lang="ts">
/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import { computed } from 'vue';
import { DeviceStatus, useDeviceState } from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { IconCam, IconCamOff, t } from '../../../base';
import { useParticipantActions } from '../../Participants/participantActions';
import { useParticipantPermission } from '../../Participants/participantData';

const props = defineProps<{
  participant: RoomParticipant;
  /** The teacher may close anyone's camera and ask anyone to open it. */
  viewerIsTeacher: boolean;
  size: number;
}>();

const { cameraStatus } = useDeviceState();
const { isLocal } = useParticipantPermission();
const { toggleCam } = useParticipantActions({ education: true });

const isSelf = computed(() => isLocal(props.participant));
/** The local device state is live for one's own camera; the participant record can lag behind it. */
const isCameraOn = computed(() => (isSelf.value ? cameraStatus.value : props.participant.cameraStatus) === DeviceStatus.On);
/** A student works only their own camera; anyone else's shows as status. */
const canControl = computed(() => isSelf.value || props.viewerIsTeacher);
const label = computed(() => {
  if (!canControl.value) {
    return t(isCameraOn.value ? 'Participants.CamOnHint' : 'Participants.CamOffHint');
  }
  if (isCameraOn.value) {
    return t('Participants.CamClose');
  }
  return t(props.viewerIsTeacher && !isSelf.value ? 'Education.Roster.RequestCamera' : 'Participants.CamOpen');
});
</script>

<template>
  <component
    :is="canControl ? 'button' : 'span'"
    :type="canControl ? 'button' : undefined"
    :class="{ 'is-on': isMicOn }"
    :title="label"
    :aria-label="label"
    @click="canControl && toggleMic(participant)"
  >
    <IconMic v-if="isMicOn" :size="size" />
    <IconMicOff v-else :size="size" />
  </component>
</template>

<script setup lang="ts">
/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import { computed } from 'vue';
import { DeviceStatus, useDeviceState } from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { IconMic, IconMicOff, t } from '../../../base';
import { useParticipantActions } from '../../Participants/participantActions';
import { useParticipantPermission } from '../../Participants/participantData';

const props = defineProps<{
  participant: RoomParticipant;
  /** The teacher may close anyone's mic and ask anyone to open it. */
  viewerIsTeacher: boolean;
  size: number;
}>();

const { microphoneStatus } = useDeviceState();
const { isLocal } = useParticipantPermission();
const { toggleMic } = useParticipantActions({ education: true });

const isSelf = computed(() => isLocal(props.participant));
/** The local device state is live for one's own mic; the participant record can lag behind it. */
const isMicOn = computed(() => (isSelf.value ? microphoneStatus.value : props.participant.microphoneStatus) === DeviceStatus.On);
/** A student works only their own mic; anyone else's shows as status. */
const canControl = computed(() => isSelf.value || props.viewerIsTeacher);
const label = computed(() => {
  if (!canControl.value) {
    return t(isMicOn.value ? 'Participants.MicOnHint' : 'Participants.MicOffHint');
  }
  if (isMicOn.value) {
    return t('Participants.MicClose');
  }
  return t(props.viewerIsTeacher && !isSelf.value ? 'Education.Roster.RequestMic' : 'Participants.MicOpen');
});
</script>

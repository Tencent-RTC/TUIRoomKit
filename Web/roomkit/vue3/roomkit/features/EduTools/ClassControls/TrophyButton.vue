<template>
  <component
    :is="canControl ? 'button' : 'span'"
    :type="canControl ? 'button' : undefined"
    :class="{ 'is-on': hasTrophy }"
    :title="label"
    :aria-label="label"
    @click="canControl && sendTrophy(participant)"
  >
    <IconTrophyUi :size="size" />
    <!-- Room for a count badge; the roster puts the student's trophy count here. -->
    <slot />
  </component>
</template>

<script setup lang="ts">
/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import { computed } from 'vue';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { IconTrophyUi, t } from '../../../base';
import { useParticipantPermission } from '../../Participants/participantData';
import { readTrophyCount, sendTrophy } from '../Trophy/trophyActions';

const props = defineProps<{
  /** A student: only students receive trophies. */
  participant: RoomParticipant;
  viewerIsTeacher: boolean;
  size: number;
}>();

const { isLocal } = useParticipantPermission();

const hasTrophy = computed(() => readTrophyCount(props.participant) > 0);
/** Only the teacher awards, and never to themselves. */
const canControl = computed(() => props.viewerIsTeacher && !isLocal(props.participant));
const label = computed(() => t(canControl.value ? 'Education.Roster.GiveTrophy' : 'Education.Roster.Trophy'));
</script>

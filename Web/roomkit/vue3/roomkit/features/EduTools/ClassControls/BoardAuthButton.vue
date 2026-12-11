<template>
  <component
    :is="canControl ? 'button' : 'span'"
    :type="canControl ? 'button' : undefined"
    :class="{ 'is-on': isAuthorized }"
    :title="label"
    :aria-label="label"
    @click="canControl && setBoardAuthorized(participant, participantDisplayName(participant), !isAuthorized)"
  >
    <IconEduWhiteboardAuth v-if="isAuthorized" :size="size" />
    <IconEduWhiteboardAuthOff v-else :size="size" />
  </component>
</template>

<script setup lang="ts">
/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import { computed } from 'vue';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { IconEduWhiteboardAuth, IconEduWhiteboardAuthOff, t } from '../../../base';
import { participantDisplayName, useParticipantPermission } from '../../Participants/participantData';
import { readBoardAuthorized, setBoardAuthorized } from '../classroomProtocol';

const props = defineProps<{
  /** A student: only students are granted drawing on the shared content. */
  participant: RoomParticipant;
  viewerIsTeacher: boolean;
  size: number;
}>();

const { isLocal } = useParticipantPermission();

const isAuthorized = computed(() => readBoardAuthorized(props.participant));
/** Only the teacher grants, and never to themselves. */
const canControl = computed(() => props.viewerIsTeacher && !isLocal(props.participant));
const label = computed(() => t(isAuthorized.value ? 'Education.Roster.RevokeBoard' : 'Education.Roster.AuthorizeBoard'));
</script>

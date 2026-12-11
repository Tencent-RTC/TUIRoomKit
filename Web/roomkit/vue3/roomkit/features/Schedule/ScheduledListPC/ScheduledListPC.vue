<template>
  <MeetingCalendar
    ref="calendar"
    :meetings="scheduledRoomList"
    :now="now"
    :current-user-id="currentUserId"
    :loading="isLoading"
    :error="loadError"
    @join="$emit('join', $event)"
    @refresh="getScheduledRoomList"
    @edit="editScheduledRoom"
    @share="openShare($event, 'invite')"
    @detail="openShare($event, 'detail')"
    @cancel="openCancel"
  />
  <ScheduleShareDialog
    v-model:open="isShareOpen"
    :meeting="shareMeeting"
    :mode="shareMode"
    :host-name="hostName"
  />
  <ScheduleCancelDialog
    v-model:open="isCancelOpen"
    :busy="isCancelling"
    @confirm="confirmCancel"
  />
</template>
<script setup lang="ts">
import { ref } from 'vue';
import type { RoomInfo } from 'tuikit-atomicx-vue3/room';
import { useScheduleList } from '../useScheduleList';
import { useScheduledRoomActions } from '../useScheduleDetail';
import MeetingCalendar from './MeetingCalendar.vue';
import ScheduleCancelDialog from './ScheduleCancelDialog.vue';
import ScheduleShareDialog from './ScheduleShareDialog.vue';
const emit = defineEmits<{
  join: [roomId: string];
  edit: [meeting: RoomInfo];
}>();
const { scheduledRoomList, currentUserId, now, isLoading, loadError, getScheduledRoomList } = useScheduleList();
const {
  isShareOpen, shareMeeting, shareMode, hostName, isCancelOpen, isCancelling,
  openShare, editScheduledRoom, openCancel, confirmCancel,
} = useScheduledRoomActions(meeting => emit('edit', meeting), scheduledRoomList);
const calendar = ref<InstanceType<typeof MeetingCalendar>>();
defineExpose({ selectDate: (date: Date) => calendar.value?.selectDate(date) });
</script>

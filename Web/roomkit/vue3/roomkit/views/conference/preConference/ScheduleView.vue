<template>
  <RoomKitProvider cover>
    <SchedulePanel
      v-model:open="isPanelOpen"
      :load-contact-list="loadContactList"
      :user-name="userName"
      :default-room-name="defaultRoomName"
      :schedule="input => scheduleRoomWithId(roomId, input)"
      @closed="emit('closed')"
    />
  </RoomKitProvider>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useLoginState } from 'tuikit-atomicx-vue3/room';
import { RoomKitProvider } from '../../../base';
import { useRoomKitState } from '../../../core';
import { useContactLoader } from '../../../features/Participants/contactData';
import { scheduleRoomWithId } from '../../../features/Schedule/scheduleActions';
import SchedulePanel from '../../../features/Schedule/SchedulePanel/SchedulePanel.vue';

defineProps<{
  roomId: string;
  defaultRoomName?: string;
}>();

const emit = defineEmits<{
  closed: [];
}>();

const { contactList } = useRoomKitState();
const loadContactList = useContactLoader(contactList);
const { loginUserInfo } = useLoginState();
const userName = computed(() => loginUserInfo.value?.userName || loginUserInfo.value?.userId || '');
const isPanelOpen = ref(false);

onMounted(() => {
  isPanelOpen.value = true;
});
</script>

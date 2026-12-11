<template>
  <div class="chat-button">
    <ToolbarButtonPC
      :label="t('Chat.Title')"
      :icon="IconChat"
      :active="active"
      @click="$emit('click')"
    >
      <template #icon>
        <TUIBadge :value="unreadCount" :hidden="!unreadCount">
          <IconChat :size="22" />
        </TUIBadge>
      </template>
    </ToolbarButtonPC>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLoginState, useRoomState } from 'tuikit-atomicx-vue3/room';
import { IconChat, TUIBadge, t } from '../../../base';
import ToolbarButtonPC from '../../../layouts/ToolbarButtonPC/ToolbarButtonPC.vue';
import { useChatChannel } from '../useChatChannel';

const props = withDefaults(defineProps<{
  active?: boolean;
  isChatActive?: boolean;
}>(), {
  active: false,
  isChatActive: undefined,
});

defineEmits<{ click: [] }>();

const { currentRoom } = useRoomState();
const { loginUserInfo } = useLoginState();
const isChatActive = computed(() => props.isChatActive ?? props.active);
const channel = computed(() => (
  currentRoom.value?.roomId && loginUserInfo.value?.userId
    ? currentRoom.value.roomId
    : ''
));

const unreadCount = useChatChannel({ channel, isActive: isChatActive });
</script>

<style scoped lang="scss">
.chat-button {
  display: inline-flex;
}
</style>

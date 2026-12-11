import { ref, watch } from 'vue';
import type { Ref } from 'vue';
import { MessageStatus, MessageType, getChannel } from 'tuikit-atomicx-vue3/chat';

export interface ChatChannelOptions {
  channel: Ref<string>;
  isActive?: Ref<boolean>;
}

export function useChatChannel(options: ChatChannelOptions): Readonly<Ref<number>> {
  const unreadCount = ref(0);

  watch(options.channel, (channel, previous, onCleanup) => {
    unreadCount.value = 0;
    if (!channel) {
      if (previous) {
        getChannel(previous).getSnapshot().setActiveConversation(undefined);
      }
      return;
    }
    const { setActiveConversation, messageListOnEvent } = getChannel(channel).getSnapshot();
    setActiveConversation(`GROUP${channel}`);
    onCleanup(messageListOnEvent((event) => {
      if (event.type !== 'onReceiveNewMessage') {
        return;
      }
      if (event.message.isSentBySelf || options.isActive?.value) {
        return;
      }
      if (event.message.messageType === MessageType.Tips || event.message.messageType === MessageType.Custom) {
        return;
      }
      if (event.message.status === MessageStatus.Recalled || event.message.status === MessageStatus.Deleted) {
        return;
      }
      unreadCount.value += 1;
    }));
  }, { immediate: true });

  if (options.isActive) {
    watch(options.isActive, (isOpen) => {
      if (isOpen) {
        unreadCount.value = 0;
      }
    });
  }

  return unreadCount;
}

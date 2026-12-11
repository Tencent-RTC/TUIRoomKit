import { computed, shallowRef, watch } from 'vue';
import { getChannel } from 'tuikit-atomicx-vue3/chat';
import type { MessageInfo } from 'tuikit-atomicx-vue3/chat';
import { useRoomState } from 'tuikit-atomicx-vue3/room';
import { SILENCE_ALL_EVENT_ID, latestProtocolEvent, sendNotice } from './customMessage';
import { selfDisplayName } from './memberNotice';

export function useSilenceAll() {
  const { currentRoom } = useRoomState();
  const messages = shallowRef<readonly MessageInfo[]>([]);

  watch(() => currentRoom.value?.roomId || '', (roomId, _previous, onCleanup) => {
    if (!roomId) {
      messages.value = [];
      return;
    }
    const channel = getChannel(roomId);
    const syncMessages = () => {
      messages.value = channel.getSnapshot().messageList ?? [];
    };
    syncMessages();
    onCleanup(channel.subscribe(syncMessages));
  }, { immediate: true });

  const silenceAll = computed(() => {
    const protocol = latestProtocolEvent(
      messages.value,
      SILENCE_ALL_EVENT_ID,
      ['chat-disabled', 'chat-allowed'],
    );
    return protocol ? protocol.event === 'chat-disabled' : false;
  });

  /** Flips the class-wide silence by publishing the state on the timeline; resolves whether the publish landed. */
  async function toggleSilenceAll(): Promise<boolean> {
    const roomId = currentRoom.value?.roomId || '';
    const next = !silenceAll.value;
    try {
      await sendNotice(SILENCE_ALL_EVENT_ID, roomId, next ? 'chat-disabled' : 'chat-allowed', {
        actor: selfDisplayName(),
      });
      return true;
    } catch (error) {
      console.error('[RoomKit.silenceAll] publish failed:', error);
      return false;
    }
  }

  return { silenceAll, toggleSilenceAll };
}

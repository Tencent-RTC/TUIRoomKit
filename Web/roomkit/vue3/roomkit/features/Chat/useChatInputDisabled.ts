import { computed, toValue } from 'vue';
import type { MaybeRefOrGetter } from 'vue';
import { useRoomParticipantState, useRoomState } from 'tuikit-atomicx-vue3/room';
import { t } from '../../base';
import { useParticipantPermission } from '../Participants/participantData';
import { useSilenceAll } from './useSilenceAll';

export function useChatInputDisabled(placeholder: MaybeRefOrGetter<string>) {
  const { localParticipant } = useRoomParticipantState();
  const { currentRoom } = useRoomState();
  const { isHostOrAdmin } = useParticipantPermission();
  const { silenceAll } = useSilenceAll();
  const isAllSilenced = computed(() => !isHostOrAdmin.value && (
    silenceAll.value || Boolean(currentRoom.value?.isAllMessageDisabled)
  ));
  const inputDisabled = computed(() => (
    Boolean(localParticipant.value?.isMessageDisabled) || isAllSilenced.value
  ));
  const inputPlaceholder = computed(() => {
    if (isAllSilenced.value) return t('Education.Sync.ChatDisabled');
    if (inputDisabled.value) return t('RoomChat.disabled_placeholder');
    return toValue(placeholder);
  });

  return { inputDisabled, placeholder: inputPlaceholder };
}

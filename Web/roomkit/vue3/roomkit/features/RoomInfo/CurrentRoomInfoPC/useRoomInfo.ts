import { computed, onScopeDispose, ref } from 'vue';
import type { Ref } from 'vue';
import { useLoginState, useRoomState } from 'tuikit-atomicx-vue3/room';
import { t, useCopyFeedback } from '../../../base';
import { formatCopyFields } from '../../../utils/clipboard';

/** The invitation button holds its copied state longer than the field rows. */
const INVITATION_COPY_RESET_MS = 2000;

export function useShareLink(shareLink: Ref<string | ((roomId: string) => string) | undefined>) {
  return (roomId?: string): string => {
    if (!roomId) {
      return '';
    }
    const link = shareLink.value;
    if (typeof link !== 'function') {
      return link ?? window.location.href;
    }
    try {
      const url = link(roomId);
      if (typeof url === 'string') {
        return url;
      }
      console.error('[RoomKit.shareLink] The shareLink function must return a string. Falling back to the page URL.');
    } catch (error) {
      console.error('[RoomKit.shareLink] The shareLink function threw. Falling back to the page URL.', error);
    }
    return window.location.href;
  };
}

/** Room ID with the 3-3-3 digit spacing both info cards print. */
export function formatRoomId(roomId: string): string {
  return roomId.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');
}

/** hh:mm:ss past one hour, mm:ss below it. */
function formatElapsed(elapsedMs: number): string {
  const seconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  return parts.map(value => String(value).padStart(2, '0')).join(':');
}

/** Current time, refreshed every second for the chip timers. */
function useNow() {
  const now = ref(Date.now());
  const tickTimer = setInterval(() => {
    now.value = Date.now();
  }, 1000);
  onScopeDispose(() => clearInterval(tickTimer));
  return now;
}

/**
 * Room identity the info surfaces read: id and display name.
 * `roomName` is the H5 fallback shown before the room record carries one.
 */
export function useRoomIdentity(roomName?: Ref<string | undefined>) {
  const { currentRoom } = useRoomState();
  const roomId = computed(() => currentRoom.value?.roomId ?? '');
  const displayRoomName = computed(() =>
    currentRoom.value?.roomName || roomName?.value || roomId.value,
  );
  return { roomId, displayRoomName };
}

/** Meeting timer counting from the room's create time. */
export function useRoomElapsed() {
  const { currentRoom } = useRoomState();
  const now = useNow();
  return computed(() => {
    const createTime = currentRoom.value?.createTime;
    return formatElapsed(createTime ? now.value - createTime : 0);
  });
}

/**
 * Class timer for education rooms, shared by the PC and Mobile chips.
 * The booked start time is the source of truth: the room's create time only
 * records when the teacher walked in. `currentRoom` carries the booked
 * seconds for scheduled classes; ad-hoc rooms have none. A class entered
 * early shows no timer until the booked time arrives; ad-hoc classes keep
 * the create-time clock.
 */
export function useEduClassTimer() {
  const { currentRoom } = useRoomState();
  const now = useNow();
  return computed(() => {
    const scheduledStartMs = (currentRoom.value?.scheduledStartTime ?? 0) * 1000;
    if (scheduledStartMs && now.value < scheduledStartMs) {
      return '';
    }
    const classStartMs = scheduledStartMs || currentRoom.value?.createTime;
    return classStartMs ? formatElapsed(now.value - classStartMs) : '00:00';
  });
}

/**
 * Meeting info shared by the PC card and the H5 sheet: host, the copyable
 * fields (room id / password / link), and the invitation copy.
 * `value` is the PC display form; `raw` is what gets copied.
 */
export function useMeetingInfo(shareLink: Ref<string>, roomName?: Ref<string | undefined>) {
  const { currentRoom } = useRoomState();
  const { loginUserInfo } = useLoginState();
  const { roomId, displayRoomName } = useRoomIdentity(roomName);
  const { copiedKeys, isCopyFailed, copy } = useCopyFeedback(roomId);

  const owner = computed(() => currentRoom.value?.roomOwner);
  const ownerName = computed(() => {
    const name = owner.value?.userName || owner.value?.userId || '—';
    return owner.value?.userId && owner.value.userId === loginUserInfo.value?.userId
      ? `${name}${t('RoomInfo.Me')}`
      : name;
  });

  const fields = computed(() => {
    const password = currentRoom.value?.password ?? '';
    return [
      { key: 'id', label: t('Invitation.RoomId'), value: formatRoomId(roomId.value), raw: roomId.value },
      ...(password
        ? [{ key: 'password', label: t('Invitation.Password'), value: password, raw: password }]
        : []),
      ...(shareLink.value
        ? [{
          key: 'link',
          label: t('Invitation.Link'),
          value: shareLink.value.replace(/^https?:\/\//, ''),
          raw: shareLink.value,
        }]
        : []),
    ];
  });

  function copyInvitation() {
    const invitationText = formatCopyFields([
      { label: t('Invitation.RoomName'), value: displayRoomName.value },
      ...fields.value.map(field => ({ label: field.label, value: field.raw })),
    ]);
    return copy('invitation', invitationText, INVITATION_COPY_RESET_MS);
  }

  return {
    roomId,
    displayRoomName,
    owner,
    ownerName,
    fields,
    copiedKeys,
    isCopyFailed,
    copyField: copy,
    copyInvitation,
  };
}

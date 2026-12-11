import { watch } from 'vue';
import { MessageStatus } from 'tuikit-atomicx-vue3/chat';
import type { MessageInfo } from 'tuikit-atomicx-vue3/chat';
import {
  useLoginState,
  useRoomParticipantState,
  useRoomState,
} from 'tuikit-atomicx-vue3/room';
import {
  EDU_CLASS_EVENT_ID,
  EDU_TROPHY_EVENT_ID,
  MIC_MUTE_ALL_EVENT_ID,
  SILENCE_ALL_EVENT_ID,
  parseCustomProtocol,
  sendNotice,
} from './customMessage';
import type { CustomProtocol } from './customMessage';

export function shouldHideMemberNotice(message: MessageInfo, protocolId: string): boolean {
  if (!message.isSentBySelf) {
    return false;
  }
  const protocol = parseCustomProtocol(message);
  return protocol !== undefined
    && protocol.businessID === protocolId
    && (protocol.event === 'member-enter' || protocol.event === 'member-leave');
}

const hiddenProtocolIds = new Set<string>([EDU_TROPHY_EVENT_ID]);

export function isHiddenProtocolMessage(message: MessageInfo): boolean {
  const protocol = parseCustomProtocol(message);
  return protocol !== undefined && hiddenProtocolIds.has(protocol.businessID);
}

interface NoticeEvent {
  key: string;
  params?: Record<string, string>;
}

const noticeEvents: Record<string, Record<string, NoticeEvent>> = {
  [MIC_MUTE_ALL_EVENT_ID]: {
    'mic-disabled': { key: 'Education.Sync.MuteAllOn' },
    'mic-allowed': { key: 'Education.Sync.MuteAllOff' },
  },
  [SILENCE_ALL_EVENT_ID]: {
    'chat-disabled': { key: 'Education.Sync.ChatDisabled' },
    'chat-allowed': { key: 'Education.Sync.ChatAllowed' },
  },
  [EDU_CLASS_EVENT_ID]: {
    'member-enter': { key: 'Education.Sync.EnteredRoom', params: { name: 'targetName' } },
    'member-leave': { key: 'Education.Sync.LeftRoom', params: { name: 'targetName' } },
    'member-kicked': { key: 'Education.Sync.MemberKicked', params: { name: 'targetName' } },
    'notice-update': { key: 'Education.Sync.NoticeUpdated' },
    'board-auth-on': { key: 'Education.Sync.BoardAuthOn', params: { name: 'targetName' } },
    'board-auth-off': { key: 'Education.Sync.BoardAuthOff', params: { name: 'targetName' } },
  },
};

export function findNoticeEvent(
  protocol: CustomProtocol,
  options?: { status?: MessageInfo['status'] },
) {
  const event = noticeEvents[protocol.businessID]?.[protocol.event];
  if (!event) {
    return undefined;
  }
  if (options?.status !== undefined && options.status !== MessageStatus.SendSuccess) {
    return undefined;
  }
  const params: Record<string, string> = {};
  for (const [placeholder, field] of Object.entries(event.params ?? {})) {
    params[placeholder] = String(protocol.data[field] ?? '');
  }
  return {
    key: event.key,
    params,
  };
}

export function selfDisplayName(): string {
  const { loginUserInfo } = useLoginState();
  const { localParticipant } = useRoomParticipantState();
  const participant = localParticipant.value;
  const login = loginUserInfo.value;
  return participant?.nameCard
    || participant?.userName
    || login?.userName
    || participant?.userId
    || login?.userId
    || '';
}

let announcedRoomId = '';

export function useSelfEnterAnnouncer(protocolId: string) {
  const { currentRoom } = useRoomState();

  watch(
    () => currentRoom.value?.roomId,
    (roomId, previousRoomId) => {
      if (roomId !== previousRoomId) {
        announcedRoomId = '';
      }
      if (!roomId || announcedRoomId === roomId) {
        return;
      }
      announcedRoomId = roomId;
      const name = selfDisplayName();
      if (!name) {
        return;
      }
      void sendNotice(protocolId, roomId, 'member-enter', { targetName: name }).catch((error) => {
        console.error('[RoomKit.memberNotice] enter notice send failed:', error);
      });
    },
    { immediate: true },
  );
}

export async function announceSelfLeave(protocolId: string): Promise<void> {
  const { currentRoom } = useRoomState();
  const roomId = currentRoom.value?.roomId || '';
  announcedRoomId = roomId;
  const name = selfDisplayName();
  if (!name || !roomId) {
    return;
  }
  try {
    await sendNotice(protocolId, roomId, 'member-leave', { targetName: name });
  } catch {
    // Best-effort: the exit flow must never be blocked by a failed notice.
  }
}

import type { MessageInfo } from 'tuikit-atomicx-vue3/chat';
import { useLoginState, useRoomParticipantState } from 'tuikit-atomicx-vue3/room';

type SenderInfo = {
  name: string;
  avatarUrl: string;
};

export function useSenderInfo() {
  const { participantList } = useRoomParticipantState();
  const { loginUserInfo } = useLoginState();

  return (message: MessageInfo): SenderInfo => {
    const { from } = message;
    const userId = from.userID || '';
    const participant = participantList.value.find(item => item.userId === userId);
    const name = (
      participant?.nameCard
      || participant?.userName
      || from.nameCard
      || from.nickname
      || from.friendRemark
      || ''
    ).trim() || userId;

    const selfAvatar = message.isSentBySelf
      ? (loginUserInfo.value as { avatarUrl?: string } | null)?.avatarUrl
      : '';
    const avatarUrl = (participant?.avatarUrl || selfAvatar || '').trim();

    return { name, avatarUrl };
  };
}

export interface IncomingInvitation {
  roomId: string;
  roomName: string;
  inviterName: string;
  inviterAvatar: string;
}

interface CallPayload {
  roomInfo?: { roomID?: string; roomName?: string };
  call?: { caller?: { userID?: string; userName?: string; avatarURL?: string } };
}

export function parseIncomingInvitation(payload: unknown): IncomingInvitation | null {
  const data = (payload ?? {}) as CallPayload;
  const roomId = data.roomInfo?.roomID ?? '';
  if (!roomId) {
    return null;
  }
  return {
    roomId,
    roomName: data.roomInfo?.roomName || roomId,
    inviterName: data.call?.caller?.userName || data.call?.caller?.userID || '',
    inviterAvatar: data.call?.caller?.avatarURL || '',
  };
}

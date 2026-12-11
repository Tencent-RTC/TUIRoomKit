import { getChannel, MessageStatus, MessageType } from 'tuikit-atomicx-vue3/chat';
import type { MessageInfo } from 'tuikit-atomicx-vue3/chat';
import { useRoomState } from 'tuikit-atomicx-vue3/room';

export interface CustomProtocol {
  businessID: string;
  event: string;
  data: Record<string, unknown>;
}

export interface ProtocolSendOption {
  onlineUserOnly?: boolean;
}

export function parseCustomProtocol(message: MessageInfo): CustomProtocol | undefined {
  if (message.messageType !== MessageType.Custom) {
    return undefined;
  }
  const raw = (message.messagePayload as { customData?: unknown } | undefined)?.customData;
  try {
    const parsed = JSON.parse(String(raw ?? '{}'));
    if (typeof parsed !== 'object' || parsed === null) {
      return undefined;
    }
    const protocol = parsed as Partial<CustomProtocol>;
    if (typeof protocol.businessID !== 'string' || typeof protocol.event !== 'string') {
      return undefined;
    }
    return {
      businessID: protocol.businessID,
      event: protocol.event,
      data: typeof protocol.data === 'object' && protocol.data !== null
        ? protocol.data as Record<string, unknown>
        : {},
    };
  } catch {
    return undefined;
  }
}

export function isProtocolMessage(message: MessageInfo, protocolId: string): boolean {
  const protocol = parseCustomProtocol(message);
  return protocol !== undefined && protocol.businessID === protocolId;
}

export function sendProtocolMessage(
  protocolId: string,
  event: string,
  data: Record<string, unknown>,
  option?: ProtocolSendOption,
): Promise<void> {
  const { currentRoom } = useRoomState();
  const roomId = currentRoom.value?.roomId || '';
  if (!roomId) {
    return Promise.resolve();
  }
  const customData = JSON.stringify({ businessID: protocolId, event, data });
  return getChannel(roomId).getSnapshot()
    .sendMessage({ type: 'customMessage', customData, description: '' }, option)
    .then(() => undefined);
}

export function sendNotice(
  protocolId: string,
  roomId: string,
  event: string,
  data: Record<string, unknown>,
): Promise<void> {
  getChannel(roomId).getSnapshot().setActiveConversation(`GROUP${roomId}`);
  return sendProtocolMessage(protocolId, event, data);
}

export function latestProtocolEvent(
  messages: readonly MessageInfo[],
  protocolId: string,
  events: readonly string[],
): CustomProtocol | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    const protocol = message.status === MessageStatus.SendSuccess
      ? parseCustomProtocol(message)
      : undefined;
    if (protocol && protocol.businessID === protocolId && events.includes(protocol.event)) {
      return protocol;
    }
  }
  return undefined;
}

export const EDU_CLASS_EVENT_ID = 'edu_class_event';

export const SILENCE_ALL_EVENT_ID = 'silence_all_event';

export const MIC_MUTE_ALL_EVENT_ID = 'mic_mute_all_event';

export const EDU_TROPHY_EVENT_ID = 'edu_trophy_event';

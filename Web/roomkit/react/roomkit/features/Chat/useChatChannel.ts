import { useEffect, useRef, useState } from 'react';
import { MessageStatus, MessageType, useChatContext } from 'tuikit-atomicx-react/chat';
import { ensureInitialHistory } from './RoomChat/messageListScroll';
import { clearSenderNameCache } from './useSenderInfo';

export interface ChatChannelOptions {
  channel: string;
  isActive?: boolean;
}

export function useChatChannel(options: ChatChannelOptions): number {
  const { channel, isActive = false } = options;
  const [unreadCount, setUnreadCount] = useState(0);
  const { setActiveConversation, messageListOnEvent, loadMessages } = useChatContext(channel);
  const unreadCountRef = useRef(0);
  const unsubscribeEventRef = useRef<(() => void) | null>(null);
  const latestRef = useRef({ isActive });
  latestRef.current = { isActive };

  function emitUnreadCount() {
    setUnreadCount(unreadCountRef.current);
  }

  function resetUnreadTracking() {
    unreadCountRef.current = 0;
    emitUnreadCount();
  }

  function unsubscribeMessageEvent() {
    if (unsubscribeEventRef.current) {
      unsubscribeEventRef.current();
      unsubscribeEventRef.current = null;
    }
  }

  function subscribeMessageEvent() {
    unsubscribeMessageEvent();
    unsubscribeEventRef.current = messageListOnEvent((event) => {
      if (event.type !== 'onReceiveNewMessage') {
        return;
      }
      if (event.message.isSentBySelf || latestRef.current.isActive) {
        return;
      }
      if (event.message.messageType === MessageType.Tips || event.message.messageType === MessageType.Custom) {
        return;
      }
      if (event.message.status === MessageStatus.Recalled || event.message.status === MessageStatus.Deleted) {
        return;
      }
      unreadCountRef.current += 1;
      emitUnreadCount();
    });
  }

  useEffect(() => {
    resetUnreadTracking();
    clearSenderNameCache();
    if (!channel) {
      setActiveConversation(undefined);
      unsubscribeMessageEvent();
      return undefined;
    }
    setActiveConversation(`GROUP${channel}`);
    void ensureInitialHistory(channel, loadMessages).catch(() => {});
    subscribeMessageEvent();
    return () => {
      unsubscribeMessageEvent();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel]);

  const isActiveFirstRunRef = useRef(true);
  useEffect(() => {
    if (isActiveFirstRunRef.current) {
      isActiveFirstRunRef.current = false;
      return;
    }
    if (isActive) {
      unreadCountRef.current = 0;
      emitUnreadCount();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  return unreadCount;
}

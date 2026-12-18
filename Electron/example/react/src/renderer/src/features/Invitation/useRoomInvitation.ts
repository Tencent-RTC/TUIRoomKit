import { useEffect, useRef, useState } from 'react';
import { CallRejectionReason, RoomEvent, useRoomStore } from 'tuikit-atomicx-react-electron';
import { TUIToast, t } from '@tencentcloud/roomkit-electron-react';
import { parseIncomingInvitation } from './invitation';
import type { IncomingInvitation } from './invitation';

const INVITE_DURATION_SECONDS = 60;

export interface UseRoomInvitationOptions {
  onAccept?: (roomId: string) => void;
}

/**
 * The kit has no out-of-room invitation UI, so the demo owns this state.
 * Payloads differ between engine versions; both the flat and nested shapes
 * are accepted defensively.
 */
export function useRoomInvitation(options?: UseRoomInvitationOptions) {
  const [incoming, setIncomingState] = useState<IncomingInvitation | null>(null);
  const [countdown, setCountdownState] = useState(0);
  const incomingRef = useRef<IncomingInvitation | null>(null);
  const countdownRef = useRef(0);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval>>();
  const roomState = useRoomStore();
  const latest = useRef({ options, roomState });
  latest.current = { options, roomState };

  function setIncoming(next: IncomingInvitation | null) {
    incomingRef.current = next;
    setIncomingState(next);
  }

  function setCountdown(next: number) {
    countdownRef.current = next;
    setCountdownState(next);
  }

  function clearCountdown() {
    if (countdownTimerRef.current !== undefined) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = undefined;
    }
    setCountdown(0);
  }

  function dismiss() {
    setIncoming(null);
    clearCountdown();
  }

  function startCountdown(duration: number) {
    clearCountdown();
    setCountdown(Math.max(1, duration));
    countdownTimerRef.current = setInterval(() => {
      setCountdown(countdownRef.current - 1);
      if (countdownRef.current > 0) {
        return;
      }
      void reject();
    }, 1000);
  }

  useEffect(() => {
    function onCallReceived(payload: unknown) {
      const invitation = parseIncomingInvitation(payload);
      if (!invitation) {
        return;
      }
      const { roomState: currentRoomState } = latest.current;
      if (currentRoomState.roomState.currentRoom?.roomID) {
        void currentRoomState.rejectCall(
          invitation.roomId,
          CallRejectionReason.IN_OTHER_ROOM,
        ).catch((error: unknown) => {
          console.warn('[useRoomInvitation] Failed to reject busy invitation:', error);
        });
        return;
      }
      const previous = incomingRef.current;
      if (previous && previous.roomId !== invitation.roomId) {
        void latest.current.roomState.rejectCall(previous.roomId, CallRejectionReason.REJECTED).catch((error: unknown) => {
          console.warn('[useRoomInvitation] Failed to reject replaced invitation:', error);
        });
      }
      setIncoming(invitation);
      startCountdown(INVITE_DURATION_SECONDS);
    }
    function onCallClosed(payload: unknown) {
      const data = payload as { roomInfo?: { roomID?: string } } | undefined;
      const roomId = data?.roomInfo?.roomID;
      if (roomId && incomingRef.current?.roomId === roomId) {
        dismiss();
      }
    }

    roomState.subscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);
    roomState.subscribeEvent(RoomEvent.ON_CALL_CANCELLED, onCallClosed);
    roomState.subscribeEvent(RoomEvent.ON_CALL_TIMEOUT, onCallClosed);
    roomState.subscribeEvent(RoomEvent.ON_CALL_HANDLED_BY_OTHER_DEVICE, dismiss);
    return () => {
      roomState.unsubscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);
      roomState.unsubscribeEvent(RoomEvent.ON_CALL_CANCELLED, onCallClosed);
      roomState.unsubscribeEvent(RoomEvent.ON_CALL_TIMEOUT, onCallClosed);
      roomState.unsubscribeEvent(RoomEvent.ON_CALL_HANDLED_BY_OTHER_DEVICE, dismiss);
      clearCountdown();
    };
    // The subscription is bound once; callbacks read current state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function accept() {
    const roomId = incomingRef.current?.roomId;
    dismiss();
    if (!roomId) {
      return;
    }
    try {
      await latest.current.roomState.acceptCall(roomId);
    } catch (error) {
      console.error('[useRoomInvitation] acceptCall failed:', error);
      TUIToast.error(t('RoomInvitation.AcceptFailed'));
      return;
    }
    latest.current.options?.onAccept?.(roomId);
  }

  async function reject() {
    const roomId = incomingRef.current?.roomId;
    dismiss();
    if (!roomId) {
      return;
    }
    try {
      await latest.current.roomState.rejectCall(roomId, CallRejectionReason.REJECTED);
    } catch (error) {
      console.warn('[useRoomInvitation] rejectCall failed:', error);
    }
  }

  return { incoming, countdown, accept, reject };
}

import { useEffect, useRef } from 'react';
import { EDU_CLASS_EVENT_ID, sendNotice } from '../../../features/Chat/customMessage';
import { useLoginState, useRoomParticipantState, useRoomState } from 'tuikit-atomicx-react/room';
import { toastRoomError } from '../../../utils/roomError';

/** Module scoped so every exit entry point shares one guard, not one per component. */
let isExiting = false;

export function useRoomExit() {
  const { currentRoom, leaveRoom: leave, endRoom: end } = useRoomState();
  const { loginUserInfo } = useLoginState();
  const { localParticipant } = useRoomParticipantState();
  const latestRef = useRef({ currentRoom, loginUserInfo, localParticipant });
  latestRef.current = { currentRoom, loginUserInfo, localParticipant };

  async function announceLeave() {
    const { currentRoom: room, loginUserInfo: user, localParticipant: participant } = latestRef.current;
    const targetName = participant?.nameCard || participant?.userName || user?.userName
      || participant?.userId || user?.userId || '';
    if (!room?.roomId || !targetName) return;
    await sendNotice(EDU_CLASS_EVENT_ID, room.roomId, 'member-leave', { targetName }).catch(() => {});
  }

  /**
   * Best-effort leave notice when the tab closes or refreshes mid-room. A normal
   * exit is already announcing through exitRoom, so the guard skips it.
   */
  useEffect(() => {
    const onBeforeUnload = () => {
      if (!isExiting) {
        void announceLeave();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function exitRoom(action: () => Promise<void>, failureKey: string): Promise<void> {
    if (isExiting) {
      return;
    }
    isExiting = true;
    try {
      await announceLeave();
      await action();
    } catch (error) {
      // Callers render the exit control and cannot recover the room; the toast tells the user to retry.
      console.error('[RoomKit.exitRoom] Failed to exit the room:', error);
      toastRoomError(error, { fallback: failureKey });
    } finally {
      isExiting = false;
    }
  }

  return {
    /** Leaving keeps the room running for the remaining participants. */
    leaveRoom: () => exitRoom(() => leave(), 'Education.LeaveFailed'),
    /** Ending closes the room for everyone. */
    endRoom: () => exitRoom(() => end(), 'Education.EndFailed'),
  };
}

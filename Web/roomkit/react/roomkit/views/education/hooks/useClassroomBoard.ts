import { roomKitState } from '../../../core/useRoomKitState';
import { useEffect, useRef, useState } from 'react';
import { DeviceError, useDeviceState, useLoginState, useRoomState } from 'tuikit-atomicx-react/room';
import { t, useUIConfig } from '../../../base';
import type { ElementRef } from '../../../base/headless/types';
import { coursewareBoardConfig, coursewareToolbarApps } from '../../../features/EduTools/CoursewareList/useCoursewareList';
import { useWhiteboardState } from '../../../features/Whiteboard/WhiteboardState';
import { useScreenShare } from '../../../features/ScreenShare/useScreenShare';
import { toastRoomError } from '../../../utils/roomError';
import type { Classroom } from './useClassroom';

export interface BoardOpenState {
  inRoom: boolean;
  isTeacher: boolean;
  /** Anyone's share is up, the local board included. */
  sharing: boolean;
  sessionActive: boolean;
  /** A share slot operation is in flight, e.g. the board closed for a screen share not yet up. */
  switching: boolean;
  failed: boolean;
}

export function shouldOpenBoard(state: BoardOpenState): boolean {
  return state.inRoom
    && state.isTeacher
    && !state.sharing
    && !state.sessionActive
    && !state.switching
    && !state.failed;
}

/** The SDK paints a concrete color, so the chalkboard takes the resolved surface token of the scene root. */
function readBoardSurface(root: HTMLElement | null): string | undefined {
  const color = root ? getComputedStyle(root).getPropertyValue('--rk-bg-surface').trim() : '';
  return color || undefined;
}

/**
 * Teacher: the board opens on entry and comes back whenever a screen share ends. The board
 * and a screen share hold the same share slot, so sharing the screen closes the board first.
 */
function useTeacherBoard(classroom: Classroom, root: ElementRef, isEnteringRoom: boolean, builtinToolbar: boolean) {
  const { currentRoom } = useRoomState();
  const { isSessionActive, startWhiteboard } = useWhiteboardState();
  const { uiConfig } = useUIConfig();
  const { holder, isBusy, startScreenShare, stopScreenShare, pickerProps } = useScreenShare(() => roomKitState.runInterceptors('startScreenShare'));
  const { screenLastError } = useDeviceState();

  const [failed, setFailed] = useState(false);
  /** The share slot holds the teacher's own screen, not the board. */
  const isScreenSharing = holder === 'local-screen';
  // The open runs after an await-free render, but the theme is read as it stands when it fires.
  const themeRef = useRef(uiConfig.theme);
  themeRef.current = uiConfig.theme;

  const shouldOpen = shouldOpenBoard({
    inRoom: !isEnteringRoom && !!currentRoom?.roomId,
    isTeacher: classroom.isTeacher,
    sharing: holder !== 'none',
    sessionActive: isSessionActive,
    // Any slot operation, including the gap inside a board-to-screen handoff when the slot is briefly free.
    switching: isBusy,
    failed,
  });

  useEffect(() => {
    if (!shouldOpen) {
      return;
    }
    void (async () => {
      try {
        await startWhiteboard({
          backgroundColor: readBoardSurface(root.current),
          theme: themeRef.current,
          builtinToolbar,
          toolBarApps: coursewareToolbarApps,
          config: coursewareBoardConfig,
        });
      } catch (error) {
        console.error('[RoomKit.education] Failed to open the whiteboard:', error);
        setFailed(true);
        toastRoomError(error, { fallback: 'Education.BoardFailed' });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldOpen]);

  /** Clearing the failure lets the effect open the board again. */
  function retry() {
    setFailed(false);
  }

  /** The share slot closes the board itself once the user confirms the screen share. */
  async function toggleScreenShare() {
    await (isScreenSharing ? stopScreenShare() : startScreenShare());
  }

  /** The teacher's topbar share control. */
  const shareButton = {
    label: t(isScreenSharing ? 'ScreenShare.StopConfirm' : 'ScreenShare.Share'),
    active: isScreenSharing,
    loading: isBusy,
    notice: screenLastError !== DeviceError.NoError,
  };

  return {
    failed,
    isScreenSharing,
    shareButton,
    pickerProps,
    retry,
    toggleScreenShare,
  };
}

/**
 * Where this client's own start of the annotation stands. The running session itself is
 * the SDK's `isSessionActive`; this only stops a failed start from being retried in a loop.
 */
type AnnotationStartState = 'idle' | 'starting' | 'failed';

/**
 * Student: draws on the teacher's share while the teacher allows it. A grant starts the
 * session and a revoke leaves it running read-only: a new session cannot erase the strokes
 * of an earlier one. The session also follows the share: a board swapped for a screen share
 * ends the annotation while the permission stays on, so it restarts on the new share.
 */
function useStudentAnnotation(classroom: Classroom, builtinToolbar: boolean) {
  const { loginUserInfo } = useLoginState();
  const { isAnnotationOn, isSessionActive, playingSharerId, startAnnotation, stopAnnotation } = useWhiteboardState();
  const { uiConfig } = useUIConfig();
  const { isTeacher, isSelfDrawingAllowed, sharer } = classroom;

  const selfId = loginUserInfo?.userId ?? '';
  const sharerId = sharer?.userId;
  /** The student can hold an annotation on the teacher's share, drawing or not. */
  // The sharer's row turns on before its stream plays, and a stale row never plays.
  const canAnnotate = !isTeacher && !!sharerId && sharerId !== selfId && playingSharerId === sharerId;

  const startStateRef = useRef<AnnotationStartState>('idle');
  // Effects that run after an await read the latest render here.
  const latestRef = useRef({ theme: uiConfig.theme, isAnnotationOn });
  latestRef.current = { theme: uiConfig.theme, isAnnotationOn };

  // A change of permission, share or playback earns a fresh attempt.
  useEffect(() => {
    startStateRef.current = 'idle';
  }, [canAnnotate, isSelfDrawingAllowed, sharerId]);

  useEffect(() => {
    void (async () => {
      if (canAnnotate && isSelfDrawingAllowed && !isSessionActive && startStateRef.current === 'idle') {
        // Marked before the await: a failed start flips the session back first and re-runs this effect.
        startStateRef.current = 'starting';
        try {
          await startAnnotation({ theme: latestRef.current.theme, builtinToolbar, toolBarApps: coursewareToolbarApps });
          startStateRef.current = 'idle';
        } catch (error) {
          console.warn('[RoomKit.education] Board annotation failed:', error);
          // A change that landed during the attempt has already earned the next one.
          if (startStateRef.current === 'starting') {
            startStateRef.current = 'failed';
          }
          toastRoomError(error, { fallback: 'Whiteboard.AnnotationStartFailed' });
        }
        return;
      }
      if (!canAnnotate && latestRef.current.isAnnotationOn) {
        try {
          await stopAnnotation();
        } catch (error) {
          console.warn('[RoomKit.education] Board annotation failed:', error);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAnnotate, isSelfDrawingAllowed, isSessionActive]);
}

/**
 * Every classroom board rule, mounted once per classroom view: the teacher's board, the
 * student's annotation, and for both, a read-only board with no toolbar while it sits in
 * the side seat. `root` is the scene's RoomKitProvider root, read for the board color.
 */
export function useClassroomBoard(
  classroom: Classroom,
  root: ElementRef,
  isEnteringRoom: boolean,
  /** False when a custom toolbar replaces the SDK's built-in one, e.g. the H5 classroom dock. */
  builtinToolbar = true,
) {
  const { setInteractive } = useWhiteboardState();
  const { isTeacher, isSelfDrawingAllowed, isShareInMain } = classroom;

  const isInteractive = isShareInMain && (isTeacher || !!isSelfDrawingAllowed);
  useEffect(() => {
    void setInteractive(isInteractive);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInteractive]);

  useStudentAnnotation(classroom, builtinToolbar);
  return useTeacherBoard(classroom, root, isEnteringRoom, builtinToolbar);
}

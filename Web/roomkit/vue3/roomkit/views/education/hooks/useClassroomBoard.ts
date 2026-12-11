import { computed, readonly, ref, watch } from 'vue';
import { DeviceError, useDeviceState, useLoginState, useRoomParticipantState, useRoomState } from 'tuikit-atomicx-vue3/room';
import { t, useUIConfig } from '../../../base';
import { roomEntry } from '../../../core/session';
import { coursewareBoardConfig, coursewareToolbarApps } from '../../../features/EduTools/CoursewareList/useCoursewareList';
import { useWhiteboardState } from '../../../features/Whiteboard/WhiteboardState';
import { useScreenShare } from '../../../features/ScreenShare/useScreenShare';
import { registerElectronScreenSourceProvider } from '../../../features/ScreenShare/electronScreenSource';
import { toastRoomError } from '../../../utils/roomError';
import type { Classroom } from './useClassroom';

/** The SDK paints a concrete color, so the chalkboard takes the resolved surface token of the scene root. */
function readBoardSurface(root: HTMLElement | null): string | undefined {
  const color = root ? getComputedStyle(root).getPropertyValue('--rk-bg-surface').trim() : '';
  return color || undefined;
}

/**
 * Teacher: the board opens on entry and comes back whenever a screen share ends. The board
 * and a screen share hold the same share slot, so sharing the screen closes the board first.
 */
function useTeacherBoard(classroom: Classroom, root: () => HTMLElement | null, builtinToolbar: boolean) {
  const { phase } = roomEntry;
  const { currentRoom } = useRoomState();
  const { isSessionActive, startWhiteboard } = useWhiteboardState();
  const { uiConfig } = useUIConfig();
  const { holder, isBusy, startScreenShare, stopScreenShare } = useScreenShare();
  // Electron routing point of this scene's own share control; the bridge provider, if the
  // host installed one, takes over the share start with its source picker.
  registerElectronScreenSourceProvider();
  const { screenLastError } = useDeviceState();

  const failed = ref(false);
  /** The share slot holds the teacher's own screen, not the board. */
  const isScreenSharing = computed(() => holder.value === 'local-screen');

  async function openBoard() {
    try {
      await startWhiteboard({
        backgroundColor: readBoardSurface(root()),
        theme: uiConfig.theme,
        builtinToolbar,
        toolBarApps: coursewareToolbarApps,
        config: coursewareBoardConfig,
      });
    } catch (error) {
      console.error('[RoomKit.education] Failed to open the whiteboard:', error);
      failed.value = true;
      toastRoomError(error, { fallback: 'Education.BoardFailed' });
    }
  }

  watch(() => phase.value === 'idle'
    && !!currentRoom.value?.roomId
    && classroom.isTeacher.value
    && holder.value === 'none'
    && !isSessionActive.value
    // Any slot operation, including the gap inside a board-to-screen handoff when the slot is briefly free.
    && !isBusy.value
    && !failed.value, (shouldOpen) => {
    if (shouldOpen) {
      void openBoard();
    }
  }, { immediate: true });

  /** Clearing the failure lets the watcher open the board again. */
  function retry() {
    failed.value = false;
  }

  /** The share slot closes the board itself once the user confirms the screen share. */
  async function toggleScreenShare() {
    await (isScreenSharing.value ? stopScreenShare() : startScreenShare());
  }

  /** The teacher's topbar share control. */
  const shareButton = computed(() => ({
    label: t(isScreenSharing.value ? 'ScreenShare.StopConfirm' : 'ScreenShare.Share'),
    active: isScreenSharing.value,
    loading: isBusy.value,
    notice: screenLastError.value !== DeviceError.NoError,
  }));

  return {
    failed: readonly(failed),
    isScreenSharing,
    shareButton,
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
  const { participantWithScreen } = useRoomParticipantState();
  const { isTeacher, isSelfDrawingAllowed } = classroom;

  /** The student can hold an annotation on the teacher's share, drawing or not. */
  const canAnnotate = computed(() => {
    const selfId = loginUserInfo.value?.userId ?? '';
    const sharerId = participantWithScreen.value?.userId;
    // The sharer's row turns on before its stream plays, and a stale row never plays.
    return !isTeacher.value && !!sharerId && sharerId !== selfId
      && playingSharerId.value === sharerId;
  });

  let startState: AnnotationStartState = 'idle';

  // A change of permission, share or playback earns a fresh attempt.
  watch(() => [canAnnotate.value, isSelfDrawingAllowed.value, participantWithScreen.value?.userId], () => {
    startState = 'idle';
  });

  watch([canAnnotate, isSelfDrawingAllowed, isSessionActive], async ([annotate, authorized, active]) => {
    if (annotate && authorized && !active && startState === 'idle') {
      // Marked before the await: a failed start flips the session back first and re-runs this watcher.
      startState = 'starting';
      try {
        await startAnnotation({ theme: uiConfig.theme, builtinToolbar, toolBarApps: coursewareToolbarApps });
        startState = 'idle';
      } catch (error) {
        console.warn('[RoomKit.education] Board annotation failed:', error);
        // A change that landed during the attempt has already earned the next one.
        if (startState === 'starting') {
          startState = 'failed';
        }
        toastRoomError(error, { fallback: 'Whiteboard.AnnotationStartFailed' });
      }
      return;
    }
    if (!annotate && isAnnotationOn.value) {
      try {
        await stopAnnotation();
      } catch (error) {
        console.warn('[RoomKit.education] Board annotation failed:', error);
      }
    }
  }, { immediate: true });
}

/**
 * Every classroom board rule, mounted once per classroom view: the teacher's board, the
 * student's annotation, and for both, a read-only board with no toolbar while it sits in
 * the side seat. `root` is the scene's RoomKitProvider root, read for the board color.
 */
export function useClassroomBoard(
  classroom: Classroom,
  root: () => HTMLElement | null,
  /** False when a custom toolbar replaces the SDK's built-in one, e.g. the H5 classroom dock. */
  builtinToolbar = true,
) {
  const { setInteractive } = useWhiteboardState();
  const { isTeacher, isSelfDrawingAllowed, isShareInMain } = classroom;

  watch(() => isShareInMain.value && (isTeacher.value || !!isSelfDrawingAllowed.value), (isInteractive) => {
    void setInteractive(isInteractive);
  }, { immediate: true });

  useStudentAnnotation(classroom, builtinToolbar);
  return useTeacherBoard(classroom, root, builtinToolbar);
}

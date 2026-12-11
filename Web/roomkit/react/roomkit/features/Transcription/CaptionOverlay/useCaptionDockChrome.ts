import { useEffect, useRef } from 'react';
import { useASRState } from '../useASRState';
import { setEmptyDismissed, useSubtitleViewState } from '../useSubtitleViewState';
import { useSubtitleIdle } from './useSubtitleIdle';

/** Shared overlay chrome: stopped hint, action visibility, and the idle fade. */
export function useCaptionDockChrome(isOverlayHeld: boolean) {
  const {
    capViewOpen,
    enableHintVisible,
    hasCaptionMessages,
  } = useSubtitleViewState();
  const { asrOn, isMemberStopped } = useASRState();

  const isStoppedHint = !asrOn && isMemberStopped;
  /** Anything on screen the fade must not wipe out. */
  const hasVisibleContent = enableHintVisible || hasCaptionMessages || isOverlayHeld || isStoppedHint;
  const showDockActions = asrOn && !enableHintVisible;

  const { isIdle, wake } = useSubtitleIdle(
    (asrOn || isStoppedHint) && capViewOpen && !isOverlayHeld,
  );

  // Stopping does not toggle `active`, so re-arm here: the stopped card
  // lingers this long after the stop before it fades.
  const wakeRef = useRef(wake);
  wakeRef.current = wake;
  const stoppedSeen = useRef(false);
  useEffect(() => {
    if (!stoppedSeen.current) {
      stoppedSeen.current = true;
      return;
    }
    if (isStoppedHint) {
      wakeRef.current();
    }
  }, [isStoppedHint]);

  // The stopped card has no close button; the idle fade is its only way out.
  useEffect(() => {
    if (!isIdle || !isStoppedHint) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      if (isIdle && isStoppedHint) {
        setEmptyDismissed(true);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [isIdle, isStoppedHint]);

  return {
    isStoppedHint,
    hasVisibleContent,
    showDockActions,
    isIdle,
    wake,
  };
}

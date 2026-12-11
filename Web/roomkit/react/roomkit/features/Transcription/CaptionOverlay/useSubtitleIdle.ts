import { useCallback, useEffect, useRef } from 'react';
import { RealtimeTranscriberEvent, useAITranscriberState } from 'tuikit-atomicx-react/room';
import { SUBTITLE_IDLE_MS } from '../constants';
import { setEnableHintVisible, setIsIdle, useSubtitleViewState } from '../useSubtitleViewState';

/**
 * Fades the caption dock after a quiet stretch: no new transcript line and
 * no user interaction for `SUBTITLE_IDLE_MS`. Fading also dismisses the
 * one-shot intro hint; the next transcript line or pointer interaction
 * wakes it. While `active` is false (held or closed) it stays awake.
 */
export function useSubtitleIdle(active: boolean) {
  const { isIdle, enableHintVisible } = useSubtitleViewState();
  const { subscribeEvent, unsubscribeEvent } = useAITranscriberState();

  const activeRef = useRef(active);
  activeRef.current = active;
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const wake = useCallback(() => {
    setIsIdle(false);
    clearIdleTimer();
    if (!activeRef.current) {
      return;
    }
    idleTimerRef.current = setTimeout(() => {
      idleTimerRef.current = null;
      setIsIdle(true);
      setEnableHintVisible(false);
    }, SUBTITLE_IDLE_MS);
  }, [clearIdleTimer]);

  const handleTranscriberMessage = useCallback(() => {
    wake();
  }, [wake]);

  useEffect(() => {
    if (!active) {
      clearIdleTimer();
      setIsIdle(false);
      return undefined;
    }
    subscribeEvent(RealtimeTranscriberEvent.onReceiveTranscriberMessage, handleTranscriberMessage);
    wake();
    return () => {
      unsubscribeEvent(RealtimeTranscriberEvent.onReceiveTranscriberMessage, handleTranscriberMessage);
    };
    // `active` is read through a ref inside the callbacks; re-arm only on toggle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, subscribeEvent, unsubscribeEvent]);

  // Presenting the intro hint restarts its fade clock.
  useEffect(() => {
    if (enableHintVisible && activeRef.current) {
      wake();
    }
  }, [enableHintVisible, wake]);

  useEffect(() => () => {
    clearIdleTimer();
  }, [clearIdleTimer]);

  return { isIdle, wake };
}

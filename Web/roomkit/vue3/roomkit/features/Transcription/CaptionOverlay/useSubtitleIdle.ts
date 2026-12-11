import { onUnmounted, watch } from 'vue';
import type { Ref } from 'vue';
import { RealtimeTranscriberEvent, useAITranscriberState } from 'tuikit-atomicx-vue3/room';
import { SUBTITLE_IDLE_MS } from '../constants';
import { useSubtitleViewState } from '../useSubtitleViewState';

/**
 * Fades the caption dock after a quiet stretch: no new transcript line and
 * no user interaction for `SUBTITLE_IDLE_MS`. Fading also dismisses the
 * one-shot intro hint; the next transcript line or pointer interaction
 * wakes it. While `active` is false (held or closed) it stays awake.
 */
export function useSubtitleIdle(active: Ref<boolean>) {
  const { isIdle, enableHintVisible } = useSubtitleViewState();
  const { subscribeEvent, unsubscribeEvent } = useAITranscriberState();

  let idleTimer: ReturnType<typeof setTimeout> | null = null;

  const clearIdleTimer = () => {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const wake = () => {
    isIdle.value = false;
    clearIdleTimer();
    if (active.value) {
      idleTimer = setTimeout(() => {
        idleTimer = null;
        isIdle.value = true;
        enableHintVisible.value = false;
      }, SUBTITLE_IDLE_MS);
    }
  };

  watch(active, (on) => {
    if (on) {
      subscribeEvent(
        RealtimeTranscriberEvent.onReceiveTranscriberMessage,
        wake,
      );
      wake();
      return;
    }
    unsubscribeEvent(
      RealtimeTranscriberEvent.onReceiveTranscriberMessage,
      wake,
    );
    clearIdleTimer();
    isIdle.value = false;
  }, { immediate: true });

  // Presenting the intro hint restarts its fade clock.
  watch(enableHintVisible, (show) => {
    if (show && active.value) {
      wake();
    }
  }, { flush: 'sync', immediate: true });

  onUnmounted(() => {
    unsubscribeEvent(
      RealtimeTranscriberEvent.onReceiveTranscriberMessage,
      wake,
    );
    clearIdleTimer();
  });

  return { isIdle, wake };
}

import { getPlatform } from '@tencentcloud/universal-api';
import { reactive, toRef, toRefs, watch } from 'vue';
import { useRoomState } from 'tuikit-atomicx-vue3/room';
import { TUIToast, t } from '../../base';
import type { DragContainerPosition } from '../../base';
import { DEFAULT_CAPTION_FONT_SIZE } from './constants';

/**
 * Local, per-participant view state for AI captions.
 *
 * The owner controls whether transcription runs. Each participant independently
 * controls what they see. State lives at module level so a toolbar overflow
 * remount does not drop an open overlay.
 */
const createInitialState = () => ({
  capViewOpen: false,
  emptyDismissed: false,
  /** Local bilingual overlay; off by default so captions start as source-only. */
  showTrans: false,
  fontSize: DEFAULT_CAPTION_FONT_SIZE,
  dockPosition: null as DragContainerPosition | null,
  /** User-chosen overlay width in px; `null` keeps the CSS 50% default. */
  dockWidth: null as number | null,
  isIdle: false,
  /** One-shot "captions are on" hint, shown only when the user opens the overlay. */
  enableHintVisible: false,
  /** True while at least one speaker line is still on the overlay. */
  hasCaptionMessages: false,
});

const state = reactive(createInitialState());

const resetSubtitleViewState = () => {
  Object.assign(state, createInitialState());
};

const { currentRoom } = useRoomState();
const isPC = getPlatform() === 'pc';

/**
 * Show the one-shot "captions are on" intro. Used both when the overlay first
 * opens and when the user clicks to show it again after it has faded idle.
 */
const presentCaptionHint = () => {
  state.isIdle = false;
  state.enableHintVisible = true;
  state.capViewOpen = true;
  if (isPC) {
    TUIToast.info({ message: t('ASRTools.CaptionVisibleOnlyToSelf') });
  }
};

const hideCaptionOverlay = () => {
  if (!state.capViewOpen) {
    return;
  }
  state.capViewOpen = false;
  if (isPC) {
    TUIToast.info({ message: t('ASRTools.CaptionClosed') });
  }
};

/**
 * Close the caption window without any user-visible side effects (no toast).
 * Called when the owner starts a NEW transcription session after a real stop:
 * the previous session's opt-in must not carry over, the member re-opens the
 * window manually. Personal preferences (font size, bilingual) are kept.
 */
const resetCaptionForNewSession = () => {
  state.capViewOpen = false;
};

watch(toRef(state, 'capViewOpen'), (open) => {
  if (!open) {
    state.enableHintVisible = false;
    state.hasCaptionMessages = false;
    state.isIdle = false;
  }
}, { flush: 'sync' });

watch(
  () => currentRoom.value?.roomId,
  (roomId, previousRoomId) => {
    if (roomId !== previousRoomId) {
      resetSubtitleViewState();
    }
  },
);

export function useSubtitleViewState() {
  return {
    ...toRefs(state),
    presentCaptionHint,
    hideCaptionOverlay,
    resetCaptionForNewSession,
  };
}

<template>
  <div
    class="caption-overlay-mobile"
    role="button"
    tabindex="0"
    @click="emit('open-transcript')"
    @keydown.enter.prevent="emit('open-transcript')"
  >
    <button
      class="caption-overlay-mobile-close"
      type="button"
      @click.stop="hideCaptionOverlay"
    >
      <IconCapCloseMobile :size="14" />
    </button>
    <Subtitle
      :target-language="targetLanguage"
      :caption-mode="captionDisplayMode"
      :pinned="false"
      variant="mobile"
      :stopped="!asrOn"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IconCapCloseMobile } from '../../../base';
import { useASRState } from '../useASRState';
import { useSubtitleViewState } from '../useSubtitleViewState';
import Subtitle from './Subtitle.vue';
import { useSubtitleIdle } from './useSubtitleIdle';

const emit = defineEmits<{
  'open-transcript': [];
}>();

const { hideCaptionOverlay, capViewOpen } = useSubtitleViewState();
const { targetLanguage, asrOn, captionDisplayMode } = useASRState();

// Only side effects are consumed here: the intro hint auto-dismisses when
// the idle timer fires while the overlay is open.
useSubtitleIdle(
  computed(() => asrOn.value && capViewOpen.value),
);
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;

.caption-overlay-mobile {
  position: absolute;
  right: 10px;
  bottom: 12px;
  left: 10px;
  z-index: 30;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.12s ease;
}

.caption-overlay-mobile:active:not(:has(.caption-overlay-mobile-close:active)) {
  transform: scale(0.98);
}

.caption-overlay-mobile:has(.cap-panel[style*='display: none']) {
  display: none;
}

.caption-overlay-mobile-close {
  @include icon-button(32px);

  position: absolute;
  top: 2px;
  right: 2px;
  z-index: 2;
  color: var(--rk-text-tertiary);
  border-radius: 50%;
}

.caption-overlay-mobile-close:active {
  background: var(--rk-bg-press, var(--rk-bg-hover));
  transform: scale(0.94);
}

.caption-overlay-mobile-close::before {
  position: absolute;
  inset: -6px;
  content: '';
}
</style>

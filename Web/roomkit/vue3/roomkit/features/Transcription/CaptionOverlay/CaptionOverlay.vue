<template>
  <TUIDragContainer
    ref="dragRef"
    v-model:position="dockPosition"
    v-model:width="dockWidth"
    class="conference-caption cap-dock"
    :class="{ 'cap-dock-idle': isIdle || !hasVisibleContent }"
    boundary=".conference-stage"
    avoid=".conference-toolbar"
    :padding="CAPTION_DOCK_EDGE_PADDING"
    :min-width="MIN_CAPTION_DOCK_WIDTH"
    @pointerdown="wake"
    @pointerenter="handlePointerEnter"
    @pointerleave="isHovered = false"
  >
    <div class="cap-dock-body">
      <div class="cap-dock-handle" aria-hidden="true" />
      <div
        v-if="showDockActions"
        class="cap-dock-actions"
        :class="{ 'is-visible': isOverlayHeld }"
      >
        <TUITooltip
          :content="t('AITools.RealtimeMessageList')"
          placement="bottom"
          :disabled="transcriptOpen"
        >
          <button
            class="cap-dock-action"
            type="button"
            :class="{ 'is-active': transcriptOpen }"
            :aria-pressed="transcriptOpen"
            @click="emit('toggle-transcript')"
          >
            <IconTranscriptDoc :size="14" />
          </button>
        </TUITooltip>
        <TUIPopover
          v-model:open="isSettingsOpen"
          placement="top-end"
          :padded="false"
        >
          <TUITooltip
            :content="t('AITools.GroupSubtitle')"
            placement="bottom"
            :disabled="isSettingsOpen"
          >
            <button
              class="cap-dock-action"
              type="button"
              :class="{ 'is-active': isSettingsOpen }"
              :aria-pressed="isSettingsOpen"
            >
              <IconSettings :size="14" />
            </button>
          </TUITooltip>
          <template #content>
            <SubtitleSettings />
          </template>
        </TUIPopover>
        <TUITooltip
          :content="t('AITools.SubtitlesClose')"
          placement="bottom"
        >
          <button
            class="cap-dock-action"
            type="button"
            @click="hideCaptionOverlay"
          >
            <IconClose :size="14" />
          </button>
        </TUITooltip>
      </div>
      <Subtitle
        v-if="asrOn || isStoppedHint"
        :key="isStoppedHint ? 'stopped' : 'live'"
        :target-language="targetLanguage"
        :caption-mode="captionDisplayMode"
        :font-size="fontSize"
        :pinned="isOverlayHeld"
        :stopped="isStoppedHint"
      />
    </div>
  </TUIDragContainer>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import {
  IconClose,
  IconSettings,
  IconTranscriptDoc,
  TUIDragContainer,
  TUIPopover,
  TUITooltip,
  t,
} from '../../../base';
import { CAPTION_DOCK_EDGE_PADDING, MIN_CAPTION_DOCK_WIDTH } from '../constants';
import { useASRState } from '../useASRState';
import { useSubtitleViewState } from '../useSubtitleViewState';
import SubtitleSettings from '../TranscriptList/SubtitleSettings.vue';
import { useCaptionDockChrome } from './useCaptionDockChrome';
import Subtitle from './Subtitle.vue';

const emit = defineEmits<{
  'toggle-transcript': [];
}>();

defineProps<{
  transcriptOpen?: boolean;
}>();

const { fontSize, dockPosition, dockWidth, hideCaptionOverlay } = useSubtitleViewState();
const { targetLanguage, asrOn, captionDisplayMode } = useASRState();

const dragRef = ref<InstanceType<typeof TUIDragContainer> | null>(null);
const isHovered = ref(false);
const isSettingsOpen = ref(false);

const isOverlayHeld = computed(() => (
  isSettingsOpen.value
  || isHovered.value
  || Boolean(dragRef.value?.isDragging)
  || Boolean(dragRef.value?.isResizing)
));

const { isStoppedHint, hasVisibleContent, showDockActions, isIdle, wake } = useCaptionDockChrome(isOverlayHeld);

function handlePointerEnter() {
  isHovered.value = true;
  wake();
}

watch(isSettingsOpen, (open) => {
  if (open) {
    wake();
  }
});

watch(showDockActions, (visible) => {
  if (!visible) {
    isSettingsOpen.value = false;
  }
});
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;

.cap-dock {
  z-index: 2;
  width: min(720px, calc(100% - 32px));
  max-width: min(720px, calc(100% - 32px));
  text-align: initial;
  pointer-events: auto;
  transition: opacity 0.2s ease;
}

.cap-dock :deep(.rk-drag-container-resize-right) {
  top: 36px;
}

.cap-dock-body {
  position: relative;
  transition: transform 0.2s ease;
}

.cap-dock-idle {
  pointer-events: none;
  opacity: 0;
}

.cap-dock-idle .cap-dock-body {
  transform: translateY(12px);
}

.cap-dock-handle {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 2;
  height: 11px;
}

.cap-dock-handle::after {
  position: absolute;
  top: 4px;
  left: 50%;
  width: 32px;
  height: 3px;
  content: '';
  background: transparent;
  border-radius: 2px;
  transform: translateX(-50%);
  transition: background 0.15s ease;
}

.cap-dock:hover .cap-dock-handle::after {
  background: rgb(255 255 255 / 32%);
}

.cap-dock-actions {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 3;
  display: flex;
  gap: 4px;
  align-items: center;
  opacity: 0.6;
  transition: opacity 0.16s ease;
}

.cap-dock:hover .cap-dock-actions,
.cap-dock-actions.is-visible {
  opacity: 1;
}

.cap-dock-action {
  @include icon-button(24px);

  position: relative;
  color: rgb(255 255 255 / 78%);
  border-radius: 8px;
  transition: opacity 0.16s ease, background 0.12s ease, color 0.12s ease, transform 0.08s ease;
}

.cap-dock-action:hover {
  color: #fff;
  background: rgb(255 255 255 / 16%);
}

.cap-dock-action:active {
  background: rgb(255 255 255 / 22%);
  transform: scale(0.94);
}

.cap-dock-action.is-active {
  color: #fff;
  background: color-mix(in srgb, var(--rk-brand) 35%, transparent);
  opacity: 1;
}
</style>

<template>
  <div
    v-show="isPanelVisible"
    class="cap-panel"
    :class="{
      'cap-panel-mobile': isMobile,
      'cap-panel-hint': isPlaceholderVisible,
      'cap-panel-empty': isEmptyPinned,
    }"
    :style="captionCssVars"
  >
    <div v-if="isPlaceholderVisible" class="cap-placeholder">
      <span class="cap-placeholder-text">{{ placeholderText }}</span>
    </div>
    <div v-else-if="displayMessages.length > 0" class="cap-list">
      <TransitionGroup
        name="cap-row"
        tag="div"
        class="cap-row-group"
      >
        <div
          v-for="item in displayMessages"
          :key="item.speakerUserId"
          class="cap-row-shell"
        >
          <div class="cap-row">
            <TUIAvatar
              class="cap-avatar"
              :src="item.avatarUrl"
              :alt="item.speakerName"
              :size="avatarSize"
            />
            <div class="cap-body">
              <div class="cap-speaker-row">
                <span class="cap-speaker" :title="item.speakerName">
                  {{ item.speakerName }}
                </span>
                <TypingDots v-if="!item.isCompleted" class="cap-live" />
              </div>
              <div class="cap-line cap-line-primary">
                <span class="cap-line-inner">
                  <CaptionStreamText
                    :text="item.source"
                    :is-completed="item.isCompleted"
                    show-caret
                  />
                </span>
              </div>
              <div
                class="cap-trans"
                :class="{ 'is-open': isTranslationShown && Boolean(item.translation) }"
                :aria-hidden="!isTranslationShown || !item.translation"
              >
                <div class="cap-trans-clip">
                  <div class="cap-line cap-line-secondary">
                    <span class="cap-line-inner">
                      <CaptionStreamText
                        :text="item.translation"
                        :is-completed="item.isCompleted"
                      />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RealtimeTranscriberEvent, useAITranscriberState } from 'tuikit-atomicx-vue3/room';
import { TUIAvatar, t } from '../../../base';
import {
  CAPTION_FONT_SIZE_PC,
  DEFAULT_CAPTION_FONT_SIZE,
  MAX_CAPTION_BUFFER_CHARS,
  MAX_CONCURRENT_SPEAKERS,
  SPEAKER_ROW_TRANSITION_MS,
  SUBTITLE_CLEAR_DELAY_MS,
} from '../constants';
import { getDisplayAvatar, getDisplayName, getRecordLines, joinCaptionText } from '../display';
import CaptionStreamText from './CaptionStreamText.vue';
import TypingDots from './TypingDots.vue';
import { useSubtitleViewState } from '../useSubtitleViewState';
import type { CaptionDisplayMode, CaptionFontSize } from '../constants';
import type { RealtimeTranscriberEventInfoMap, TranscriberMessage } from 'tuikit-atomicx-vue3/room';

const SECONDARY_SIZE_RATIO = 0.85;
const MIN_SECONDARY_FONT_SIZE = 12;

const props = withDefaults(defineProps<{
  targetLanguage?: string;
  captionMode?: CaptionDisplayMode;
  fontSize?: CaptionFontSize;
  /** Keep the last captions on screen while settings are open. */
  pinned?: boolean;
  /** Stopped-transcription card: always show the stopped placeholder. */
  stopped?: boolean;
  /** H5 card: light surface, tighter lines, smaller avatar. */
  variant?: 'pc' | 'mobile';
}>(), {
  targetLanguage: '',
  captionMode: 'bilingual',
  fontSize: DEFAULT_CAPTION_FONT_SIZE,
  pinned: false,
  stopped: false,
  variant: 'pc',
});

const isMobile = computed(() => props.variant === 'mobile');
const avatarSize = computed(() => (isMobile.value ? 16 : 20));

const { subscribeEvent, unsubscribeEvent } = useAITranscriberState();
const { enableHintVisible, hasCaptionMessages } = useSubtitleViewState();

interface SpeakerCaption {
  speakerUserId: string;
  messages: TranscriberMessage[];
  /** Stable row rank, assigned on first appearance and never updated. */
  slot: number;
}

let nextSpeakerSlot = 0;

const speakerCaptions = ref<Record<string, SpeakerCaption>>({});
const subtitleTimeout = new Map<string, ReturnType<typeof setTimeout>>();

const primaryFontSize = computed(() => CAPTION_FONT_SIZE_PC[props.fontSize]);
const primaryLineHeight = computed(() => Math.round(primaryFontSize.value * (isMobile.value ? 1.45 : 1.5)));
const secondaryFontSize = computed(() => Math.max(
  MIN_SECONDARY_FONT_SIZE,
  Math.round(primaryFontSize.value * SECONDARY_SIZE_RATIO),
));
const secondaryLineHeight = computed(() => Math.round(secondaryFontSize.value * (isMobile.value ? 1.4 : 1.45)));
const captionCssVars = computed(() => ({
  '--cap-primary-size': `${primaryFontSize.value}px`,
  '--cap-primary-line': `${primaryLineHeight.value}px`,
  '--cap-secondary-size': `${secondaryFontSize.value}px`,
  '--cap-secondary-line': `${secondaryLineHeight.value}px`,
  '--cap-row-duration': `${SPEAKER_ROW_TRANSITION_MS}ms`,
}));

const clearSubtitleTimeouts = () => {
  subtitleTimeout.forEach(timeout => clearTimeout(timeout));
  subtitleTimeout.clear();
};

const isTranslationShown = computed(() => props.captionMode === 'bilingual');

const joinSpeakerLines = (messages: TranscriberMessage[]) => (
  messages.reduce((acc, message) => {
    const lines = getRecordLines(message, props.targetLanguage, 'bilingual');
    return {
      source: joinCaptionText(acc.source, lines.source),
      translation: joinCaptionText(acc.translation, lines.translation),
    };
  }, { source: '', translation: '' })
);

const getJoinedSourceLength = (messages: TranscriberMessage[]): number => (
  Array.from(joinSpeakerLines(messages).source).length
);

/** Keep the streaming DOM bounded; the overlay still clips to one line. */
const trimSpeakerMessages = (messages: TranscriberMessage[]): TranscriberMessage[] => {
  const next = messages.slice();
  while (next.length > 1 && getJoinedSourceLength(next) > MAX_CAPTION_BUFFER_CHARS) {
    next.shift();
  }
  return next;
};

const resetSubtitleTimeout = (speakerUserId: string, message: TranscriberMessage) => {
  const existingTimer = subtitleTimeout.get(speakerUserId);
  if (existingTimer) {
    clearTimeout(existingTimer);
  }
  if (props.pinned) {
    return;
  }
  subtitleTimeout.set(speakerUserId, setTimeout(() => {
    const current = speakerCaptions.value[speakerUserId];
    const lastMessage = current?.messages[current.messages.length - 1];
    if (
      lastMessage?.segmentId === message.segmentId
      && lastMessage?.timestamp === message.timestamp
    ) {
      const nextCaptions = { ...speakerCaptions.value };
      delete nextCaptions[speakerUserId];
      speakerCaptions.value = nextCaptions;
    }
    subtitleTimeout.delete(speakerUserId);
  }, SUBTITLE_CLEAR_DELAY_MS));
};

const onReceiveTranscriberMessageHandler = (
  eventInfo: RealtimeTranscriberEventInfoMap[RealtimeTranscriberEvent.onReceiveTranscriberMessage],
) => {
  const { message } = eventInfo;
  const { speakerUserId } = message;
  const current = speakerCaptions.value[speakerUserId];
  const messages = current ? current.messages.slice() : [];
  const existingIndex = messages.findIndex(item => item.segmentId === message.segmentId);
  if (existingIndex >= 0) {
    messages[existingIndex] = message;
  } else {
    messages.push(message);
  }

  speakerCaptions.value = {
    ...speakerCaptions.value,
    [speakerUserId]: {
      speakerUserId,
      messages: trimSpeakerMessages(messages),
      slot: current?.slot ?? nextSpeakerSlot++,
    },
  };
  resetSubtitleTimeout(speakerUserId, message);
};

onMounted(() => {
  subscribeEvent(
    RealtimeTranscriberEvent.onReceiveTranscriberMessage,
    onReceiveTranscriberMessageHandler as never,
  );
});

const displayMessages = computed(() => {
  const speakers = Object.values(speakerCaptions.value)
    .map((speaker) => {
      const lastMessage = speaker.messages[speaker.messages.length - 1];
      const { source, translation } = joinSpeakerLines(speaker.messages);
      return {
        speakerUserId: speaker.speakerUserId,
        slot: speaker.slot,
        timestamp: lastMessage?.timestamp ?? 0,
        speakerName: getDisplayName(speaker.speakerUserId),
        avatarUrl: getDisplayAvatar(speaker.speakerUserId),
        source,
        translation,
        isCompleted: Boolean(lastMessage?.isCompleted),
      };
    })
    .filter(item => Boolean(item.source));

  const visibleIds = new Set(
    [...speakers]
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-MAX_CONCURRENT_SPEAKERS)
      .map(item => item.speakerUserId),
  );
  const visibleSpeakers = speakers
    .filter(item => visibleIds.has(item.speakerUserId))
    .sort((a, b) => a.slot - b.slot);

  return visibleSpeakers;
});

const placeholderText = computed(
  () => t(props.stopped ? 'ASRTools.SubtitleStoppedPlaceholder' : 'ASRTools.SubtitlePlaceholder'),
);
const isPlaceholderVisible = computed(
  () => props.stopped || (enableHintVisible.value && displayMessages.value.length === 0),
);
const isEmptyPinned = computed(
  () => props.pinned && displayMessages.value.length === 0 && !isPlaceholderVisible.value,
);
const isPanelVisible = computed(
  () => isPlaceholderVisible.value || displayMessages.value.length > 0 || props.pinned,
);

watch(displayMessages, (messages) => {
  hasCaptionMessages.value = messages.length > 0;
  if (messages.length > 0) {
    enableHintVisible.value = false;
  }
}, { immediate: true });

watch(() => props.pinned, (pinned) => {
  if (pinned) {
    clearSubtitleTimeouts();
    return;
  }
  Object.values(speakerCaptions.value).forEach((speaker) => {
    const lastMessage = speaker.messages[speaker.messages.length - 1];
    if (lastMessage) {
      resetSubtitleTimeout(speaker.speakerUserId, lastMessage);
    }
  });
});

onUnmounted(() => {
  unsubscribeEvent(
    RealtimeTranscriberEvent.onReceiveTranscriberMessage,
    onReceiveTranscriberMessageHandler as never,
  );
  clearSubtitleTimeouts();
});
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;

.cap-panel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 13px 14px 12px;
  color: #fff;
  background: rgb(16 18 24 / 58%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 14px;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);

  --cap-action-reserve: 92px;
  --cap-row-gap: 9px;
}

.cap-panel-hint {
  padding: 16px;
}

.cap-panel-empty {
  min-height: calc(var(--cap-primary-line) + 32px);
}

.cap-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--cap-primary-line);
  text-align: center;
}

.cap-placeholder-text {
  font-size: var(--cap-primary-size);
  line-height: var(--cap-primary-line);
}

.cap-row-group {
  display: flex;
  flex-direction: column;
  gap: var(--cap-row-gap);
}

.cap-row-shell {
  display: grid;
  grid-template-rows: 1fr;
  min-height: 0;
  overflow: hidden;
}

.cap-row-enter-active,
.cap-row-leave-active,
.cap-row-move {
  transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  transition-duration: var(--cap-row-duration);
}

.cap-row-enter-active,
.cap-row-leave-active {
  transition-property: grid-template-rows, opacity, transform, margin-bottom;
}

.cap-row-enter-from,
.cap-row-leave-to {
  grid-template-rows: 0fr;
  margin-bottom: calc(-1 * var(--cap-row-gap));
  opacity: 0;
  transform: translateY(4px);
}

.cap-row-move {
  transition-property: transform;
}

.cap-row {
  display: flex;
  gap: 7px;
  align-items: flex-start;
  min-width: 0;
  min-height: 0;
}

.cap-avatar {
  flex: none;
  margin-top: 1px;
}

.cap-body {
  flex: 1;
  min-width: 0;
}

.cap-speaker-row {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 3px;
}

.cap-row-group > .cap-row-shell:first-child .cap-speaker-row {
  padding-right: var(--cap-action-reserve, 0);
}

.cap-speaker {
  @include ellipsis;

  font-size: var(--rk-fs-sm);
  font-weight: 600;
  line-height: 18px;
  color: rgb(255 255 255 / 92%);
}

.cap-live {
  color: rgb(255 255 255 / 50%);
}

.cap-trans {
  display: grid;
  grid-template-rows: 0fr;
  min-height: 0;
  transition: grid-template-rows var(--cap-row-duration) ease;
}

.cap-trans.is-open {
  grid-template-rows: 1fr;
}

.cap-trans-clip {
  min-height: 0;
  overflow: hidden;
}

.cap-line {
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}

.cap-line-inner {
  width: 100%;
  overflow-wrap: break-word;
  white-space: pre-wrap;
}

.cap-line-primary {
  max-height: var(--cap-primary-line);
  font-size: var(--cap-primary-size);
  line-height: var(--cap-primary-line);
}

.cap-line-secondary {
  max-height: var(--cap-secondary-line);
  margin-top: 3px;
  font-size: var(--cap-secondary-size);
  line-height: var(--cap-secondary-line);
  color: rgb(255 255 255 / 62%);
  opacity: 0;
  transition: opacity var(--cap-row-duration) ease;
}

.cap-trans.is-open .cap-line-secondary {
  opacity: 1;
}

.cap-panel-mobile {
  --cap-action-reserve: 28px;
  --cap-row-gap: 7px;

  padding: 10px 12px 11px;
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-bg-surface) 88%, transparent);
  border: 1px solid var(--rk-border);
  border-radius: 12px;
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  box-shadow: 0 8px 24px rgb(0 0 0 / 22%);

  &.cap-panel-empty {
    min-height: 0;
  }

  .cap-placeholder {
    box-sizing: border-box;
    padding-right: var(--cap-action-reserve);
    padding-left: var(--cap-action-reserve);
  }

  .cap-placeholder-text {
    min-width: 0;
    max-width: 100%;
  }

  .cap-row {
    gap: 6px;
  }

  .cap-row-shell:nth-last-child(n + 3) {
    display: none;
  }

  .cap-speaker {
    font-size: var(--rk-fs-sm);
    font-weight: 500;
    line-height: 16px;
    color: var(--rk-text-secondary);
  }

  .cap-line-secondary {
    color: var(--rk-text-tertiary);
  }

  .cap-live {
    color: var(--rk-text-tertiary);
  }
}
</style>

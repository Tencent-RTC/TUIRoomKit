<template>
  <div class="transcript-list" :class="{ 'transcript-list-mobile': mobile }">
    <div v-if="isSearchEmpty" class="transcript-empty is-middle">
      {{ t('AITools.SearchNoResult', { keyword: keywordLabel }) }}
    </div>
    <div v-else-if="isIdleEmpty" class="transcript-empty is-middle">
      <IconTranscriptEmpty
        class="transcript-empty-icon"
        :size="26"
      />
      <div>{{ t('AITools.TranscriptEmpty') }}</div>
    </div>
    <div v-else class="transcript-scroll">
      <TUIList
        class="transcript-log"
        variant="plain"
        height="100%"
        item-size="auto"
        :item-height="72"
        :overscan="8"
        :scrollbar="true"
        :stick-to-bottom="!keyword"
        :at-bottom-threshold="32"
        jump-to-end
        :jump-label="t('RoomChat.jump_to_latest')"
      >
        <TUIListItem
          v-for="group in visibleGroups"
          :key="group.key"
          class="transcript-entry"
        >
          <TUIAvatar
            class="transcript-entry-avatar"
            :src="group.avatarUrl"
            :alt="group.speakerName"
            :size="24"
          />
          <div class="transcript-entry-main">
            <div class="transcript-entry-head">
              <span class="transcript-entry-name">{{ group.speakerName }}</span>
              <span class="transcript-entry-time">{{ group.time }}</span>
            </div>
            <div class="transcript-entry-bubble">
              <div class="transcript-entry-text">
                {{ group.sourceText }}
                <TypingDots v-if="group.isLive" class="transcript-typing" />
              </div>
              <div
                v-if="group.translationText"
                class="transcript-entry-trans"
              >
                {{ group.translationText }}
                <TypingDots v-if="group.isLive" class="transcript-typing" />
              </div>
            </div>
          </div>
        </TUIListItem>
      </TUIList>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useAITranscriberState } from 'tuikit-atomicx-vue3/room';
import { IconTranscriptEmpty, TUIAvatar, TUIList, TUIListItem, t } from '../../../base';
import { formatTimestampToTime } from '../../../utils/formatTimestamp';
import {
  getDisplayAvatar,
  getDisplayName,
  getRecordLines,
} from '../display';
import TypingDots from './TypingDots.vue';
import type { CaptionDisplayMode } from '../constants';

interface RecordEntry {
  key: string;
  avatarUrl: string;
  speakerName: string;
  time: string;
  sourceText: string;
  translationText: string;
  isLive: boolean;
}

const props = withDefaults(defineProps<{
  targetLanguage?: string;
  captionMode?: CaptionDisplayMode;
  keyword?: string;
  /** H5 sheet: tighter padding and name line, dark jump button. */
  mobile?: boolean;
}>(), {
  targetLanguage: '',
  captionMode: 'bilingual',
  keyword: '',
  mobile: false,
});

const { realtimeMessageList } = useAITranscriberState();

const keywordLabel = computed(() => props.keyword.trim());

const visibleGroups = computed((): RecordEntry[] => {
  const keyword = keywordLabel.value;
  const entries: RecordEntry[] = [];

  realtimeMessageList.value
    .filter(message => (
      Boolean(message.sourceText)
      && typeof message.timestamp === 'number'
      && Number.isFinite(message.timestamp)
    ))
    .sort((a, b) => a.timestamp - b.timestamp)
    .forEach((message, messageIndex) => {
      const speakerUserId = message.speakerUserId || 'unknown';
      const speakerName = getDisplayName(speakerUserId);
      const isLive = message.isCompleted === false;
      const { source, translation } = getRecordLines(
        message,
        props.targetLanguage,
        props.captionMode,
      );
      const searchableTexts = [speakerName, source, translation];
      if (keyword && !searchableTexts.join('\n').toLowerCase().includes(keyword.toLowerCase())) {
        return;
      }

      entries.push({
        key: message.segmentId || `${speakerUserId}-${message.timestamp}-${messageIndex}`,
        avatarUrl: getDisplayAvatar(speakerUserId),
        speakerName,
        time: formatTimestampToTime(message.timestamp, 'HH:mm:ss'),
        sourceText: source,
        translationText: translation,
        isLive,
      });
    });

  return entries;
});

const isSearchEmpty = computed(
  () => Boolean(keywordLabel.value) && visibleGroups.value.length === 0,
);

const isIdleEmpty = computed(
  () => !keywordLabel.value && visibleGroups.value.length === 0,
);

function getLogSnapshot() {
  const text = visibleGroups.value.map((entry) => {
    const translation = entry.translationText ? `\n${entry.translationText}` : '';
    return `[${entry.time}] ${entry.speakerName}：${entry.sourceText}${translation}`;
  }).join('\n');
  return { text, count: visibleGroups.value.length };
}

defineExpose({ getLogSnapshot });
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;

.transcript-list {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  height: 0;
  min-height: 0;
}

.transcript-scroll {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.transcript-log {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 0 16px 12px;
}

.transcript-log :deep(.rk-list-row) {
  align-items: flex-start;
}

.transcript-log :deep(.rk-list-item) {
  gap: 8px;
  align-items: flex-start;
  height: auto;
  padding: 10px 0 0;
}

.transcript-empty {
  padding: 40px 12px;
  font-size: var(--rk-fs-sm);
  line-height: 1.7;
  color: var(--rk-text-tertiary);
  text-align: center;
}

.transcript-empty.is-middle {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 12px;
}

.transcript-empty-icon {
  display: block;
  width: 26px;
  height: 26px;
  margin: 0 auto 10px;
  opacity: 0.5;
}

.transcript-entry {
  display: flex;
  width: 100%;
}

.transcript-entry-avatar {
  flex: none;
  margin-top: 2px;
}

.transcript-entry-main {
  flex: 1;
  min-width: 0;
}

.transcript-entry-head {
  display: flex;
  gap: 8px;
  align-items: baseline;
  margin-bottom: 4px;
}

.transcript-entry-name {
  @include ellipsis;

  font-size: var(--rk-fs-sm);
  font-weight: 600;
  line-height: 18px;
  color: var(--rk-text-primary);
}

.transcript-entry-time {
  flex: none;
  font-size: var(--rk-fs-sm);
  font-variant-numeric: tabular-nums;
  line-height: 18px;
  color: var(--rk-text-tertiary);
}

.transcript-entry-bubble {
  box-sizing: border-box;
  display: inline-block;
  max-width: 100%;
  padding: 8px 12px;
  background: color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface));
  border-radius: 12px;
  border-top-left-radius: 4px;
}

.transcript-entry-text {
  font-size: var(--rk-fs-md);
  line-height: 1.55;
  color: var(--rk-text-primary);
  word-break: break-word;
}

.transcript-entry-trans {
  padding-top: 5px;
  margin-top: 5px;
  font-size: var(--rk-fs-sm);
  line-height: 1.5;
  color: var(--rk-text-secondary);
  word-break: break-word;
  border-top: 1px solid var(--rk-border);
}

.transcript-typing {
  margin-left: 4px;
  color: var(--rk-text-tertiary);
  vertical-align: middle;
}

.transcript-list-mobile {
  .transcript-log {
    padding: 8px 16px 4px;
  }

  .transcript-entry-name,
  .transcript-entry-time {
    line-height: 16px;
  }

  :deep(.rk-list-jump) {
    color: #fff;
    background: rgb(44, 44, 46);
    border: 0;
    box-shadow: none;
  }
}
</style>

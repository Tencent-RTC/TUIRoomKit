<template>
  <div class="transcript-mobile">
    <TranscriptToolbar
      v-model:keyword="keyword"
      v-model:search-open="isSearchOpen"
      mobile
      :asr-on="asrOn"
      @toggle-search="toggleSearch"
      @close-search="closeSearch"
      @copy="copyLog"
      @settings="emit('open-settings')"
    />
    <TranscriptLog
      ref="listRef"
      :target-language="targetLanguage"
      :caption-mode="captionDisplayMode"
      :keyword="keyword"
      mobile
    />
  </div>
</template>

<script setup lang="ts">
import { useASRState } from '../useASRState';
import TranscriptLog from './TranscriptLog.vue';
import TranscriptToolbar from './TranscriptToolbar.vue';
import { useTranscriptToolbar } from './useTranscriptToolbar';

const emit = defineEmits<{
  'open-settings': [];
}>();

const { targetLanguage, asrOn, captionDisplayMode } = useASRState();

const {
  keyword,
  isSearchOpen,
  listRef,
  toggleSearch,
  closeSearch,
  copyLog,
} = useTranscriptToolbar();
</script>

<style scoped lang="scss">
.transcript-mobile {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}
</style>

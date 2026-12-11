<template>
  <div
    class="transcript-toolbar"
    :class="{ 'transcript-toolbar-mobile': mobile }"
  >
    <TUIInput
      v-if="searchOpen"
      v-model="keyword"
      class="transcript-toolbar-search"
      size="sm"
      auto-focus
      :placeholder="t('AITools.SearchPlaceholder')"
      @keydown.esc="emit('close-search')"
    >
      <template #prefix>
        <IconSearch :size="14" />
      </template>
    </TUIInput>
    <span v-else class="transcript-toolbar-status" :class="{ 'is-off': !asrOn }">
      <i />
      {{ asrOn ? t('AITools.RecordStatusOn') : t('AITools.RecordStatusIdle') }}
    </span>
    <div class="transcript-toolbar-actions">
      <button
        class="transcript-toolbar-action"
        type="button"
        :class="{ 'is-on': searchOpen }"
        :aria-pressed="searchOpen"
        @click.stop="emit('toggle-search')"
      >
        <IconSearch :size="16" />
      </button>
      <button
        class="transcript-toolbar-action"
        type="button"
        @click="emit('copy')"
      >
        <IconCopy :size="16" />
      </button>
      <TUIPopover
        v-if="$slots.settings"
        :open="settingsPressed"
        placement="bottom-end"
        :padded="false"
        @update:open="onSettingsOpenChange"
      >
        <button
          class="transcript-toolbar-action"
          type="button"
          :class="{ 'is-on': settingsPressed }"
          :aria-pressed="settingsPressed"
        >
          <IconSettings :size="16" />
        </button>
        <template #content>
          <slot name="settings" />
        </template>
      </TUIPopover>
      <button
        v-else
        class="transcript-toolbar-action"
        type="button"
        @click="emit('settings')"
      >
        <IconSettings :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IconCopy, IconSearch, IconSettings, TUIInput, TUIPopover, t } from '../../../base';

defineProps<{
  asrOn: boolean;
  mobile?: boolean;
  settingsPressed?: boolean;
}>();

const keyword = defineModel<string>('keyword', { required: true });
const searchOpen = defineModel<boolean>('searchOpen', { required: true });

const emit = defineEmits<{
  'toggle-search': [];
  'close-search': [];
  'copy': [];
  'settings': [];
  'close-settings': [];
}>();

function onSettingsOpenChange(open: boolean) {
  if (open) {
    emit('settings');
  } else {
    emit('close-settings');
  }
}
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;

.transcript-toolbar {
  box-sizing: border-box;
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  height: 46px;
  padding: 0 10px 0 16px;
  background: var(--rk-bg-surface);
}

.transcript-toolbar-mobile {
  height: 44px;
  background: transparent;
}

.transcript-toolbar-status {
  display: inline-flex;
  flex: 1;
  gap: 6px;
  align-items: center;
  min-width: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--rk-text-secondary);
}

.transcript-toolbar-mobile .transcript-toolbar-status {
  font-size: var(--rk-fs-sm);
  line-height: 16px;
}

.transcript-toolbar-status i {
  flex: none;
  width: 7px;
  height: 7px;
  background: var(--rk-danger);
  border-radius: 50%;
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--rk-danger) 55%, transparent);
  animation: transcript-toolbar-pulse 2s ease-out infinite;
}

.transcript-toolbar-status.is-off i {
  background: var(--rk-text-tertiary);
  box-shadow: none;
  animation: none;
}

.transcript-toolbar-actions {
  display: inline-flex;
  flex: none;
  gap: 4px;
  align-items: center;
}

.transcript-toolbar-mobile .transcript-toolbar-actions {
  gap: 0;
}

.transcript-toolbar-action {
  @include icon-button(30px);

  color: var(--rk-text-secondary);
  border-radius: 8px;
}

.transcript-toolbar-mobile .transcript-toolbar-action {
  width: 32px;
  height: 32px;
}

.transcript-toolbar-mobile .transcript-toolbar-action:active {
  background: var(--rk-bg-hover);
}

.transcript-toolbar:not(.transcript-toolbar-mobile) .transcript-toolbar-action:hover {
  color: var(--rk-text-primary);
  background: var(--rk-bg-hover);
}

.transcript-toolbar-action.is-on {
  color: var(--rk-brand);
  background: var(--rk-brand-soft);
}

.transcript-toolbar-mobile .transcript-toolbar-action.is-on {
  background: transparent;
}

.transcript-toolbar-search {
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
  height: 32px;

  /* Without this the sm variant's 34px min-height wins over the 32px pill. */
  min-height: 0;
  border-radius: var(--rk-radius-pill);
}

/* Matches the design's `.rk-cap-search input { font-size: var(--fs-md) }`. */
.transcript-toolbar-search :deep(.rk-input-field) {
  font-size: var(--rk-fs-md);
}

.transcript-toolbar-mobile .transcript-toolbar-search :deep(.rk-input-field) {
  font-size: var(--rk-fs-sm);
}

@keyframes transcript-toolbar-pulse {
  0% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--rk-danger) 55%, transparent);
  }

  70% {
    box-shadow: 0 0 0 6px color-mix(in srgb, var(--rk-danger) 0%, transparent);
  }

  100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--rk-danger) 0%, transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .transcript-toolbar-status i {
    animation: none;
  }
}
</style>

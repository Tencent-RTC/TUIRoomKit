<template>
  <div
    class="cap-settings"
    :class="{ 'cap-settings-picking': Boolean(pickerType) }"
  >
    <template v-if="pickerType">
      <div class="cap-settings-picker-head">
        <button
          class="cap-settings-back"
          type="button"
          @click="pickerType = undefined"
        >
          <IconArrowRight class="cap-settings-back-icon" :size="16" />
        </button>
        <span class="cap-settings-picker-title">{{ pickerTitle }}</span>
      </div>
      <div class="cap-settings-picker-list">
        <button
          v-for="option in pickerOptions"
          :key="option.value"
          class="cap-settings-picker-item"
          type="button"
          :class="{ 'is-selected': option.value === pickerValue }"
          @click="applyPickedLanguage(option.value)"
        >
          <span class="cap-settings-picker-label">{{ option.label }}</span>
          <IconCheck v-if="option.value === pickerValue" :size="14" />
        </button>
      </div>
    </template>

    <template v-else>
      <template v-if="canManageASR">
        <div class="cap-settings-title">
          {{ t('AITools.GroupTranscription') }}
        </div>
        <button
          class="cap-settings-row is-navigable"
          type="button"
          @click="openPicker('source')"
        >
          <span class="cap-settings-label">{{ t('AITools.SourceLanguage') }}</span>
          <span class="cap-settings-value">
            <span class="cap-settings-value-text">{{ sourceLanguageLabel }}</span>
            <IconArrowRight :size="12" />
          </span>
        </button>
        <div class="cap-settings-separator" />
      </template>

      <div class="cap-settings-title">
        {{ t('AITools.GroupTranslation') }}
      </div>
      <div class="cap-settings-row is-toggle">
        <span class="cap-settings-label">{{ t('AITools.SubtitleModeSwitchLabel') }}</span>
        <span v-if="isTransNone" class="cap-settings-hint">{{ transNoneHint }}</span>
        <TUISwitch
          v-else
          :model-value="showTrans"
          size="sm"
          @update:model-value="setShowTrans"
        />
      </div>
      <button
        v-if="canManageASR"
        class="cap-settings-row is-navigable"
        :class="{ 'is-dimmed': !showTrans }"
        type="button"
        @click="openPicker('target')"
      >
        <span class="cap-settings-label">{{ t('AITools.TargetLanguage') }}</span>
        <span class="cap-settings-value">
          <span class="cap-settings-value-text">{{ targetLanguageLabel }}</span>
          <IconArrowRight :size="12" />
        </span>
      </button>

      <div class="cap-settings-separator" />
      <div class="cap-settings-title">
        {{ t('AITools.GroupSubtitle') }}
      </div>
      <div class="cap-settings-row">
        <span class="cap-settings-label">{{ t('AITools.FontSize') }}</span>
        <div class="cap-settings-sizes">
          <button
            v-for="option in fontSizeOptions"
            :key="option.value"
            class="cap-settings-size"
            type="button"
            :class="{ 'is-active': fontSize === option.value }"
            @click="fontSize = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { IconArrowRight, IconCheck, TUISwitch, t } from '../../../base';
import { useASRState } from '../useASRState';
import { useSubtitleViewState } from '../useSubtitleViewState';
import { useSubtitleSettings } from './useSubtitleSettings';

const { isTransNone, canManageASR, setShowTrans } = useASRState();
const { showTrans, fontSize } = useSubtitleViewState();
const {
  pickerType,
  sourceLanguageLabel,
  targetLanguageLabel,
  fontSizeOptions,
  transNoneHint,
  pickerValue,
  pickerOptions,
  applyPickedLanguage,
  openPicker,
} = useSubtitleSettings();

const pickerTitle = computed(() => (
  pickerType.value === 'source'
    ? t('AITools.SourceLanguage')
    : t('AITools.TargetLanguage')
));
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;

.cap-settings {
  box-sizing: border-box;
  width: 280px;
  min-width: 260px;
  max-width: calc(100vw - 32px);
  padding: 8px;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-primary);
  text-align: left;
  cursor: default;
}

.cap-settings-picking {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.cap-settings-title {
  padding: 8px 12px 4px;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  color: var(--rk-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.cap-settings-row {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 12px;
  font-family: inherit;
  font-size: var(--rk-fs-md);
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 10px;
}

.cap-settings-row.is-toggle {
  padding: 10px 12px;
}

.cap-settings-row.is-navigable {
  cursor: pointer;
}

.cap-settings-row.is-navigable:hover {
  background: var(--rk-bg-hover);
}

.cap-settings-row.is-dimmed {
  pointer-events: none;
  opacity: 0.42;
}

.cap-settings-label {
  flex: none;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-primary);
  white-space: nowrap;
}

.cap-settings-value {
  display: inline-flex;
  gap: 2px;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  font-size: var(--rk-fs-sm);
  color: var(--rk-text-tertiary);
}

.cap-settings-value :deep(svg) {
  flex: none;
  opacity: 0.8;
}

.cap-settings-value-text {
  @include ellipsis;
}

.cap-settings-hint {
  @include ellipsis;

  flex: 1;
  font-size: var(--rk-fs-sm);
  color: var(--rk-text-secondary);
  text-align: right;
}

.cap-settings-separator {
  height: 1px;
  margin: 6px 8px;
  background: var(--rk-border);
}

.cap-settings-sizes {
  display: flex;
  flex: none;
  gap: 5px;
}

.cap-settings-size {
  height: 28px;
  padding: 0 10px;
  font-family: inherit;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: var(--rk-bg-surface);
  border: 1px solid var(--rk-border);
  border-radius: 8px;
}

.cap-settings-size:hover {
  background: var(--rk-bg-hover);
}

.cap-settings-size.is-active {
  font-weight: 600;
  color: var(--rk-text-primary);
  background: var(--rk-brand-soft);
  border-color: var(--rk-brand);
}

.cap-settings-picker-head {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  padding: 0 0 2px;
}

.cap-settings-back {
  @include icon-button(28px);

  color: var(--rk-text-primary);
  border-radius: 10px;
}

.cap-settings-back:hover {
  background: var(--rk-bg-hover);
}

.cap-settings-back-icon {
  transform: rotate(180deg);
}

.cap-settings-picker-title {
  @include ellipsis;

  font-size: var(--rk-fs-md);
  font-weight: 600;
}

.cap-settings-picker-list {
  flex: 1;
  min-height: 0;
  max-height: 248px;
  padding-top: 4px;
  margin-top: 2px;
  overflow-y: auto;
  border-top: 1px solid var(--rk-border);
}

.cap-settings-picker-item {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 9px 10px;
  font-family: inherit;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-primary);
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 10px;
}

.cap-settings-picker-item:hover {
  background: var(--rk-bg-hover);
}

.cap-settings-picker-item.is-selected {
  font-weight: 600;
}

.cap-settings-picker-label {
  @include ellipsis;
}
</style>

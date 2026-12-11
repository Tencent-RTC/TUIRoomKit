<template>
  <div class="device-detect-pc" role="dialog" aria-modal="true" :aria-label="t('Preclass.DeviceCheck')">
    <div class="device-detect-pc-panel">
      <header class="device-detect-pc-header">
        <div class="device-detect-heading">
          <div class="device-detect-title-row">
            <button
              type="button"
              class="device-detect-back"
              :aria-label="t('Preclass.Back')"
              @click="emit('back')"
            >
              <IconChevron class="device-detect-back-icon" :size="18" />
            </button>
            <h3 class="device-detect-title">
              {{ t('Preclass.DeviceCheck') }}
            </h3>
          </div>
          <p class="device-detect-tip">
            {{ t('Preclass.DeviceCheckTip') }}
          </p>
        </div>
        <span
          v-if="countdown"
          class="device-detect-countdown"
          :class="{ 'is-overdue': countdown.overdue }"
        >
          <IconClock class="device-detect-countdown-icon" :size="16" />
          <span>{{ t(countdown.label) }}</span>
          <b>{{ countdown.time }}</b>
        </span>
      </header>

      <div class="device-detect-pc-body">
        <div class="device-detect-row">
          <DeviceDetectPreview
            ref="previewRef"
            class="device-detect-pc-preview"
            :tag="t(tagKey)"
          />
          <div class="device-detect-pc-side">
            <div class="device-detect-tabs" role="tablist">
              <button
                v-for="item in TABS"
                :key="item.value"
                type="button"
                role="tab"
                class="device-detect-tab"
                :class="{ 'is-active': tab === item.value }"
                :aria-selected="tab === item.value"
                @click="tab = item.value"
              >
                {{ t(item.label) }}
              </button>
            </div>

            <div class="device-detect-stage">
              <DeviceDetectCards
                class="device-detect-sizer"
                :class="{ 'is-hidden': tab !== 'device' }"
                :on-toggle-camera="toggleCamera"
              />
              <VirtualBackgroundSettings
                v-show="tab === 'background'"
                class="device-detect-effect"
                compact
                :preview-ready="isCameraTesting"
              />
              <BeautySettings
                v-show="tab === 'beauty'"
                class="device-detect-effect"
                compact
                :preview-ready="isCameraTesting"
              />
            </div>
          </div>
        </div>
      </div>

      <footer class="device-detect-foot">
        <span class="device-detect-hint">
          <IconInfo :size="16" />
          <span>{{ t(isStudent ? 'Preclass.DeviceCheckHintStudent' : 'Preclass.DeviceCheckHint') }}</span>
        </span>
        <button type="button" class="device-detect-start" :disabled="isEntering" @click="emit('confirm')">
          {{ t('Preclass.EnterClass') }}
        </button>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useDeviceState, useRoomState } from 'tuikit-atomicx-vue3/room';
import {
  IconChevron,
  IconClock,
  IconInfo,
  t,
} from '../../../base';
import DeviceDetectPreview from './DeviceDetectPreview.vue';
import DeviceDetectCards from './DeviceDetectCards.vue';
import { useTimeCountDown } from './useTimeCountDown';
import VirtualBackgroundSettings from '../../VideoEffect/VirtualBackgroundSettings/VirtualBackgroundSettings.vue';
import BeautySettings from '../../VideoEffect/BeautySettings/BeautySettings.vue';

const TABS = [
  { value: 'device', label: 'Preclass.DeviceCheckTab' },
  { value: 'background', label: 'Preclass.Background' },
  { value: 'beauty', label: 'Beauty.Title' },
] as const;

type EffectTab = (typeof TABS)[number]['value'];

const props = defineProps<{
  /** Students get their own footer hint. */
  isStudent?: boolean;
  /** The enter button locks while the join is in flight. */
  isEntering?: boolean;
  /** Class start time (epoch seconds) for the countdown. */
  scheduledStartTime?: number;
}>();

const emit = defineEmits<{
  back: [];
  confirm: [];
}>();

const tab = ref<EffectTab>('device');
const previewRef = ref<InstanceType<typeof DeviceDetectPreview> | null>(null);
const { isCameraTesting } = useDeviceState();
const { currentRoom } = useRoomState();
const { countdown, tagKey } = useTimeCountDown(() => props.scheduledStartTime ?? currentRoom.value?.scheduledStartTime);

function toggleCamera(enabled: boolean) {
  if (enabled) {
    previewRef.value?.start();
  } else {
    previewRef.value?.stop();
  }
}
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as mixins;

.device-detect-pc {
  position: absolute;
  inset: 0;
  z-index: var(--rk-z-dialog);
  display: grid;
  place-items: center;
  padding: 16px;
  background: #000;
}

.device-detect-pc-panel {
  display: flex;
  flex-direction: column;
  width: min(943px, 100%);
  max-height: 100%;
  overflow: hidden;
  background: var(--rk-bg-surface);
  border-radius: 20px;
  box-shadow: var(--rk-shadow-dialog);
}

.device-detect-pc-header {
  display: flex;
  flex: none;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 26px 28px 22px;
}

.device-detect-heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.device-detect-title-row {
  display: flex;
  gap: 10px;
  align-items: center;
  min-width: 0;
}

.device-detect-back {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  margin-left: -8px;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 8px;
}

.device-detect-back:hover {
  color: var(--rk-text-primary);
  background: var(--rk-bg-hover);
}

/* IconChevron points down; the back arrow runs left. */
.device-detect-back-icon {
  transform: rotate(90deg);
}

.device-detect-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--rk-text-primary);
}

.device-detect-tip {
  margin: 0;
  font-size: 14px;
  color: var(--rk-text-secondary);
}

@include mixins.device-detect-countdown;

.device-detect-pc-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0 28px 24px;
  overflow: auto;
}

.device-detect-row {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.device-detect-pc-preview {
  flex: 1 1 auto;
  min-width: 0;
}

.device-detect-pc-side {
  display: flex;
  flex: 0 0 320px;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.device-detect-tabs {
  display: grid;
  flex: none;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  background: color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface));
  border-radius: 12px;
}

.device-detect-tab {
  height: 30px;
  overflow: hidden;
  font: inherit;
  font-size: 14px;
  color: var(--rk-text-secondary);
  white-space: nowrap;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 8px;
  transition: background 0.15s, color 0.15s;
}

.device-detect-tab:hover {
  color: var(--rk-text-primary);
}

.device-detect-tab.is-active {
  font-weight: 500;
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-text-primary) 12%, transparent);
}

/* The device cards stay in flow so switching tabs cannot grow the panel. */
.device-detect-stage {
  position: relative;
}

.device-detect-sizer.is-hidden {
  visibility: hidden;
}

.device-detect-effect {
  position: absolute;
  inset: 0;
  min-width: 0;
  overflow: auto;
}

.device-detect-foot {
  display: flex;
  flex: none;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0 28px 24px;
}

@include mixins.device-detect-hint;
@include mixins.device-detect-start;
</style>

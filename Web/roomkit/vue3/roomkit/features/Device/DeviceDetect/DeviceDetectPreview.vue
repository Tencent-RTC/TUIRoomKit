<template>
  <div class="device-detect-preview" :class="{ 'is-on': isCameraTesting }">
    <div ref="viewRef" class="device-detect-preview-view" />
    <div v-if="isCameraTestLoading" class="device-detect-preview-loading">
      <TUILoading spinning />
    </div>
    <div v-else-if="hasCameraError" class="device-detect-preview-fault">
      <div class="device-detect-preview-fault-icon">
        <IconAlertCircle :size="20" />
      </div>
      <div class="device-detect-preview-fault-title">
        {{ errorTitle }}
      </div>
      <div class="device-detect-preview-fault-desc">
        {{ errorDesc }}
      </div>
    </div>
    <div v-else-if="!isCameraTesting" class="device-detect-preview-off">
      <span class="device-detect-preview-avatar" aria-hidden="true">{{ initial }}</span>
      <b>{{ displayName }}</b>
    </div>
    <!-- Floating overlays (the countdown) sit above the stream, under the tag. -->
    <slot />
    <span v-if="tag" class="device-detect-preview-tag">
      <i aria-hidden="true" />
      <span>{{ tag }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import TUIRoomEngine from '@tencentcloud/tuiroom-engine-js';
import { DeviceError, DeviceType, useDeviceState, useLoginState } from 'tuikit-atomicx-vue3/room';
import { IconAlertCircle, TUILoading } from '../../../base';
import { useDeviceFault } from '../useDeviceFault';

defineProps<{
  /** Class-state pill on the preview, e.g. "not started · visible only to you". */
  tag?: string;
}>();

const { loginUserInfo } = useLoginState();
const displayName = computed(() =>
  loginUserInfo.value?.userName || loginUserInfo.value?.userId || '',
);
const initial = computed(() => Array.from(displayName.value)[0]?.toUpperCase() ?? '');

const viewRef = ref<HTMLDivElement | null>(null);

const {
  isCameraTesting,
  isCameraTestLoading,
  cameraLastError,
  startCameraTest,
  stopCameraTest,
} = useDeviceState();

const {
  errorTitle,
  errorDesc,
  cameraFault,
  handleDeviceError,
  clearDeviceFault,
} = useDeviceFault();

const hasCameraError = computed(() =>
  cameraLastError.value !== DeviceError.NoError || !!cameraFault.value,
);

async function start() {
  try {
    await nextTick();
    if (!viewRef.value) {
      return;
    }
    await startCameraTest({ view: viewRef.value });
    clearDeviceFault(DeviceType.Camera);
  } catch (error) {
    await handleDeviceError(DeviceType.Camera, error);
  }
}

function stop() {
  stopCameraTest().catch(() => {});
}

/* The device card's camera switch drives the same stream through these handles. */
defineExpose({ start, stop });

onMounted(() => {
  TUIRoomEngine.once('ready', () => {
    start().catch(() => {});
  });
});

onBeforeUnmount(() => {
  // Skip when confirm already stopped the test and is about to publish.
  if (isCameraTesting.value) {
    stopCameraTest().catch(() => {});
  }
});
</script>

<style scoped lang="scss">
/* Geometry comes from the caller: radius and ratio change per platform. */
.device-detect-preview {
  --device-detect-preview-radius: 16px;
  --device-detect-preview-ratio: 4 / 3;

  position: relative;
  width: 100%;
  aspect-ratio: var(--device-detect-preview-ratio);
  overflow: hidden;
  background: var(--rk-bg-camera-off);
  border-radius: var(--device-detect-preview-radius);
}

/* Bottom scrim so the tag reads over the video. */
.device-detect-preview::after {
  position: absolute;
  inset: auto 0 0;
  height: 120px;
  pointer-events: none;
  content: '';
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.55) 100%);
}

.device-detect-preview-view {
  position: absolute;
  inset: 0;
}

.device-detect-preview-view :deep(video) {
  width: calc(100% + 2px) !important;
  height: calc(100% + 2px) !important;
  margin: -1px !important;
  object-fit: cover !important;
}

.device-detect-preview-loading {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  place-items: center;
  background: color-mix(in srgb, var(--rk-bg-surface) 72%, transparent);
}

.device-detect-preview-fault {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
  background: color-mix(in srgb, var(--rk-bg-surface) 72%, transparent);
}

.device-detect-preview-fault-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  color: var(--rk-danger);
  background: color-mix(in srgb, var(--rk-danger) 12%, transparent);
  border-radius: 12px;
}

.device-detect-preview-fault-title {
  font-size: var(--rk-fs-md);
  font-weight: 600;
  color: var(--rk-text-primary);
}

.device-detect-preview-fault-desc {
  max-width: 320px;
  font-size: var(--rk-fs-sm);
  line-height: 1.5;
  color: var(--rk-text-secondary);
}

/* Camera off: accent-tinted initial above the name. */
.device-detect-preview-off {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-items: center;
  justify-content: center;
}

.device-detect-preview-off b {
  font-size: var(--rk-fs-lg);
  font-weight: 500;
  color: var(--rk-text-primary);
  letter-spacing: -0.005em;
}

.device-detect-preview-avatar {
  display: grid;
  place-items: center;
  width: 88px;
  height: 88px;
  font-size: 30px;
  font-weight: 650;
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 18%, var(--rk-bg-raised));
  border-radius: 50%;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--rk-text-primary) 8%, transparent);
}

.device-detect-preview-tag {
  position: absolute;
  bottom: 14px;
  left: 14px;
  z-index: 3;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  height: 28px;
  padding: 0 12px 0 10px;
  font-size: 12px;
  line-height: 18px;
  color: #e8eaed;
  background: rgba(18, 20, 23, 0.6);
  backdrop-filter: blur(6px);
  border-radius: 14px;
}

.device-detect-preview-tag i {
  width: 6px;
  height: 6px;
  background: var(--rk-warning);
  border-radius: 50%;
}
</style>

<template>
  <div class="device-detect-list" :class="{ 'is-compact': compact }">
    <section class="device-detect-item">
      <header class="device-detect-head">
        <span class="device-detect-ico"><IconCam :size="16" /></span>
        <b>{{ t('Settings.Camera') }}</b>
        <TUISwitch :model-value="isCameraTesting" @change="onToggleCamera" />
      </header>
      <TUISelect
        v-if="!mobilePrecheck"
        :model-value="currentCamera?.deviceId ?? null"
        size="lg"
        :placeholder="t('Settings.CameraEmpty')"
        :disabled="!cameraList.length"
        :empty-text="t('Settings.CameraEmpty')"
        @change="selectCamera"
      >
        <TUIOption
          v-for="device in cameraList"
          :key="device.deviceId"
          :value="device.deviceId"
          :label="device.deviceName"
        />
      </TUISelect>
    </section>

    <section class="device-detect-item">
      <header class="device-detect-head">
        <span class="device-detect-ico"><IconMic :size="16" /></span>
        <b>{{ t('Settings.Microphone') }}</b>
        <TUISwitch :model-value="isMicrophoneTesting" @change="toggleMicrophone" />
      </header>
      <TUISelect
        v-if="!mobilePrecheck"
        :model-value="currentMicrophone?.deviceId ?? null"
        size="lg"
        :placeholder="t('Settings.MicrophoneEmpty')"
        :disabled="!microphoneList.length"
        :empty-text="t('Settings.MicrophoneEmpty')"
        @change="selectMicrophone"
      >
        <TUIOption
          v-for="device in microphoneList"
          :key="device.deviceId"
          :value="device.deviceId"
          :label="device.deviceName"
        />
      </TUISelect>
      <div class="device-detect-level" :aria-label="t('Settings.MicLevelMeter')">
        <span
          v-for="index in DEVICE_LEVEL_BAR_COUNT"
          :key="index"
          :class="{ 'is-on': index <= activeBarCount }"
        />
      </div>
    </section>

    <section class="device-detect-item">
      <header class="device-detect-head">
        <span class="device-detect-ico"><IconSpeaker :size="16" /></span>
        <b>{{ t('Settings.Speaker') }}</b>
        <button
          type="button"
          class="device-detect-test"
          @click="toggleSpeakerTest"
        >
          <IconPlay :size="12" />
          <span>{{ t(isSpeakerTesting ? 'Settings.SpeakerTestStop' : 'Settings.SpeakerTestStart') }}</span>
        </button>
      </header>
      <TUISelect
        v-if="!mobilePrecheck"
        :model-value="currentSpeaker?.deviceId ?? null"
        size="lg"
        :placeholder="t('Settings.SpeakerEmpty')"
        :disabled="!speakerList.length"
        :empty-text="t('Settings.SpeakerEmpty')"
        @change="selectSpeaker"
      >
        <TUIOption
          v-for="device in speakerList"
          :key="device.deviceId"
          :value="device.deviceId"
          :label="device.deviceName"
        />
      </TUISelect>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { useDeviceState } from 'tuikit-atomicx-vue3/room';
import { IconCam, IconMic, IconPlay, IconSpeaker, TUIOption, TUISelect, TUISwitch, TUIToast, t } from '../../../base';

const props = defineProps<{
  /** The camera stream belongs to the preview; the switch only reports the flip. */
  onToggleCamera: (enabled: boolean) => void;
  /** The H5 landscape squeezes the cards. */
  compact?: boolean;
  /** Phone precheck keeps the switches and the speaker test, with no device lists. */
  mobilePrecheck?: boolean;
}>();

/* The mock's level meter runs on 28 thin bars. */
const DEVICE_LEVEL_BAR_COUNT = 28;

const MIC_TEST_INTERVAL = 200;

const SPEAKER_TEST_URL
  = 'https://web.sdk.qcloud.com/trtc/electron/download/resources/media/TestSpeaker.mp3';

const {
  cameraList,
  currentCamera,
  getCameraList,
  setCurrentCamera,
  isCameraTesting,
  isMicrophoneTesting,
  testingMicVolume,
  microphoneList,
  currentMicrophone,
  getMicrophoneList,
  setCurrentMicrophone,
  startMicrophoneTest,
  stopMicrophoneTest,
  isSpeakerTesting,
  speakerList,
  currentSpeaker,
  getSpeakerList,
  setCurrentSpeaker,
  startSpeakerTest,
  stopSpeakerTest,
} = useDeviceState();

/** Only a full bar's worth of volume lights up; ambient noise stays grey. */
const activeBarCount = computed(() => Math
  .floor((Math.min(100, Math.max(0, testingMicVolume.value)) / 100) * DEVICE_LEVEL_BAR_COUNT));

function toggleMicrophone(enabled: boolean) {
  if (enabled) {
    startMicrophoneTest({ interval: MIC_TEST_INTERVAL }).catch(() => {});
    return;
  }
  stopMicrophoneTest().catch(() => {});
}

async function selectCamera(deviceId: string | number | null) {
  if (typeof deviceId !== 'string') return;
  try {
    await setCurrentCamera({ deviceId });
  } catch {
    TUIToast.error(t('Settings.CameraFailed'));
  }
}

async function selectMicrophone(deviceId: string | number | null) {
  if (typeof deviceId !== 'string') return;
  try {
    await setCurrentMicrophone({ deviceId });
  } catch {
    TUIToast.error(t('Settings.MicrophoneFailed'));
  }
}

async function selectSpeaker(deviceId: string | number | null) {
  if (typeof deviceId !== 'string') return;
  try {
    await setCurrentSpeaker({ deviceId });
  } catch {
    TUIToast.error(t('Settings.SpeakerFailed'));
  }
}

async function toggleSpeakerTest() {
  try {
    if (isSpeakerTesting.value) {
      await stopSpeakerTest();
      return;
    }
    await startSpeakerTest({ filePath: SPEAKER_TEST_URL });
  } catch {
    TUIToast.error(t('Settings.SpeakerTestFailed'));
  }
}

onMounted(() => {
  if (!props.mobilePrecheck) {
    Promise.allSettled([getCameraList(), getMicrophoneList(), getSpeakerList()]);
  }
  // The meter runs by default, matching the design's checked switches.
  startMicrophoneTest({ interval: MIC_TEST_INTERVAL }).catch(() => {});
});

onBeforeUnmount(() => {
  if (isMicrophoneTesting.value) stopMicrophoneTest().catch(() => {});
  if (isSpeakerTesting.value) stopSpeakerTest().catch(() => {});
});
</script>

<style scoped lang="scss">
.device-detect-list {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.device-detect-item {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  background: color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface));
  border-radius: 14px;
}

.device-detect-head {
  display: flex;
  gap: 10px;
  align-items: center;
  height: 28px;
}

.device-detect-head b {
  flex: 1;
  min-width: 0;
  overflow: hidden;

  /* Hosts resize the card copy through this token, e.g. H5 runs it at 13px. */
  font-size: var(--device-detect-cards-font-size, 14px);
  font-weight: 500;
  color: var(--rk-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.device-detect-ico {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  color: var(--rk-text-secondary);
  background: color-mix(in srgb, var(--rk-text-primary) 12%, transparent);
  border-radius: 8px;
}

.device-detect-item :deep(.rk-select) {
  width: 100%;
  min-width: 0;
}

.device-detect-item :deep(.rk-select-lg .rk-select-trigger) {
  box-sizing: border-box;
  height: 38px;
  min-height: 38px;
  max-height: 38px;
  padding: 0 12px;
  font-size: var(--device-detect-cards-font-size, 14px);
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-bg-page) 45%, var(--rk-bg-surface));
  border-color: transparent;
  border-radius: 10px;
}

.device-detect-level {
  display: flex;
  gap: 4px;
  align-items: center;
  height: 6px;
}

.device-detect-level span {
  flex: 1;
  height: 6px;
  background: color-mix(in srgb, var(--rk-text-primary) 12%, transparent);
  border-radius: 2px;
  transition: background 0.12s;
}

.device-detect-level span.is-on {
  background: var(--rk-success);
}

.device-detect-test {
  display: inline-flex;
  flex: none;
  gap: 4px;
  align-items: center;
  height: 26px;
  padding: 0 10px 0 8px;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  color: var(--rk-brand);
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-brand) 12%, var(--rk-bg-surface));
  border: 0;
  border-radius: 13px;
}

.device-detect-test:hover {
  background: color-mix(in srgb, var(--rk-brand) 18%, var(--rk-bg-surface));
}

/* H5 landscape: the cards drop the air to fit beside the preview. */
.device-detect-list.is-compact {
  gap: 6px;
}

.device-detect-list.is-compact .device-detect-item {
  gap: 8px;
  padding: 8px 12px;
}

.device-detect-list.is-compact .device-detect-head {
  height: 24px;
}

.device-detect-list.is-compact .device-detect-ico {
  width: 24px;
  height: 24px;
  border-radius: 7px;
}

.device-detect-list.is-compact .device-detect-item :deep(.rk-select-lg .rk-select-trigger) {
  height: 32px;
  min-height: 32px;
  max-height: 32px;
}
</style>

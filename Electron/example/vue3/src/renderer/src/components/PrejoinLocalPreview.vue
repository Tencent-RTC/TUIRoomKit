<template>
  <div class="local-preview">
    <div class="video-preview" :aria-label="t('Preconference.PreviewCameraArea')">
      <!-- 预览视图 id 经 kit startCameraTest 下发，JS 桥解析为 HTMLElement -->
      <div id="prejoin-camera-preview" class="video-preview-view" />
      <div v-if="!isCameraTesting && !isCameraTestLoading" class="video-placeholder">
        <TUIAvatar class="preview-avatar" :size="96" :src="avatarUrl" :alt="userName || t('Preconference.AvatarFallback')" />
        <div class="video-off-info">
          <strong class="video-off-name">{{ userName || t('Preconference.PreviewFallbackName') }}</strong>
          <span class="video-off-hint">
            <IconCamOff :size="11" />{{ t('Preconference.CameraOff') }}
          </span>
        </div>
      </div>
      <div v-if="isCameraTestLoading" class="video-preview-loading">
        <TUILoading />
      </div>
      <div class="name-tag">{{ userName || t('Preconference.PreviewFallbackName') }}</div>
    </div>

    <div class="media-controls">
      <div class="media-btn" :class="{ 'is-off': !isMicrophoneTesting }">
        <button
          class="media-btn-icon"
          type="button"
          :aria-label="isMicrophoneTesting ? t('Device.MicClose') : t('Device.MicOpen')"
          @click="toggleMicrophone"
        >
          <MicLevelIcon v-if="isMicrophoneTesting" :size="20" />
          <IconMicOff v-else :size="20" />
        </button>
        <i class="media-btn-divider" />
        <TUIPopover v-model:open="micMenuOpen" placement="top" :offset="8" :padded="false">
          <button
            class="media-btn-caret"
            type="button"
            :class="{ 'is-open': micMenuOpen }"
            :aria-label="t('Device.MicSettings')"
            :aria-expanded="micMenuOpen"
          >
            <IconChevronUp :size="12" />
          </button>
          <template #content>
            <AudioDeviceMenu />
          </template>
        </TUIPopover>
      </div>

      <div class="media-btn" :class="{ 'is-off': !isCameraTesting }">
        <button
          class="media-btn-icon"
          type="button"
          :aria-label="isCameraTesting ? t('Device.CamClose') : t('Device.CamOpen')"
          :disabled="isCameraTestLoading"
          @click="toggleCamera"
        >
          <IconCam v-if="isCameraTesting" :size="20" />
          <IconCamOff v-else :size="20" />
        </button>
        <i class="media-btn-divider" />
        <TUIPopover v-model:open="camMenuOpen" placement="top" :offset="8" :padded="false">
          <button
            class="media-btn-caret"
            type="button"
            :class="{ 'is-open': camMenuOpen }"
            :aria-label="t('Device.VideoSettings')"
            :aria-expanded="camMenuOpen"
          >
            <IconChevronUp :size="12" />
          </button>
          <template #content>
            <VideoDeviceMenu @open-setting="openSettings" />
          </template>
        </TUIPopover>
      </div>
    </div>

    <SettingsDialogPC
      :open="settingsOpen"
      :active-tab="settingsTab"
      @select="settingsTab = $event"
      @close="settingsOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  AudioDeviceMenu,
  IconCam,
  IconCamOff,
  IconChevronUp,
  IconMicOff,
  MicLevelIcon,
  SettingsDialogPC,
  TUIAvatar,
  TUILoading,
  TUIPopover,
  VideoDeviceMenu,
  useDeviceFault,
  t,
} from '@tencentcloud/roomkit-electron-vue3';
import type { SettingsTab } from '@tencentcloud/roomkit-electron-vue3';
import { DeviceType, useDeviceStore, useLoginStore } from 'tuikit-atomicx-vue3-electron';

const MIC_TEST_INTERVAL = 200;
const PREVIEW_VIEW_ID = 'prejoin-camera-preview';

const { handleDeviceError } = useDeviceFault();
const { loginState } = useLoginStore();
const userName = computed(() => loginState.value.loginUserInfo?.nickname || loginState.value.loginUserInfo?.userID || '');
const avatarUrl = computed(() => loginState.value.loginUserInfo?.avatarURL || '');

const micMenuOpen = ref(false);
const camMenuOpen = ref(false);
const settingsOpen = ref(false);
const settingsTab = ref<SettingsTab>('video');

const {
  deviceState,
  startCameraTest,
  stopCameraTest,
  startMicrophoneTest,
  stopMicrophoneTest,
} = useDeviceStore();
const isCameraTesting = computed(() => deviceState.value.isCameraTesting);
const isMicrophoneTesting = computed(() => deviceState.value.isMicrophoneTesting);
const isCameraTestLoading = ref(false);

async function startCameraPreview() {
  isCameraTestLoading.value = true;
  try {
    await nextTick();
    if (!document.getElementById(PREVIEW_VIEW_ID)) {
      return;
    }
    await startCameraTest(PREVIEW_VIEW_ID).catch((error) => {
      void handleDeviceError(DeviceType.CAMERA, error);
    });
  } finally {
    isCameraTestLoading.value = false;
  }
}

function toggleCamera() {
  if (isCameraTestLoading.value) {
    return;
  }
  if (isCameraTesting.value) {
    stopCameraTest().catch(() => {});
  } else {
    startCameraPreview().catch(() => {});
  }
}

function toggleMicrophone() {
  if (isMicrophoneTesting.value) {
    stopMicrophoneTest().catch(() => {});
  } else {
    startMicrophoneTest(MIC_TEST_INTERVAL).catch((error) => {
      void handleDeviceError(DeviceType.MICROPHONE, error);
    });
  }
}

function openSettings(tab: SettingsTab) {
  camMenuOpen.value = false;
  settingsTab.value = tab;
  settingsOpen.value = true;
}

onMounted(() => {
  // Match Web: preview and microphone tests also represent the join-time device intent.
  startCameraPreview().catch(() => {});
  startMicrophoneTest(MIC_TEST_INTERVAL).catch((error) => {
    void handleDeviceError(DeviceType.MICROPHONE, error);
  });
});

onBeforeUnmount(() => {
  stopCameraTest().catch(() => {});
  stopMicrophoneTest().catch(() => {});
});
</script>

<style scoped>
.local-preview {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  min-height: 0;
}

.video-preview {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 280px;
  overflow: hidden;
  background: var(--rk-bg-surface, #fff);
  border: 1px solid var(--rk-border, #e8eaf0);
  border-radius: 20px;
}

.video-preview-view {
  position: absolute;
  inset: 0;
}

.video-preview-loading {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  place-items: center;
}

.video-placeholder {
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-items: center;
}

.preview-avatar {
  position: relative;
  z-index: 1;
}

.video-off-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
}

.video-off-name {
  font-size: 16px;
  font-weight: 500;
}

.video-off-hint {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 5px 12px;
  font-size: 12px;
  color: var(--rk-text-secondary, #999);
  border: 1px solid var(--rk-border, #e8eaf0);
  border-radius: 999px;
}

.name-tag {
  position: absolute;
  bottom: 14px;
  left: 14px;
  z-index: 8;
  padding: 5px 12px;
  font-size: 12px;
  color: #fff;
  background: rgb(0 0 0 / 55%);
  border-radius: 999px;
}

.media-controls {
  display: flex;
  flex: none;
  gap: 12px;
  justify-content: center;
  padding: 4px;
}

.media-btn {
  display: flex;
  align-items: center;
  height: 52px;
  padding-right: 6px;
  background: rgba(70, 100, 150, 0.04);
  border-radius: 999px;
}

.media-btn:hover {
  background: rgba(70, 100, 150, 0.075);
}

.media-btn-icon,
.media-btn-caret {
  display: grid;
  place-items: center;
  padding: 0;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.media-btn-icon {
  width: 44px;
  height: 44px;
  margin-left: 4px;
}

.media-btn-icon:disabled,
.media-btn-caret:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.media-btn-divider {
  width: 1px;
  height: 22px;
  background: var(--rk-border-strong, #dcdfe6);
  opacity: 0.5;
}

.media-btn-caret {
  width: 32px;
  height: 44px;
  color: var(--rk-text-secondary, #999);
  transition: transform 0.22s;
}

.media-btn-caret.is-open {
  transform: rotate(180deg);
}
</style>

<template>
  <div ref="rootRef" class="device-detect-mobile" role="dialog" aria-modal="true" :aria-label="t('Preclass.DeviceCheck')">
    <header class="device-detect-mobile-header">
      <nav class="device-detect-nav">
        <button
          type="button"
          class="device-detect-nav-back"
          :aria-label="t('Preclass.Back')"
          @click="emit('back')"
        >
          <IconChevron class="device-detect-nav-back-icon" :size="22" />
        </button>
        <h3 class="device-detect-nav-title">
          {{ t('Preclass.DeviceCheck') }}
        </h3>
      </nav>
      <p class="device-detect-tip">
        {{ t('Preclass.DeviceCheckTip') }}
      </p>
    </header>

    <div class="device-detect-mobile-scroll">
      <div class="device-detect-mobile-body">
        <DeviceDetectPreview ref="previewRef" class="device-detect-mobile-preview" :tag="t(tagKey)">
          <span
            v-if="countdown"
            class="device-detect-countdown"
            :class="{ 'is-overdue': countdown.overdue }"
          >
            <IconClock class="device-detect-countdown-icon" :size="14" />
            <span>{{ t(countdown.label) }}</span>
            <b>{{ countdown.time }}</b>
          </span>
        </DeviceDetectPreview>

        <DeviceDetectCards
          :on-toggle-camera="toggleCamera"
          class="device-detect-mobile-cards"
          :compact="isLandscape"
          mobile-precheck
        />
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
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoomState } from 'tuikit-atomicx-vue3/room';
import {
  IconChevron,
  IconClock,
  IconInfo,
  Orientation,
  t,
  useOrientation,
} from '../../../base';
import DeviceDetectPreview from './DeviceDetectPreview.vue';
import DeviceDetectCards from './DeviceDetectCards.vue';
import { useTimeCountDown } from './useTimeCountDown';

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

const previewRef = ref<InstanceType<typeof DeviceDetectPreview> | null>(null);
/* useOrientation reads the page's own box, not the screen, so an embedded kit rotates with its box. */
const rootRef = ref<HTMLElement | null>(null);
const { orientation } = useOrientation(rootRef);
const isLandscape = computed(() => orientation.value === Orientation.Landscape);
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

.device-detect-mobile {
  position: absolute;
  inset: 0;
  z-index: var(--rk-z-dialog);
  display: flex;
  flex-direction: column;
  padding: env(safe-area-inset-top) 0 0;
  background: var(--rk-bg-surface);
}

/* width:100% beats a centered header; without it the whole block shrinks to
   content and floats mid-screen. */
.device-detect-mobile-header {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 2px;
  align-items: stretch;
  width: 100%;
  padding: 0 0 10px;
}

.device-detect-nav {
  display: grid;
  flex: none;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  align-items: center;
  height: 52px;
  padding: 0 6px;
}

.device-detect-nav-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  color: var(--rk-text-primary);
  cursor: pointer;
  background: transparent;
  border: 0;
}

/* IconChevron points down; the back arrow runs left. */
.device-detect-nav-back-icon {
  transform: rotate(90deg);
}

.device-detect-nav-title {
  margin: 0;
  overflow: hidden;
  font-size: 17px;
  font-weight: 600;
  color: var(--rk-text-primary);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.device-detect-tip {
  padding: 0 16px;
  margin: 0;
  font-size: 13px;

  /* Matches the design's tip line box (13/20) so the header height stays
     identical to the mock's. */
  line-height: 20px;
  color: var(--rk-text-secondary);
  text-align: center;
}

.device-detect-mobile-scroll {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  font-size: var(--rk-fs-md);
  text-align: start;
}

.device-detect-mobile-body {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 10px;
  align-items: stretch;
  padding: 0 16px 18px;

  /* Leftover viewport height must collect below the cards: an auto top
     margin would open a growing gap between the header tip and the
     preview on tall phones. The tip-to-preview spacing stays the design's
     fixed 10px header padding + 8px dialog gap. */
  margin-block: 0 auto;
}

.device-detect-mobile-preview {
  --device-detect-preview-radius: 14px;
}

/* H5 keeps its own size; colors come from the shared capsule. */
@include mixins.device-detect-countdown(
  $gap: 6px,
  $height: 28px,
  $padding: 0 10px,
  $time-size: 13px
);

.device-detect-countdown {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 4;
}

.device-detect-foot {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 14px;
  align-items: stretch;
  width: 100%;
  padding: 0 16px calc(12px + env(safe-area-inset-bottom));
}

@include mixins.device-detect-hint($font-size: 13px);
@include mixins.device-detect-start($height: 40px);

.device-detect-hint {
  justify-content: center;
}

.device-detect-start {
  width: 100%;
  font-size: 15px;
}

/* H5 runs the card text one step smaller than PC (mobile fs-md = 13px);
   the compact landscape variant only shrinks geometry inside the cards. */
.device-detect-mobile-cards {
  --device-detect-cards-font-size: 13px;
}

/* Landscape phones: preview and cards share the row, footer goes inline. */
@media (orientation: landscape) {
  .device-detect-mobile {
    padding: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left);
  }

  .device-detect-mobile-header {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    row-gap: 1px;
    align-items: center;
    padding: 4px 14px 6px;
  }

  .device-detect-nav {
    display: contents;
  }

  .device-detect-nav-back {
    grid-row: 1 / 3;
    grid-column: 1;
    align-self: center;
  }

  .device-detect-nav-title {
    grid-row: 1;
    grid-column: 2;
    font-size: 15px;
  }

  .device-detect-tip {
    grid-row: 2;
    grid-column: 2;
    padding: 0;
    font-size: 11px;
  }

  .device-detect-mobile-scroll {
    display: flex;
    flex-direction: row;
    gap: 12px;
    align-items: stretch;
    padding: 0 20px 12px;
  }

  .device-detect-mobile-body {
    flex: 1 1 auto;
    flex-direction: row;
    gap: 12px;
    padding: 0;
    margin-block: 0;
  }

  /* Two classes beat `.device-detect-preview { width: 100% }` in the
     cascade. The explicit height hands aspect-ratio a definite size to
     derive the width from; WebKit (iOS Safari/WeChat) does not treat a
     stretch-aligned cross size as definite, so `width: auto` alone
     collapses the preview to 0 there. */
  .device-detect-preview.device-detect-mobile-preview {
    --device-detect-preview-ratio: 16 / 9;

    /* Width derives from the row height x 16:9, like the design; the cards
       column takes whatever width is left. Shrink only when too wide. */
    flex: 0 1 auto;
    align-self: stretch;
    width: auto;
    min-width: 0;
    height: 100%;
  }

  .device-detect-mobile-cards {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    overflow: auto;
  }

  .device-detect-foot {
    flex-direction: row;
    gap: 12px;
    align-items: center;
    padding: 0 20px calc(10px + env(safe-area-inset-bottom));
  }

  .device-detect-hint {
    justify-content: flex-start;
  }

  .device-detect-start {
    width: auto;
    height: 38px;
    margin-left: auto;
    font-size: 15px;
  }
}
</style>

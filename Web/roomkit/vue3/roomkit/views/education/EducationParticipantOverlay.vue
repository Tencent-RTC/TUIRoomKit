<template>
  <!-- Stands in while the teacher or student has not joined. Sizes read the tile, which is a size container. -->
  <div v-if="!participant" class="education-participant-placeholder" :class="{ 'is-mobile': isMobile }">
    <IconEduWaitTeacher v-if="role === 'teacher'" class="education-participant-placeholder-figure" />
    <IconEduWaitStudent v-else class="education-participant-placeholder-figure" />
    <span v-if="!hideLabel" class="education-participant-placeholder-label">
      {{ t('Education.Coming', { name: t(role === 'teacher' ? 'Education.Teacher' : 'Education.Student') }) }}
    </span>
  </div>
  <!-- A host-supplied participantViewUI replaces the built-in overlay. -->
  <component
    :is="customUI"
    v-else-if="customUI"
    :participant="participant"
    :stream-type="VideoStreamType.Camera"
  />
  <div
    v-else
    class="education-participant-overlay"
    :class="{ 'is-mobile': isMobile, 'has-speaking-halo': showSpeakingHalo && isSpeaking }"
  >
    <div v-if="!isCameraOn" class="education-participant-overlay-mask">
      <div class="education-participant-overlay-face">
        <TUIAvatar :src="participant.avatarUrl" :alt="displayName" :size="faceSize" />
      </div>
    </div>

    <span v-if="role === 'student' && readBoardAuthorized(participant)" class="education-participant-overlay-board">
      <IconEduBoardAuthBadge :size="isMobile ? 11 : 13" />
    </span>

    <span v-if="isNetworkPoor" class="education-participant-overlay-net" :aria-label="t('Education.WeakNetwork')">
      <IconNet :size="12" />
    </span>

    <span v-if="trophyCount > 0" class="education-participant-overlay-trophy">
      <IconTrophyUi :size="10" />
      <b>×{{ trophyCount }}</b>
    </span>

    <div class="education-participant-overlay-meta">
      <span class="education-participant-overlay-mic" :aria-label="t(isMicOn ? 'Education.MicOn' : 'Education.MicOff')">
        <IconMic v-if="isMicOn" :size="micSize" />
        <IconMicOff v-else :size="micSize" />
        <svg
          v-if="isSpeaking"
          class="education-participant-overlay-mic-core"
          viewBox="0 0 16 16"
          aria-hidden="true"
          :style="{ clipPath: `inset(${waveInset}% 0 0 0)` }"
        >
          <rect x="5.5" y="2" width="5" height="8.5" rx="2.5" />
        </svg>
      </span>
      <span class="education-participant-overlay-name">{{ displayName }}</span>
      <em v-if="role === 'teacher'" class="education-participant-overlay-tag">{{ t('Education.Teacher') }}</em>
    </div>

    <!-- Shown on tile hover: this layer lets presses through, so the hover is read off its parent. -->
    <div v-if="showActions" class="education-participant-overlay-actions">
      <BoardAuthButton class="is-board" :participant="participant" viewer-is-teacher :size="14" />
      <TrophyButton :participant="participant" viewer-is-teacher :size="14" />
      <MicControlButton :participant="participant" viewer-is-teacher :size="14" />
      <CameraControlButton :participant="participant" viewer-is-teacher :size="14" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { VideoStreamType } from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import {
  IconEduBoardAuthBadge,
  IconEduWaitStudent,
  IconEduWaitTeacher,
  IconMic,
  IconMicOff,
  IconNet,
  IconTrophyUi,
  TUIAvatar,
  t,
  useUIConfig,
} from '../../base';
import BoardAuthButton from '../../features/EduTools/ClassControls/BoardAuthButton.vue';
import CameraControlButton from '../../features/EduTools/ClassControls/CameraControlButton.vue';
import MicControlButton from '../../features/EduTools/ClassControls/MicControlButton.vue';
import TrophyButton from '../../features/EduTools/ClassControls/TrophyButton.vue';
import { readBoardAuthorized } from '../../features/EduTools/classroomProtocol';
import { readTrophyCount } from '../../features/EduTools/Trophy/trophyActions';
import { useParticipantStatus } from '../../features/RoomView/useParticipantStatus';
import type { SeatRole } from './hooks/useClassroom';

const props = withDefaults(defineProps<{
  /** Unset while the seat is empty: the tile then shows the waiting placeholder. */
  participant?: RoomParticipant;
  role: SeatRole;
  faceSize: number;
  /** The viewer is the teacher: a student's tile then carries the teacher's controls on hover. */
  viewerIsTeacher?: boolean;
  /** Smaller mic and text; placeholder sizes follow the tile width, as the mobile rail switches between 4:3 and 16:9. */
  isMobile?: boolean;
  /** A green halo around the tile while this participant speaks. */
  showSpeakingHalo?: boolean;
  /** Placeholder figure only, for tiles too small to fit the text. */
  hideLabel?: boolean;
}>(), { participant: undefined, viewerIsTeacher: false, isMobile: false, showSpeakingHalo: false, hideLabel: false });

const { uiConfig } = useUIConfig();
const customUI = computed(() => uiConfig.participantViewUI);

const showActions = computed(() => props.viewerIsTeacher && props.role === 'student');
const micSize = computed(() => (props.isMobile ? 12 : 14));

const {
  displayName,
  isMicOn,
  isCameraOn,
  isSpeaking,
  micLevel,
  isNetworkPoor,
} = useParticipantStatus(() => props.participant);

/* Trophies are student-only classroom state. */
const trophyCount = computed(() => (props.participant && props.role === 'student' ? readTrophyCount(props.participant) : 0));

/**
 * Top inset of the whole icon. The fill is a viewBox rect of the capsule
 * (y 2, height 8.5), so the cut is measured on the icon, not on the rect.
 */
const waveInset = computed(() => {
  const capsuleTop = (2 / 16) * 100;
  const capsuleHeight = (8.5 / 16) * 100;
  return (capsuleTop + (1 - micLevel.value) * capsuleHeight).toFixed(1);
});
</script>

<style scoped lang="scss">
.education-participant-overlay {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  border-radius: inherit;
}

.education-participant-overlay.has-speaking-halo {
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--rk-success) 32%, transparent),
    0 0 18px color-mix(in srgb, var(--rk-success) 28%, transparent),
    0 0 36px color-mix(in srgb, var(--rk-success) 16%, transparent);
}

.education-participant-overlay.is-mobile.has-speaking-halo {
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--rk-success) 32%, transparent),
    0 0 18px color-mix(in srgb, var(--rk-success) 28%, transparent);
}

/* Same frame as the avatar: covers the player, which paints its own black a frame later. */
.education-participant-overlay-mask {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background: var(--rk-bg-camera-off);
  border-radius: inherit;
}

.education-participant-overlay-face {
  position: absolute;
  top: 44%;
  left: 50%;
  z-index: 1;
  display: flex;
  transform: translate(-50%, -50%);
}

.education-participant-overlay-board {
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 5;
  display: grid;
  place-items: center;
  width: 19px;
  height: 19px;
  color: #fff;
  background: rgba(59, 130, 246, 0.92);
  border-radius: 6px;
}

.education-participant-overlay-net {
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 6;
  display: inline-flex;
  color: var(--rk-danger);
}

.education-participant-overlay:has(.education-participant-overlay-board) .education-participant-overlay-net {
  left: 29px;
}

.education-participant-overlay-trophy {
  position: absolute;
  top: 4px;
  right: 4px;
  z-index: 4;
  display: inline-flex;
  gap: 2px;
  align-items: center;
  padding: 2px 4px;
  font-size: var(--rk-fs-xs);
  color: var(--rk-warning);
  background: rgba(0, 0, 0, 0.45);
  border-radius: 8px;
}

.education-participant-overlay-trophy b {
  font-weight: 500;
}

.education-participant-overlay-meta {
  position: absolute;
  bottom: 6px;
  left: 6px;
  z-index: 2;
  display: flex;
  gap: 4px;
  align-items: center;
  max-width: calc(100% - 12px);
  font-size: 11px;
  font-weight: 500;
  color: #fff;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
}

.education-participant-overlay-mic {
  position: relative;
  display: inline-flex;
  flex: none;
  width: 14px;
  height: 14px;
}

.education-participant-overlay-mic :deep(.rk-icon) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.education-participant-overlay-mic :deep(.rk-icon svg) {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
}

/* Same viewBox as IconMic, so the rect is the capsule hole (x 5.5-10.5, y 2-10.5)
   and cannot drift off the outline at any icon size.
   Clipped from the top of the icon; scaling the rect would flatten its round bottom. */
.education-participant-overlay-mic-core {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  transition: clip-path 0.2s ease-out;
}

.education-participant-overlay-mic-core rect {
  fill: var(--rk-success);
}

.education-participant-overlay-name {
  overflow: hidden;

  /* Whole pixels: a fractional line box rounds the text a pixel off the icon's center. */
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.education-participant-overlay-tag {
  flex: none;
  padding: 0 6px;
  font-size: 10px;
  font-style: normal;
  font-weight: 600;
  line-height: 16px;
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 18%, transparent);
  border-radius: 4px;
}

.education-participant-overlay.is-mobile {
  .education-participant-overlay-board {
    top: 4px;
    left: 4px;
    width: 16px;
    height: 16px;
    border-radius: 5px;
  }

  &:has(.education-participant-overlay-board) .education-participant-overlay-net {
    left: 24px;
  }

  .education-participant-overlay-meta {
    bottom: 5px;
    left: 5px;
    gap: 3px;
    max-width: calc(100% - 10px);
  }

  .education-participant-overlay-mic {
    width: 12px;
    height: 12px;
  }

  .education-participant-overlay-name {
    line-height: 14px;
  }

  .education-participant-overlay-tag {
    padding: 0 4px;
    line-height: 14px;
  }
}

.education-participant-overlay-actions {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 6;
  display: flex;
  gap: 4px;
  align-items: center;
  justify-content: center;
  padding: 5px;
  pointer-events: none;
  background: rgba(0, 0, 0, 0.46);
  opacity: 0;
  transition: opacity 0.12s ease;
}

.education-participant-overlay-actions > * {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: rgba(255, 255, 255, 0.78);
  cursor: pointer;
  background: rgba(255, 255, 255, 0.12);
  border: 0;
  border-radius: 6px;
}

:global(:hover > .education-participant-overlay .education-participant-overlay-actions),
:global(:has(:focus-visible) > .education-participant-overlay .education-participant-overlay-actions) {
  pointer-events: auto;
  opacity: 1;
}

:global(:hover > .education-participant-overlay:has(.education-participant-overlay-actions) .education-participant-overlay-meta),
:global(:has(:focus-visible) > .education-participant-overlay:has(.education-participant-overlay-actions) .education-participant-overlay-meta) {
  opacity: 0;
}

/* Only the board button keeps its highlight while on; the others light up on hover. */
.education-participant-overlay-actions > :hover,
.education-participant-overlay-actions > .is-board.is-on {
  color: #fff;
  background: rgba(255, 255, 255, 0.22);
}

.education-participant-placeholder {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 12px;
  overflow: hidden;
}

.education-participant-placeholder-figure {
  display: block;
  width: auto;
  max-width: 88%;
  height: clamp(32px, 48cqh, 58px);
}

.education-participant-placeholder-label {
  max-width: 100%;
  overflow: hidden;
  font-size: clamp(10px, 13cqmin, 14px);
  font-weight: 500;
  color: var(--rk-text-secondary);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@container (min-height: 120px) {
  .education-participant-placeholder:not(.is-mobile) {
    gap: 8px;
  }

  .education-participant-placeholder:not(.is-mobile) .education-participant-placeholder-figure {
    height: clamp(64px, 46cqh, 108px);
  }
}

@container (max-height: 52px) {
  .education-participant-placeholder:not(.is-mobile) .education-participant-placeholder-label {
    display: none;
  }

  .education-participant-placeholder:not(.is-mobile) .education-participant-placeholder-figure {
    height: clamp(22px, 64cqh, 30px);
  }
}

.education-participant-placeholder.is-mobile {
  padding: 0 8px;

  .education-participant-placeholder-figure {
    height: clamp(32px, 36cqw, 58px);
  }

  .education-participant-placeholder-label {
    font-size: clamp(10px, 7cqw, 12px);
  }
}

@container (min-width: 160px) {
  .education-participant-placeholder.is-mobile {
    gap: 8px;
  }

  .education-participant-placeholder.is-mobile .education-participant-placeholder-figure {
    height: clamp(64px, 34.5cqw, 108px);
  }
}
</style>

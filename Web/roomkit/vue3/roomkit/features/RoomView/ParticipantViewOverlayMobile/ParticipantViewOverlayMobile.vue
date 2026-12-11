<template>
  <div
    class="participant-view-overlay participant-view-overlay-mobile"
    :class="{ 'is-speaking': isSpeaking, 'is-pip': inPip }"
  >
    <div
      v-if="showVideoMask"
      class="participant-view-overlay-mask"
      aria-hidden="true"
    >
      <div class="participant-view-overlay-avatar">
        <img
          v-if="participant.avatarUrl"
          class="participant-view-overlay-avatar-img"
          :src="participant.avatarUrl"
          alt=""
          draggable="false"
        >
        <template v-else>
          {{ initial }}
        </template>
      </div>
    </div>

    <button
      v-if="isSelf && participant.cameraStatus === DeviceStatus.On && !isScreenStream"
      class="participant-view-overlay-flip"
      :class="{ 'is-pending': flipPending }"
      type="button"
      :disabled="flipPending"
      :aria-label="t('Device.FlipCamera')"
      @click.stop="emit('flip-camera')"
      @pointerdown.stop
    >
      <IconFlipCamera :size="16" />
    </button>

    <span
      v-if="!inPip && isNetworkPoor"
      class="participant-view-overlay-network"
      aria-hidden="true"
    >
      <i /><i /><i />
    </span>

    <div class="participant-view-overlay-stack">
      <div class="participant-view-overlay-pill">
        <span class="participant-view-overlay-mic" aria-hidden="true">
          <IconMic v-if="isMicOn" :size="14" />
          <IconMicOff v-else :size="14" />
          <svg
            v-if="isSpeaking"
            class="participant-view-overlay-mic-core"
            viewBox="0 0 16 16"
            aria-hidden="true"
            :style="{ clipPath: `inset(${(MIC_CAPSULE_TOP + (1 - micLevel) * MIC_CAPSULE_HEIGHT).toFixed(1)}% 0 0 0)` }"
          >
            <rect x="5.5" y="2" width="5" height="8.5" rx="2.5" />
          </svg>
        </span>

        <span
          v-if="roleLabel"
          class="participant-view-overlay-role-mark"
          :class="isOwner ? 'is-owner' : 'is-admin'"
          role="img"
          :aria-label="roleLabel"
        >
          <IconRoleUser :size="14" />
        </span>

        <span class="participant-view-overlay-name">{{ displayName }}</span>

        <span v-if="isSelf" class="participant-view-overlay-me">{{ t('Participants.Me') }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { DeviceStatus, VideoStreamType } from 'tuikit-atomicx-vue3/room';
import { IconFlipCamera, IconMic, IconMicOff, IconRoleUser, t } from '../../../base';
import { useParticipantStatus } from '../useParticipantStatus';
import { isCameraOff } from '../useParticipantStreams';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';

const props = defineProps<{
  participant: RoomParticipant;
  streamType: VideoStreamType;
  /** From RoomParticipantView's slot: the stream shows no picture. */
  isStreamStopped: boolean;
  /** The camera window on the share page: no signal bars, and a smaller flip. */
  inPip?: boolean;
  /** A camera flip is still running; the flip button stays dimmed until it lands. */
  flipPending?: boolean;
}>();

/* The stage owns the flip: it outlives the tile, which paging remounts, so the front
   camera's mirror setting survives a page turn. */
const emit = defineEmits<{
  'flip-camera': [];
}>();

/** The fill is a viewBox rect of the capsule (y 2, height 8.5 of 16), so the cut is
    measured on the whole icon, in percent. */
const MIC_CAPSULE_TOP = 12.5;
const MIC_CAPSULE_HEIGHT = 53.125;

const {
  displayName,
  initial,
  isSelf,
  isMicOn,
  isSpeaking: isVoiceActive,
  micLevel,
  isOwner,
  roleLabel,
  isNetworkPoor,
} = useParticipantStatus(() => props.participant);

const isScreenStream = computed(() => props.streamType === VideoStreamType.Screen);
/* Camera only: until its first frame lands the tile reads as camera off. Paused keeps the
   last frame (network jitter, a view moving between tiles), so only Stopped falls back. */
const showVideoMask = computed(() => isCameraOff(props)
  || (!isScreenStream.value && props.isStreamStopped));
/* A share tile carries the sharer's volume, but a halo around a desktop says nothing
   about the desktop: their camera tile is where their speaking reads. */
const isSpeaking = computed(() => !isScreenStream.value && isVoiceActive.value);
</script>

<style scoped lang="scss">
/* Phone tile chrome. There is no hover on a phone, so the tile carries no more menu:
   acting on a person happens in the participant list. */
.participant-view-overlay {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: visible;
  pointer-events: none;
  border-radius: inherit;
  transition: box-shadow 0.25s ease-out;
}

/* Speaking: a 2px ring on the edge and a tight glow only. The gallery gap is 4px, so
   a wide glow would merge two neighbours speaking at once into one block. */
.participant-view-overlay.is-speaking {
  box-shadow: 0 0 6px color-mix(in srgb, var(--rk-success) 45%, transparent);
  transition-duration: 0.15s;
}

.rk-root[data-rk-theme='dark'] .participant-view-overlay.is-speaking {
  box-shadow: 0 0 6px color-mix(in srgb, var(--rk-success) 35%, transparent);
}

.participant-view-overlay::after {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  content: '';
  border-radius: inherit;
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--rk-success) 85%, transparent);
  opacity: 0;
  transition: opacity 0.25s ease-out;
}

.participant-view-overlay.is-speaking::after {
  opacity: 1;
  transition-duration: 0.15s;
}

@media (prefers-reduced-motion: reduce) {
  .participant-view-overlay,
  .participant-view-overlay::after {
    transition: none;
  }
}

.participant-view-overlay-mask {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: var(--room-view-tile-bg);
  border-radius: inherit;
}

.participant-view-overlay-avatar {
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  overflow: hidden;
  font-size: 26px;
  font-weight: 600;
  line-height: 1;
  color: var(--rk-avatar-fg);
  background: var(--rk-avatar-bg);
  border-radius: 50%;
}

.participant-view-overlay-avatar-img {
  width: 100%;
  height: 100%;
  pointer-events: none;
  user-select: none;
  object-fit: cover;
}

.participant-view-overlay-flip {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 6;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: #fff;
  pointer-events: auto;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.45);
  border: 0;
  border-radius: 50%;
  -webkit-tap-highlight-color: transparent;
}

.participant-view-overlay-flip:active {
  transform: scale(0.96);
}

.participant-view-overlay-flip.is-pending {
  cursor: default;
  opacity: 0.45;
  transform: none;
}

.participant-view-overlay-network {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 5;
  display: inline-flex;
  gap: 2px;
  align-items: flex-end;
  height: 12px;
  color: #ff453a;
}

.participant-view-overlay-network i {
  display: block;
  width: 3px;
  background: currentcolor;
  border-radius: 1px;
}

.participant-view-overlay-network i:nth-child(1) {
  height: 4px;
}

.participant-view-overlay-network i:nth-child(2) {
  height: 8px;
  opacity: 0.18;
}

.participant-view-overlay-network i:nth-child(3) {
  height: 12px;
  opacity: 0.18;
}

.participant-view-overlay-stack {
  position: absolute;
  bottom: 6px;
  left: 6px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
  max-width: calc(100% - 12px);
}

.participant-view-overlay-pill {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  padding: 2px 6px 2px 4px;
  overflow: hidden;
  color: #fff;
  white-space: nowrap;
  background: rgba(0, 0, 0, 0.45);
  border-radius: 999px;
}

.participant-view-overlay-mic {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  color: #fff;
}

.participant-view-overlay-mic :deep(.rk-icon) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.participant-view-overlay-mic :deep(.rk-icon svg) {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
}

/* Same viewBox as IconMic, so the rect is the capsule hole (x 5.5-10.5, y 2-10.5)
   and cannot drift off the outline at a 14px slot.
   Clipped from the top of the icon; scaling the rect would flatten its round bottom. */
.participant-view-overlay-mic-core {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  transition: clip-path 0.2s ease-out;
}

.participant-view-overlay-mic-core rect {
  fill: #34c759;
}

.participant-view-overlay-name {
  flex: 0 1 auto;
  min-width: 1ch;
  overflow: hidden;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  line-height: 16px;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.participant-view-overlay-role-mark {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  line-height: 0;
  color: #fff;
  border-radius: 50%;
}

.participant-view-overlay-role-mark.is-owner {
  background: var(--rk-brand);
}

.participant-view-overlay-role-mark.is-admin {
  background: var(--rk-warning);
}

.participant-view-overlay-me {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  font-size: var(--rk-fs-xs);
  font-weight: 500;
  line-height: 1;
  color: #fff;
  background: rgba(255, 255, 255, 0.24);
  border-radius: 50%;
}

.participant-view-overlay.is-pip .participant-view-overlay-flip {
  top: 6px;
  left: 6px;
  width: 24px;
  height: 24px;
}

.participant-view-overlay.is-pip .participant-view-overlay-flip :deep(svg) {
  width: 14px;
  height: 14px;
}

.participant-view-overlay.is-pip .participant-view-overlay-avatar {
  width: 48px;
  height: 48px;
  font-size: 18px;
}
</style>

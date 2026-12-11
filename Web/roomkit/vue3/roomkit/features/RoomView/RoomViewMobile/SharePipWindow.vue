<template>
  <div
    class="share-pip-window"
    :class="{ 'is-snapping': isSnapping }"
    role="group"
    :style="positionStyle"
    :aria-label="participantDisplayName(participant)"
    @pointerdown.stop="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerUp"
    @transitionend.self="isSnapping = false"
  >
    <RoomParticipantView
      :key="participant.userId"
      class="share-pip-window-video"
      :participant="participant"
      :stream-type="VideoStreamType.Camera"
      :fill-mode="FillMode.Fill"
      :lazy-load="{ enable: false }"
    >
      <template #participantViewUI="{ isStreamStopped }">
        <slot
          :participant="participant"
          :stream-type="VideoStreamType.Camera"
          :is-stream-stopped="isStreamStopped"
          :in-pip="true"
        />
      </template>
    </RoomParticipantView>
  </div>
</template>

<script setup lang="ts">
/* The camera window that rides on a remote share page. It can be dragged anywhere inside
   the stage and settles on the nearer side edge when released. */
import { computed, ref } from 'vue';
import { FillMode, RoomParticipantView, VideoStreamType } from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { participantDisplayName } from '../../Participants/participantData';

defineProps<{
  participant: RoomParticipant;
}>();

/** Smallest distance the window keeps from the stage edge. */
const EDGE_INSET = 16;

/** Null keeps the window at its top-right corner; a drag pins it to a stage offset. */
const position = ref<{ x: number; y: number } | null>(null);
/** Animates the release onto the side edge; the drag itself follows the finger. */
const isSnapping = ref(false);
let drag: { pointerId: number; offsetX: number; offsetY: number } | null = null;

const positionStyle = computed(() => (position.value
  ? { left: `${position.value.x}px`, top: `${position.value.y}px`, right: 'auto' }
  : {}));

function handlePointerDown(event: PointerEvent) {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return;
  }
  event.preventDefault();
  const pip = event.currentTarget as HTMLElement;
  const rect = pip.getBoundingClientRect();
  drag = { pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
  isSnapping.value = false;
  pip.setPointerCapture(event.pointerId);
}

function handlePointerMove(event: PointerEvent) {
  if (event.pointerId !== drag?.pointerId) {
    return;
  }
  const pip = event.currentTarget as HTMLElement;
  const stage = (pip.offsetParent as HTMLElement).getBoundingClientRect();
  const maxX = stage.width - pip.offsetWidth - EDGE_INSET;
  const maxY = stage.height - pip.offsetHeight - EDGE_INSET;
  position.value = {
    x: Math.max(EDGE_INSET, Math.min(maxX, event.clientX - stage.left - drag.offsetX)),
    y: Math.max(EDGE_INSET, Math.min(maxY, event.clientY - stage.top - drag.offsetY)),
  };
}

/** A released window settles on the nearer side edge and keeps its height. */
function handlePointerUp(event: PointerEvent) {
  if (event.pointerId !== drag?.pointerId) {
    return;
  }
  drag = null;
  if (!position.value) {
    return;
  }
  const pip = event.currentTarget as HTMLElement;
  const stageWidth = (pip.offsetParent as HTMLElement).clientWidth;
  const isLeftHalf = position.value.x + pip.offsetWidth / 2 < stageWidth / 2;
  const x = isLeftHalf ? EDGE_INSET : stageWidth - pip.offsetWidth - EDGE_INSET;
  if (x !== position.value.x) {
    isSnapping.value = true;
    position.value = { x, y: position.value.y };
  }
}
</script>

<style scoped lang="scss">
.share-pip-window {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 13;
  width: 112px;
  aspect-ratio: 9 / 16;
  touch-action: none;
  cursor: grab;
  user-select: none;
  background: var(--room-view-tile-bg);
  isolation: isolate;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
}

.share-pip-window:active {
  cursor: grabbing;
}

.share-pip-window.is-snapping {
  transition: left 220ms var(--rk-ease), top 220ms var(--rk-ease);
}

/* The speaking ring and the camera-off mask inherit their corners from the view. */
.share-pip-window > :deep(.atomicx-participant-view) {
  border-radius: inherit;
}
</style>

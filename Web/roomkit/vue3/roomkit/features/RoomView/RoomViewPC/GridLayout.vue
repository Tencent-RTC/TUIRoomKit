<template>
  <div class="grid-layout">
    <div ref="bodyRef" class="grid-layout-body">
      <div
        class="grid-layout-content"
        :class="{ 'is-center-last': !isPaged }"
        :style="contentStyle"
      >
        <div
          v-for="streamInfo in currentPageStreamList"
          :key="`${streamInfo.participant.userId}_${streamInfo.streamType}`"
          class="grid-layout-tile"
          @dblclick="emit('stream-double-click', streamInfo)"
        >
          <RoomParticipantView
            class="grid-layout-video"
            :class="{ 'is-screen': streamInfo.streamType === VideoStreamType.Screen }"
            :participant="streamInfo.participant"
            :stream-type="streamInfo.streamType"
            :fill-mode="FillMode.Fit"
            :lazy-load="streamInfo.streamType === VideoStreamType.Screen ? { enable: false } : undefined"
          >
            <template #participantViewUI="{ isStreamStopped }">
              <slot
                name="participantViewUI"
                :participant="streamInfo.participant"
                :stream-type="streamInfo.streamType"
                :is-stream-stopped="isStreamStopped"
                tile-role="thumb"
              />
            </template>
          </RoomParticipantView>
        </div>
      </div>

      <div v-if="isPaged" class="grid-layout-pager">
        <button
          class="grid-layout-page-btn"
          type="button"
          :aria-label="t('RoomView.PrevPage')"
          :disabled="currentPageIndex <= 0"
          @click="currentPageIndex -= 1"
        >
          <IconChevron class="grid-layout-page-icon is-prev" :size="14" />
        </button>
        <button
          class="grid-layout-page-btn"
          type="button"
          :aria-label="t('RoomView.NextPage')"
          :disabled="currentPageIndex >= pageCount - 1"
          @click="currentPageIndex += 1"
        >
          <IconChevron class="grid-layout-page-icon is-next" :size="14" />
        </button>
      </div>
    </div>
    <div v-if="isPaged" class="grid-layout-page-ind">
      {{ currentPageIndex + 1 }} / {{ pageCount }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  FillMode,
  RoomParticipantView,
  VideoStreamType,
} from 'tuikit-atomicx-vue3/room';
import { IconChevron, t } from '../../../base';
import { fitTileSize } from '../layoutRules';
import { useParticipantStreams } from '../useParticipantStreams';
import type { StreamInfo } from '../useParticipantStreams';

const emit = defineEmits<{
  'stream-double-click': [streamInfo: StreamInfo];
}>();

const MAX_COLUMN = 3;
const MAX_ROW = 3;
const PAGE_SIZE = MAX_COLUMN * MAX_ROW;
const GAP = 8;
const TILE_RATIO = 16 / 9;

const { participantStreamList } = useParticipantStreams();

const currentPageIndex = ref(0);
const pageCount = computed(() => Math.max(1, Math.ceil(participantStreamList.value.length / PAGE_SIZE)));
const isPaged = computed(() => pageCount.value > 1);
const currentPageStreamList = computed(() =>
  participantStreamList.value.slice(currentPageIndex.value * PAGE_SIZE, (currentPageIndex.value + 1) * PAGE_SIZE),
);

/** A page that empties out moves the viewer back to the last page left. */
watch(pageCount, (count) => {
  currentPageIndex.value = Math.min(currentPageIndex.value, count - 1);
});

const bodyRef = ref<HTMLElement | null>(null);
const bodySize = ref({ width: 0, height: 0 });
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  resizeObserver = new ResizeObserver(([entry]) => {
    bodySize.value = { width: entry.contentRect.width, height: entry.contentRect.height };
  });
  resizeObserver.observe(bodyRef.value as HTMLElement);
});

onUnmounted(() => resizeObserver?.disconnect());

/** The grid is sized to its tiles, so a short last row can center. */
const contentStyle = computed(() => {
  const count = Math.max(1, Math.min(participantStreamList.value.length, PAGE_SIZE));
  const columns = Math.min(Math.ceil(Math.sqrt(count)), MAX_COLUMN);
  const rows = Math.min(Math.ceil(count / columns), MAX_ROW);
  const { width: tileWidth, height: tileHeight } = fitTileSize(
    bodySize.value.width, bodySize.value.height, columns, rows, GAP, TILE_RATIO,
  );
  if (!tileWidth) {
    return {};
  }
  return {
    '--grid-layout-tile-width': `${tileWidth}px`,
    '--grid-layout-tile-height': `${tileHeight}px`,
    'width': `${tileWidth * columns + (columns - 1) * GAP}px`,
    'height': `${tileHeight * rows + (rows - 1) * GAP}px`,
  };
});
</script>

<style scoped lang="scss">
.grid-layout {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 6px;
  overflow: visible;
}

.grid-layout-body {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
}

.grid-layout-content {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  place-content: flex-start;
}

/* A short last row on an unpaged grid sits centered; paged grids keep full rows. */
.grid-layout-content.is-center-last {
  justify-content: center;
}

/* The tile only sets the corners; the participant view rounds its own video to them.
   It must not clip, or the overlay's speaking glow would be cut off. The grid's 8px
   gaps give the glow room to bleed. */
.grid-layout-tile {
  position: relative;
  flex: 0 0 auto;
  width: var(--grid-layout-tile-width);
  height: var(--grid-layout-tile-height);
  background: var(--room-view-tile-bg);
  border-radius: var(--rk-radius-lg);
}

.grid-layout-pager {
  position: absolute;
  inset: 0;
  z-index: 8;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px;
  pointer-events: none;
}

.grid-layout-page-btn {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: #fff;
  pointer-events: none;
  cursor: pointer;
  background: color-mix(in srgb, #000 42%, transparent);
  border: 0;
  border-radius: 50%;
  opacity: 0;
  transform: scale(0.92);
  transition: opacity 0.16s ease, transform 0.16s ease, background 0.15s;
}

.grid-layout:hover .grid-layout-page-btn {
  pointer-events: auto;
  opacity: 1;
  transform: scale(1);
}

.grid-layout-page-btn:hover {
  background: color-mix(in srgb, #000 58%, transparent);
}

.grid-layout:hover .grid-layout-page-btn:disabled {
  pointer-events: none;
  cursor: default;
  opacity: 0.22;
}

.grid-layout-page-icon.is-prev {
  transform: rotate(90deg);
}

.grid-layout-page-icon.is-next {
  transform: rotate(-90deg);
}

/* Lives in the 20px stage gap under the tiles, not on the video. */
.grid-layout-page-ind {
  position: absolute;
  bottom: 0;
  left: 50%;
  z-index: 8;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: max-content;
  height: 20px;
  padding: 0 8px;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: #fff;
  letter-spacing: 0.04em;
  pointer-events: none;
  background: color-mix(in srgb, #000 42%, transparent);
  border-radius: 10px;
  opacity: 0;
  transform: translate(-50%, 100%);
  transition: opacity 0.16s ease;
}

.grid-layout:hover .grid-layout-page-ind {
  opacity: 1;
}
</style>

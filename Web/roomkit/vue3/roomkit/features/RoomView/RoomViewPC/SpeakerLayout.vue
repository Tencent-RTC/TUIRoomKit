<template>
  <div
    class="speaker-layout"
    :class="[isSidebar ? 'is-sidebar' : 'is-cinema', { 'is-strip-collapsed': isSidebar && stripCollapsed }]"
  >
    <div v-if="mainStream" class="speaker-layout-main">
      <div class="speaker-layout-tile speaker-layout-tile-main">
        <RoomParticipantView
          class="speaker-layout-video"
          :class="{ 'is-screen': mainStream.streamType === VideoStreamType.Screen }"
          :participant="mainStream.participant"
          :stream-type="mainStream.streamType"
          :fill-mode="FillMode.Fit"
          :lazy-load="{ enable: false }"
        >
          <template #participantViewUI="{ isStreamStopped }">
            <slot
              name="participantViewUI"
              :participant="mainStream.participant"
              :stream-type="mainStream.streamType"
              :is-stream-stopped="isStreamStopped"
              tile-role="stage"
            />
          </template>
        </RoomParticipantView>
        <!-- Only the right-column strip can be collapsed, and only when it holds tiles. -->
        <button
          v-if="isSidebar && stripStreamList.length"
          type="button"
          class="speaker-strip-rail"
          @click="stripCollapsed = !stripCollapsed"
        >
          <span class="speaker-strip-rail-knob">
            <IconCollapse class="speaker-strip-rail-icon" :size="16" />
          </span>
        </button>
      </div>
    </div>

    <div class="speaker-layout-list">
      <div class="speaker-layout-list-content">
        <div
          v-for="streamInfo in stripStreamList"
          :key="`${streamInfo.participant.userId}_${streamInfo.streamType}`"
          class="speaker-layout-tile"
          @dblclick.capture="handleStripDoubleClick(streamInfo, $event)"
        >
          <RoomParticipantView
            class="speaker-layout-video"
            :class="{ 'is-screen': streamInfo.streamType === VideoStreamType.Screen }"
            :participant="streamInfo.participant"
            :stream-type="streamInfo.streamType"
            :fill-mode="FillMode.Fit"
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
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  FillMode,
  RoomParticipantView,
  VideoStreamType,
} from 'tuikit-atomicx-vue3/room';
import { IconCollapse } from '../../../base';
import { RoomLayoutTemplate } from '../layoutRules';
import { useParticipantStreams } from '../useParticipantStreams';
import type { StreamInfo } from '../useParticipantStreams';

const props = defineProps<{
  layoutTemplate: RoomLayoutTemplate;
  /** The stage picture; the first stream in display order when omitted. */
  stageStream?: StreamInfo | null;
}>();

const emit = defineEmits<{
  'stream-double-click': [streamInfo: StreamInfo];
}>();

const { cameraStreamList, screenStream, participantStreamList } = useParticipantStreams();

const mainStream = computed(() => props.stageStream ?? participantStreamList.value[0] ?? null);

/** The share sits in the strip unless it holds the stage; every camera tile stays in the
    strip, matching AtomicX SpeakerLayout. */
const stripStreamList = computed(() =>
  screenStream.value && mainStream.value?.streamType !== VideoStreamType.Screen
    ? [screenStream.value, ...cameraStreamList.value]
    : cameraStreamList.value,
);

const isSidebar = computed(() => props.layoutTemplate !== RoomLayoutTemplate.CinemaLayout);

/* Collapsing the member strip is this layout's own display state. */
const stripCollapsed = ref(false);

function handleStripDoubleClick(streamInfo: StreamInfo, event: MouseEvent) {
  // Capture runs before a covering whiteboard can stop the click. The more chip
  // still opts out, so opening that menu does not also swap the stage.
  if ((event.target as Element).closest('.participant-view-overlay-more')) {
    return;
  }
  emit('stream-double-click', streamInfo);
}
</script>

<style scoped lang="scss">
.speaker-layout {
  /* The strip size and the thumbnail size are the same few numbers seen from
     different sides, so both layouts read them from here. */
  --speaker-list-width: 200px;
  --speaker-list-padding: 6px;
  --speaker-tile-width: 240px;
  --speaker-tile-height: calc(var(--speaker-tile-width) * 9 / 16);
  --speaker-tile-gap: 8px;
  --speaker-tile-radius: 18px;

  /* Space between the stage and the strip */
  --speaker-stage-gap: 10px;

  /* The strip's width, the gap it leaves and the rail that folds it all move
     together, so they read the same duration and curve. */
  --speaker-strip-motion: 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);

  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* The stage takes whatever the strip leaves and keeps it: the video letterboxes inside
   the box rather than the box being cut down to the video's ratio. */
.speaker-layout-main {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: var(--speaker-list-padding);
  overflow: hidden;
}

.speaker-layout-list {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* The strip centres this block; the block itself scrolls once it outgrows the strip. */
.speaker-layout-list-content {
  display: flex;
  gap: var(--speaker-tile-gap);
  max-width: 100%;
  max-height: 100%;
  scrollbar-width: none;
}

.speaker-layout-list-content::-webkit-scrollbar {
  display: none;
}

/* The tile only sets the corners; the participant view rounds its own video to them.
   It must not clip, or the overlay's speaking glow would be cut off. */
.speaker-layout-tile {
  position: relative;
  flex-shrink: 0;
  background: var(--room-view-tile-bg);
  border-radius: var(--speaker-tile-radius);
}

.speaker-layout-tile-main {
  width: 100%;
  height: 100%;
}

.speaker-layout-tile:not(.speaker-layout-tile-main) {
  width: var(--speaker-tile-width);
  height: var(--speaker-tile-height);
}

/* Knob on the stage's right edge that folds the member strip away. It stays
   invisible until the layout is hovered or the knob is focused. */
.speaker-strip-rail {
  position: absolute;
  top: 50%;

  /* Pinned to the stage tile's right edge, inside the main box's padding. */
  right: 0;
  z-index: 8;
  padding: 0;
  cursor: pointer;
  background: none;
  border: none;
  opacity: 0;
  transition: opacity 0.16s ease;
  transform: translateY(-50%);

  &:hover .speaker-strip-rail-knob {
    background: var(--rk-gray-600);
  }

  &:focus-visible,
  .speaker-layout:hover & {
    opacity: 1;
  }
}

.speaker-strip-rail-knob {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 44px;

  /* Opaque equivalent of the tile's more button over a black video. */
  background: color-mix(in srgb, var(--rk-gray-600) 60%, var(--rk-gray-900));
  border-radius: 8px 0 0 8px;
  transition: background 0.15s;
}

.speaker-strip-rail-icon {
  color: var(--rk-on-accent);
  transition: transform 0.2s;
  transform: rotate(-90deg);

  .speaker-layout.is-strip-collapsed & {
    transform: rotate(90deg);
  }
}

/* Speaker on the side: the strip is pinned right, the main area takes the rest of the row. */
.speaker-layout.is-sidebar {
  /* Strip tiles fill the strip's content box, so their width follows the strip */
  --speaker-tile-width: calc(var(--speaker-list-width) - var(--speaker-list-padding) * 2);

  display: flex;
  flex-wrap: nowrap;
  gap: var(--speaker-stage-gap);
  transition: gap var(--speaker-strip-motion);

  .speaker-layout-list {
    flex-direction: column;

    /* The strip fills the column height but the tiles stay pinned to the top */
    justify-content: flex-start;
    width: var(--speaker-list-width);
    height: 100%;
    transition: width var(--speaker-strip-motion);
  }

  /* The inset lives on the scroller, not on the strip, so a speaking tile's halo has
     somewhere to bleed before the scroller clips it. */
  .speaker-layout-list-content {
    flex-wrap: wrap;
    place-content: flex-start;
    padding: var(--speaker-list-padding);
    overflow-y: auto;
  }

  /* Collapsed: the strip gives its whole width back to the stage in one motion. */
  &.is-strip-collapsed {
    gap: 0;

    .speaker-layout-list {
      width: 0;
      overflow: hidden;
    }
  }
}

/* No folding motion when the user asked for none. */
@media (prefers-reduced-motion: reduce) {
  .speaker-strip-rail,
  .speaker-strip-rail-knob,
  .speaker-strip-rail-icon,
  .speaker-layout.is-sidebar,
  .speaker-layout.is-sidebar .speaker-layout-list {
    transition: none;
  }
}

/* Participants on top: the strip sits across the top, the main area below it. */
.speaker-layout.is-cinema {
  /* Here the strip's height sets the thumbnail size, the way its width does in the
     sidebar, and 16:9 gives the other side. The strip box insets the tiles so a
     speaking tile's halo has somewhere to bleed before the scroller clips it. */
  --speaker-tile-height: 110px;
  --speaker-tile-width: calc(var(--speaker-tile-height) * 16 / 9);
  --speaker-list-height: calc(var(--speaker-tile-height) + var(--speaker-list-padding) * 2);

  display: flex;
  flex-direction: column-reverse;
  gap: var(--speaker-stage-gap);

  .speaker-layout-list {
    flex: 0 0 auto;
    width: 100%;
    height: var(--speaker-list-height);
  }

  /* The inset lives on the scroller so a speaking tile's halo has somewhere to bleed
     before the scroller clips it. */
  .speaker-layout-list-content {
    padding: var(--speaker-list-padding);
    overflow-x: auto;
  }
}
</style>

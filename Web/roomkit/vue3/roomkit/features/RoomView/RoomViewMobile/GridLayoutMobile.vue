<template>
  <div
    class="grid-layout-mobile"
    :class="{ 'is-chrome': chromeVisible }"
    @pointerdown="pagerTap.onPointerDown"
    @pointerup="pagerTap.onPointerUp"
    @pointercancel="pagerTap.onPointerCancel"
  >
    <div
      ref="stageRef"
      class="grid-layout-mobile-body"
    >
      <TUISwiper
        ref="swiperRef"
        v-model="requestedPage"
        :indicator="false"
        :gap="8"
        @change="chromeVisible = isPaged"
      >
        <TUISwiperItem
          v-for="pageView in pageList"
          :key="pageView.page"
        >
          <div class="grid-layout-mobile-page">
            <div
              class="grid-layout-mobile-content"
              :class="{ 'is-fill': pageView.fill, 'is-share-page': pageView.sharePage }"
              :style="tileStyle(pageView)"
              @pointerdown="holdZoomedShare"
            >
              <div
                v-for="(streamInfo, index) in pageView.items"
                :key="`${pageView.page}_${streamInfo.participant.userId}_${streamInfo.streamType}`"
                :ref="(tile) => bindScreenTile(tile as HTMLElement, streamInfo, pageView.page === view.page)"
                class="grid-layout-mobile-tile"
                :class="{
                  'is-centered': pageView.centerLast && index === pageView.items.length - 1,
                  'is-pair-shifted': pageView.centerLastPair && index >= 3,
                  'is-zoomable': pageView.sharePage && streamInfo.streamType === VideoStreamType.Screen,
                }"
              >
                <RoomParticipantView
                  class="grid-layout-mobile-video"
                  :class="{ 'is-screen': streamInfo.streamType === VideoStreamType.Screen }"
                  :participant="streamInfo.participant"
                  :stream-type="streamInfo.streamType"
                  :fill-mode="streamInfo.streamType === VideoStreamType.Screen ? FillMode.Fit : FillMode.Fill"
                  :lazy-load="tileLazyLoad(pageView.page)"
                >
                  <template #participantViewUI="{ isStreamStopped }">
                    <slot
                      name="participantViewUI"
                      :participant="streamInfo.participant"
                      :stream-type="streamInfo.streamType"
                      :is-stream-stopped="isStreamStopped"
                    />
                  </template>
                </RoomParticipantView>
              </div>
            </div>
          </div>
        </TUISwiperItem>
      </TUISwiper>

      <div v-if="isPaged" class="grid-layout-mobile-pager">
        <button
          class="grid-layout-mobile-page-btn"
          type="button"
          :aria-label="t('RoomView.PrevPage')"
          :disabled="view.page <= 0"
          @click="swiperRef?.slideTo(view.page - 1)"
          @pointerdown.stop
        >
          <IconChevron class="grid-layout-mobile-page-icon is-prev" :size="14" />
        </button>
        <button
          class="grid-layout-mobile-page-btn"
          type="button"
          :aria-label="t('RoomView.NextPage')"
          :disabled="view.page >= view.pages - 1"
          @click="swiperRef?.slideTo(view.page + 1)"
          @pointerdown.stop
        >
          <IconChevron class="grid-layout-mobile-page-icon is-next" :size="14" />
        </button>
      </div>
    </div>
    <div v-if="isPaged" class="grid-layout-mobile-page-ind">
      {{ view.page + 1 }} / {{ view.pages }}
    </div>

    <template v-if="view.sharePage && screenStream">
      <div class="grid-layout-mobile-share-who">
        <IconShare :size="12" />
        <span class="grid-layout-mobile-share-who-text">{{ t('RoomView.SharingBy', { name: participantDisplayName(screenStream.participant) }) }}</span>
      </div>

      <!-- Keyed by the sharer, so a new share brings the window back to its corner. -->
      <SharePipWindow v-if="pipParticipant" :key="remoteSharerId" :participant="pipParticipant">
        <template #default="slotProps">
          <slot name="participantViewUI" v-bind="slotProps" />
        </template>
      </SharePipWindow>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  FillMode,
  RoomParticipantView,
  VideoStreamType,
  useLoginState,
} from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { IconChevron, IconShare, TUISwiper, TUISwiperItem, t, usePinchZoom, useTap } from '../../../base';
import { participantDisplayName } from '../../Participants/participantData';
import { useParticipantStreams } from '../useParticipantStreams';
import type { StreamInfo } from '../useParticipantStreams';
import SharePipWindow from './SharePipWindow.vue';
import {
  fitTileSize,
  pageAfterRosterChange,
  paginateMobileStreams,
} from '../layoutRules';
import type { MobilePage } from '../layoutRules';

const props = defineProps<{
  /** Drawing on the share owns its touches: no zoom, no page swipe. */
  shareLocked?: boolean;
  /** Whose camera the share page's corner window shows; no window when omitted. */
  pipParticipant?: RoomParticipant | null;
}>();

const GAP = 4;
/** Width over height of a phone tile. */
const TILE_RATIO = 9 / 16;

const { loginUserInfo } = useLoginState();
const { cameraStreamList, screenStream } = useParticipantStreams();

const requestedPage = ref(0);
const stageRef = ref<HTMLDivElement | null>(null);
const swiperRef = ref<InstanceType<typeof TUISwiper> | null>(null);
const stageSize = ref({ width: 0, height: 0 });
const chromeVisible = ref(false);

/** Empty for no share or a local share; the sharer's id for a remote share. */
const remoteSharerId = computed(() => {
  const sharerId = screenStream.value?.participant.userId ?? '';
  return sharerId === loginUserInfo.value?.userId ? '' : sharerId;
});

function buildPage(page: number) {
  return paginateMobileStreams<StreamInfo>({
    cameras: cameraStreamList.value,
    screen: screenStream.value,
    remoteShare: !!remoteSharerId.value,
    page,
  });
}

const view = computed(() => buildPage(requestedPage.value));
const isPaged = computed(() => view.value.pages > 1);
const pageList = computed(() => Array.from({ length: view.value.pages }, (_, page) => buildPage(page)));

function tileStyle(pageView: MobilePage<StreamInfo>) {
  if (pageView.fill) {
    return {};
  }
  const { width, height } = fitTileSize(stageSize.value.width, stageSize.value.height, pageView.columns, pageView.rows, GAP, TILE_RATIO);
  if (!width) {
    return {};
  }
  return {
    '--grid-layout-mobile-tile-width': `${width}px`,
    '--grid-layout-mobile-gap': `${GAP}px`,
    'gridTemplateColumns': `repeat(${pageView.columns}, ${width}px)`,
    'gridTemplateRows': `repeat(${pageView.rows}, ${height}px)`,
    'gap': `${GAP}px`,
  };
}

/* The current page and its neighbours pull streams, so a swipe never lands on a blank grid.
   Every lazy tile must share the stage as its root: the player keeps one observer, and
   a tile asking for another root drops every tile observed before it. */
function tileLazyLoad(page: number) {
  if (Math.abs(page - view.value.page) > 1) {
    return { enable: true, viewport: stageRef.value ?? undefined };
  }
  return { enable: false };
}

const screenTileRef = ref<HTMLElement | null>(null);

function bindScreenTile(tile: HTMLElement | null, streamInfo: StreamInfo, isCurrentPage: boolean) {
  if (isCurrentPage && streamInfo.streamType === VideoStreamType.Screen) {
    screenTileRef.value = tile;
  }
}

const pinchZoom = usePinchZoom(screenTileRef, {
  enabled: computed(() => view.value.sharePage && !props.shareLocked),
});

watch(remoteSharerId, (next, previous) => {
  // A different remote sharer sends the viewer back to the share page.
  if (next && next !== previous) {
    requestedPage.value = 0;
  }
  pinchZoom.reset();
});

/** Keep the requested page in range, so a page that empties out does not leave a stale index. */
watch(() => view.value.page, (page) => {
  requestedPage.value = page;
});

/** Drawing only happens on the share page, and a share pages away from stops playing. */
watch(() => props.shareLocked, (locked) => {
  if (locked && remoteSharerId.value) {
    requestedPage.value = 0;
  }
});

watch(isPaged, (paged) => {
  if (!paged) {
    chromeVisible.value = false;
  }
});

/** Someone joining nudges the pager into view, so a new page is not missed. */
watch(() => cameraStreamList.value.length, (next, previous) => {
  requestedPage.value = pageAfterRosterChange(previous, next, !!screenStream.value, requestedPage.value);
  if (next === previous + 1) {
    chromeVisible.value = isPaged.value;
  }
});

/* A tap on empty stage shows the pager, and the next one hides it. Any control on the
   stage stops its own pointerdown, so a press on it never toggles the pager. */
const pagerTap = useTap(() => {
  chromeVisible.value = isPaged.value && !chromeVisible.value;
});

/** A zoomed or annotated share takes one finger; the swiper must not turn that into a page change. */
function holdZoomedShare(event: PointerEvent) {
  if (view.value.sharePage && (pinchZoom.isZoomed.value || props.shareLocked)) {
    event.stopPropagation();
  }
}

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  resizeObserver = new ResizeObserver(([entry]) => {
    stageSize.value = { width: entry.contentRect.width, height: entry.contentRect.height };
    pinchZoom.reset();
  });
  resizeObserver.observe(stageRef.value as HTMLElement);
});

onUnmounted(() => resizeObserver?.disconnect());
</script>

<style scoped lang="scss">
.grid-layout-mobile {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 8px;
  overflow: visible;
}

.grid-layout-mobile-body {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.grid-layout-mobile-page {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.grid-layout-mobile-content {
  display: grid;
  place-content: center;
}

/* place-content: center sizes the row to its content, so a lone tile collapsed to
   the mic icon with the camera off. Stretch the one cell to the stage instead. */
.grid-layout-mobile-content.is-fill {
  position: absolute;
  inset: 0;
  grid-template-rows: minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  place-content: stretch;
}

/* The tile only sets the corners; the participant view rounds its own video to them.
   It must not clip, or the overlay's speaking glow would be cut off. */
.grid-layout-mobile-tile {
  position: relative;
  width: 100%;
  height: 100%;
  background: var(--room-view-tile-bg);
  isolation: isolate;
  border-radius: 12px;
}

.grid-layout-mobile-tile.is-centered {
  grid-column: 1 / -1;
  justify-self: center;
  width: var(--grid-layout-mobile-tile-width);
}

/* Half a column plus half a gap moves the last pair to the middle of the 3-column row. */
.grid-layout-mobile-tile.is-pair-shifted {
  width: var(--grid-layout-mobile-tile-width);
  margin-inline-start: calc((var(--grid-layout-mobile-tile-width) + var(--grid-layout-mobile-gap)) / 2);
}

.grid-layout-mobile-content.is-share-page .grid-layout-mobile-tile {
  background: #000;
  border-radius: 12px;
}

/* A zoomed share grows past its cell; clip it to the stage. */
.grid-layout-mobile-content.is-share-page {
  overflow: hidden;
}

/* The browser must not claim the pinch or the pan of a zoomed share. */
.grid-layout-mobile-tile.is-zoomable {
  touch-action: none;
}

.grid-layout-mobile-pager {
  position: absolute;
  inset: 0;
  z-index: 8;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px;
  pointer-events: none;
}

/* Phones have no hover: a tap shows the arrows and the page count, and the next tap hides them. */
.grid-layout-mobile-page-btn {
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
  transition: opacity 0.16s ease, transform 0.16s ease;
  transform: scale(0.92);
}

.grid-layout-mobile.is-chrome .grid-layout-mobile-page-btn {
  pointer-events: auto;
  opacity: 1;
  transform: scale(1);
}

.grid-layout-mobile.is-chrome .grid-layout-mobile-page-btn:disabled {
  pointer-events: none;
  cursor: default;
  opacity: 0.22;
}

.grid-layout-mobile-page-icon.is-prev {
  transform: rotate(90deg);
}

.grid-layout-mobile-page-icon.is-next {
  transform: rotate(-90deg);
}

.grid-layout-mobile-page-ind {
  position: absolute;
  bottom: 8px;
  left: 50%;
  z-index: 8;
  display: flex;
  align-items: center;
  justify-content: center;
  width: max-content;
  height: 20px;
  padding: 0 8px;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: #fff;
  pointer-events: none;
  background: color-mix(in srgb, #000 42%, transparent);
  border-radius: 8px;
  opacity: 0;
  transition: opacity 0.16s ease;
  transform: translateX(-50%);
}

.grid-layout-mobile.is-chrome .grid-layout-mobile-page-ind {
  opacity: 1;
}

.grid-layout-mobile-share-who {
  position: absolute;
  top: auto;
  right: auto;
  bottom: 20px;
  left: 20px;
  z-index: 12;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  width: max-content;
  max-width: calc(100% - 24px);
  height: 22px;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 600;
  line-height: 22px;
  color: rgba(255, 255, 255, 0.78);
  white-space: nowrap;
  pointer-events: none;
  background: rgba(0, 0, 0, 0.45);
  border-radius: 999px;
  transform: none;
}

.grid-layout-mobile-share-who-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>

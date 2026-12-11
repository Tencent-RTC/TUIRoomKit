<template>
  <div class="room-view-mobile">
    <GridLayoutMobile :share-locked="shareLocked" :pip-participant="pipParticipant">
      <template #participantViewUI="slotProps">
        <template v-if="!hideOverlay">
          <ParticipantViewOverlayMobile
            v-if="slotProps.streamType !== VideoStreamType.Screen"
            :participant="slotProps.participant"
            :stream-type="slotProps.streamType"
            :is-stream-stopped="slotProps.isStreamStopped"
            :in-pip="slotProps.inPip"
            :flip-pending="isFlipping"
            @flip-camera="flipCamera"
          />
        </template>
        <slot name="participantViewUI" v-bind="slotProps" />
      </template>
    </GridLayoutMobile>
  </div>
</template>

<script setup lang="ts">
/* The phone stage is always the 9:16 gallery. It takes no layout template: the
   speaker and cinema layouts are desktop-only, and a share gets a page of its own
   inside the gallery instead of switching layouts. Who the share page's corner
   window follows is the host's call, passed in as `pipParticipant`. */
import { VideoStreamType } from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import ParticipantViewOverlayMobile from '../ParticipantViewOverlayMobile/ParticipantViewOverlayMobile.vue';
import GridLayoutMobile from './GridLayoutMobile.vue';
import { useFlipCamera } from '../../Device/useFlipCamera';

defineProps<{
  /** Drops the built-in overlay so a host-supplied participantViewUI replaces it. */
  hideOverlay?: boolean;
  /** Drawing on the share owns its touches: no zoom, no page swipe. */
  shareLocked?: boolean;
  /** Whose camera the share page's corner window shows; no window when omitted. */
  pipParticipant?: RoomParticipant | null;
}>();

/* The stage owns the flip rather than the tile: paging remounts the tile, which would
   forget the front camera's mirror setting. */
const { isFlipping, flipCamera } = useFlipCamera();
</script>

<style scoped lang="scss">
.room-view-mobile {
  /* Tile fill before the first frame lands; the gallery's tiles read it. */
  --room-view-tile-bg: color-mix(in srgb, var(--rk-brand) 1.6%, #f8f7f9);

  position: relative;
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 0;
  overflow: visible;
}

.rk-root[data-rk-theme='dark'] .room-view-mobile {
  --room-view-tile-bg: color-mix(in srgb, var(--rk-brand) 2%, #141414);
}
</style>

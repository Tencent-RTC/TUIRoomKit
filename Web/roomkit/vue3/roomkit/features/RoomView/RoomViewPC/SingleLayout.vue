<template>
  <div class="single-layout">
    <div v-if="stream" class="single-layout-stream">
      <RoomParticipantView
        class="single-layout-video"
        :class="{ 'is-screen': stream.streamType === VideoStreamType.Screen }"
        :participant="stream.participant"
        :stream-type="stream.streamType"
        :fill-mode="stream.streamType === VideoStreamType.Screen ? FillMode.Fit : FillMode.Fill"
        :lazy-load="{ enable: false }"
      >
        <template #participantViewUI="{ isStreamStopped }">
          <slot
            name="participantViewUI"
            :participant="stream.participant"
            :stream-type="stream.streamType"
            :is-stream-stopped="isStreamStopped"
            tile-role="stage"
          />
        </template>
      </RoomParticipantView>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  FillMode,
  RoomParticipantView,
  VideoStreamType,
} from 'tuikit-atomicx-vue3/room';
import { useParticipantStreams } from '../useParticipantStreams';
import type { StreamInfo } from '../useParticipantStreams';

const props = defineProps<{
  /** The one picture to show; the first stream in display order when omitted. */
  stageStream?: StreamInfo | null;
}>();

const { participantStreamList } = useParticipantStreams();

const stream = computed(() => props.stageStream ?? participantStreamList.value[0] ?? null);
</script>

<style scoped lang="scss">
.single-layout {
  position: relative;
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 0;
  padding: 6px;
  overflow: hidden;
  background: var(--room-view-tile-bg);
}

/* Sets the corners only; the participant view rounds its own video to them, and the
   overlay's speaking glow needs the edge left unclipped. */
.single-layout-stream {
  position: relative;
  width: 100%;
  height: 100%;
  background: var(--room-view-tile-bg);
  border-radius: 18px;
}
</style>

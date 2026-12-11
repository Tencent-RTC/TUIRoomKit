<template>
  <TUIButton
    v-if="isShareTile"
    class="annotation-button"
    variant="primary"
    size="sm"
    @click.stop="toggle"
  >
    <template #icon>
      <IconMark :size="16" />
    </template>
    {{ isAnnotationOn ? t('Whiteboard.EndAnnotation') : t('Whiteboard.Annotation') }}
  </TUIButton>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  DeviceStatus,
  VideoStreamType,
  useDeviceState,
  useLoginState,
} from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { IconMark, TUIButton, t } from '../../../base';
import { useWhiteboardState } from '../WhiteboardState';
import type { WhiteboardToolbarApps } from '../WhiteboardState';
import { toastRoomError } from '../../../utils/roomError';

const props = defineProps<{
  participant: RoomParticipant;
  streamType: VideoStreamType;
  toolBarApps?: WhiteboardToolbarApps;
}>();

const { loginUserInfo } = useLoginState();
const { screenStatus } = useDeviceState();
const { isAnnotationOn, startAnnotation, stopAnnotation } = useWhiteboardState();

const isLocal = computed(() => props.participant.userId === loginUserInfo.value?.userId);
/** A local share tile without a real screen share is the local board, whose toolbar stays open. */
const isLocalBoard = computed(() => isLocal.value && screenStatus.value === DeviceStatus.Off);
const isShareTile = computed(() => props.streamType === VideoStreamType.Screen && !isLocalBoard.value);

function toggle() {
  const isStopping = isAnnotationOn.value;
  const run = isStopping
    ? stopAnnotation()
    : startAnnotation(props.toolBarApps ? { toolBarApps: props.toolBarApps } : undefined);
  run.catch((error: unknown) => {
    console.warn('[AnnotationButton] toggle annotation failed:', error);
    toastRoomError(error, { fallback: isStopping ? 'Whiteboard.AnnotationStopFailed' : 'Whiteboard.AnnotationStartFailed' });
  });
}
</script>

<style scoped lang="scss">
/* Same height and color as the "sharing screen" badge on the opposite corner of the share
   tile. Annotating shows only in the label, not in a pressed look. */
.rk-btn.annotation-button {
  gap: 4px;
  height: 28px;
  padding: 0 12px 0 10px;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  line-height: 1;
  color: var(--rk-on-accent, #fff);
  white-space: nowrap;
  pointer-events: auto;
  background: color-mix(in srgb, var(--rk-brand) 92%, transparent);
  border: none;
  border-radius: 999px;

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--rk-brand) 82%, #000);
  }
}
</style>

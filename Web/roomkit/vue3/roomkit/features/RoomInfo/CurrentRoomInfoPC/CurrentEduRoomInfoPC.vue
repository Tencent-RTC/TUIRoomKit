<template>
  <!-- Offset 5 drops the card onto the topbar's bottom edge (34px chip in a 44px bar). -->
  <TUIPopover v-model:open="isOpen" placement="bottom-start" :offset="5" unstyled>
    <div
      class="edu-room-info"
      :class="{ 'is-open': isOpen }"
      role="button"
      tabindex="0"
      :aria-label="t('Education.Info.Sheet')"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
    >
      <IconInfo class="edu-room-info-mark" :size="14" />
      <span class="edu-room-info-title" :title="displayRoomName">{{
        displayRoomName
      }}</span>
      <span v-if="elapsedTime" class="edu-room-info-time" :title="t('RoomInfo.Duration')">{{
        elapsedTime
      }}</span>
      <IconChevron class="edu-room-info-caret" :size="12" />
    </div>

    <template #content>
      <EduRoomInfoCard :share-link="shareLink" />
    </template>
  </TUIPopover>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  IconChevron,
  IconInfo,
  TUIPopover,
  t,
} from '../../../base';
import { useEduClassTimer, useRoomIdentity } from './useRoomInfo';
import EduRoomInfoCard from './EduRoomInfoCard.vue';

/**
 * Education classroom info chip and card: the chip carries an info mark and a
 * class timer, and the card shows the five class rows (title / time / length /
 * room id / room link) with hover copy buttons, per the design. The meeting
 * variant stays `CurrentRoomInfoPC`.
 */
defineProps<{ shareLink: string }>();

const isOpen = ref(false);
const { roomId, displayRoomName } = useRoomIdentity();

/* Class timer shared with the Mobile chip: a booked class counts from the
   booked start, so an early entry shows no timer until the booked time
   arrives. */
const elapsedTime = useEduClassTimer();

watch(roomId, () => {
  isOpen.value = false;
});
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as mixins;

/* Classroom chip: no hover plate, only a slight fade, per the design. */
.edu-room-info {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  max-width: min(460px, 42vw);
  height: 34px;
  padding: 0 4px;
  color: var(--rk-text-primary);
  cursor: pointer;
  user-select: none;
  background: transparent;
  outline: none;
  transition: opacity 0.15s;
}

.edu-room-info:hover {
  opacity: 0.88;
}

.edu-room-info.is-open {
  opacity: 1;
}

.edu-room-info-mark {
  flex-shrink: 0;
  color: var(--rk-brand);
}

.edu-room-info-title {
  @include mixins.ellipsis;

  min-width: 0;
  max-width: 200px;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  letter-spacing: -0.01em;
}

.edu-room-info-time {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  padding-left: 10px;
  margin-left: 2px;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--rk-text-primary);
  letter-spacing: 0.02em;
  border-left: 1px solid var(--rk-border-strong);
}

.edu-room-info-caret {
  @include mixins.caret;
}

.edu-room-info.is-open .edu-room-info-caret {
  @include mixins.caret-open;
}

.rk-root[data-rk-theme='light'] .edu-room-info.is-open .edu-room-info-caret {
  color: var(--rk-brand);
}

@media (prefers-reduced-motion: reduce) {
  .edu-room-info {
    transition: none;
  }
}
</style>

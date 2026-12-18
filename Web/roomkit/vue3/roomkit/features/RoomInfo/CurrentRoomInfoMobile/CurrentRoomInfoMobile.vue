<template>
  <div
    class="current-room-info-mobile"
    :class="{ 'is-open': isOpen }"
    role="button"
    tabindex="0"
    :aria-label="t('RoomInfo.Details')"
    aria-haspopup="dialog"
    :aria-expanded="isOpen"
    @click="isOpen = !isOpen"
    @keydown.enter.prevent="isOpen = !isOpen"
    @keydown.space.prevent="isOpen = !isOpen"
  >
    <span class="current-room-info-mobile-title">{{ displayRoomName }}</span>
    <span class="current-room-info-mobile-time">{{ elapsedTime }}</span>
    <IconChevron class="current-room-info-mobile-caret" :size="11" />
  </div>

  <TUIPopup v-model:open="isOpen" height="auto">
    <template #header>
      <div class="room-info-sheet-head">
        <div class="room-info-sheet-name">
          {{ displayRoomName }}
        </div>
        <div class="room-info-sheet-divider" />
      </div>
    </template>

    <div class="room-info-sheet-fields">
      <div class="room-info-sheet-row">
        <span class="room-info-sheet-label">{{ t('RoomInfo.Host') }}</span>
        <span class="room-info-sheet-value">{{ ownerName }}</span>
      </div>
      <div v-for="field in fields" :key="field.key" class="room-info-sheet-row">
        <span class="room-info-sheet-label">{{ field.label }}</span>
        <span class="room-info-sheet-value" :title="field.raw">{{ field.raw || '—' }}</span>
        <TUICopyButton
          v-if="field.raw"
          class="room-info-sheet-copy"
          :copied="copiedKeys.has(field.key)"
          size="lg"
          tone="brand"
          :aria-label="t('RoomInfo.Copy', { field: field.label })"
          @click="copyField(field.key, field.raw)"
        />
      </div>
    </div>
    <p v-if="isCopyFailed" class="room-info-sheet-error" role="alert">
      {{ t('RoomInfo.CopyFailed') }}
    </p>

    <template #footer>
      <div class="room-info-sheet-footer">
        <TUIButton
          class="room-info-sheet-invite"
          :class="{ 'is-copied': copiedKeys.has('invitation') }"
          variant="primary"
          size="lg"
          block
          :icon="copiedKeys.has('invitation') ? IconCheck : undefined"
          :disabled="!roomId"
          @click="copyInvitation"
        >
          {{ t(copiedKeys.has('invitation') ? 'RoomInfo.Copied' : 'RoomInfo.Invitation') }}
        </TUIButton>
      </div>
    </template>
  </TUIPopup>
</template>

<script setup lang="ts">
import { ref, toRef, watch } from 'vue';
import { IconCheck, IconChevron, TUIButton, TUICopyButton, TUIPopup, t } from '../../../base';
import { useMeetingInfo, useRoomElapsed } from '../CurrentRoomInfoPC/useRoomInfo';

const props = defineProps<{
  shareLink: string;
  roomName?: string;
}>();

const isOpen = ref(false);
const {
  roomId,
  displayRoomName,
  ownerName,
  fields,
  copiedKeys,
  isCopyFailed,
  copyField,
  copyInvitation,
} = useMeetingInfo(toRef(props, 'shareLink'), toRef(props, 'roomName'));
const elapsedTime = useRoomElapsed();

watch(roomId, () => {
  isOpen.value = false;
});
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as mixins;

/* The chip sits flush with the topbar's 16px inset; the negative margin keeps the
   text aligned while the pressed tint still has room around it. */
.current-room-info-mobile {
  display: inline-flex;
  flex: 0 1 auto;
  gap: 7px;
  align-items: center;
  min-width: 0;
  padding: 4px 6px;
  margin-left: -6px;
  color: var(--rk-text-primary);
  cursor: pointer;
  user-select: none;
  border-radius: 8px;
  outline: none;
}

.current-room-info-mobile:active {
  background: var(--rk-bg-hover);
}

.current-room-info-mobile-title {
  @include mixins.ellipsis;

  min-width: 0;
  font-size: var(--rk-fs-md);
  font-weight: 600;
}

.current-room-info-mobile-time {
  flex-shrink: 0;
  padding-left: 7px;
  font-size: var(--rk-fs-md);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--rk-text-secondary);
  border-left: 1px solid color-mix(in srgb, var(--rk-text-primary) 22%, transparent);
}

.current-room-info-mobile-caret {
  @include mixins.caret;
}

.current-room-info-mobile.is-open .current-room-info-mobile-caret {
  transform: rotate(180deg);
}

.room-info-sheet-head {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-width: 0;
  padding-top: 4px;
}

.room-info-sheet-name {
  @include mixins.ellipsis;

  font-size: 16px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--rk-text-primary);
  text-align: center;
}

.room-info-sheet-divider {
  height: 1px;
  background: color-mix(in srgb, var(--rk-text-primary) 6%, transparent);
}

/* Label, value and copy share one column grid so every value starts on the same line. */
.room-info-sheet-fields {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr) 26px;
  column-gap: 16px;
}

.room-info-sheet-row {
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
  align-items: center;
  min-height: 42px;
  font-size: var(--rk-fs-lg);
  line-height: 1.2;
}

.room-info-sheet-label {
  grid-column: 1;
  color: var(--rk-text-secondary);
  white-space: nowrap;
}

.room-info-sheet-value {
  @include mixins.ellipsis;

  grid-column: 2;
  min-width: 0;
  color: var(--rk-text-primary);
}

.room-info-sheet-copy {
  grid-column: 3;
}

.room-info-sheet-error {
  margin: 4px 0 0;
  font-size: var(--rk-fs-sm);
  color: var(--rk-danger);
}

.room-info-sheet-footer {
  padding: 16px 16px 14px;
}

/* TUIButton has no success tone; the selector has to outrank its sticky touch :hover. */
.room-info-sheet-footer .room-info-sheet-invite.is-copied:not(:disabled) {
  color: var(--rk-success);
  background: var(--rk-success-soft);
  border-color: transparent;
}
</style>

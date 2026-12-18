<template>
  <TUIPopover v-model:open="isOpen" placement="bottom-start" :offset="6" unstyled>
    <div
      class="current-room-info"
      :class="{ 'is-open': isOpen, 'is-narrow': narrow }"
      role="button"
      tabindex="0"
      :aria-label="t('RoomInfo.Details')"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
    >
      <span class="current-room-info-title" :title="displayRoomName">{{
        displayRoomName
      }}</span>
      <span class="current-room-info-time" :title="t('RoomInfo.Duration')">{{
        elapsedTime
      }}</span>
      <IconChevron class="current-room-info-caret" :size="12" />
    </div>
    <template #content>
      <section
        class="room-info-card"
        :class="{ 'is-narrow': narrow }"
        role="dialog"
        :aria-label="t('RoomInfo.Details')"
      >
        <header class="room-info-card-header">
          <h2 :title="displayRoomName">
            {{ displayRoomName }}
          </h2>
          <TUIIconButton class="room-info-card-close" :aria-label="t('RoomInfo.Close')" @click="isOpen = false">
            <IconClose :size="12" />
          </TUIIconButton>
        </header>
        <div class="room-info-card-body">
          <div class="room-info-card-fields">
            <div
              v-for="field in fields"
              :key="field.key"
              class="room-info-card-field"
            >
              <span class="room-info-card-label">{{ field.label }}</span>
              <span
                class="room-info-card-value"
                :class="field.key === 'link' ? 'link' : 'num'"
                :title="field.raw"
              >{{ field.value || '—' }}</span>
              <TUICopyButton
                v-if="field.raw"
                class="room-info-card-icon"
                :copied="copiedKeys.has(field.key)"
                :aria-label="t('RoomInfo.Copy', { field: field.label })"
                :title="t('RoomInfo.Copy', { field: field.label })"
                @click="copyField(field.key, field.raw)"
              />
            </div>
          </div>
          <div class="room-info-card-host">
            <TUIAvatar :src="owner?.avatarUrl" :alt="owner?.userName || owner?.userId" :size="22" />
            <div class="room-info-card-host-info">
              <div class="room-info-card-host-name" :title="ownerName">
                {{ ownerName }}
              </div>
              <div class="room-info-card-host-label">
                {{ t('RoomInfo.Host') }}
              </div>
            </div>
          </div>
          <button
            class="room-info-card-copy"
            :class="{ 'is-copied': copiedKeys.has('invitation') }"
            type="button"
            :disabled="!roomId"
            @click="copyInvitation"
          >
            <IconCheck
              v-if="copiedKeys.has('invitation')"
              :key="'check-invitation'"
              class="room-info-card-check"
              :size="12"
            />
            <IconCopy v-else :key="'copy-invitation'" :size="12" />
            <span class="room-info-card-button-label">{{
              t(copiedKeys.has('invitation') ? 'RoomInfo.Copied' : 'RoomInfo.Invitation')
            }}</span>
          </button>
          <p v-if="isCopyFailed" class="room-info-card-error" role="alert">
            {{ t('RoomInfo.CopyFailed') }}
          </p>
          <span class="room-info-card-announcement" role="status">{{
            copiedKeys.size ? t('RoomInfo.Copied') : ''
          }}</span>
        </div>
      </section>
    </template>
  </TUIPopover>
</template>

<script setup lang="ts">
import { ref, toRef, watch } from 'vue';
import {
  IconCheck,
  IconChevron,
  IconClose,
  IconCopy,
  TUIAvatar,
  TUICopyButton,
  TUIIconButton,
  TUIPopover,
  t,
} from '../../../base';
import { useMeetingInfo, useRoomElapsed } from './useRoomInfo';

const props = defineProps<{
  shareLink: string;
  narrow?: boolean;
}>();

const isOpen = ref(false);
const {
  roomId,
  displayRoomName,
  owner,
  ownerName,
  fields,
  copiedKeys,
  isCopyFailed,
  copyField,
  copyInvitation,
} = useMeetingInfo(toRef(props, 'shareLink'));
const elapsedTime = useRoomElapsed();

watch(roomId, () => {
  isOpen.value = false;
});
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as mixins;

/* Light bar + compact card measured from pre-conference.html .info-chip / .info-card. */
.current-room-info {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  max-width: 460px;
  height: 24px;
  padding: 0 8px;
  color: var(--rk-text-primary);
  cursor: pointer;
  user-select: none;
  background: transparent;
  border-radius: 8px;
  outline: none;
  transition: background 0.15s;
}

.current-room-info:hover,
.current-room-info.is-open {
  background: var(--rk-bg-hover);
}

.current-room-info:active {
  background: var(--rk-option-hover);
}

.current-room-info-title {
  @include mixins.ellipsis;

  min-width: 0;
  max-width: 220px;
  font-size: var(--rk-fs-md);
  font-weight: 600;
  letter-spacing: -0.01em;
}

.current-room-info-time {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--rk-text-secondary);
  letter-spacing: 0.02em;
}

.current-room-info-caret {
  @include mixins.caret;
}

.current-room-info.is-open .current-room-info-caret {
  @include mixins.caret-open;
}

.rk-root[data-rk-theme='light'] .current-room-info.is-open .current-room-info-caret {
  color: var(--rk-brand);
}

.current-room-info.is-narrow {
  max-width: 210px;
  height: 32px;
  padding: 0 8px 0 10px;
}

.current-room-info.is-narrow .current-room-info-title {
  max-width: 110px;
  font-size: var(--rk-fs-sm);
}

.room-info-card {
  display: flex;
  flex-direction: column;
  width: 256px;
  max-width: min(256px, calc(100vw - 40px));

  /* An unstyled popover does not scroll, so the card also honours the height the float allows. */
  max-height: min(440px, calc(100vh - 140px), var(--rk-float-max, 440px));
  overflow: hidden;
  font-size: var(--rk-fs-lg);
  line-height: normal;
  color: var(--rk-text-primary);
  letter-spacing: -0.005em;
  pointer-events: auto;
  background: var(--rk-bg-surface);
  border-radius: var(--rk-radius-md);
  box-shadow: var(--rk-shadow-pop);
  transform-origin: top left;
  animation: room-info-enter 260ms cubic-bezier(0.22, 1.12, 0.36, 1);
}

.room-info-card.is-narrow {
  width: 280px;
}

.room-info-card-header {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
  align-items: flex-start;
  padding: 10px 10px 0;
}

.room-info-card h2 {
  display: -webkit-box;
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  line-height: 16px;
  -webkit-line-clamp: 2;
  letter-spacing: -0.012em;
  -webkit-box-orient: vertical;
}

.room-info-card-close {
  margin: -1px -6px 0 0;
}

.room-info-card-body {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 10px;
  overflow-y: auto;
  scrollbar-width: thin;
}

.room-info-card-fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.room-info-card-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 20px;
  gap: 2px 6px;
  align-items: center;
  min-width: 0;
}

.room-info-card-label {
  grid-area: 1 / 1;
  font-size: var(--rk-fs-xs);
  font-weight: 500;
  line-height: 13px;
  color: var(--rk-text-tertiary);
  letter-spacing: 0.01em;
}

.room-info-card-value {
  @include mixins.ellipsis;

  grid-area: 2 / 1;
  min-width: 0;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  line-height: 16px;
}

.room-info-card-value.num {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

.room-info-card-value.link {
  font-weight: 400;
  color: var(--rk-text-secondary);
  letter-spacing: 0;
}

.room-info-card-icon {
  grid-area: 2 / 2;
  justify-self: end;
  margin: -4px 0;
}

.room-info-card-field:hover .room-info-card-icon:not(.is-copied, :hover) {
  color: var(--rk-text-secondary);
}

.room-info-card-host {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 10px 0;
  margin: 10px -10px 0;
  border-top: 1px solid var(--rk-border);
}

.room-info-card-host-info {
  flex: 1;
  min-width: 0;
}

.room-info-card-host-name {
  @include mixins.ellipsis;

  font-size: var(--rk-fs-sm);
  font-weight: 500;
  line-height: 15px;
}

.room-info-card-host-label {
  font-size: var(--rk-fs-xs);
  font-weight: 400;
  line-height: 13px;
  color: var(--rk-text-tertiary);
}

.room-info-card-copy {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 28px;
  padding: 0;
  margin-top: 10px;
  font-family: inherit;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  color: color-mix(in srgb, var(--rk-brand) 82%, var(--rk-text-primary));
  letter-spacing: -0.005em;
  cursor: pointer;
  background: var(--rk-brand-soft);
  border: none;
  border-radius: 8px;
  transition:
    background 0.15s,
    transform 0.1s,
    color 0.15s;
}

.room-info-card-button-label {
  min-width: 6em;
  text-align: center;
}

.room-info-card-copy:hover {
  background: color-mix(in srgb, var(--rk-brand) 22%, transparent);
}

.room-info-card-copy:active {
  transform: scale(0.985);
}

.room-info-card-copy.is-copied {
  color: var(--rk-success);
  background: var(--rk-success-soft);
}

.room-info-card-copy:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.room-info-card-copy:focus-visible {
  @include mixins.focus-ring;
}

.room-info-card-check {
  animation: ic-pop 0.26s cubic-bezier(0.22, 1.3, 0.36, 1);
}

.room-info-card-error {
  margin: 8px 0 0;
  font-size: var(--rk-fs-sm);
  color: var(--rk-danger);
}

.room-info-card-announcement {
  @include mixins.visually-hidden;
}

@keyframes ic-pop {
  from {
    opacity: 0;
    transform: scale(0.6);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes room-info-enter {
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.97);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .room-info-card,
  .room-info-card-check {
    animation: none;
  }

  .current-room-info {
    transition: none;
  }

  .room-info-card-copy:active {
    transform: none;
  }
}
</style>

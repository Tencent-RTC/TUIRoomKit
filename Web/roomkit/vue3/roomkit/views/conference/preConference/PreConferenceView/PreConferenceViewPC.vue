<template>
  <RoomKitProvider class="preconference-root">
    <div
      ref="viewRef"
      class="preconference-view"
      :class="{
        'is-compact': compact,
        'is-preview-open': compact && previewOpen,
      }"
    >
      <Topbar
        :user-name="displayUserName"
        :user-id="loginUserInfo?.userId"
        :avatar-url="displayAvatarUrl"
        :compact="compact"
        :preview-open="previewOpen"
        @logout="emit('logout')"
        @open-preview="previewOpen = true"
      />
      <div v-if="faultBannerKey" class="pre-fault-banner">
        <IconAlertCircle :size="14" />
        <span>{{ t(faultBannerKey) }}</span>
      </div>
      <main class="pre-main">
        <div
          v-if="compact && previewOpen"
          class="preview-backdrop"
          @click="closePreview"
        />
        <div class="pre-grid">
          <section
            class="preview-card"
            :aria-label="t('Preconference.PreviewRegion')"
          >
            <div
              class="preview-compact-close"
              role="button"
              tabindex="0"
              :aria-label="t('Preconference.ClosePreview')"
              @click="closePreview"
              @keydown.enter.prevent="closePreview"
              @keydown.space.prevent="closePreview"
            >
              <IconClose :size="12" />
            </div>
            <slot name="preview">
              <LocalPreview
                v-if="!compact || previewOpen"
                @banner-change="faultBannerKey = $event"
              />
            </slot>
            <slot name="devices" />
          </section>
          <div class="join-side">
            <div
              class="join-stack"
              :class="{ 'is-refresh-return': showRefreshReturn }"
            >
              <JoinCard
                v-model:room-id="roomInput"
                @create="emit('create')"
                @schedule="openSchedule()"
                @join="emit('join', $event)"
              />
              <section
                class="refresh-return-card"
                :aria-label="t('RefreshReturn.Title')"
              >
                <div class="refresh-return-head">
                  <div class="refresh-return-icon" aria-hidden="true">
                    <IconRefresh :size="20" />
                  </div>
                  <div class="refresh-return-body">
                    <div class="refresh-return-title">
                      {{ t('RefreshReturn.Title') }}
                    </div>
                    <div class="refresh-return-sub">
                      {{ t('RefreshReturn.Subtitle') }}
                    </div>
                  </div>
                </div>
                <div class="refresh-return-actions">
                  <button
                    type="button"
                    class="refresh-return-btn"
                    @click="dismissRefreshReturn"
                  >
                    {{ t('RefreshReturn.Cancel') }}
                  </button>
                  <button
                    type="button"
                    class="refresh-return-btn is-primary"
                    @click="emit('join', props.resumeRoomId!)"
                  >
                    {{ t('RefreshReturn.Confirm') }}
                  </button>
                </div>
              </section>
            </div>
            <ScheduledListPC
              @join="emit('join', $event)"
              @edit="openSchedule($event)"
            />
          </div>
        </div>
      </main>
      <SchedulePanel
        :load-contact-list="loadContactList"
        v-model:open="scheduleOpen"
        :user-name="displayUserName"
        :meeting="editingMeeting"
        @scheduled="editingMeeting = undefined"
      />
    </div>
  </RoomKitProvider>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useLoginState } from 'tuikit-atomicx-vue3/room';
import type { RoomInfo } from 'tuikit-atomicx-vue3/room';
import {
  IconAlertCircle,
  IconClose,
  IconRefresh,
  RoomKitProvider,
  t,
} from '../../../../base';
import ScheduledListPC from '../../../../features/Schedule/ScheduledListPC/ScheduledListPC.vue';
import SchedulePanel from '../../../../features/Schedule/SchedulePanel/SchedulePanel.vue';
import { useRoomKitState } from '../../../../core';
import { useContactLoader } from '../../../../features/Participants/contactData';
import LocalPreview from './LocalPreview.vue';
import JoinCard from './JoinCard.vue';
import Topbar from './Topbar.vue';

const COMPACT_WIDTH = 950;

const props = defineProps<{
  defaultRoomId?: string;
  resumeRoomId?: string;
}>();

const emit = defineEmits<{
  create: [];
  join: [roomId: string, password?: string];
  logout: [];
  resumeDismiss: [];
}>();

const { contactList } = useRoomKitState();
const loadContactList = useContactLoader(contactList);
const { loginUserInfo } = useLoginState();
const displayUserName = computed(() =>
  loginUserInfo.value?.userName || loginUserInfo.value?.userId || '',
);
const displayAvatarUrl = computed(() => loginUserInfo.value?.avatarUrl || '');

const showRefreshReturn = computed(() => Boolean(props.resumeRoomId));
const roomInput = ref(props.defaultRoomId || '');

function dismissRefreshReturn() {
  roomInput.value = '';
  emit('resumeDismiss');
}

const viewRef = ref<HTMLElement>();
const compact = ref(false);
const previewOpen = ref(false);
const scheduleOpen = ref(false);
const editingMeeting = ref<RoomInfo>();
const faultBannerKey = ref<string>();
let resizeObserver: ResizeObserver | undefined;

function syncCompact() {
  void nextTick(() => {
    const width = viewRef.value?.offsetWidth ?? 0;
    compact.value = width > 0 && width < COMPACT_WIDTH;
    if (!compact.value) {
      previewOpen.value = false;
    }
  });
}

function closePreview() {
  previewOpen.value = false;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && previewOpen.value) {
    closePreview();
  }
}

onMounted(() => {
  if (viewRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncCompact);
    resizeObserver.observe(viewRef.value);
    syncCompact();
  }
  document.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  document.removeEventListener('keydown', onKeydown);
});

function openSchedule(meeting?: RoomInfo) {
  editingMeeting.value = meeting;
  scheduleOpen.value = true;
}
</script>

<style scoped lang="scss">
.preconference-root {
  height: 100%;
  min-height: 0;
}

.preconference-root :deep(.rk-root-slot) {
  height: 100%;
}

.preconference-view {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: var(--rk-bg-page);
  container-type: size;
}

[role='button']:focus-visible {
  outline: 2px solid var(--rk-brand);
  outline-offset: 3px;
}

.pre-fault-banner {
  position: absolute;
  top: 76px;
  right: 40px;
  left: 40px;
  z-index: 20;
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  padding: 10px 14px;
  margin: 0;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  line-height: 1.45;
  color: #c24141;
  background: color-mix(in srgb, var(--rk-danger) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--rk-danger) 30%, transparent);
  border-radius: 12px;
}

:global(.rk-root[data-rk-theme='dark'] .pre-fault-banner) {
  color: var(--rk-text-primary);
}

.pre-main {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  width: 100%;
  min-width: 0;
  min-height: 0;
  padding: 8px 40px 32px;
  overflow: hidden auto;
}

.preview-backdrop {
  position: absolute;
  inset: 0;
  z-index: 98;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.45);
}

/* Card ratio matches the education lobby (PreclassPC .preclass-lobby). */
.pre-grid {
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: minmax(0, 1fr) minmax(440px, 1.1fr);
  gap: 24px;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  max-width: 1240px;
  height: min(700px, 100%);
  min-height: 520px;
  margin-block: auto;
}

.preview-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  min-height: 400px;
  padding: 20px;
  overflow: hidden;
  background: var(--rk-bg-surface);
  border-radius: var(--rk-radius-xl);
}

.preview-compact-close {
  display: none;
}

.join-side {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 440px;
  min-height: 0;
  overflow: hidden;
}

.join-stack {
  display: grid;
  flex: none;
}

.join-stack > :deep(.join-card),
.join-stack > :deep(.refresh-return-card) {
  grid-area: 1 / 1;
}

.join-stack.is-refresh-return > :deep(.join-card) {
  pointer-events: none;
  visibility: hidden;
}

.join-stack:not(.is-refresh-return) > :deep(.refresh-return-card) {
  pointer-events: none;
  visibility: hidden;
}

.preconference-root[data-rk-theme='dark'] :deep(.join-form .join-submit:disabled) {
  background: var(--rk-bg-muted);
}

.is-compact .pre-main {
  justify-content: flex-start;
  padding: 2% 5% 3%;
}

.is-compact .pre-grid {
  flex: none;
  grid-template-rows: auto;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  max-width: 100%;
  height: auto;
  min-height: 0;
}

.is-compact .preview-card {
  display: none;
  min-height: 0;
}

.is-compact .join-side {
  min-width: 0;
  overflow: visible;
}

.is-preview-open .preview-card {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 99;
  display: flex;
  width: calc(100% - 80px);
  max-width: 480px;
  max-height: calc(100% - 80px);
  overflow-y: auto;
  transform: translate(-50%, -50%);
}

.is-preview-open :deep(.video-preview) {
  min-height: 200px;
}

.is-preview-open .preview-compact-close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: var(--rk-bg-hover);
  border-radius: 8px;
}

@media (width <= 520px) {
  .pre-main,
  .is-compact .pre-main {
    padding: 12px 16px 24px;
  }
}

@media (width <= 1548px) {
  .pre-grid {
    width: 100%;
    max-width: 1102px;
  }
}

.refresh-return-card {
  display: flex;
  flex-direction: column;
  gap: 18px;
  align-items: center;
  align-self: stretch;
  justify-content: center;
  width: 100%;
  min-height: 0;
  padding: 20px 22px;
  color: var(--rk-text-primary);
  background: var(--rk-bg-surface);
  border-radius: var(--rk-radius-xl);
}

.refresh-return-head {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.refresh-return-icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 14%, transparent);
  border-radius: 10px;
}

.refresh-return-body {
  min-width: 0;
  text-align: center;
}

.refresh-return-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--rk-text-primary);
}

.refresh-return-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--rk-text-tertiary);
}

.refresh-return-actions {
  display: flex;
  gap: 10px;
  width: 100%;
}

.refresh-return-btn {
  flex: 1;
  height: 44px;
  font-size: 13px;
  font-weight: 600;
  color: var(--rk-text-primary);
  cursor: pointer;
  background: var(--rk-bg-muted);
  border: none;
  border-radius: 10px;
  transition:
    background-color var(--rk-duration) var(--rk-ease),
    filter var(--rk-duration) var(--rk-ease);
}

.refresh-return-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--rk-text-primary) 10%, transparent);
}

.refresh-return-btn.is-primary {
  color: var(--rk-on-accent);
  background: var(--rk-brand);
}

.refresh-return-btn.is-primary:hover:not(:disabled) {
  background: var(--rk-brand);
  filter: brightness(1.06);
}

/* stylelint-disable-next-line no-descending-specificity -- Kept in its original order so the cascade stays unchanged. */
.refresh-return-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>

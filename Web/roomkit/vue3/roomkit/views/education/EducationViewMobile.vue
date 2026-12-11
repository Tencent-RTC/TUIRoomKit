<template>
  <RoomKitProvider
    ref="hostRef"
    class="education-mobile-root"
    scene="education"
  >
    <div
      class="education-mobile"
      :data-orient="orientation"
      :data-mode="classMode"
      :data-browser="isIOSChrome ? 'ios-chrome' : undefined"
    >
      <template v-if="phase === 'idle'">
        <header class="education-mobile-topbar">
          <div class="education-mobile-topbar-left">
            <TUIPopover
              v-if="uiConfig.widgetVisible.LeaveRoomWidget !== false"
              :open="leaveMenuOpen"
              placement="bottom-start"
              :offset="8"
              :padded="false"
              @update:open="leaveMenuOpen = $event"
            >
              <button
                class="education-mobile-back"
                type="button"
                :aria-label="t('Education.Leave')"
                aria-haspopup="dialog"
                :aria-expanded="leaveMenuOpen"
              >
                <IconChevronRightMobile :size="20" />
              </button>
              <template #content>
                <section class="education-leave-card" role="dialog" :aria-label="t('Education.Leave.StudentTitle')">
                  <h3 class="education-leave-card-title">
                    {{ t('Education.Leave.StudentTitle') }}
                  </h3>
                  <p class="education-leave-card-body">
                    {{ t('Education.Leave.StudentBody') }}
                  </p>
                  <div class="education-leave-card-actions">
                    <TUIButton size="sm" @click="leaveMenuOpen = false">
                      {{ t('Education.Leave.StudentCancel') }}
                    </TUIButton>
                    <TUIButton variant="danger" size="sm" @click="exit">
                      {{ t('Education.Leave.StudentConfirm') }}
                    </TUIButton>
                  </div>
                </section>
              </template>
            </TUIPopover>
            <CurrentEduRoomInfoMobile :room-name="roomName" :orientation="orientation" />
            <LocalNetworkInfoMobile :orientation="orientation" />
          </div>
          <div class="education-mobile-topbar-right">
            <MicButtonMobile v-if="uiConfig.widgetVisible.MicWidget !== false" :size="18" />
            <CameraButtonMobile v-if="uiConfig.widgetVisible.CameraWidget !== false" />
          </div>
        </header>

        <main class="education-mobile-body">
          <div
            class="education-mobile-slot"
            :class="isShareInMain ? 'is-main' : 'is-side'"
          >
            <div class="education-mobile-board">
              <div class="education-mobile-board-frame">
                <template v-if="participantWithScreen">
                  <RoomParticipantView
                    class="education-mobile-board-stream"
                    :participant="participantWithScreen"
                    :stream-type="VideoStreamType.Screen"
                    :fill-mode="FillMode.Fit"
                    :lazy-load="{ enable: false }"
                  />
                  <WhiteboardView :participant="participantWithScreen" :stream-type="VideoStreamType.Screen" />
                  <WhiteboardToolsMobile v-if="isShareInMain && (isTeacher || isSelfDrawingAllowed) && uiConfig.widgetVisible.AnnotationWidget !== false" />
                </template>
                <div v-else class="education-mobile-board-empty">
                  <IconEduStageEmpty class="edu-stage-empty-art" />
                  <span class="education-mobile-board-empty-text">{{ t('Education.StageEmpty') }}</span>
                </div>
              </div>
            </div>
          </div>

          <ChatBullet
            v-if="roomId && uiConfig.widgetVisible.RoomChatWidget !== false"
            :key="roomId"
            class="education-mobile-barrage"
            :channel="roomId"
            collapsible
            :placeholder-key="isSmall ? 'Education.Chat.Placeholder' : 'Education.Chat.PlaceholderOnetoone'"
          />

          <div v-if="isSmall" class="education-mobile-rail">
            <RoomParticipantView
              class="education-mobile-tile is-teacher"
              :participant="teacher"
              :stream-type="VideoStreamType.Camera"
              :lazy-load="{ enable: false }"
            >
              <template #participantViewUI>
                <EducationParticipantOverlay
                  :participant="teacher"
                  role="teacher"
                  :face-size="36"
                  is-mobile
                  show-speaking-halo
                  :hide-label="orientation === Orientation.Portrait"
                />
              </template>
            </RoomParticipantView>
            <RoomParticipantView
              v-for="(student, index) in railStudents"
              :key="student?.userId ?? `empty-${index}`"
              class="education-mobile-tile"
              :participant="student"
              :stream-type="VideoStreamType.Camera"
              :lazy-load="{ enable: false }"
              :data-trophy-landing="student?.userId"
            >
              <template #participantViewUI>
                <EducationParticipantOverlay
                  :participant="student"
                  role="student"
                  :face-size="36"
                  is-mobile
                  show-speaking-halo
                  :hide-label="orientation === Orientation.Portrait"
                />
              </template>
            </RoomParticipantView>
          </div>
          <RoomParticipantView
            v-else
            class="education-mobile-tile"
            :class="isShareInMain ? 'is-side' : 'is-main'"
            :participant="teacher"
            :stream-type="VideoStreamType.Camera"
            :fill-mode="isShareInMain ? FillMode.Fill : FillMode.Fit"
            :lazy-load="{ enable: false }"
          >
            <template #participantViewUI>
              <EducationParticipantOverlay
                :participant="teacher"
                role="teacher"
                :face-size="isShareInMain ? 36 : 72"
                is-mobile
              />
            </template>
          </RoomParticipantView>
          <RoomParticipantView
            v-if="!isSmall"
            class="education-mobile-tile education-mobile-seat-student"
            :participant="students[0]"
            :stream-type="VideoStreamType.Camera"
            :lazy-load="{ enable: false }"
            :data-trophy-landing="students[0]?.userId || ''"
          >
            <template #participantViewUI>
              <EducationParticipantOverlay :participant="students[0]" role="student" :face-size="36" is-mobile />
            </template>
          </RoomParticipantView>

          <section v-if="uiConfig.widgetVisible.RoomChatWidget !== false" class="education-mobile-chat">
            <RoomChat
              class="education-mobile-chat-body"
              mobile
              active
              is-hide-timestamp
              is-show-new-messages
              :is-show-notice="isSmall && orientation === Orientation.Portrait"
              :placeholder="t('Education.Chat.PlaceholderOnetoone')"
            >
              <template #meta="{ message }">
                <span
                  v-if="isTeacherMessage(message)"
                  class="education-mobile-teacher-tag"
                >
                  {{ t('Education.Teacher') }}
                </span>
              </template>
            </RoomChat>
          </section>
        </main>
        <Trophy />
      </template>

      <div v-if="loadingKey" class="education-mobile-join-loading">
        <TUILoading variant="card" size="lg" :tip="t(loadingKey)" />
      </div>
      <TUIDialog
        :open="phase === 'password'"
        :title="t('RoomEntry.PasswordTitle')"
        width="420px"
        :confirm-text="t('RoomEntry.Join')"
        :cancel-text="t('RoomEntry.Cancel')"
        :closable="false"
        :close-on-overlay="false"
        @confirm="submitPassword"
        @close="roomEntry.cancelPassword()"
      >
        <TUIInput
          :model-value="password"
          type="password"
          show-password
          :maxlength="6"
          text-align="center"
          auto-focus
          :status="passwordErrorKey ? 'error' : 'default'"
          @update:model-value="onPasswordInput"
          @enter="submitPassword"
        />
        <p v-if="passwordErrorKey" class="education-mobile-join-error">
          {{ t(passwordErrorKey) }}
        </p>
      </TUIDialog>
    </div>
  </RoomKitProvider>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import { FillMode, RoomParticipantView, VideoStreamType, useRoomParticipantState, useRoomState } from 'tuikit-atomicx-vue3/room';
import {
  IconChevronRightMobile,
  IconEduStageEmpty,
  RoomKitProvider,
  TUIButton,
  TUIDialog,
  TUIInput,
  TUILoading,
  TUIPopover,
  t,
  useKeyboardAvoidance,
  useOrientation,
  useUIConfig,
  Orientation,
} from '../../base';
import { roomEntry } from '../../core/session';
import type { RoomEntryPhase } from '../../core/session';
import {
  CameraButtonMobile,
  ChatBullet,
  CurrentEduRoomInfoMobile,
  LocalNetworkInfoMobile,
  MicButtonMobile,
  RoomChat,
  Trophy,
  WhiteboardToolsMobile,
  WhiteboardView,
} from '../../features';

import { EDU_CLASS_EVENT_ID } from '../../features/Chat/customMessage';
import { useSelfEnterAnnouncer } from '../../features/Chat/memberNotice';
import { useAutoPlayDialog } from './hooks/useAutoPlayDialog';
import { useRoomExit } from './hooks/useRoomExit';
import { useClassroomNotices } from './hooks/useClassroomNotices';
import { useClassroomBoard } from './hooks/useClassroomBoard';
import EducationParticipantOverlay from './EducationParticipantOverlay.vue';
import { ClassMode, padStudentSeats, useClassroom } from './hooks/useClassroom';

withDefaults(defineProps<{ roomName?: string }>(), { roomName: '' });

const emit = defineEmits<{
  leave: [];
}>();

const { phase } = roomEntry;
const { uiConfig } = useUIConfig();
const classroom = useClassroom();
const { teacher, students, isShareInMain, classMode, isTeacher, isSelfDrawingAllowed } = classroom;
const { participantWithScreen } = useRoomParticipantState();
useClassroomNotices(classroom, { onLeave: () => emit('leave') });
useSelfEnterAnnouncer(EDU_CLASS_EVENT_ID);
useAutoPlayDialog();

const LOADING_KEYS: Partial<Record<RoomEntryPhase, string>> = {
  login: 'RoomEntry.LoggingIn',
  profile: 'Education.Entry.Preparing',
  joining: 'Education.Entry.Joining',
};
const loadingKey = computed(() => LOADING_KEYS[phase.value]);

const password = ref('');
const passwordErrorKey = ref('');

watch(phase, (value) => {
  if (value !== 'password') {
    return;
  }
  password.value = '';
  passwordErrorKey.value = roomEntry.isPasswordIncorrect.value ? 'RoomEntry.WrongPassword' : '';
});

function onPasswordInput(value: string | number | null) {
  password.value = String(value ?? '').replace(/\D/g, '').slice(0, 6);
  passwordErrorKey.value = '';
}

function submitPassword() {
  if (!/^\d{6}$/.test(password.value)) {
    passwordErrorKey.value = 'RoomEntry.InvalidPassword';
    return;
  }
  roomEntry.submitPassword(password.value);
}

const { leaveRoom } = useRoomExit();
const leaveMenuOpen = ref(false);

async function exit() {
  leaveMenuOpen.value = false;
  await leaveRoom();
  emit('leave');
}

const hostRef = ref<ComponentPublicInstance | null>(null);
const rootRef = computed<HTMLElement | null>(() => (hostRef.value?.$el as HTMLElement | null) ?? null);
const { orientation } = useOrientation(rootRef);

const isIOSChrome = /CriOS/.test(navigator.userAgent) && (
  /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
);

useKeyboardAvoidance(rootRef, { enabled: () => orientation.value === Orientation.Portrait });

const { currentRoom } = useRoomState();

const roomId = computed(() => currentRoom.value?.roomId || '');
const isSmall = computed(() => classMode.value === ClassMode.Small);

/** Keyed on the room owner, so the teacher's earlier lines keep the tag while they are away. */
function isTeacherMessage(message: { from?: { userID?: string } }) {
  return Boolean(message.from?.userID) && message.from?.userID === currentRoom.value?.roomOwner?.userId;
}

const railStudents = computed(() => (
  isSmall.value && orientation.value === Orientation.Portrait
    ? padStudentSeats(students.value)
    : students.value
));

useClassroomBoard(classroom, () => rootRef.value, false);
</script>

<style scoped lang="scss">
@use '../../base/styles/mixins' as mixins;

.education-mobile-root {
  --edu-safe-top: env(safe-area-inset-top);
  --edu-safe-right: env(safe-area-inset-right);
  --edu-safe-bottom: env(safe-area-inset-bottom);
  --edu-safe-left: env(safe-area-inset-left);

  height: 100%;
}

.education-mobile-root :deep(.rk-root-slot) {
  height: 100%;
}

.education-mobile {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  overflow: clip;
  container-type: size;
  color: var(--rk-text-primary);
  background: var(--rk-bg-page);
}

.education-mobile-topbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  height: calc(48px + var(--edu-safe-top));
  padding: var(--edu-safe-top) calc(8px + var(--edu-safe-right)) 0 calc(2px + var(--edu-safe-left));
  background: var(--rk-bg-surface);
  border-bottom: 1px solid var(--rk-border);
}

.education-mobile-topbar-left,
.education-mobile-topbar-right {
  display: flex;
  align-items: center;
  min-width: 0;
}

.education-mobile-topbar-left {
  gap: 4px;
}

.education-mobile-topbar-right {
  flex-shrink: 0;
  gap: 4px;
}

.education-mobile-back {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: var(--rk-text-primary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
}

.education-mobile-back :deep(svg) {
  transform: rotate(180deg);
}

.education-mobile-total {
  display: none;
}

.education-mobile-topbar :deep(.toolbar-button-mobile) {
  width: 32px;
  height: 32px;
  color: var(--rk-text-secondary);
  border-radius: 6px;
}

.education-mobile-topbar :deep(.toolbar-button-mobile-icon),
.education-mobile-topbar :deep(.toolbar-button-mobile-icon svg) {
  width: 18px;
  height: 18px;
}

.education-mobile-body {
  display: grid;
  flex: 1;
  grid-template:
    'rail-teacher rail-student' auto
    'main main' auto
    'chat chat' minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr);
  column-gap: 6px;
  min-height: 0;
  background: var(--rk-bg-page);
}

.education-mobile-body .is-main {
  grid-area: main;
  width: calc(100% - 12px);
  min-width: 0;
  height: auto;
  aspect-ratio: 16 / 9;
  margin: 0 6px 6px;
}

.education-mobile-body .is-side {
  grid-area: rail-teacher;
  width: auto;
  min-width: 0;
  aspect-ratio: 4 / 3;
  margin: 6px 0 6px 6px;
  border-radius: 8px;
}

.education-mobile-body .education-mobile-seat-student {
  grid-area: rail-student;
  width: auto;
  min-width: 0;
  margin: 6px 6px 6px 0;
}

.education-mobile-slot {
  position: relative;
  isolation: isolate;
}

/* Shared with the PC main slot. */
.education-mobile-slot.is-main {
  @include mixins.edu-stage-background;
}

.education-mobile-board {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  overflow: clip;
  background: var(--rk-bg-surface);
  border-radius: 8px;
}

.education-mobile-board-frame {
  position: absolute;
  inset: 0;
}

.education-mobile-board-stream {
  position: absolute;
  inset: 0;
}

.education-mobile-board-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  padding: 12px;
  margin: 0;
  color: var(--rk-text-tertiary);
}

.education-mobile-board-empty-text {
  max-width: 240px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--rk-text-secondary);
  text-align: center;
}

.education-mobile .education-mobile-barrage {
  display: none;
}

.education-mobile-chat {
  display: flex;
  flex-direction: column;
  grid-area: chat;
  min-height: 0;
  margin: 0 6px 6px;
  overflow: hidden;
  background: var(--rk-bg-surface);
  border-radius: 8px;
}

.education-mobile-chat-body {
  flex: 1;
  min-height: 0;
}

.education-mobile-root.is-editing .education-mobile {
  transform: translateY(calc(-1 * var(--rk-keyboard-offset, 0)));
}

.education-mobile-chat :deep(.chat-notice-card) {
  border: 0;
}

.education-mobile-chat :deep(.chat-notice-badge) {
  font-size: 9px;
}

.education-mobile-chat :deep(.chat-notice-title) {
  font-size: 12px;
}

.education-mobile-chat :deep(.chat-notice-list-scroll) {
  font-size: 11px;
  line-height: 1.5;
}

[data-rk-theme='light'] .education-mobile-chat :deep(.chat-notice-list) {
  color: var(--rk-text-primary);
}

[data-rk-theme='light'] .education-mobile-chat :deep(.chat-notice-badge) {
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 16%, var(--rk-bg-raised));
}

.education-mobile .education-mobile-chat :deep(.rk-list-jump) {
  color: #3a393a;
  background: var(--rk-bg-raised);
  border: 0;
  box-shadow: 0 2px 8px color-mix(in srgb, #1c1b1c 18%, transparent);
}

[data-rk-theme='dark'] .education-mobile .education-mobile-chat :deep(.rk-list-jump) {
  color: #c6c6c6;
  box-shadow: 0 2px 8px color-mix(in srgb, #000 18%, transparent);
}

.education-mobile-teacher-tag {
  box-sizing: border-box;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  height: 16px;
  padding: 0 6px;
  font-size: 10px;
  font-weight: 600;
  line-height: 14px;
  color: var(--rk-brand);
  letter-spacing: 0.02em;
  background: color-mix(in srgb, var(--rk-brand) 18%, transparent);
  border-radius: 4px;
}

.education-mobile[data-orient='landscape'] {
  &[data-browser='ios-chrome'] {
    --edu-safe-left: 0px;
    --edu-safe-right: 0px;
  }

  .education-mobile-topbar {
    height: calc(40px + var(--edu-safe-top));
  }

  .education-mobile-total {
    display: flex;
    flex: none;
    gap: 6px;
    align-items: center;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--rk-text-secondary);
  }

  .education-mobile-total-dot {
    color: color-mix(in srgb, var(--rk-text-secondary) 55%, transparent);
  }

  .education-mobile-body {
    --edu-ls-body-h: calc(100cqh - 40px - 12px);
    --edu-ls-rail-w: clamp(0px, calc((var(--edu-ls-body-h) - 6px) * 2 / 3), 260px);

    position: relative;
    display: grid;
    grid-template:
      'main .' minmax(0, 1fr)
      'main rail-teacher' auto
      'main rail-student' auto
      'main .' minmax(0, 1fr) / minmax(0, 1fr) var(--edu-ls-rail-w);
    padding: 0 calc(6px + var(--edu-safe-right)) 6px calc(6px + var(--edu-safe-left));
    background: var(--rk-bg-page);
    container-type: size;
  }

  .education-mobile-body .is-main {
    place-self: center;
    width: min(100%, calc(100cqh * 16 / 9));
    height: auto;
    max-height: 100%;
    margin: 0;
    border-radius: 8px;
  }

  .education-mobile-body .is-side {
    margin: 0;
  }

  .education-mobile-slot.is-main {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    container-type: size;
  }

  .education-mobile-slot.is-main .education-mobile-board {
    width: min(100cqw, calc(100cqh * 16 / 9));
    max-width: 100%;
    height: auto;
    max-height: 100%;
    aspect-ratio: 16 / 9;
  }

  .education-mobile-body .education-mobile-seat-student {
    margin: 6px 0 0;
  }

  .education-mobile-chat {
    display: none;
  }

  .education-mobile-barrage {
    position: absolute;
    bottom: 16px;
    left: calc(16px + var(--edu-safe-left));
    z-index: 21;
    display: flex;
    width: 220px;
    max-width: calc(100% - 20px);
  }
}

.education-mobile-join-loading {
  position: absolute;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--rk-bg-overlay);
  backdrop-filter: blur(8px);
}

.education-mobile-join-error {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--rk-danger);
  text-align: center;
}

.education-mobile[data-mode='small'] .education-mobile-body {
  grid-template: 'rail' auto 'main' auto 'chat' minmax(0, 1fr) / minmax(0, 1fr);
}

.education-mobile-rail {
  display: flex;
  grid-area: rail;
  gap: 6px;
  align-items: center;
  padding: 6px;
  background: var(--rk-bg-page);
}

/* A camera tile: 4:3 unless a slot sizes it. The video and the camera-off mask clip
   themselves, so the tile does not, and the speaking halo can paint past its edge. */
.education-mobile-tile {
  height: auto;
  aspect-ratio: 4 / 3;
  background: var(--rk-bg-camera-off);
  border-radius: 8px;
  container-type: size;
}

.education-mobile-rail .education-mobile-tile {
  flex: 1 1 0;
  width: auto;
  min-width: 0;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
}

/* Teacher 4:3 spans two rows beside a 3 x 2 student grid. With content width A and gap g:
   T + 3S + 3g = A and 3T/4 = 2 * 3S/4 + g, so S = (A - 13g/3) / 5 and T = 2S + 4g/3. */
.education-mobile[data-mode='small'][data-orient='portrait'] .education-mobile-rail {
  --rail-gap: 4px;

  display: grid;
  grid-template-rows: auto auto;
  grid-template-columns:
    calc((100% - var(--rail-gap) * 13 / 3) * 2 / 5 + var(--rail-gap) * 4 / 3)
    repeat(3, minmax(0, 1fr));
  gap: var(--rail-gap);
  align-items: stretch;
}

.education-mobile[data-mode='small'][data-orient='portrait'] .education-mobile-rail .education-mobile-tile {
  width: 100%;
  height: auto;
  min-height: 0;
  aspect-ratio: 4 / 3;
  border-radius: 6px;
}

.education-mobile[data-mode='small'][data-orient='portrait'] .education-mobile-rail .is-teacher {
  grid-row: 1 / span 2;
  height: 100%;
  aspect-ratio: auto;

  /* Row heights come from the student tiles only; the player's intrinsic size must not grow them. */
  contain: size;
}

.education-mobile[data-mode='small'][data-orient='landscape'] .education-mobile-body {
  grid-template: 'rail' auto 'main' minmax(0, 1fr) / minmax(0, 1fr);
}

.education-mobile[data-mode='small'][data-orient='landscape'] .education-mobile-rail {
  justify-content: center;
  padding: 8px;
}

.education-mobile[data-mode='small'][data-orient='landscape'] .education-mobile-rail .education-mobile-tile {
  flex: 0 0 calc((100% - 36px) / 7);
  width: calc((100% - 36px) / 7);
  aspect-ratio: 16 / 9;
}

.education-mobile[data-mode='small'][data-orient='landscape'] .education-mobile-slot.is-main .education-mobile-board {
  background: transparent;
  border-radius: 0;
}

.education-mobile[data-mode='small'][data-orient='landscape'] .education-mobile-slot.is-main .education-mobile-board-frame {
  position: relative;
  flex: none;
  width: min(100cqw, calc(100cqh * 16 / 9));
  max-width: 100%;
  height: auto;
  max-height: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  overflow: clip;
  background: var(--rk-bg-surface);
  border-radius: 8px;
}

.education-leave-card {
  box-sizing: border-box;
  width: max-content;
  min-width: min(280px, calc(100vw - 24px));
  max-width: min(360px, calc(100vw - 24px));
  padding: 14px 14px 12px;
  color: var(--rk-text-primary);
  background: var(--rk-bg-surface);
  border: 1px solid var(--rk-border);
  border-radius: var(--rk-radius-lg);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.16);
}

.education-leave-card-title {
  margin: 0 0 4px;
  font-size: var(--rk-fs-lg);
  font-weight: 590;
  line-height: 1.4;
  letter-spacing: -0.02em;
}

.education-leave-card-body {
  margin: 0 0 12px;
  font-size: var(--rk-fs-sm);
  line-height: 1.5;
  color: var(--rk-text-secondary);
}

.education-leave-card-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.education-leave-card-actions > .rk-btn {
  flex: none;
  height: 32px;
  padding: 0 12px;
  font-size: var(--rk-fs-md);
  font-weight: 400;
  border: 0;
  border-radius: 8px;
}

.education-leave-card-actions > .rk-btn-secondary {
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-text-primary) 8%, transparent);
}

.education-leave-card-actions > .rk-btn-secondary:hover {
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-text-primary) 12%, transparent);
}

.edu-stage-empty-art {
  width: min(200px, 36%);
  height: auto;

  svg {
    width: 100%;
    height: auto;
  }
}
</style>

<style lang="scss">
.rk-float.rk-popover:has(> .education-leave-card) {
  min-width: 0;
  padding: 0;
  overflow: visible;
  background: transparent;
  border: 0;
  box-shadow: none;
}
</style>

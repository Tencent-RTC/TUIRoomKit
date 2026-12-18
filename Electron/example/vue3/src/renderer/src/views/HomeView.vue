<template>
  <RoomKitProvider class="home-root">
    <div class="home-view">
      <header class="home-topbar">
        <span class="home-logo">TUIRoomKit Electron</span>
        <div class="home-user">
          <ThemeButton />
          <LanguageButton />
          <TUIPopover
            v-model:open="profileOpen"
            placement="bottom-end"
            :padded="false"
            :offset="8"
          >
            <div
              class="user-chip"
              :class="{ 'is-open': profileOpen }"
              role="button"
              tabindex="0"
              @keydown.enter.prevent="activateProfile"
              @keydown.space.prevent="activateProfile"
            >
              <TUIAvatar :size="26" :src="avatarUrl" :alt="displayName" />
              <span class="user-chip-name">{{ displayName }}</span>
            </div>
            <template #content>
              <div class="profile-pop">
                <div class="profile-pop-head">
                  <TUIAvatar :size="28" :src="avatarUrl" :alt="displayName" />
                  <div class="profile-pop-name">{{ displayName }}</div>
                </div>
                <button type="button" class="profile-pop-logout" @click="logout">
                  {{ t('Preconference.Logout') }}
                </button>
              </div>
            </template>
          </TUIPopover>
        </div>
      </header>

      <main class="home-main">
        <div class="home-grid">
          <PrejoinLocalPreview />

          <div class="home-side">
            <section class="join-card">
              <div class="join-actions">
                <button class="join-create" @click="onCreate">
                  <span class="join-action-title">{{ t('Preconference.NewMeeting') }}</span>
                  <span class="join-action-sub">{{ t('Preconference.StartNow') }}</span>
                </button>
                <!-- Schedule entry is intentionally hidden (RK-B26). Keep the markup
                     so the flow can be re-enabled without reconstructing it. -->
                <!-- <button class="join-schedule" @click="openSchedule()">
                  <span class="join-action-title">{{ t('Preconference.Schedule') }}</span>
                  <span class="join-action-sub">{{ t('Preconference.AddToCalendar') }}</span>
                </button> -->
              </div>
              <div class="join-divider"><span>{{ t('Preconference.OrJoin') }}</span></div>
              <div class="join-input-row">
                <input
                  v-model.trim="roomIdInput"
                  :placeholder="t('Preconference.EnterMeetingNumber')"
                  @keydown.enter="onJoin()"
                />
                <button
                  class="join-submit"
                  :disabled="!roomIdInput"
                  :aria-label="t('Preconference.Join')"
                  @click="onJoin()"
                >
                  →
                </button>
              </div>
            </section>

            <ScheduledListPC class="home-schedule" @join="onJoin" @edit="openSchedule" />
          </div>
        </div>
      </main>

      <SchedulePanel
        v-model:open="scheduleOpen"
        :user-name="displayName"
        :meeting="editingMeeting"
        :schedule="submitSchedule"
        @scheduled="editingMeeting = undefined"
      />

      <TUIDialog
        :open="open"
        width="340px"
        :closable="false"
        :close-on-overlay="false"
        :close-on-esc="false"
        :confirm-text="''"
        :cancel-text="''"
      >
        <template #header>
          <div class="room-invitation-head">
            <span class="room-invitation-avatar">
              <TUIAvatar
                :src="invitation?.inviterAvatar"
                :alt="invitation?.inviterName"
                :size="46"
              />
            </span>
            <div class="room-invitation-who">
              <div class="room-invitation-name">
                {{ invitation?.inviterName }}
              </div>
              <div class="room-invitation-sub">
                {{ t('RoomInvitation.Subtitle') }}
              </div>
            </div>
          </div>
        </template>
        <div class="room-invitation-meta">
          <div class="room-invitation-row">
            <span>{{ t('RoomInvitation.Topic') }}</span>
            <b>{{ invitation?.roomName }}</b>
          </div>
          <div class="room-invitation-row">
            <span>{{ t('RoomInvitation.Id') }}</span>
            <b>{{ formattedRoomId }}</b>
          </div>
        </div>
        <template #footer>
          <TUIButton
            class="room-invitation-reject"
            variant="secondary"
            @click="rejectInvitation"
          >
            {{ t('RoomInvitation.Reject') }}
            <span
              v-if="countdown > 0"
              class="room-invitation-cd"
            > ({{ countdown }}s)</span>
          </TUIButton>
          <TUIButton
            class="room-invitation-accept"
            variant="primary"
            @click="acceptInvitation"
          >
            {{ t('RoomInvitation.Accept') }}
          </TUIButton>
        </template>
      </TUIDialog>
    </div>
  </RoomKitProvider>
</template>

<script setup lang="ts">
/* Room-ID retries depend on the preceding result and must remain sequential. */
/* eslint-disable no-await-in-loop */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  LanguageButton,
  RoomKitProvider,
  ScheduledListPC,
  SchedulePanel,
  ThemeButton,
  TUIAvatar,
  TUIButton,
  TUIDialog,
  TUIPopover,
  TUIToast,
  TUIErrorCode,
  t,
} from '@tencentcloud/roomkit-electron-vue3';
import type { RoomInfo, ScheduleOutcome, ScheduleRoomInput } from '@tencentcloud/roomkit-electron-vue3';
import {
  CallRejectionReason,
  RoomEvent,
  ScheduleRoomOptionsModifyFlag,
  useDeviceStore,
  useLoginStore,
  useRoomStore,
} from 'tuikit-atomicx-vue3-electron';
import { logout as logoutSession } from '../session';
import PrejoinLocalPreview from '../components/PrejoinLocalPreview.vue';
import { parseIncomingInvitation } from './invitation';
import type { IncomingInvitation } from './invitation';

const ROOM_ID_ATTEMPTS = 5;
const INVITE_DURATION_SECONDS = 60;

const router = useRouter();
const { loginState } = useLoginStore();
const roomState = useRoomStore();
const { deviceState } = useDeviceStore();
const isCameraTesting = computed(() => deviceState.value.isCameraTesting);
const isMicrophoneTesting = computed(() => deviceState.value.isMicrophoneTesting);

const displayName = computed(() => loginState.value.loginUserInfo?.nickname || loginState.value.loginUserInfo?.userID || '');
const avatarUrl = computed(() => loginState.value.loginUserInfo?.avatarURL || '');
const profileOpen = ref(false);

const roomIdInput = ref('');
const scheduleOpen = ref(false);
const editingMeeting = ref<RoomInfo>();

/** Preconference test states are the join-time device intent, aligned with Web HomeView. */
function deviceQuery() {
  return {
    camera: isCameraTesting.value ? '1' : '0',
    microphone: isMicrophoneTesting.value ? '1' : '0',
  };
}

function onCreate() {
  router.push({ path: '/conference', query: { mode: 'create', ...deviceQuery() } });
}

function onJoin(roomId?: string) {
  const roomIdValue = roomId ?? roomIdInput.value;
  if (!roomIdValue) {
    return;
  }
  router.push({ path: '/conference', query: { mode: 'join', roomId: roomIdValue, ...deviceQuery() } });
}

function activateProfile(event: KeyboardEvent) {
  (event.currentTarget as HTMLElement).click();
}

async function logout() {
  profileOpen.value = false;
  await logoutSession();
  router.replace('/login');
}

// ─── 预约 ────────────────────────────────────────────────────

function openSchedule(meeting?: RoomInfo) {
  editingMeeting.value = meeting;
  scheduleOpen.value = true;
}

async function isRoomIdFree(roomId: string): Promise<boolean> {
  try {
    await roomState.getRoomInfo(roomId);
    return false;
  } catch (error) {
    if ((error as { code?: number })?.code === TUIErrorCode.ERR_ROOM_ID_NOT_EXIST) {
      return true;
    }
    throw error;
  }
}

async function scheduleMeeting(input: ScheduleRoomInput): Promise<ScheduleOutcome> {
  const options = {
    roomName: input.roomName,
    scheduleStartTime: input.scheduledStartTime,
    scheduleEndTime: input.scheduledEndTime,
    reminderSecondsBeforeStart: 0,
    isAllScreenShareDisabled: false,
    isAllMessageDisabled: false,
    scheduleAttendees: input.scheduleAttendees,
    password: input.password || '',
    isAllMicrophoneDisabled: !!input.isAllMicrophoneDisabled,
    isAllCameraDisabled: !!input.isAllCameraDisabled,
  };
  try {
    for (let attempt = 0; attempt < ROOM_ID_ATTEMPTS; attempt += 1) {
      const roomId = String(Math.floor(100000 + Math.random() * 900000));
      if (await isRoomIdFree(roomId)) {
        try {
          await roomState.scheduleRoom(roomId, options);
          return { roomId };
        } catch (error) {
          // 与并发建房撞号时换一个房间号重试
          console.warn('[HomeView] scheduleRoom retry:', error);
        }
      }
    }
    return { failure: 'id-exhausted' };
  } catch (error) {
    console.error('[HomeView] Failed to schedule room:', error);
    return { failure: 'failed' };
  }
}

async function updateMeeting(meeting: RoomInfo, input: ScheduleRoomInput): Promise<ScheduleOutcome> {
  const { roomID: roomId } = meeting;
  const before = (meeting.scheduleAttendees ?? []).map(user => user.userID);
  const after = input.scheduleAttendees;
  const added = after.filter(userId => !before.includes(userId));
  const removed = before.filter(userId => !after.includes(userId));
  try {
    await roomState.updateScheduledRoom(roomId, {
      roomName: input.roomName,
      scheduleStartTime: input.scheduledStartTime,
      scheduleEndTime: input.scheduledEndTime,
      reminderSecondsBeforeStart: 0,
      isAllMicrophoneDisabled: !!input.isAllMicrophoneDisabled,
      isAllCameraDisabled: !!input.isAllCameraDisabled,
      isAllScreenShareDisabled: false,
      isAllMessageDisabled: false,
      scheduleAttendees: input.scheduleAttendees,
      password: input.password || '',
    }, [
      ScheduleRoomOptionsModifyFlag.roomName,
      ScheduleRoomOptionsModifyFlag.scheduleStartTime,
      ScheduleRoomOptionsModifyFlag.scheduleEndTime,
    ]);
    if (added.length) {
      await roomState.addScheduledAttendees(roomId, added);
    }
    if (removed.length) {
      await roomState.removeScheduledAttendees(roomId, removed);
    }
    return { roomId };
  } catch (error) {
    console.error('[HomeView] Failed to update scheduled room:', error);
    return { failure: 'failed' };
  }
}

function submitSchedule(input: ScheduleRoomInput) {
  return editingMeeting.value ? updateMeeting(editingMeeting.value, input) : scheduleMeeting(input);
}

// ─── 会外邀请 ────────────────────────────────────────────────

const incomingCall = ref<IncomingInvitation | null>(null);
const countdown = ref(0);
const invitation = computed(() => incomingCall.value);
const open = computed(() => Boolean(invitation.value));
const formattedRoomId = computed(() => formatRoomId(invitation.value?.roomId ?? ''));
let countdownTimer: ReturnType<typeof setInterval> | undefined;
let isInvitationViewActive = false;

function formatRoomId(roomId: string) {
  return roomId.replace(/(\d{3})(?=\d)/g, '$1 ');
}

function clearCountdown() {
  if (countdownTimer !== undefined) {
    clearInterval(countdownTimer);
    countdownTimer = undefined;
  }
  countdown.value = 0;
}

function startCountdown(duration: number) {
  clearCountdown();
  countdown.value = Math.max(1, duration);
  countdownTimer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value > 0) {
      return;
    }
    void rejectInvitation();
  }, 1000);
}

function onCallReceived(payload: unknown) {
  if (!isInvitationViewActive) {
    return;
  }
  const invitation = parseIncomingInvitation(payload);
  if (!invitation) {
    return;
  }
  if (roomState.roomState.value.currentRoom?.roomID) {
    void roomState.rejectCall(
      invitation.roomId,
      CallRejectionReason.IN_OTHER_ROOM,
    ).catch((error: unknown) => {
      console.warn('[HomeView] Failed to reject busy invitation:', error);
    });
    return;
  }
  const previous = incomingCall.value;
  if (previous && previous.roomId !== invitation.roomId) {
    void roomState.rejectCall(previous.roomId, CallRejectionReason.REJECTED).catch((error: unknown) => {
      console.warn('[HomeView] Failed to reject replaced invitation:', error);
    });
  }
  incomingCall.value = invitation;
  startCountdown(INVITE_DURATION_SECONDS);
}

function onCallClosed(payload: unknown) {
  const data = payload as { roomInfo?: { roomID?: string } } | undefined;
  const roomId = data?.roomInfo?.roomID;
  if (roomId && incomingCall.value?.roomId === roomId) {
    dismissInvitation();
  }
}

function dismissInvitation() {
  incomingCall.value = null;
  clearCountdown();
}

async function acceptInvitation() {
  const roomId = incomingCall.value?.roomId;
  dismissInvitation();
  if (!roomId) {
    return;
  }
  try {
    await roomState.acceptCall(roomId);
  } catch (error) {
    console.error('[HomeView] acceptCall failed:', error);
    TUIToast.error(t('RoomInvitation.AcceptFailed'));
    return;
  }
  onJoin(roomId);
}

async function rejectInvitation() {
  const roomId = incomingCall.value?.roomId;
  dismissInvitation();
  if (!roomId) {
    return;
  }
  try {
    await roomState.rejectCall(roomId, CallRejectionReason.REJECTED);
  } catch (error) {
    console.warn('[HomeView] rejectCall failed:', error);
  }
}

onMounted(() => {
  isInvitationViewActive = true;
  roomState.subscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);
  roomState.subscribeEvent(RoomEvent.ON_CALL_CANCELLED, onCallClosed);
  roomState.subscribeEvent(RoomEvent.ON_CALL_TIMEOUT, onCallClosed);
  roomState.subscribeEvent(RoomEvent.ON_CALL_HANDLED_BY_OTHER_DEVICE, dismissInvitation);
});

onBeforeUnmount(() => {
  isInvitationViewActive = false;
  roomState.unsubscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);
  roomState.unsubscribeEvent(RoomEvent.ON_CALL_CANCELLED, onCallClosed);
  roomState.unsubscribeEvent(RoomEvent.ON_CALL_TIMEOUT, onCallClosed);
  roomState.unsubscribeEvent(RoomEvent.ON_CALL_HANDLED_BY_OTHER_DEVICE, dismissInvitation);
  clearCountdown();
});
</script>

<style scoped>
.home-root {
  display: block;
  height: 100%;
}

.home-view {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--rk-bg-page, #f2f4f8);
}

.home-topbar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 24px;
  background: var(--rk-bg-surface, #fff);
  border-bottom: 1px solid var(--rk-border, #e8eaf0);
}

.home-logo {
  font-size: 16px;
  font-weight: 600;
}

.home-user {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 14px;
}

.user-chip {
  display: flex;
  gap: 6px;
  align-items: center;
  height: 36px;
  padding: 0 12px 0 4px;
  cursor: pointer;
  border-radius: 10px;
}

.user-chip:hover,
.user-chip.is-open,
.user-chip:focus-visible {
  background: var(--rk-bg-hover);
  outline: none;
}

.user-chip-name {
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-pop {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 240px;
  padding: 12px;
}

.profile-pop-head {
  display: flex;
  gap: 10px;
  align-items: center;
  min-width: 0;
}

.profile-pop-name {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-pop-logout {
  width: 100%;
  height: 34px;
  font-size: 13px;
  font-weight: 500;
  color: var(--rk-danger);
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-danger) 12%, transparent);
  border: none;
  border-radius: 8px;
}

.profile-pop-logout:hover {
  background: color-mix(in srgb, var(--rk-danger) 18%, transparent);
}

:global(.rk-popover:has(.profile-pop)) {
  border-radius: 12px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 10%);
}

.home-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  padding: 32px 40px;
  overflow: hidden auto;
}

.home-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 400px);
  flex: 1;
  gap: 24px;
  align-items: stretch;
  width: 100%;
  max-width: 1100px;
  min-height: 0;
}

.home-side {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
  min-height: 0;
}

.join-card {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  background: var(--rk-bg-surface, #fff);
  border: 1px solid var(--rk-border, #e8eaf0);
  border-radius: 12px;
}

.join-actions {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.join-actions button {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  height: 56px;
  padding: 10px 14px;
  font-size: 14px;
  cursor: pointer;
  border-radius: 10px;
}

.join-action-title {
  font-weight: 600;
}

.join-action-sub {
  font-size: 12px;
  opacity: 0.75;
}

.join-create {
  color: #fff;
  background: var(--rk-brand, #1c66e5);
  border: none;
}

.join-schedule {
  color: var(--rk-text-primary, #1f2329);
  background: var(--rk-bg-surface, #fff);
  border: 1px solid var(--rk-border, #dcdfe6);
}

.join-divider {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 12px;
  color: var(--rk-text-secondary, #999);
}

.join-divider::before,
.join-divider::after {
  flex: 1;
  height: 1px;
  content: '';
  background: var(--rk-border, #e8eaf0);
}

.join-input-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.join-input-row input {
  flex: 1;
  height: 40px;
  padding: 0 12px;
  font-size: 14px;
  border: 1px solid var(--rk-border, #dcdfe6);
  border-radius: 8px;
  outline: none;
}

.join-submit {
  width: 40px;
  height: 40px;
  font-size: 16px;
  color: #fff;
  cursor: pointer;
  background: var(--rk-brand, #1c66e5);
  border: none;
  border-radius: 8px;
}

.join-submit:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.home-schedule {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.room-invitation-head {
  display: flex;
  flex: 1;
  gap: 12px;
  align-items: center;
  min-width: 0;
}

.room-invitation-avatar {
  position: relative;
  flex: none;
  width: 46px;
  height: 46px;
}

.room-invitation-avatar::after {
  position: absolute;
  inset: 0;
  pointer-events: none;
  content: '';
  border: 2px solid var(--rk-brand);
  border-radius: 50%;
  animation: room-invitation-ring 1.8s ease-out infinite;
}

.room-invitation-who {
  min-width: 0;
}

.room-invitation-name {
  overflow: hidden;
  font-size: 16px;
  font-weight: 600;
  color: var(--rk-text-primary);
  text-overflow: ellipsis;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.room-invitation-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--rk-text-secondary);
}

.room-invitation-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 14px;
  padding: 10px 12px;
  background: var(--rk-bg-hover);
  border-radius: 12px;
}

.room-invitation-row {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.room-invitation-row span {
  flex: none;
  color: var(--rk-text-secondary);
}

.room-invitation-row b {
  overflow: hidden;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--rk-text-primary);
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.room-invitation-cd {
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: var(--rk-text-secondary);
}

@keyframes room-invitation-ring {
  0% {
    opacity: 0.5;
    transform: scale(1);
  }

  100% {
    opacity: 0;
    transform: scale(1.45);
  }
}
</style>

<style>
.rk-dialog:has(.room-invitation-head) {
  padding: 22px 22px 18px;
  overflow: visible;
  border: none;
}

.rk-dialog:has(.room-invitation-head) .rk-dialog-header {
  margin-bottom: 0;
}

.rk-dialog:has(.room-invitation-head) .rk-dialog-body {
  overflow: visible;
  color: inherit;
}

.rk-dialog:has(.room-invitation-head) .rk-dialog-footer .rk-btn.room-invitation-reject,
.rk-dialog:has(.room-invitation-head) .rk-dialog-footer .rk-btn.room-invitation-accept {
  height: 42px;
  padding: 0 20px;
  font-size: 13px;
  border-radius: 12px;
}

.rk-dialog:has(.room-invitation-head) .rk-dialog-footer .rk-btn.room-invitation-reject {
  color: var(--rk-text-primary);
  background: var(--rk-bg-hover);
  border-color: transparent;
}

.rk-dialog:has(.room-invitation-head) .rk-dialog-footer .rk-btn.room-invitation-reject:hover:not(:disabled) {
  background: color-mix(in srgb, var(--rk-text-primary) 14%, transparent);
}
</style>

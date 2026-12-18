<template>
  <RoomKitProvider class="preclass-mobile-root" scene="education">
    <div ref="rootRef" class="preclass-mobile" :data-orient="orientation" :data-browser="isIOSChrome ? 'ios-chrome' : undefined">
      <div class="preclass-mobile-main">
        <header class="preclass-mobile-bar">
          <div class="preclass-mobile-brand">
            <img class="preclass-mobile-mark" :src="eduIconUrl" alt="" aria-hidden="true" draggable="false">
            <span class="preclass-mobile-brand-name">RoomKit <em>· EDU</em></span>
          </div>
          <TUISegmented
            class="preclass-mobile-role"
            size="sm"
            variant="outline"
            :model-value="role"
            :options="roleOptions"
            :aria-label="t('Preclass.Identity')"
            @update:model-value="emit('roleChange', $event as ClassRole)"
          />
          <button
            class="preclass-mobile-user"
            type="button"
            aria-haspopup="dialog"
            :aria-expanded="accountOpen"
            :aria-label="userName"
            @click="accountOpen = !accountOpen"
          >
            <TUIAvatar
              :size="32"
              :src="avatarUrl"
              :alt="userName || t('Preconference.AvatarFallback')"
            />
          </button>
        </header>
        <ResumeBanner
          v-if="resumeRoomId"
          :room-id="resumeRoomId"
          :course="courses.find(course => course.roomId === resumeRoomId)"
          :compact="isLandscape"
          @back="enterClass(resumeRoomId)"
          @dismiss="emit('resumeDismiss')"
        />

        <div class="preclass-mobile-body">
          <section class="preclass-mobile-panel">
            <div class="preclass-mobile-top">
              <TUIDatePicker
                :mode="isLandscape ? 'card' : 'week'"
                :model-value="selectedKey"
                :week-start="toDateKey(anchorDay)"
                :format-month="(year, month) => t('Preclass.MonthFull', { y: year, m: month })"
                :weekdays="weekLabels"
                :marked-days="markedDays"
                :today-label="t('Calendar.Today')"
                :prev-month-label="t(isLandscape ? 'Schedule.PrevMonth' : 'Calendar.PreviousWeek')"
                :next-month-label="t(isLandscape ? 'Schedule.NextMonth' : 'Calendar.NextWeek')"
                @update:model-value="selectKey"
                @shift="shiftDay"
              />
            </div>

            <div class="preclass-mobile-pane">
              <div v-if="!dayCourses.length && !isLoaded" class="preclass-mobile-empty" role="status">
                <TUILoading size="lg" />
              </div>
              <div v-else-if="!dayCourses.length" class="preclass-mobile-empty is-day">
                <IconEduPreEmpty class="preclass-mobile-empty-art" />
                <b class="preclass-mobile-empty-title">{{ t('Preclass.EmptyStudent') }}</b>
                <p class="preclass-mobile-empty-hint">
                  {{ t(isToday ? 'Preclass.EmptyTodayHint' : 'Preclass.EmptyDayHint') }}
                </p>
                <button v-if="!isToday" type="button" class="preclass-mobile-empty-btn" @click="goToday">
                  {{ t('Preclass.BackToday') }}
                </button>
              </div>
              <div v-else class="preclass-mobile-cards">
                <CourseCard
                  v-for="course in dayCourses"
                  :key="course.roomId"
                  :course="course"
                  :link="shareLinkOf(course.roomId)"
                  :can-manage="false"
                  compact
                  @join="enterClass"
                  @open="openDetail"
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      <div v-if="selected" class="preclass-mobile-detail" :data-screen="screen">
        <section class="preclass-mobile-page">
          <header class="preclass-mobile-nav">
            <button class="preclass-mobile-back" type="button" :aria-label="t('Preclass.Back')" @click="screen = 'home'">
              <IconChevronRightMobile class="preclass-mobile-back-icon" :size="22" />
            </button>
            <div class="preclass-mobile-nav-title">
              {{ t('Preclass.DetailTitle') }}
            </div>
          </header>
          <div class="preclass-mobile-sheet">
            <div class="preclass-mobile-block">
              <div class="preclass-mobile-line">
                <span>{{ t('Preclass.RoomName') }}</span>
                <b>{{ selected.title }}</b>
              </div>
              <div class="preclass-mobile-line">
                <span>{{ t('Preclass.Teacher') }}</span>
                <b>
                  <i class="preclass-mobile-face">{{ mark(selected.teacherName) }}</i>
                  {{ selected.teacherName }}
                </b>
              </div>
              <div class="preclass-mobile-line">
                <span>{{ t('Preclass.StartTime') }}</span>
                <b>{{ startLabel }}</b>
              </div>
              <div class="preclass-mobile-line">
                <span>{{ t('Preclass.Duration') }}</span>
                <b>{{ durationLabel(durationMinutes) }}</b>
              </div>
              <div class="preclass-mobile-line">
                <span>{{ t('Preclass.Timezone') }}</span>
                <b>{{ browserTimezoneLabel() }}</b>
              </div>
              <div class="preclass-mobile-line">
                <span>{{ t('Preclass.ClassMode') }}</span>
                <b v-if="selected">{{ t(CLASS_MODES[selected.classMode].label) }}</b>
              </div>
              <button
                class="preclass-mobile-line"
                type="button"
                :disabled="!attendees?.length"
                @click="screen = 'members'"
              >
                <span>{{ t('Preclass.Members') }}</span>
                <b>
                  <span class="preclass-mobile-faces">
                    <i v-for="user in faceAttendees" :key="user.userId">{{ mark(user.userName) }}</i>
                  </span>
                  <span>{{ memberCount }}</span>
                  <IconChevronRightMobile v-if="attendees?.length" class="preclass-mobile-chev" :size="16" />
                </b>
              </button>
            </div>
            <div class="preclass-mobile-block">
              <div class="preclass-mobile-line">
                <span>{{ t('Preclass.RoomId') }}</span>
                <b>
                  <span>{{ selected.roomId }}</span>
                  <button
                    class="preclass-mobile-copy"
                    :class="{ 'is-copied': copied === 'room' }"
                    type="button"
                    :aria-label="t('Preclass.CopyRoomId')"
                    @click="copy('room', selected.roomId)"
                  >
                    <IconCheck v-if="copied === 'room'" :size="14" />
                    <IconCopy v-else :size="14" />
                  </button>
                </b>
              </div>
              <div v-if="shareLink" class="preclass-mobile-line">
                <span>{{ t('Preclass.ShareLink') }}</span>
                <b>
                  <span>{{ shareLink }}</span>
                  <button
                    class="preclass-mobile-copy"
                    :class="{ 'is-copied': copied === 'link' }"
                    type="button"
                    :aria-label="t('Preclass.CopyLink')"
                    @click="copyLink"
                  >
                    <IconCheck v-if="copied === 'link'" :size="14" />
                    <IconCopy v-else :size="14" />
                  </button>
                </b>
              </div>
            </div>
          </div>
          <footer class="preclass-mobile-foot">
            <button class="preclass-mobile-go is-secondary" type="button" @click="copyInvite">
              {{ t('Preclass.CopyInvite') }}
            </button>
            <button class="preclass-mobile-go" type="button" @click="enterClass(selected.roomId)">
              {{ t('Preclass.EnterClass') }}
            </button>
          </footer>
        </section>

        <section class="preclass-mobile-page" data-page="members">
          <header class="preclass-mobile-nav">
            <button class="preclass-mobile-back" type="button" :aria-label="t('Preclass.Back')" @click="screen = 'detail'">
              <IconChevronRightMobile class="preclass-mobile-back-icon" :size="22" />
            </button>
            <div class="preclass-mobile-nav-title">
              {{ t('Preclass.Members') }}
            </div>
          </header>
          <div class="preclass-mobile-sheet">
            <div class="preclass-mobile-block">
              <p v-if="attendees && !attendees.length" class="preclass-mobile-member-empty">
                {{ t('Schedule.NoScheduledMembers') }}
              </p>
              <div v-for="user in attendees" :key="user.userId" class="preclass-mobile-member">
                <i>{{ mark(user.userName) }}</i>
                <span>{{ user.userName }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div
        v-show="screen === 'home'"
        class="preclass-mobile-mask"
        :class="{ 'is-open': accountOpen }"
        @click="accountOpen = false"
      />
      <div
        v-show="screen === 'home'"
        class="preclass-mobile-account"
        :class="{ 'is-open': accountOpen, 'is-dragging': accountDragging }"
        :style="accountStyle"
        role="dialog"
        :aria-label="t('Home.Logout')"
        :aria-hidden="!accountOpen"
      >
        <div class="preclass-mobile-handle" @pointerdown="onAccountDragStart">
          <i />
        </div>
        <div class="preclass-mobile-account-head">
          <TUIAvatar :size="44" :src="avatarUrl" :alt="userName || t('Preconference.AvatarFallback')" />
          <div class="preclass-mobile-account-name">
            {{ userName }}
          </div>
        </div>
        <ProfileUserId
          v-if="loginUserInfo?.userId"
          class="preclass-mobile-account-uid"
          :user-id="loginUserInfo.userId"
          size="lg"
        />
        <button class="preclass-mobile-logout" type="button" @click="askLogout">
          <IconLogout :size="18" />
          {{ t('Home.Logout') }}
        </button>
      </div>

      <TUIDialog
        :open="logoutOpen"
        :title="t('Home.Logout')"
        :confirm-text="t('Home.Logout')"
        :cancel-text="t('Preclass.Cancel')"
        :closable="false"
        :close-on-overlay="false"
        @confirm="emit('logout')"
        @close="logoutOpen = false"
      >
        {{ t('Preclass.LogoutConfirm') }}
      </TUIDialog>
    </div>
  </RoomKitProvider>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useLoginState } from 'tuikit-atomicx-vue3/room';
import {
  IconCheck,
  IconChevronRightMobile,
  IconCopy,
  IconEduPreEmpty,
  IconLogout,
  Orientation,
  RoomKitProvider,
  TUIAvatar,
  TUIDatePicker,
  TUIDialog,
  TUILoading,
  TUISegmented,
  TUIToast,
  t,
  useOrientation,
} from '../../../base';
import type { PickedContact } from '../../../features/Participants/contactData';
import eduIconUrl from './assets/roomkit-edu-icon.svg';
import ProfileUserId from './ProfileUserId.vue';
import ResumeBanner from './ResumeBanner.vue';
import { CLASS_MODES } from '../../../features/Schedule/classMode';
import type { ClassCourse, ClassRole } from '../../../features/Schedule/classTypes';
import CourseCard from '../../../features/Schedule/ClassBoardPC/CourseCard.vue';
import { copyText, inviteText, useCopyFeedback } from '../../../features/Schedule/classCopy';
import {
  addDays,
  browserTimezoneLabel,
  dayStart,
  durationLabel,
  formatClock,
  formatDayLabel,
  sameDay,
  toDateKey,
  weekStart,
} from '../../../features/Schedule/classScheduleTime';
import { useRoomKitState } from '../../../core';
import { useShareLink } from '../../../features';
import { useClassSchedule } from '../../../features/Schedule/useClassSchedule';

withDefaults(defineProps<{
  resumeRoomId?: string;
  /** The lobby identity switch on H5 is the student role. */
  role?: ClassRole;
}>(), {
  resumeRoomId: '',
  role: 'student',
});

const emit = defineEmits<{
  join: [roomId: string];
  logout: [];
  resumeDismiss: [];
  roleChange: [role: ClassRole];
  /** An invite text or class link reached the clipboard. */
  invite: [];
}>();

type Screen = 'home' | 'detail' | 'members';

const { loginUserInfo } = useLoginState();
const userName = computed(() => loginUserInfo.value?.userName || loginUserInfo.value?.userId || '');
const avatarUrl = computed(() => loginUserInfo.value?.avatarUrl || '');

const roleOptions = computed(() => [
  { value: 'student', label: t('Preclass.RoleStudent') },
]);

const WEEK_KEYS = [
  'Schedule.CalSun',
  'Schedule.CalMon',
  'Schedule.CalTue',
  'Schedule.CalWed',
  'Schedule.CalThu',
  'Schedule.CalFri',
  'Schedule.CalSat',
];

const { shareLink: configuredLink } = useRoomKitState();
const shareLinkOf = useShareLink(configuredLink);
const { courses, isLoaded, fetchAttendees } = useClassSchedule();
const { copied, copy, reset } = useCopyFeedback();

/* ── Enter flow: join first; the room opens the device check ───────────── */

function enterClass(roomId: string) {
  emit('join', roomId);
}

const screen = ref<Screen>('home');
const selected = ref<ClassCourse>();
const attendeeCache = ref<Record<string, PickedContact[]>>({});
const accountOpen = ref(false);
const accountDragging = ref(false);
const accountOffset = ref(0);
const logoutOpen = ref(false);

const accountStyle = computed(() => (
  accountDragging.value ? { transform: `translateY(${accountOffset.value}px)` } : undefined
));

/* ── Day / week / month selection ─────────────────────────────────────── */

const today = computed(() => dayStart(new Date()));
const selectedDay = ref(dayStart(new Date()));
/** Portrait's week strip starts on the Sunday of the selected day's week. */
const anchorDay = ref(weekStart(selectedDay.value));

/* useOrientation reads the view's own box, not the screen, so an embedded kit rotates with its box. */
const rootRef = ref<HTMLElement | null>(null);
const { orientation } = useOrientation(rootRef);
const isLandscape = computed(() => orientation.value === Orientation.Landscape);
const isIOSChrome = /CriOS/.test(navigator.userAgent) && (
  /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
);

const markedDays = computed(() => new Set(courses.value
  .map(course => toDateKey(new Date(course.start * 1000)))));

const dayCourses = computed(() => courses.value
  .filter(course => sameDay(new Date(course.start * 1000), selectedDay.value)));

const isToday = computed(() => sameDay(selectedDay.value, today.value));
const selectedKey = computed(() => toDateKey(selectedDay.value));
const weekLabels = computed(() => WEEK_KEYS.map(key => t(key)));

function selectKey(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  selectDay(new Date(year, month - 1, day));
}

function selectDay(date: Date) {
  selectedDay.value = dayStart(date);
  anchorDay.value = weekStart(selectedDay.value);
}

function shiftDay(delta: number) {
  // Portrait steps by week and lands on the strip's first day, like the mock.
  selectDay(addDays(anchorDay.value, delta * 7));
}

function goToday() {
  selectDay(new Date());
}

/* ── Detail sheet state ───────────────────────────────────────────────── */

const attendees = computed(() => (
  selected.value ? attendeeCache.value[selected.value.roomId] : undefined
));
const faceAttendees = computed(() => (attendees.value ?? []).slice(0, 3));
const memberCount = computed(() => (
  attendees.value ? t('Schedule.AttendeeCount', { count: attendees.value.length }) : '—'
));
const shareLink = computed(() => (selected.value ? shareLinkOf(selected.value.roomId) : ''));
const startLabel = computed(() => {
  if (!selected.value) {
    return '';
  }
  return `${formatDayLabel(new Date(selected.value.start * 1000))} ${formatClock(selected.value.start)}`;
});
const durationMinutes = computed(() => (
  selected.value ? Math.max(1, Math.round((selected.value.end - selected.value.start) / 60)) : 0
));

watch(courses, (list) => {
  if (!selected.value) {
    return;
  }
  const next = list.find(course => course.roomId === selected.value?.roomId);
  if (next) {
    selected.value = next;
  }
});

watch(screen, (value) => {
  if (value === 'home') {
    reset();
    accountOpen.value = false;
  }
});

function mark(name: string): string {
  return name.trim().slice(0, 1);
}

async function loadAttendees(roomId: string) {
  if (!roomId || attendeeCache.value[roomId]) {
    return;
  }
  try {
    const list = await fetchAttendees(roomId);
    attendeeCache.value = { ...attendeeCache.value, [roomId]: list };
  } catch (error) {
    console.error('[PreclassMobile] Failed to load class members:', error);
  }
}

async function openDetail(course: ClassCourse) {
  selected.value = course;
  accountOpen.value = false;
  loadAttendees(course.roomId);
  await nextTick();
  screen.value = 'detail';
}

async function copyInvite() {
  if (!selected.value) {
    return;
  }
  const names = (attendees.value ?? []).map(user => user.userName).filter(Boolean).join(t('Schedule.NameSep'));
  const text = [
    inviteText(selected.value, shareLink.value),
    names ? `${t('Preclass.Members')}${t('LabelSep')}${names}` : '',
  ].filter(Boolean).join('\n');
  try {
    await copyText(text);
    TUIToast.success(t('Preclass.Copied'));
    emit('invite');
  } catch {
    TUIToast.error(t('Preclass.CopyFailed'));
  }
}

async function copyLink() {
  if (!shareLink.value) {
    return;
  }
  await copy('link', shareLink.value);
  if (copied.value === 'link') {
    emit('invite');
  }
}

function askLogout() {
  accountOpen.value = false;
  logoutOpen.value = true;
}

function onAccountDragStart(event: PointerEvent) {
  if (!accountOpen.value || event.button !== 0) {
    return;
  }
  const sheet = (event.currentTarget as HTMLElement).parentElement;
  if (!sheet) {
    return;
  }
  sheet.setPointerCapture(event.pointerId);
  const startY = event.clientY;
  let lastY = event.clientY;
  let lastTime = performance.now();
  let velocity = 0;
  let dragging = false;

  function move(next: PointerEvent) {
    const now = performance.now();
    velocity = (next.clientY - lastY) / (now - lastTime || 16);
    lastY = next.clientY;
    lastTime = now;
    const raw = next.clientY - startY;
    if (!dragging) {
      if (raw < 8) {
        return;
      }
      dragging = true;
      accountDragging.value = true;
    }
    accountOffset.value = Math.max(0, raw);
  }

  function end() {
    sheet?.removeEventListener('pointermove', move);
    sheet?.removeEventListener('pointerup', end);
    sheet?.removeEventListener('pointercancel', end);
    const dismiss = dragging && (accountOffset.value > 48 || velocity > 0.55);
    accountDragging.value = false;
    accountOffset.value = 0;
    if (dismiss) {
      accountOpen.value = false;
    }
  }

  sheet.addEventListener('pointermove', move);
  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);
}
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as mixins;

.preclass-mobile-root {
  --edu-safe-top: env(safe-area-inset-top);
  --edu-safe-right: env(safe-area-inset-right);
  --edu-safe-bottom: env(safe-area-inset-bottom);
  --edu-safe-left: env(safe-area-inset-left);

  width: 100%;
  height: 100%;
}

.preclass-mobile {
  /* Course cards inherit these lobby fills. */
  --pre-fill: color-mix(in srgb, var(--rk-text-primary) 5%, transparent);
  --pre-fill-hover: color-mix(in srgb, var(--rk-text-primary) 9%, transparent);

  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: var(--rk-text-primary);

  /* Same gradient + glass look as the PC lobby; cards nearly fill the phone, so no shadow. */
  background:
    radial-gradient(420px 320px at 0% -6%, color-mix(in srgb, var(--rk-brand) 11%, transparent), transparent 62%),
    radial-gradient(380px 300px at 106% 104%, color-mix(in srgb, #ba68c8 9%, transparent), transparent 60%),
    var(--rk-bg-page);
  container: preclass / size;
}

.preclass-mobile-main,
.preclass-mobile-body,
.preclass-mobile-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.preclass-mobile-bar {
  display: flex;
  flex: none;
  gap: 10px;
  align-items: center;
  height: calc(56px + var(--edu-safe-top));
  padding: var(--edu-safe-top) calc(16px + var(--edu-safe-right)) 0 calc(16px + var(--edu-safe-left));
}

.preclass-mobile-brand {
  display: flex;
  flex: 1 1 auto;
  gap: 8px;
  align-items: center;
  min-width: 0;
}

.preclass-mobile-mark {
  display: block;
  flex: none;
  width: 32px;
  height: 32px;
}

.preclass-mobile-brand-name {
  @include mixins.ellipsis;

  font-size: 15px;
  font-weight: 650;
}

.preclass-mobile-brand-name em {
  font-style: normal;
  font-weight: 700;
  color: var(--rk-brand);
}

.preclass-mobile-role {
  flex: none;
}

.preclass-mobile-user {
  @include mixins.icon-button(32px);

  border-radius: 50%;
}

.preclass-mobile-user[aria-expanded='true'] {
  box-shadow: 0 0 0 2px var(--rk-brand);
}

.preclass-mobile-body {
  padding: 12px calc(16px + var(--edu-safe-right)) 0 calc(16px + var(--edu-safe-left));
}

/* One transparent panel: the date picker above, the day's cards below. */
.preclass-mobile-panel {
  gap: 16px;
}

.preclass-mobile-top {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 16px;
}

/* Landscape puts the month board beside the cards. Orientation follows the kit box. */
.preclass-mobile[data-orient='landscape'] .preclass-mobile-panel {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  column-gap: 24px;
}

/* iOS Chrome already keeps the page out of the notch gutters in landscape;
   its env() side insets would double with ours. */
.preclass-mobile[data-orient='landscape'][data-browser='ios-chrome'] {
  --edu-safe-left: 0px;
  --edu-safe-right: 0px;
}

.preclass-mobile[data-orient='landscape'] .preclass-mobile-top {
  max-height: 100%;
  padding-bottom: 12px;
  overflow: auto;
  scrollbar-width: none;
}

.preclass-mobile-pane,
.preclass-mobile-cards {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.preclass-mobile-cards {
  gap: 14px;
  padding: 2px 0 calc(20px + var(--edu-safe-bottom));
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.preclass-mobile-cards::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.preclass-mobile-empty,
.preclass-mobile-member-empty {
  margin: 0;
  font-size: var(--rk-fs-md);
  line-height: 20px;
  color: var(--rk-text-tertiary);
  text-align: center;
}

.preclass-mobile-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  padding: 28px 8px;
}

/* The design's day-empty card: art, title, hint, and back-to-today. */
.preclass-mobile-empty.is-day {
  flex: 1;
  gap: 0;
  min-height: 220px;
  padding: 28px 20px;
  margin: 2px 0 calc(16px + var(--edu-safe-bottom));
  background:
    radial-gradient(90% 50% at 50% 0%, color-mix(in srgb, var(--rk-brand) 8%, transparent), transparent 72%),
    radial-gradient(70% 40% at 100% 100%, color-mix(in srgb, var(--rk-brand) 7%, transparent), transparent 70%),
    color-mix(in srgb, var(--rk-text-primary) 4%, transparent);
  border-radius: 16px;
}

.preclass-mobile-empty-art {
  width: 200px;
  height: 150px;
}

.preclass-mobile-empty-title {
  margin-top: 16px;
  font-size: 17px;
  font-weight: 600;
  line-height: 24px;
  color: var(--rk-text-primary);
}

.preclass-mobile-empty-hint {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--rk-text-tertiary);
}

.preclass-mobile-empty-btn {
  height: 36px;
  padding: 0 20px;
  margin-top: 20px;
  font: inherit;
  font-size: 15px;
  font-weight: 500;
  color: var(--rk-text-primary);
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-text-primary) 8%, transparent);
  border: 0;
  border-radius: 10px;
}

.preclass-mobile-empty-btn:active {
  background: color-mix(in srgb, var(--rk-text-primary) 12%, transparent);
}

.preclass-mobile-member-empty {
  padding: 16px 0;
}

.preclass-mobile-detail {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  pointer-events: none;
  visibility: hidden;
  background: var(--rk-bg-page);
  transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s 0.32s;
  transform: translateX(100%);
}

.preclass-mobile-detail[data-screen='detail'],
.preclass-mobile-detail[data-screen='members'] {
  pointer-events: auto;
  visibility: visible;
  transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s;
  transform: none;
}

.preclass-mobile-page {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: var(--rk-bg-page);
}

.preclass-mobile-page[data-page='members'] {
  transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
  transform: translateX(100%);
}

.preclass-mobile-detail[data-screen='members'] .preclass-mobile-page[data-page='members'] {
  transform: none;
}

.preclass-mobile-nav {
  display: grid;
  flex: none;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
  height: calc(52px + var(--edu-safe-top));
  padding: var(--edu-safe-top) calc(6px + var(--edu-safe-right)) 0 calc(6px + var(--edu-safe-left));
}

.preclass-mobile-back {
  @include mixins.icon-button(44px);

  color: var(--rk-text-primary);
}

.preclass-mobile-back-icon {
  transform: rotate(180deg);
}

.preclass-mobile-nav-title {
  @include mixins.ellipsis;

  font-size: 17px;
  font-weight: 600;
  text-align: center;
}

.preclass-mobile-sheet {
  flex: 1;
  min-height: 0;
  padding: 12px calc(16px + var(--edu-safe-right)) calc(16px + var(--edu-safe-bottom)) calc(16px + var(--edu-safe-left));
  overflow: auto;
}

.preclass-mobile-block {
  padding: 4px 16px;
  margin: 0 0 12px;
  background: var(--rk-bg-surface);
  border-radius: 12px;
}

.preclass-mobile-line {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
  min-height: 52px;
  padding: 0;
  font: inherit;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
}

button.preclass-mobile-line {
  cursor: pointer;
}

button.preclass-mobile-line:disabled {
  cursor: default;
}

.preclass-mobile-line > span {
  flex: none;
  width: 80px;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-primary);
  white-space: nowrap;
}

/* stylelint-disable-next-line no-descending-specificity -- Kept with the detail sheet block; the chip strip above owns its own b rules. */
.preclass-mobile-line > b {
  display: flex;
  flex: 1;
  gap: 6px;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  font-size: var(--rk-fs-md);
  font-weight: 450;
  color: var(--rk-text-secondary);
}

.preclass-mobile-line > b > span:not(.preclass-mobile-faces) {
  @include mixins.ellipsis;
}

/* stylelint-disable-next-line no-descending-specificity -- Kept in its original order so the cascade stays unchanged. */
.preclass-mobile-face,
.preclass-mobile-member i,
.preclass-mobile-faces i {
  display: grid;
  flex: none;
  place-items: center;
  font-style: normal;
  font-weight: 650;
  color: var(--rk-avatar-fg, var(--rk-brand));
  background: var(--rk-avatar-bg, color-mix(in srgb, var(--rk-brand) 18%, transparent));
  border-radius: 999px;
}

/* stylelint-disable-next-line no-descending-specificity -- Kept in its original order so the cascade stays unchanged. */
.preclass-mobile-face,
.preclass-mobile-faces i {
  width: 22px;
  height: 22px;
  font-size: 11px;
}

.preclass-mobile-faces {
  display: flex;
  flex: none;
}

.preclass-mobile-faces i {
  margin-left: -6px;
  box-shadow: 0 0 0 1.5px var(--rk-bg-surface);
}

.preclass-mobile-faces i:first-child {
  margin-left: 0;
}

.preclass-mobile-chev {
  flex: none;
  color: var(--rk-text-tertiary);
}

.preclass-mobile-copy {
  display: grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  color: var(--rk-text-tertiary);
  cursor: pointer;
  background: var(--rk-bg-surface);
  border: 0;
  border-radius: 8px;
  transition: transform 0.12s ease;
}

.preclass-mobile-copy:active {
  transform: scale(0.88);
}

.preclass-mobile-copy.is-copied {
  color: var(--rk-brand);
}

.preclass-mobile-foot {
  display: flex;
  flex: none;
  gap: 12px;
  padding: 8px calc(16px + var(--edu-safe-right)) calc(20px + var(--edu-safe-bottom)) calc(16px + var(--edu-safe-left));
}

.preclass-mobile-go {
  flex: 1;
  height: 48px;
  font: inherit;
  font-size: var(--rk-fs-lg);
  font-weight: 600;
  color: var(--rk-text-on-brand, #fff);
  cursor: pointer;
  background: var(--rk-brand);
  border: 0;
  border-radius: 12px;
}

.preclass-mobile-go.is-secondary {
  font-weight: 500;
  color: var(--rk-text-primary);
  background: var(--rk-bg-surface);
}

.preclass-mobile-member {
  display: flex;
  gap: 10px;
  align-items: center;
  min-height: 52px;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-primary);
}

/* stylelint-disable-next-line no-descending-specificity -- Kept in its original order so the cascade stays unchanged. */
.preclass-mobile-member i {
  width: 32px;
  height: 32px;
  font-size: 13px;
}

.preclass-mobile-mask {
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none;
  background: rgba(0, 0, 0, 0.45);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.preclass-mobile-mask.is-open {
  pointer-events: auto;
  opacity: 1;
}

.preclass-mobile-account {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 31;
  display: flex;
  flex-direction: column;
  padding: 0 var(--edu-safe-right) calc(16px + var(--edu-safe-bottom)) var(--edu-safe-left);
  pointer-events: none;
  background: var(--rk-bg-surface);
  border-top: 1px solid var(--rk-border);
  border-radius: 16px 16px 0 0;
  transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
  transform: translateY(100%);
}

.preclass-mobile-account.is-open {
  pointer-events: auto;
  transform: translateY(0);
}

.preclass-mobile-account.is-dragging {
  touch-action: none;
  transition: none;
}

.preclass-mobile-handle {
  display: flex;
  justify-content: center;
  padding: 10px 0 4px;
  touch-action: none;
  cursor: grab;
}

/* stylelint-disable-next-line no-descending-specificity -- Kept in its original order so the cascade stays unchanged. */
.preclass-mobile-handle i {
  width: 36px;
  height: 4px;
  background: var(--rk-border);
  border-radius: 2px;
}

.preclass-mobile-account-head {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 8px 16px 12px;
}

.preclass-mobile-account-name {
  @include mixins.ellipsis;

  font-size: var(--rk-fs-lg);
  font-weight: 600;
  color: var(--rk-text-primary);
}

.preclass-mobile-account-uid {
  margin: 0 16px 12px;
}

.preclass-mobile-logout {
  display: flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  height: 44px;
  margin: 4px 16px 8px;
  font: inherit;
  font-size: var(--rk-fs-lg);
  font-weight: 600;
  color: var(--rk-danger);
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-danger) 14%, transparent);
  border: 0;
  border-radius: 12px;
}

.preclass-mobile-logout:active {
  background: color-mix(in srgb, var(--rk-danger) 22%, transparent);
}

@container preclass (min-aspect-ratio: 1) {
  .preclass-mobile-bar {
    height: calc(48px + var(--edu-safe-top));
  }

  .preclass-mobile-body {
    padding-top: 0;
  }
}
</style>

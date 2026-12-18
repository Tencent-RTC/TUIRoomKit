<template>
  <RoomKitProvider class="preclass-root" scene="education">
    <div class="preclass-view">
      <Topbar
        class="preclass-topbar"
        :user-name="userName"
        :user-id="loginUserInfo?.userId"
        :avatar-url="avatarUrl"
        @logout="emit('logout')"
      >
        <template #actions>
          <TUISegmented
            class="preclass-role"
            size="sm"
            track="var(--pre-fill)"
            :model-value="props.role"
            :options="roleOptions"
            :aria-label="t('Preclass.Identity')"
            @update:model-value="emit('roleChange', $event as ClassRole)"
          />
        </template>
      </Topbar>
      <ResumeBanner
        v-if="resumeRoomId"
        :room-id="resumeRoomId"
        :course="findCourseByRoomId(resumeRoomId)"
        @back="enterClass(resumeRoomId)"
        @dismiss="emit('resumeDismiss')"
      />

      <main class="preclass-main">
        <div class="preclass-lobby">
          <aside class="preclass-side">
            <button
              v-if="isTeacher"
              type="button"
              class="preclass-book-btn"
              @click="openBookPane(toDateKey(selectedDay))"
            >
              <span class="preclass-book-badge">
                <IconPlus :size="16" />
              </span>
              <span class="preclass-book-text">
                <b>{{ t('Preclass.Book') }}</b>
                <small>{{ t('Preclass.BookTip') }}</small>
              </span>
              <IconChevron class="preclass-book-arrow" :size="16" />
            </button>

            <TUIDatePicker
              mode="card"
              :model-value="toDateKey(selectedDay)"
              :marked-days="markedDays"
              :weekdays="monthWeekdays"
              :format-month="(y, m) => t('Preclass.MonthFull', { y, m })"
              :prev-month-label="t('Schedule.PrevMonth')"
              :next-month-label="t('Schedule.NextMonth')"
              :today-label="t('Calendar.Today')"
              @update:model-value="onMonthPick"
            />

            <div class="preclass-soon">
              <span class="preclass-soon-title">{{ t('Preclass.Upcoming') }}</span>
              <template v-if="soonDays.length">
                <button
                  v-for="row in soonDays"
                  :key="row.key"
                  type="button"
                  class="preclass-soon-day"
                  @click="selectDay(row.date)"
                >
                  <span>{{ row.label }}</span>
                  <b>{{ t('Preclass.Lessons', { count: row.count }) }}</b>
                </button>
              </template>
              <div v-else class="preclass-soon-none">
                <IconEduPreSoonEmpty class="preclass-soon-none-art" />
                <span>{{ t('Preclass.UpcomingNone') }}</span>
              </div>
            </div>

            <button
              v-if="nextCourse"
              type="button"
              class="preclass-stat"
              :class="{ 'is-zero': !monthRemaining }"
              @click="selectDay(new Date(nextCourse.start * 1000))"
            >
              <b class="preclass-stat-value">{{ monthRemaining }}</b>
              <span class="preclass-stat-label">
                <span>{{ t('Preclass.MonthLeft') }}</span>
                <span>{{ t('Preclass.NextStart', { time: nextCourseLabel }) }}</span>
              </span>
            </button>
            <div v-else class="preclass-stat is-zero">
              <b class="preclass-stat-value">{{ monthRemaining }}</b>
              <span class="preclass-stat-label">
                <span>{{ t('Preclass.MonthLeft') }}</span>
                <span v-if="isTeacher">{{ t('Preclass.BookHint') }}</span>
              </span>
            </div>
          </aside>

          <section class="preclass-panel">
            <header class="preclass-panel-head">
              <button
                v-if="pane !== 'list'"
                type="button"
                class="preclass-back"
                :aria-label="t('Preclass.Back')"
                @click="showListPane()"
              >
                <IconChevron class="preclass-back-icon" :size="18" />
              </button>
              <div class="preclass-panel-titles">
                <h2 class="preclass-panel-title">
                  {{ panelTitle }} <em v-if="panelTitleTail">{{ panelTitleTail }}</em>
                </h2>
                <p v-if="pane === 'list'" class="preclass-panel-sub">
                  {{ daySummary }}
                </p>
              </div>
            </header>

            <div class="preclass-panel-body">
              <div v-show="pane === 'list'" class="preclass-pane">
                <CourseList
                  :courses="dayCourses"
                  :can-manage="isTeacher"
                  :is-loaded="isLoaded"
                  :link-of="shareLinkOf"
                  @join="enterClass"
                  @open="openDetail"
                  @more="onMore"
                  @invite="emit('invite')"
                >
                  <template #empty>
                    <div class="preclass-day-empty">
                      <IconEduPreEmpty class="preclass-day-empty-art" />
                      <b class="preclass-day-empty-title">{{ t(dayEmptyKey) }}</b>
                      <button
                        v-if="isTeacher && selectedDay >= today"
                        type="button"
                        class="preclass-day-empty-book"
                        @click="openBookPane(toDateKey(selectedDay))"
                      >
                        <IconPlus :size="16" />
                        <span>{{ t('Preclass.BookOnDay', { date: t('Preclass.MonthDay', { m: selectedDay.getMonth() + 1, d: selectedDay.getDate() }) }) }}</span>
                      </button>
                    </div>
                  </template>
                </CourseList>
              </div>

              <div v-if="pane === 'book'" class="preclass-pane">
                <BookForm
                  :load-contact-list="loadContactList"
                  :key="formKey"
                  :course="editingCourse"
                  :attendees="editingCourse ? attendeesOf(editingCourse.roomId) : undefined"
                  :default-title="t('Classroom.DefaultName', { name: userName })"
                  :default-date-key="bookSeedDateKey"
                  :submitting="submitting"
                  @submit="submitBook"
                  @cancel="closeBook"
                />
              </div>

              <form
                v-show="pane === 'join'"
                class="preclass-pane preclass-join"
                novalidate
                @submit.prevent="submitJoin"
              >
                <div class="preclass-join-room">
                  <label class="preclass-join-label" for="preclass-join-input">
                    {{ t('Preclass.RoomId') }}
                  </label>
                  <div class="preclass-join-box">
                    <input
                      id="preclass-join-input"
                      v-model="joinInput"
                      class="preclass-join-input"
                      type="text"
                      inputmode="numeric"
                      :maxlength="JOIN_MAX_DIGITS + 2"
                      autocomplete="off"
                      :placeholder="t('Preclass.RoomIdPlaceholder')"
                      @input="onJoinInput"
                    >
                    <button
                      v-if="joinDigits"
                      type="button"
                      class="preclass-join-clear"
                      :aria-label="t('Preclass.RoomIdRequired')"
                      @click="clearJoin"
                    >
                      <IconClose :size="11" />
                    </button>
                  </div>
                  <p v-if="joinFoundLabel" class="preclass-join-found">
                    <IconCheck :size="14" />
                    <span>{{ joinFoundLabel }}</span>
                  </p>
                </div>
                <p v-if="joinErrorKey" class="preclass-join-error" role="alert">
                  {{ t(joinErrorKey) }}
                </p>
                <button type="submit" class="preclass-join-submit">
                  {{ t('Preclass.Join') }}
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>

      <CourseDetailDialog
        v-model:open="detailOpen"
        :course="detailCourse"
        :link="detailCourse ? shareLinkOf(detailCourse.roomId) : ''"
        :attendees="detailCourse ? attendeesOf(detailCourse.roomId) ?? [] : []"
        @join="enterClass"
        @invite="emit('invite')"
      />
      <CourseCancelDialog v-model:open="cancelOpen" :busy="cancelling" @confirm="confirmCancel" />
    </div>
  </RoomKitProvider>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useLoginState } from 'tuikit-atomicx-vue3/room';
import {
  IconCheck,
  IconChevron,
  IconClose,
  IconEduPreEmpty,
  IconEduPreSoonEmpty,
  IconPlus,
  RoomKitProvider,
  TUIDatePicker,
  TUISegmented,
  TUIToast,
  t,
} from '../../../base';
import type { PickedContact } from '../../../features/Participants/contactData';
import ResumeBanner from './ResumeBanner.vue';
import Topbar from './Topbar.vue';
import BookForm from '../../../features/Schedule/ClassBookFormPC/ClassBookFormPC.vue';
import CourseList from '../../../features/Schedule/ClassBoardPC/CourseList.vue';
import CourseCancelDialog from '../../../features/Schedule/ClassCancelDialog/ClassCancelDialog.vue';
import CourseDetailDialog from '../../../features/Schedule/ClassDetailDialog/ClassDetailDialog.vue';
import { useRoomKitState } from '../../../core';
import { useContactLoader, useShareLink } from '../../../features';
import { useClassSchedule } from '../../../features/Schedule/useClassSchedule';
import { addDays, dayStart, formatClock, sameDay, toDateKey } from '../../../features/Schedule/classScheduleTime';
import type { BookInput, CourseMoreCommand } from '../../../features/Schedule/useClassSchedule';
import type { ClassCourse, ClassRole } from '../../../features/Schedule/classTypes';

type PanelPane = 'list' | 'book' | 'join';

/** Grouped digit display in the join box: 3-3-3 like the design's room id text. */
const JOIN_MAX_DIGITS = 9;
const JOIN_STEP = 3;
const WEEK_KEYS = [
  'Calendar.Sun',
  'Calendar.Mon',
  'Calendar.Tue',
  'Calendar.Wed',
  'Calendar.Thu',
  'Calendar.Fri',
  'Calendar.Sat',
];

const MONTH_WEEK_KEYS = [
  'Schedule.CalSun',
  'Schedule.CalMon',
  'Schedule.CalTue',
  'Schedule.CalWed',
  'Schedule.CalThu',
  'Schedule.CalFri',
  'Schedule.CalSat',
];

const monthWeekdays = computed(() => MONTH_WEEK_KEYS.map(key => t(key)));

const props = defineProps<{
  role: ClassRole;
  resumeRoomId?: string;
}>();

const emit = defineEmits<{
  join: [roomId: string];
  logout: [];
  roleChange: [role: ClassRole];
  resumeDismiss: [];
  /** A new class was booked; hosts track the booking step through it. */
  booked: [];
  /** An invite text or class link reached the clipboard. */
  invite: [];
}>();

const { loginUserInfo } = useLoginState();
const userName = computed(() => loginUserInfo.value?.userName || loginUserInfo.value?.userId || '');
const avatarUrl = computed(() => loginUserInfo.value?.avatarUrl || '');
const isTeacher = computed(() => props.role === 'teacher');

const roleOptions = computed(() => [
  { value: 'teacher', label: t('Preclass.RoleTeacher') },
  { value: 'student', label: t('Preclass.RoleStudent') },
]);

const { shareLink, contactList } = useRoomKitState();
const shareLinkOf = useShareLink(shareLink);
const loadContactList = useContactLoader(contactList);
const { now, courses, isLoaded, fetchAttendees, book, update, cancel } = useClassSchedule();

const today = computed(() => dayStart(new Date(now.value)));

function findCourseByRoomId(roomId: string): ClassCourse | undefined {
  return courses.value.find(course => course.roomId === roomId);
}

/* ── Day / month selection ────────────────────────────────────────────── */

const selectedDay = ref(dayStart(new Date()));
const pane = ref<PanelPane>('list');

const markedDays = computed(() => new Set(courses.value
  .map(course => toDateKey(new Date(course.start * 1000)))));

const dayCourses = computed(() => courses.value
  .filter(course => sameDay(new Date(course.start * 1000), selectedDay.value)));

function onMonthPick(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  selectDay(new Date(year, month - 1, day));
}

function selectDay(date: Date) {
  selectedDay.value = dayStart(date);
  pane.value = 'list';
}

const isToday = computed(() => sameDay(selectedDay.value, today.value));
const weekdayLabel = computed(() => t(WEEK_KEYS[selectedDay.value.getDay()]));

const PANE_TITLES: Record<PanelPane, string> = {
  list: '',
  book: 'Preclass.Book',
  join: 'Preclass.Join',
};

const panelTitle = computed(() => (pane.value === 'list'
  ? t('Preclass.MonthDay', { m: selectedDay.value.getMonth() + 1, d: selectedDay.value.getDate() })
  : t(PANE_TITLES[pane.value])));

const panelTitleTail = computed(() => (pane.value === 'list'
  ? [weekdayLabel.value, isToday.value ? t('Calendar.Today') : ''].filter(Boolean).join(' · ')
  : ''));

const daySummary = computed(() => {
  const total = dayCourses.value.length;
  if (!total) return t('Preclass.DayNone');
  const live = dayCourses.value.filter(course => course.status === 'live').length;
  return t('Preclass.DaySummary', { count: total, live, idle: total - live });
});

const dayEmptyKey = computed(() => (isTeacher.value ? 'Preclass.EmptyTeacher' : 'Preclass.EmptyStudent'));

/* ── Sidebar: upcoming days and this month's counter ─────────────────── */

const SOON_DAY_WINDOW = 3;

const soonDays = computed(() => {
  const days = new Map<number, number>();
  // Only the nearest three days count, today included: today, tomorrow, the day after.
  const windowEnd = addDays(today.value, SOON_DAY_WINDOW).getTime();
  courses.value.forEach((course) => {
    const day = dayStart(new Date(course.start * 1000));
    if (day < today.value || day.getTime() >= windowEnd) return;
    days.set(day.getTime(), (days.get(day.getTime()) ?? 0) + 1);
  });
  return [...days.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([time, count]) => {
      const date = new Date(time);
      return {
        key: time,
        date,
        count,
        label: `${date.getMonth() + 1}/${date.getDate()} ${t(WEEK_KEYS[date.getDay()])}`,
      };
    });
});

const monthRemaining = computed(() => {
  const month = today.value.getMonth();
  const year = today.value.getFullYear();
  return courses.value.filter((course) => {
    const date = new Date(course.start * 1000);
    return course.status !== 'live' && date.getMonth() === month && date.getFullYear() === year;
  }).length;
});

const nextCourse = computed(() => courses.value
  .filter(course => course.status !== 'live' && course.start * 1000 > now.value)
  .sort((a, b) => a.start - b.start)[0]);

const nextCourseLabel = computed(() => {
  const course = nextCourse.value;
  if (!course) return '';
  const date = new Date(course.start * 1000);
  const dayText = sameDay(date, today.value)
    ? t('Calendar.Today')
    : `${date.getMonth() + 1}/${date.getDate()}`;
  return `${dayText} ${formatClock(course.start)}`;
});

/* ── Booking ──────────────────────────────────────────────────────────── */

const editingCourse = ref<ClassCourse>();
const formKey = ref(0);
const bookSeedDateKey = ref<string>();
const submitting = ref(false);

// Rosters are fetched per class on demand and dropped whenever that class is rewritten.
const attendeeCache = ref<Record<string, PickedContact[]>>({});

function attendeesOf(roomId: string): PickedContact[] | undefined {
  return attendeeCache.value[roomId];
}

async function loadAttendees(roomId: string, force = false) {
  if (!roomId || (!force && attendeeCache.value[roomId])) return;
  try {
    const list = await fetchAttendees(roomId);
    attendeeCache.value = { ...attendeeCache.value, [roomId]: list };
  } catch (error) {
    console.error('[PreClassView] Failed to load class members:', error);
  }
}

/** The role switch keeps this component mounted, so close any open pane on it. */
watch(isTeacher, () => {
  showListPane();
});

function openBookPane(seedDateKey?: string) {
  if (!isTeacher.value) return;
  editingCourse.value = undefined;
  bookSeedDateKey.value = seedDateKey;
  formKey.value += 1;
  pane.value = 'book';
}

function showListPane() {
  editingCourse.value = undefined;
  bookSeedDateKey.value = undefined;
  pane.value = 'list';
}

function closeBook() {
  showListPane();
}

async function submitBook(input: BookInput) {
  const editing = editingCourse.value;
  submitting.value = true;
  try {
    const outcome = editing ? await update(editing.roomId, input) : await book(input);
    if ('failure' in outcome) {
      TUIToast.error(t(editing ? 'Preclass.UpdateFailed' : 'Preclass.BookFailed'));
      return;
    }
    TUIToast.success(t(editing ? 'Preclass.Updated' : 'Preclass.BookedToast'));
    if (!editing) {
      emit('booked');
    }
    attendeeCache.value = { ...attendeeCache.value, [outcome.roomId]: input.attendees };
    showListPane();
    selectDay(new Date(input.start * 1000));
  } finally {
    submitting.value = false;
  }
}

function openEdit(course: ClassCourse) {
  editingCourse.value = course;
  bookSeedDateKey.value = undefined;
  formKey.value += 1;
  pane.value = 'book';
  loadAttendees(course.roomId, true);
}

/* ── Detail / cancel ──────────────────────────────────────────────────── */

const detailOpen = ref(false);
const detailCourse = ref<ClassCourse>();
const cancelOpen = ref(false);
const cancelCourse = ref<ClassCourse>();
const cancelling = ref(false);

function openDetail(course: ClassCourse) {
  detailCourse.value = course;
  detailOpen.value = true;
  loadAttendees(course.roomId);
}

function onMore(course: ClassCourse, command: CourseMoreCommand) {
  if (command === 'detail') {
    openDetail(course);
  } else if (command === 'edit') {
    openEdit(course);
  } else {
    cancelCourse.value = course;
    cancelOpen.value = true;
  }
}

async function confirmCancel() {
  if (!cancelCourse.value || cancelling.value) return;
  cancelling.value = true;
  try {
    await cancel(cancelCourse.value.roomId);
    cancelOpen.value = false;
    cancelCourse.value = undefined;
    TUIToast.success(t('Preclass.Cancelled'));
  } catch (error) {
    console.error('[PreClassView] Failed to cancel class:', error);
    TUIToast.error(t('Preclass.CancelFailed'));
  } finally {
    cancelling.value = false;
  }
}

/* ── Join by class id ────────────────────────────────────────────────── */

const joinInput = ref('');
const joinErrorKey = ref('');

/** Only digits, capped like the design's 3-3-3 room id text. */
const joinDigits = computed(() => joinInput.value.replace(/\D/g, '').slice(0, JOIN_MAX_DIGITS));

/** Scheduled ids carry a scene prefix; a bare number still matches those rows. */
function resolveJoinRoom(digits: string): string {
  if (!digits) return '';
  const direct = findCourseByRoomId(digits);
  if (direct) return digits;
  return ['', 'edu_1v1_', 'edu_small_']
    .map(prefix => findCourseByRoomId(`${prefix}${digits}`))
    .find(Boolean)?.roomId ?? digits;
}

const joinFoundLabel = computed(() => {
  if (!joinDigits.value) return '';
  const course = findCourseByRoomId(resolveJoinRoom(joinDigits.value));
  if (!course) return '';
  return [course.title, t(course.status === 'live' ? 'Preclass.StatusLive' : 'Preclass.StatusIdle')]
    .filter(Boolean)
    .join(' · ');
});

function onJoinInput() {
  const digits = joinInput.value.replace(/\D/g, '').slice(0, JOIN_MAX_DIGITS);
  const grouped = digits.match(new RegExp(`.{1,${JOIN_STEP}}`, 'g'))?.join(' ') ?? '';
  if (joinInput.value !== grouped) joinInput.value = grouped;
  joinErrorKey.value = '';
}

function clearJoin() {
  joinInput.value = '';
  joinErrorKey.value = '';
}

function submitJoin() {
  const digits = joinDigits.value;
  if (!digits) {
    joinErrorKey.value = 'Preclass.RoomIdRequired';
    return;
  }
  enterClass(resolveJoinRoom(digits));
  clearJoin();
}

/* ── Enter flow: join first; the room opens the device check ───────────── */

function enterClass(roomId: string) {
  emit('join', roomId);
}
</script>

<style scoped lang="scss">
.preclass-root {
  height: 100%;
  min-height: 0;
}

.preclass-view {
  /* Lobby surface tints shared by the side column, rows and form children. */
  --pre-line: color-mix(in srgb, var(--rk-text-primary) 7%, transparent);
  --pre-fill: color-mix(in srgb, var(--rk-text-primary) 5%, transparent);
  --pre-fill-hover: color-mix(in srgb, var(--rk-text-primary) 9%, transparent);
  --pre-side: color-mix(in srgb, var(--rk-bg-page) 55%, var(--rk-bg-surface));

  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  color: var(--rk-text-primary);
  background: var(--rk-bg-page);
}

.preclass-role {
  margin-right: 12px;
  font-size: 14px;
}

.preclass-main {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 12px clamp(24px, 8.4vw, 120px) 40px;
}

/* One bordered card: sidebar on a darker tint, panel on the plain surface. */
.preclass-lobby {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  width: 100%;
  max-width: 1080px;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--rk-bg-surface);
  border: 1px solid var(--pre-line);
  border-radius: 22px;
}

.preclass-side {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  min-height: 0;
  padding: 20px;
  overflow: auto;
  background: var(--pre-side);
  border-right: 1px solid var(--pre-line);
}

.preclass-book-btn {
  display: flex;
  flex: none;
  gap: 12px;
  align-items: center;
  height: 60px;
  padding: 0 16px 0 12px;
  font: inherit;
  color: color-mix(in srgb, var(--rk-brand) 12%, #000);
  text-align: start;
  cursor: pointer;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--rk-brand) 88%, #fff) 0%,
    color-mix(in srgb, var(--rk-brand) 82%, #000) 100%
  );
  border: 0;
  border-radius: 16px;
  box-shadow: 0 8px 24px -6px color-mix(in srgb, var(--rk-brand) 35%, transparent);
  transition: filter 0.15s;
}

.preclass-book-btn:hover {
  filter: brightness(1.06);
}

.preclass-book-badge {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  color: color-mix(in srgb, var(--rk-brand) 70%, #fff);
  background: color-mix(in srgb, var(--rk-brand) 12%, #000);
  border-radius: 11px;
}

.preclass-book-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;

  b {
    font-size: 18px;
    font-weight: 600;
    line-height: 22px;
  }

  small {
    overflow: hidden;
    font-size: 12px;
    line-height: 16px;
    color: color-mix(in srgb, var(--rk-brand) 24%, #000);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

/* IconChevron points down; the entry arrow runs right. */
.preclass-book-arrow {
  flex: none;
  color: color-mix(in srgb, var(--rk-brand) 70%, #fff);
  transform: rotate(-90deg);
}

.preclass-soon {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 16px;
  border-top: 1px solid var(--pre-line);
}

.preclass-soon-title {
  margin-bottom: 2px;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-text-tertiary);
}

.preclass-soon-day {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 8px 10px;
  font: inherit;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-text-primary);
  text-align: start;
  cursor: pointer;
  background: var(--pre-fill);
  border: 0;
  border-radius: 10px;

  span {
    flex: 1;
    min-width: 0;
    font-weight: 500;
  }

  b {
    flex: none;
    font-weight: 500;
    color: var(--rk-brand);
  }
}

.preclass-soon-day:hover {
  background: var(--pre-fill-hover);
}

.preclass-soon-none {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-text-secondary);
  background: none;
  border: 1px solid var(--pre-line);
  border-radius: 12px;
}

.preclass-soon-none-art {
  width: 56px;
  height: 44px;
}

/* The month counter anchors the sidebar bottom; zero still shows the number. */
.preclass-stat {
  display: flex;
  flex: none;
  gap: 12px;
  align-items: center;
  padding: 14px 16px;
  margin-top: auto;
  font: inherit;
  text-align: start;
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-brand) 12%, var(--rk-bg-surface));
  border: 0;
  border-radius: 14px;
}

.preclass-stat:hover {
  background: color-mix(in srgb, var(--rk-brand) 16%, var(--rk-bg-surface));
}

.preclass-stat.is-zero {
  cursor: default;
  background: var(--pre-fill);
}

.preclass-stat.is-zero:hover {
  background: var(--pre-fill);
}

.preclass-stat-value {
  font-size: 28px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 32px;
  color: var(--rk-brand);
}

.preclass-stat.is-zero .preclass-stat-value {
  color: var(--rk-text-tertiary);
}

.preclass-stat-label {
  display: flex;
  flex-direction: column;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-text-secondary);
}

/* ── Panel ──────────────────────────────────────────────────────────── */

.preclass-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.preclass-panel-head {
  display: flex;
  flex: none;
  gap: 10px;
  align-items: center;
  padding: 24px 32px 20px;
  border-bottom: 1px solid var(--pre-line);
}

.preclass-back {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 8px;
}

.preclass-back:hover {
  background: var(--pre-fill-hover);
}

/* IconChevron points down; the back arrow runs left. */
.preclass-back-icon {
  transform: rotate(90deg);
}

.preclass-panel-titles {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.preclass-panel-title {
  margin: 0;
  overflow: hidden;
  font-size: 22px;
  font-weight: 600;
  line-height: 28px;
  text-overflow: ellipsis;
  white-space: nowrap;

  em {
    font-style: normal;
    color: var(--rk-brand);
  }
}

.preclass-panel-sub {
  margin: 0;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-text-tertiary);
}

.preclass-panel-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.preclass-pane {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

/* The day-empty art sits where the list would run out of rows. */
.preclass-day-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
}

.preclass-day-empty-art {
  width: 240px;
  height: 180px;
}

.preclass-day-empty-title {
  margin-top: 20px;
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
  color: var(--rk-text-primary);
}

.preclass-day-empty-book {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  height: 42px;
  padding: 0 20px 0 16px;
  margin-top: 24px;
  font: inherit;
  font-size: 16px;
  font-weight: 500;
  color: color-mix(in srgb, var(--rk-brand) 12%, #000);
  cursor: pointer;
  background: var(--rk-brand);
  border: 0;
  border-radius: 12px;
  box-shadow: 0 6px 18px -4px color-mix(in srgb, var(--rk-brand) 30%, transparent);
}

.preclass-day-empty-book:hover {
  filter: brightness(1.06);
}

/* ── Join pane ──────────────────────────────────────────────────────── */

.preclass-join {
  gap: 14px;
  padding: 16px 32px 12px;
}

.preclass-join-room {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.preclass-join-label {
  margin-bottom: 8px;
  font-size: 14px;
  line-height: 20px;
  color: var(--rk-text-secondary);
}

.preclass-join-box {
  display: flex;
  gap: 8px;
  align-items: center;
  height: 40px;
  padding: 0 10px 0 12px;
  background: var(--rk-bg-page);
  border: 1px solid var(--rk-border);
  border-radius: 10px;
}

.preclass-join-box:focus-within {
  border-color: var(--rk-brand);
}

.preclass-join-input {
  flex: 1;
  height: 100%;
  padding: 0;
  font: inherit;
  font-size: 16px;
  font-weight: 600;
  color: var(--rk-text-primary);
  letter-spacing: 0.02em;
  background: transparent;
  border: 0;
  outline: none;
}

.preclass-join-input::placeholder {
  font-size: 14px;
  font-weight: 400;
  color: var(--rk-text-tertiary);
  letter-spacing: 0;
}

.preclass-join-clear {
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: var(--rk-bg-raised);
  border: 0;
  border-radius: 50%;
}

.preclass-join-clear:hover {
  color: var(--rk-text-primary);
}

.preclass-join-found {
  display: flex;
  gap: 6px;
  align-items: center;
  margin: 8px 2px 0;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-brand);

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.preclass-join-error {
  margin: -6px 2px 0;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-danger);
}

.preclass-join-submit {
  align-self: flex-end;
  height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  color: color-mix(in srgb, var(--rk-brand) 12%, #000);
  cursor: pointer;
  background: var(--rk-brand);
  border: 0;
  border-radius: 9px;
}

.preclass-join-submit:hover {
  filter: brightness(1.08);
}

@media (width <= 920px) {
  .preclass-lobby {
    grid-template-columns: 280px minmax(0, 1fr);
  }

  .preclass-side {
    padding: 16px;
  }

  .preclass-panel-head {
    padding: 16px 20px 14px;
  }
}
</style>

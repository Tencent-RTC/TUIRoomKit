/* eslint-disable no-await-in-loop */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { TUIErrorCode } from '@tencentcloud/tuiroom-engine-js';
import { LoginStatus, RoomStatus, useLoginState, useRoomState } from 'tuikit-atomicx-vue3/room';
import type { RoomInfo } from 'tuikit-atomicx-vue3/room';
import { t, useI18n } from '../../base';
import {
  addDays, canShiftScheduleListWeek, clampScheduleListFirstDay, dateKey,
  eventDayKeys, formatTime, isScheduleDateSelectable, scheduleSelectableRange,
} from './SchedulePanel/scheduleUtils';
export type ScheduledRoom = RoomInfo & { scheduledStartTime: number; scheduledEndTime: number };
type ScheduleCommand = 'detail' | 'edit' | 'cancel';
const WEEKDAY_KEYS = ['Calendar.Sun', 'Calendar.Mon', 'Calendar.Tue', 'Calendar.Wed', 'Calendar.Thu', 'Calendar.Fri', 'Calendar.Sat'];
const ENGINE_READY_RETRY_DELAYS_MS = [100, 200, 400, 800, 1500];
function getScheduledRoomRow(room: ScheduledRoom, now: number, currentUserId?: string, isMobile = false) {
  let status: 'ended' | 'live' | 'upcoming' = 'upcoming';
  if (room.scheduledEndTime * 1000 <= now) status = 'ended';
  else if (room.roomStatus === RoomStatus.Running) status = 'live';
  const statusKeys = {
    live: 'Calendar.StatusLive',
    upcoming: isMobile ? 'Calendar.StatusSoon' : 'Calendar.StatusUpcoming',
    ended: 'Calendar.StatusEnded',
  };
  return {
    ...room,
    status,
    statusText: t(statusKeys[status]),
    startTimeText: formatTime(room.scheduledStartTime * 1000),
    timeRange: `${formatTime(room.scheduledStartTime * 1000)}-${formatTime(room.scheduledEndTime * 1000)}`,
    isOwner: room.roomOwner?.userId === currentUserId,
    canManage: room.roomOwner?.userId === currentUserId && room.roomStatus === RoomStatus.Scheduled,
  };
}
export function useScheduleList() {
  const roomState = useRoomState();
  const { loginStatus, loginUserInfo } = useLoginState();
  const currentUserId = computed(() => loginUserInfo.value?.userId ?? '');
  const isSessionReady = computed(() => loginStatus.value === LoginStatus.LOGINED && !!currentUserId.value);
  const isLoading = ref(false);
  const hasLoaded = ref(false);
  const loadError = ref('');
  const now = ref(Date.now());
  let clock: ReturnType<typeof setInterval> | undefined;
  const scheduledRoomList = computed(() => (isSessionReady.value
    ? roomState.scheduledRoomList.value.filter(
      (room): room is ScheduledRoom => !!room.scheduledStartTime && !!room.scheduledEndTime,
    )
    : []));
  const scheduledRoomGroups = computed(() => {
    const groups = new Map<string, { key: string; label: string; meetings: ReturnType<typeof getScheduledRoomRow>[] }>();
    scheduledRoomList.value
      .filter(room => room.scheduledEndTime * 1000 > now.value)
      .sort((firstRoom, secondRoom) => firstRoom.scheduledStartTime - secondRoom.scheduledStartTime)
      .forEach((room) => {
        const date = new Date(room.scheduledStartTime * 1000);
        const key = dateKey(date);
        if (!groups.has(key)) {
          groups.set(key, { key, label: t('Calendar.DateWk', {
            month: date.getMonth() + 1, day: date.getDate(), week: t(WEEKDAY_KEYS[date.getDay()]),
          }), meetings: [] });
        }
        groups.get(key)!.meetings.push(getScheduledRoomRow(room, now.value, currentUserId.value, true));
      });
    return [...groups.values()];
  });
  async function getScheduledRoomPage(cursor: string) {
    for (const delay of [...ENGINE_READY_RETRY_DELAYS_MS, undefined]) {
      try {
        return await roomState.getScheduledRoomList({ cursor });
      } catch (error) {
        const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
        const isEngineNotReady = code === TUIErrorCode.ERR_SDK_NOT_INITIALIZED || String(message ?? '').includes('not inited');
        if (delay === undefined || !isEngineNotReady) throw error;
        await new Promise((resolve) => {
          setTimeout(resolve, delay);
        });
      }
    }
    throw new Error('unreachable');
  }
  async function getScheduledRoomList() {
    if (isLoading.value) return;
    isLoading.value = true;
    loadError.value = '';
    try {
      let cursor = '';
      do {
        ({ cursor } = await getScheduledRoomPage(cursor));
      } while (cursor);
    } catch (error) {
      console.error('[Schedule] Failed to load scheduled rooms:', error);
      loadError.value = t('Schedule.LoadFailure.failed');
    } finally {
      isLoading.value = false;
      hasLoaded.value = true;
    }
  }
  watch(isSessionReady, (isReady) => {
    if (isReady) void getScheduledRoomList();
    else hasLoaded.value = false;
  }, { immediate: true });
  onMounted(() => {
    clock = setInterval(() => {
      now.value = Date.now();
    }, 30000);
  });
  onBeforeUnmount(() => clearInterval(clock));
  return { scheduledRoomList, scheduledRoomGroups, currentUserId, now, isLoading, hasLoaded, loadError, getScheduledRoomList };
}
export function useScheduleCalendar(
  props: { meetings: ScheduledRoom[]; now: number; currentUserId?: string },
  emitCommand: (command: ScheduleCommand, room: ScheduledRoom) => void,
) {
  const { language } = useI18n();
  const listNow = computed(() => new Date(props.now));
  const selectedDate = ref(dateKey(listNow.value));
  const firstDay = ref(clampScheduleListFirstDay(listNow.value, listNow.value));
  const todayKey = computed(() => dateKey(listNow.value));
  const eventDays = computed(() => eventDayKeys(props.meetings, props.now));
  const days = computed(() => Array.from({ length: 7 }, (_, index) => {
    const date = addDays(firstDay.value, index);
    const key = dateKey(date);
    return { key, day: date.getDate(), label: date.toLocaleDateString(language.value),
      weekday: key === todayKey.value ? t('Calendar.Today') : t(WEEKDAY_KEYS[date.getDay()]) };
  }));
  const canPrevWeek = computed(() => canShiftScheduleListWeek(firstDay.value, -7, listNow.value));
  const canNextWeek = computed(() => canShiftScheduleListWeek(firstDay.value, 7, listNow.value));
  const visibleMeetings = computed(() => props.meetings
    .filter(room => dateKey(new Date(room.scheduledStartTime * 1000)) === selectedDate.value
      && room.scheduledEndTime * 1000 > props.now)
    .sort((firstRoom, secondRoom) => firstRoom.scheduledStartTime - secondRoom.scheduledStartTime)
    .map(room => getScheduledRoomRow(room, props.now, props.currentUserId)));
  function selectVisibleDay(key: string) {
    const { min, max } = scheduleSelectableRange(listNow.value);
    if (isScheduleDateSelectable(key, min, max)) selectedDate.value = key;
  }
  function selectDate(date: Date) {
    const { min, max } = scheduleSelectableRange(listNow.value);
    firstDay.value = clampScheduleListFirstDay(date, listNow.value);
    const key = dateKey(date);
    selectedDate.value = isScheduleDateSelectable(key, min, max) ? key : dateKey(firstDay.value);
  }
  function moveWeek(offset: number) {
    if (canShiftScheduleListWeek(firstDay.value, offset, listNow.value)) selectDate(addDays(firstDay.value, offset));
  }
  function goToday() {
    selectDate(listNow.value);
  }
  function handleMeetingCommand(command: string | number, room: ScheduledRoom) {
    if (command === 'detail' || command === 'edit' || command === 'cancel') emitCommand(command, room);
  }
  return { selectedDate, todayKey, days, eventDays, canPrevWeek, canNextWeek, visibleMeetings,
    selectVisibleDay, selectDate, moveWeek, goToday, handleMeetingCommand };
}

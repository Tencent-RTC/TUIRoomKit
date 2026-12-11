/* eslint-disable no-await-in-loop */
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { Ref } from 'react';
import { TUIErrorCode } from '@tencentcloud/tuiroom-engine-js';
import { LoginStatus, RoomStatus, roomClient, useLoginState } from 'tuikit-atomicx-react/room';
import type { RoomInfo } from 'tuikit-atomicx-react/room';
import { t, useI18n } from '../../i18n';
import {
  addDays, canShiftScheduleListWeek, clampScheduleListFirstDay, dateKey,
  eventDayKeys, formatTime, isScheduleDateSelectable, scheduleSelectableRange,
} from './SchedulePanel/scheduleUtils';
import { useScheduledRoomList } from './useScheduleDetail';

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
async function getScheduledRoomPage(cursor: string) {
  for (const delay of [...ENGINE_READY_RETRY_DELAYS_MS, undefined]) {
    try {
      return await roomClient.getScheduledRoomList({ cursor });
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
export function useScheduleList() {
  const { language } = useI18n();
  const roomList = useScheduledRoomList();
  const { loginStatus, loginUserInfo } = useLoginState();
  const currentUserId = loginUserInfo?.userId ?? '';
  const isSessionReady = loginStatus === LoginStatus.LOGINED && !!currentUserId;
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const isLoadingRef = useRef(false);
  const scheduledRoomList = useMemo(() => (isSessionReady
    ? roomList.filter((room): room is ScheduledRoom => !!room.scheduledStartTime && !!room.scheduledEndTime)
    : []), [isSessionReady, roomList]);
  const scheduledRoomGroups = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; meetings: ReturnType<typeof getScheduledRoomRow>[] }>();
    scheduledRoomList
      .filter(room => room.scheduledEndTime * 1000 > now)
      .sort((firstRoom, secondRoom) => firstRoom.scheduledStartTime - secondRoom.scheduledStartTime)
      .forEach((room) => {
        const date = new Date(room.scheduledStartTime * 1000);
        const key = dateKey(date);
        if (!groups.has(key)) {
          groups.set(key, { key, label: t('Calendar.DateWk', {
            month: date.getMonth() + 1, day: date.getDate(), week: t(WEEKDAY_KEYS[date.getDay()]),
          }), meetings: [] });
        }
        groups.get(key)!.meetings.push(getScheduledRoomRow(room, now, currentUserId, true));
      });
    return [...groups.values()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduledRoomList, now, currentUserId, language]);
  async function getScheduledRoomList() {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;
    setIsLoading(true);
    setLoadError('');
    try {
      let cursor = '';
      do {
        ({ cursor } = await getScheduledRoomPage(cursor));
      } while (cursor);
    } catch (error) {
      console.error('[Schedule] Failed to load scheduled rooms:', error);
      setLoadError(t('Schedule.LoadFailure.failed'));
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
      setHasLoaded(true);
    }
  }
  const getScheduledRoomListRef = useRef(getScheduledRoomList);
  getScheduledRoomListRef.current = getScheduledRoomList;
  useEffect(() => {
    if (isSessionReady) void getScheduledRoomListRef.current();
    else setHasLoaded(false);
  }, [isSessionReady]);
  useEffect(() => {
    const clock = setInterval(() => {
      setNow(Date.now());
    }, 30000);
    return () => clearInterval(clock);
  }, []);
  return { scheduledRoomList, scheduledRoomGroups, currentUserId, now, isLoading, hasLoaded, loadError, getScheduledRoomList };
}
export interface ScheduleCalendarExpose {
  selectDate: (date: Date) => void;
}
export function useScheduleCalendar(
  props: { meetings: ScheduledRoom[]; now: number; currentUserId?: string },
  emitCommand: (command: ScheduleCommand, room: ScheduledRoom) => void,
  ref?: Ref<ScheduleCalendarExpose>,
) {
  const { language } = useI18n();
  const listNow = useMemo(() => new Date(props.now), [props.now]);
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date(props.now)));
  const [firstDay, setFirstDay] = useState(() => clampScheduleListFirstDay(new Date(props.now), new Date(props.now)));
  const todayKey = dateKey(listNow);
  const eventDays = useMemo(() => eventDayKeys(props.meetings, props.now), [props.meetings, props.now]);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(firstDay, index);
    const key = dateKey(date);
    return { key, day: date.getDate(), label: date.toLocaleDateString(language),
      weekday: key === todayKey ? t('Calendar.Today') : t(WEEKDAY_KEYS[date.getDay()]) };
  });
  const canPrevWeek = canShiftScheduleListWeek(firstDay, -7, listNow);
  const canNextWeek = canShiftScheduleListWeek(firstDay, 7, listNow);
  const visibleMeetings = props.meetings
    .filter(room => dateKey(new Date(room.scheduledStartTime * 1000)) === selectedDate
      && room.scheduledEndTime * 1000 > props.now)
    .sort((firstRoom, secondRoom) => firstRoom.scheduledStartTime - secondRoom.scheduledStartTime)
    .map(room => getScheduledRoomRow(room, props.now, props.currentUserId));
  function selectVisibleDay(key: string) {
    const { min, max } = scheduleSelectableRange(listNow);
    if (isScheduleDateSelectable(key, min, max)) setSelectedDate(key);
  }
  function selectDate(date: Date) {
    const { min, max } = scheduleSelectableRange(listNow);
    const nextFirstDay = clampScheduleListFirstDay(date, listNow);
    setFirstDay(nextFirstDay);
    const key = dateKey(date);
    setSelectedDate(isScheduleDateSelectable(key, min, max) ? key : dateKey(nextFirstDay));
  }
  function moveWeek(offset: number) {
    if (canShiftScheduleListWeek(firstDay, offset, listNow)) selectDate(addDays(firstDay, offset));
  }
  function goToday() {
    selectDate(listNow);
  }
  function handleMeetingCommand(command: string | number, room: ScheduledRoom) {
    if (command === 'detail' || command === 'edit' || command === 'cancel') emitCommand(command, room);
  }
  useImperativeHandle(ref, () => ({ selectDate }));
  return { selectedDate, todayKey, days, eventDays, canPrevWeek, canNextWeek, visibleMeetings,
    selectVisibleDay, selectDate, moveWeek, goToday, handleMeetingCommand };
}

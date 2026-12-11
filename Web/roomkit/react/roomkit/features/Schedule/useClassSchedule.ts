/* Cursor pages and engine-ready retries are sequential. */
/* eslint-disable no-await-in-loop */
import { useEffect, useRef, useState } from 'react';
import { TUIErrorCode } from '@tencentcloud/tuiroom-engine-js';
import { LoginStatus, useLoginState, useRoomState } from 'tuikit-atomicx-react/room';
import type { RoomInfo, RoomUser } from 'tuikit-atomicx-react/room';
import type { PickedContact } from '../Participants/contactData';
import { resolveShareLink } from '../../base';
import type { ScheduleOutcome, ScheduleRoomInput } from './SchedulePanel/scheduleForm';
import { scheduleRoom, updateScheduledRoom } from './scheduleActions';
import { getClassMode } from './classMode';
import type { ClassMode } from './classMode';
import type { ClassCourse } from './classTypes';

export type CourseMoreCommand = 'detail' | 'edit' | 'cancel';
export interface BookInput {
  title: string;
  start: number;
  end: number;
  attendees: PickedContact[];
  muteAll: boolean;
  classMode: ClassMode;
}

const ENGINE_READY_RETRY_DELAYS_MS = [100, 200, 400, 800, 1500];
function errorCode(error: unknown): number | undefined {
  return (error as { code?: number })?.code;
}
function isEngineNotReady(error: unknown): boolean {
  return errorCode(error) === TUIErrorCode.ERR_SDK_NOT_INITIALIZED
    || String((error as { message?: unknown })?.message ?? '').includes('not inited');
}
const wait = (ms: number) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

function toRoomInput(input: BookInput): ScheduleRoomInput {
  return {
    roomName: input.title,
    scheduledStartTime: input.start,
    scheduledEndTime: input.end,
    scheduleAttendees: input.attendees.map(user => user.userId),
    isAllMicrophoneDisabled: input.muteAll,
  };
}

/** The host's `setUIConfig({ shareLink })`, or the current page, same as the in-class room info. */
export function shareLinkOf(roomId: string): string {
  return resolveShareLink(roomId) ?? window.location.href;
}

export function useClassSchedule() {
  const roomState = useRoomState();
  const { loginStatus, loginUserInfo } = useLoginState();
  const [now, setNow] = useState(Date.now);
  const [loading, setLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const isLoading = useRef(false);
  const selfId = loginUserInfo?.userId ?? '';
  const isReady = loginStatus === LoginStatus.LOGINED && !!selfId;
  const courses: ClassCourse[] = !isReady
    ? []
    : roomState.scheduledRoomList
      .filter(room => !!room.scheduledStartTime && !!room.scheduledEndTime && room.scheduledEndTime * 1000 > now)
      .map((room: RoomInfo): ClassCourse => ({
        roomId: room.roomId,
        title: room.roomName || room.roomId,
        start: room.scheduledStartTime ?? 0,
        end: room.scheduledEndTime ?? 0,
        teacherName: room.roomOwner?.userName || room.roomOwner?.userId || '',
        isMine: !!room.roomOwner?.userId && room.roomOwner.userId === selfId,
        status: now >= (room.scheduledStartTime ?? 0) * 1000 ? 'live' : 'idle',
        muteAll: !!room.isAllMicrophoneDisabled,
        classMode: getClassMode(room),
      }))
      .sort((a, b) => a.start - b.start);

  async function fetchPage(cursor: string) {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await roomState.getScheduledRoomList({ cursor });
      } catch (error) {
        const delay = ENGINE_READY_RETRY_DELAYS_MS[attempt];
        if (delay === undefined || !isEngineNotReady(error)) throw error;
        await wait(delay);
      }
    }
  }

  async function refresh() {
    if (isLoading.current || !isReady) return;
    isLoading.current = true;
    setLoading(true);
    try {
      let cursor = '';
      let page = 0;
      do {
        ({ cursor } = await fetchPage(cursor));
        page += 1;
      } while (cursor && page < 3);
    } catch (error) {
      console.error('[Schedule] Failed to load scheduled classes:', error);
    } finally {
      isLoading.current = false;
      setLoading(false);
      setIsLoaded(true);
    }
  }

  async function fetchAttendees(roomId: string): Promise<PickedContact[]> {
    const attendees: RoomUser[] = [];
    let cursor = '';
    do {
      const page = await roomState.getScheduledAttendees({ roomId, cursor });
      attendees.push(...page.attendees);
      ({ cursor } = page);
    } while (cursor);
    return attendees.map(user => ({ userId: user.userId, userName: user.userName || user.userId }));
  }

  function book(input: BookInput): Promise<ScheduleOutcome> {
    return scheduleRoom(toRoomInput(input), input.classMode === 'small' ? 'edu_small_' : 'edu_1v1_');
  }

  async function update(roomId: string, input: BookInput): Promise<ScheduleOutcome> {
    let before: string[];
    try {
      before = (await fetchAttendees(roomId)).map(user => user.userId);
    } catch (error) {
      console.error('[Schedule] Failed to load class members before update:', error);
      return { failure: 'failed' };
    }
    return updateScheduledRoom(roomId, toRoomInput(input), before);
  }

  async function cancel(roomId: string): Promise<void> {
    await roomState.cancelScheduledRoom({ roomId });
  }

  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(clock);
  }, []);
  useEffect(() => {
    if (isReady) refresh();
  }, [isReady, selfId]);

  return { now, courses, loading, isLoaded, refresh, fetchAttendees, book, update, cancel };
}

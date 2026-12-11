/* Cursor pages and engine-ready retries depend on the preceding response. */
/* eslint-disable no-await-in-loop */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { TUIErrorCode } from '@tencentcloud/tuiroom-engine-js';
import { LoginStatus, useLoginState, useRoomState } from 'tuikit-atomicx-vue3/room';
import type { RoomInfo, RoomUser } from 'tuikit-atomicx-vue3/room';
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
  /** Optional: a class can be booked first and members invited by link. */
  attendees: PickedContact[];
  muteAll: boolean;
  /** Only read when booking; the engine cannot change seats afterwards. */
  classMode: ClassMode;
}

const CLOCK_MS = 60000;
// Each page is 20 classes; cap the list at 60.
const MAX_SCHEDULE_PAGES = 3;
// IM can already be LOGINED while room-engine SSO is still initializing.
const ENGINE_READY_RETRY_DELAYS_MS = [100, 200, 400, 800, 1500];

function errorCode(error: unknown): number | undefined {
  return (error as { code?: number })?.code;
}

function isEngineNotReady(error: unknown): boolean {
  const { message } = (error ?? {}) as { message?: unknown };
  return errorCode(error) === TUIErrorCode.ERR_SDK_NOT_INITIALIZED || String(message ?? '').includes('not inited');
}

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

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

  const now = ref(Date.now());
  const loading = ref(false);
  /** Stays false until the first fetch settles, so the list shows a spinner instead of the empty state. */
  const isLoaded = ref(false);
  const selfId = computed(() => loginUserInfo.value?.userId ?? '');
  const ready = computed(() => loginStatus.value === LoginStatus.LOGINED && !!selfId.value);

  function toCourse(room: RoomInfo): ClassCourse {
    const start = room.scheduledStartTime ?? 0;
    const owner = room.roomOwner;
    return {
      roomId: room.roomId,
      title: room.roomName || room.roomId,
      start,
      end: room.scheduledEndTime ?? 0,
      teacherName: owner?.userName || owner?.userId || '',
      isMine: !!owner?.userId && owner.userId === selfId.value,
      status: now.value >= start * 1000 ? 'live' : 'idle',
      muteAll: !!room.isAllMicrophoneDisabled,
      classMode: getClassMode(room),
    };
  }

  const courses = computed<ClassCourse[]>(() => {
    if (!ready.value) return [];
    return roomState.scheduledRoomList.value
      .filter(room => !!room.scheduledStartTime
        && !!room.scheduledEndTime
        && room.scheduledEndTime * 1000 > now.value)
      .map(toCourse)
      .sort((a, b) => a.start - b.start);
  });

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
    if (loading.value || !ready.value) return;
    loading.value = true;
    try {
      let cursor = '';
      let page = 0;
      do {
        ({ cursor } = await fetchPage(cursor));
        page += 1;
      } while (cursor && page < MAX_SCHEDULE_PAGES);
    } catch (error) {
      console.error('[Schedule] Failed to load scheduled classes:', error);
    } finally {
      loading.value = false;
      isLoaded.value = true;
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

  /** The engine only updates name and times; the mute policy stays as booked. Members are diffed against the live roster. */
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

  let clock: ReturnType<typeof setInterval> | undefined;
  onMounted(() => {
    clock = setInterval(() => {
      now.value = Date.now();
    }, CLOCK_MS);
  });
  onBeforeUnmount(() => clearInterval(clock));

  watch(ready, (value) => {
    if (value) refresh();
  }, { immediate: true });

  return {
    now,
    courses,
    loading,
    isLoaded,
    refresh,
    fetchAttendees,
    book,
    update,
    cancel,
  };
}

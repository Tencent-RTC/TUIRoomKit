/* Each room id probe depends on the previous one. */
/* eslint-disable no-await-in-loop */
import { TUIErrorCode } from '@tencentcloud/tuiroom-engine-js';
import { useRoomState } from 'tuikit-atomicx-vue3/room';
import type { ScheduleOutcome, ScheduleRoomInput } from './SchedulePanel/scheduleForm';

const ROOM_ID_ATTEMPTS = 5;

function errorCode(error: unknown): number | undefined {
  return (error as { code?: number })?.code;
}

async function isRoomIdFree(roomId: string): Promise<boolean> {
  try {
    await useRoomState().getRoomInfo({ roomId });
    return false;
  } catch (error) {
    if (errorCode(error) === TUIErrorCode.ERR_ROOM_ID_NOT_EXIST) return true;
    throw error;
  }
}

/** Books a room under a free random six-digit id; a scene marks its rooms with `roomIdPrefix`. */
export async function scheduleRoom(input: ScheduleRoomInput, roomIdPrefix = ''): Promise<ScheduleOutcome> {
  const options = {
    roomName: input.roomName,
    scheduleStartTime: input.scheduledStartTime,
    scheduleEndTime: input.scheduledEndTime,
    scheduleAttendees: input.scheduleAttendees,
    password: input.password || '',
    isAllMicrophoneDisabled: !!input.isAllMicrophoneDisabled,
    isAllCameraDisabled: !!input.isAllCameraDisabled,
  };
  try {
    for (let attempt = 0; attempt < ROOM_ID_ATTEMPTS; attempt += 1) {
      const roomId = `${roomIdPrefix}${Math.floor(100000 + Math.random() * 900000)}`;
      if (await isRoomIdFree(roomId)) {
        try {
          await useRoomState().scheduleRoom({ roomId, options });
          return { roomId };
        } catch (error) {
          if (errorCode(error) !== TUIErrorCode.ERR_ROOM_ID_OCCUPIED) throw error;
        }
      }
    }
    return { failure: 'id-exhausted' };
  } catch (error) {
    console.error('[Schedule] Failed to schedule room:', error);
    return { failure: 'failed' };
  }
}

/** The engine only updates the name and times; attendees are diffed against `previousAttendeeIds`. */
export async function updateScheduledRoom(
  roomId: string,
  input: ScheduleRoomInput,
  previousAttendeeIds: string[],
): Promise<ScheduleOutcome> {
  const roomState = useRoomState();
  const added = input.scheduleAttendees.filter(userId => !previousAttendeeIds.includes(userId));
  const removed = previousAttendeeIds.filter(userId => !input.scheduleAttendees.includes(userId));
  try {
    await roomState.updateScheduledRoom({
      roomId,
      options: {
        roomName: input.roomName,
        scheduleStartTime: input.scheduledStartTime,
        scheduleEndTime: input.scheduledEndTime,
      },
    });
    if (added.length) await roomState.addScheduledAttendees({ roomId, userIdList: added });
    if (removed.length) await roomState.removeScheduledAttendees({ roomId, userIdList: removed });
    return { roomId };
  } catch (error) {
    console.error('[Schedule] Failed to update scheduled room:', error);
    return { failure: 'failed' };
  }
}

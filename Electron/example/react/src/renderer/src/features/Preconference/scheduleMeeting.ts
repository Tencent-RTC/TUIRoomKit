import { RoomStore, ScheduleRoomOptionsModifyFlag } from 'tuikit-atomicx-react-electron';
import { TUIErrorCode } from '@tencentcloud/roomkit-electron-react';
import type { ScheduleOutcome, ScheduleRoomInput } from '@tencentcloud/roomkit-electron-react';

const ROOM_ID_ATTEMPTS = 10;

function generateRoomId(): string {
  // The Electron engine only understands string room ids (B2/B3).
  return String(Math.floor(100000 + Math.random() * 900000));
}

function errorCode(error: unknown): number {
  return (error as { code?: number })?.code ?? -1;
}

function toOptions(input: ScheduleRoomInput) {
  return {
    roomName: input.roomName.trim(),
    scheduleStartTime: input.scheduledStartTime,
    scheduleEndTime: input.scheduledEndTime,
    reminderSecondsBeforeStart: 0,
    isAllScreenShareDisabled: false,
    isAllMessageDisabled: false,
    scheduleAttendees: [...new Set(input.scheduleAttendees.filter(Boolean))],
    password: input.password || '',
    isAllMicrophoneDisabled: !!input.isAllMicrophoneDisabled,
    isAllCameraDisabled: !!input.isAllCameraDisabled,
  };
}

/**
 * Demo-local scheduling. The kit root entry stays frozen (RK-T6 / Q7), so the
 * access demo talks to the engine client directly instead of exporting the
 * internal `useSchedule` hook as public API.
 */
interface EditableScheduledMeeting {
  roomId: string;
  scheduleAttendees?: Array<{ userID: string }>;
}

export async function scheduleMeeting(
  input: ScheduleRoomInput,
  editingMeeting?: EditableScheduledMeeting | null,
): Promise<ScheduleOutcome> {
  if (!input.roomName.trim() || input.scheduledEndTime <= input.scheduledStartTime) {
    return { failure: 'invalid-input' };
  }

  if (editingMeeting) {
    const { roomId } = editingMeeting;
    try {
      const options = toOptions(input);
      await RoomStore.updateScheduledRoom(roomId, options, [
        ScheduleRoomOptionsModifyFlag.roomName,
        ScheduleRoomOptionsModifyFlag.scheduleStartTime,
        ScheduleRoomOptionsModifyFlag.scheduleEndTime,
      ]);
      const before = new Set((editingMeeting.scheduleAttendees ?? []).map(user => user.userID));
      const added = options.scheduleAttendees.filter(userId => !before.has(userId));
      const removed = [...before].filter(userId => !options.scheduleAttendees.includes(userId));
      if (added.length > 0) {
        await RoomStore.addScheduledAttendees(roomId, added);
      }
      if (removed.length > 0) {
        await RoomStore.removeScheduledAttendees(roomId, removed);
      }
      return { roomId };
    } catch (error) {
      console.error('[Preconference] Failed to update scheduled room:', error);
      return { failure: 'failed' };
    }
  }

  const options = toOptions(input);
  for (let attempt = 0; attempt < ROOM_ID_ATTEMPTS; attempt += 1) {
    const roomId = generateRoomId();
    try {
      await RoomStore.getRoomInfo(roomId);
      // An occupied candidate must be skipped before attempting to schedule.
      // eslint-disable-next-line no-continue
      continue;
    } catch (error) {
      if (errorCode(error) !== TUIErrorCode.ERR_ROOM_ID_NOT_EXIST) {
        console.error('[Preconference] Failed to probe room id:', error);
        return { failure: 'failed' };
      }
    }
    try {
      await RoomStore.scheduleRoom(roomId, options);
      return { roomId };
    } catch (error) {
      if (errorCode(error) !== TUIErrorCode.ERR_ROOM_ID_OCCUPIED) {
        console.error('[Preconference] Failed to schedule room:', error);
        return { failure: 'failed' };
      }
    }
  }
  return { failure: 'id-exhausted' };
}

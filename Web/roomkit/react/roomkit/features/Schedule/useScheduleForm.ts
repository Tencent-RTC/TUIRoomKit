import { useEffect, useRef, useState } from 'react';
import { RoomType } from 'tuikit-atomicx-react/room';
import type { RoomInfo } from 'tuikit-atomicx-react/room';
import { TUIToast } from '../../base';
import { t } from '../../i18n';
import {
  DEFAULT_DURATION, DURATION_MAX, DURATION_MIN, PASSWORD_LENGTH, TOPIC_MAX,
  isPasswordComplete, isValidTopic, randomPassword, sanitizePassword,
} from './SchedulePanel/scheduleForm';
import type { ScheduleOutcome, ScheduleRoomInput } from './SchedulePanel/scheduleForm';
import { scheduleRoom, updateScheduledRoom } from './scheduleActions';
import {
  DURATION_MINUTES, clampScheduleDate, dateKey, epochMsToWall, localTimezone, wallTimeToEpochMs,
} from './SchedulePanel/scheduleUtils';
import type { TimezoneValue } from './SchedulePanel/scheduleUtils';

export interface ScheduleFormState {
  roomName: string;
  date: string;
  time: string;
  duration: number;
  timezone: TimezoneValue;
  scheduleAttendees: string[];
  password: string;
  isPasswordProtected: boolean;
  hasPasswordError: boolean;
  isAllMicrophoneDisabled: boolean;
  isAllCameraDisabled: boolean;
}
export function useScheduleForm(
  props: {
    open: boolean;
    userName: string;
    defaultRoomName?: string;
    meeting?: RoomInfo | null;
    schedule?: (input: ScheduleRoomInput) => Promise<ScheduleOutcome>;
    onUpdateOpen?: (open: boolean) => void;
    onScheduled?: (roomId: string, input: ScheduleRoomInput) => void;
  },
  flushInput: () => void,
) {
  const [form, setFormState] = useState<ScheduleFormState>(() => ({
    roomName: '', date: '', time: '', duration: DEFAULT_DURATION, timezone: localTimezone(),
    scheduleAttendees: [], password: '', isPasswordProtected: false,
    hasPasswordError: false, isAllMicrophoneDisabled: false, isAllCameraDisabled: false,
  }));
  const formRef = useRef(form);
  const [isSubmitting, setIsSubmittingState] = useState(false);
  const isSubmittingRef = useRef(false);
  const isEditing = !!props.meeting?.roomId;
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareMeeting, setShareMeeting] = useState<RoomInfo>();
  const knownAttendeeNames = Object.fromEntries(
    (props.meeting?.scheduleAttendees ?? []).map(user => [user.userId, user.userName]),
  );
  const propsRef = useRef(props);
  propsRef.current = props;
  function setForm(patch: Partial<ScheduleFormState>) {
    formRef.current = { ...formRef.current, ...patch };
    setFormState(formRef.current);
  }
  function setIsSubmitting(value: boolean) {
    isSubmittingRef.current = value;
    setIsSubmittingState(value);
  }
  useEffect(() => {
    if (!props.open) {
      return;
    }
    const { meeting, userName, defaultRoomName } = propsRef.current;
    const nextStart = new Date(Math.ceil((Date.now() + 60000) / 1800000) * 1800000);
    const timezone = localTimezone();
    const start = meeting?.scheduledStartTime ?? 0;
    const wall = meeting
      ? epochMsToWall(start * 1000, timezone)
      : {
        date: clampScheduleDate(dateKey(nextStart)),
        time: `${String(nextStart.getHours()).padStart(2, '0')}:${String(Math.floor(nextStart.getMinutes() / 15) * 15).padStart(2, '0')}`,
      };
    const duration = meeting ? Math.round(((meeting.scheduledEndTime ?? start) - start) / 60) : DEFAULT_DURATION;
    setForm({
      ...wall,
      timezone,
      roomName: meeting?.roomName
        ?? (defaultRoomName?.trim() || t('Schedule.DefaultTopic', { name: [...userName.trim()].slice(0, 10).join('') })),
      duration: (DURATION_MINUTES as readonly number[]).includes(duration) ? duration : DEFAULT_DURATION,
      scheduleAttendees: (meeting?.scheduleAttendees ?? []).map(user => user.userId),
      isPasswordProtected: !!meeting?.password,
      password: meeting?.password || '',
      hasPasswordError: false,
      isAllMicrophoneDisabled: !!meeting?.isAllMicrophoneDisabled,
      isAllCameraDisabled: !!meeting?.isAllCameraDisabled,
    });
  }, [props.open]);
  function setPasswordProtected(isProtected: boolean) {
    setForm({
      isPasswordProtected: isProtected,
      hasPasswordError: false,
      ...(isProtected && !formRef.current.password ? { password: randomPassword() } : {}),
    });
  }
  function setPassword(value: string | number | null) {
    const password = sanitizePassword(String(value ?? ''));
    setForm({ password, ...(isPasswordComplete(password) ? { hasPasswordError: false } : {}) });
  }
  function scheduleOrUpdate(input: ScheduleRoomInput): Promise<ScheduleOutcome> {
    const { schedule, meeting } = propsRef.current;
    if (schedule) {
      return schedule(input);
    }
    if (!meeting?.roomId) {
      return scheduleRoom(input);
    }
    const previousAttendeeIds = (meeting.scheduleAttendees ?? []).map(user => user.userId);
    return updateScheduledRoom(meeting.roomId, input, previousAttendeeIds);
  }
  async function submit() {
    if (isSubmittingRef.current) {
      return;
    }
    const { current } = formRef;
    const startTime = wallTimeToEpochMs(current.date, current.time, current.timezone);
    if (!isValidTopic(current.roomName)) {
      TUIToast.error(t('Schedule.Error.Topic', { min: 1, max: TOPIC_MAX }));
      return;
    }
    if (!Number.isFinite(startTime) || startTime <= Date.now()) {
      TUIToast.error(t('Schedule.Error.StartTime'));
      return;
    }
    if (!Number.isInteger(current.duration) || current.duration < DURATION_MIN) {
      TUIToast.error(t('Schedule.Error.DurationMin'));
      return;
    }
    if (current.duration > DURATION_MAX) {
      TUIToast.error(t('Schedule.Error.DurationMax'));
      return;
    }
    flushInput();
    const editing = !!propsRef.current.meeting?.roomId;
    if (!editing && current.isPasswordProtected && !isPasswordComplete(current.password)) {
      setForm({ hasPasswordError: true });
      TUIToast.error(t('Schedule.Error.Password', { length: PASSWORD_LENGTH }));
      return;
    }
    const scheduledStartTime = Math.floor(startTime / 1000);
    const input: ScheduleRoomInput = {
      roomName: current.roomName.trim(),
      scheduledStartTime,
      scheduledEndTime: scheduledStartTime + current.duration * 60,
      scheduleAttendees: [...formRef.current.scheduleAttendees],
      password: current.isPasswordProtected ? current.password : undefined,
      isAllMicrophoneDisabled: current.isAllMicrophoneDisabled,
      isAllCameraDisabled: current.isAllCameraDisabled,
    };
    setIsSubmitting(true);
    try {
      const outcome = await scheduleOrUpdate(input);
      if ('failure' in outcome) {
        TUIToast.error(t(`Schedule.Failure.${outcome.failure}`));
        return;
      }
      propsRef.current.onScheduled?.(outcome.roomId, input);
      propsRef.current.onUpdateOpen?.(false);
      if (editing) {
        TUIToast.success(t('Schedule.Updated'));
      } else {
        setShareMeeting({
          roomId: outcome.roomId,
          roomType: RoomType.Standard,
          roomName: input.roomName,
          roomOwner: { userId: '', userName: '', avatarUrl: '' },
          scheduledStartTime: input.scheduledStartTime,
          scheduledEndTime: input.scheduledEndTime,
          password: input.password,
          scheduleAttendees: input.scheduleAttendees.map(userId => ({ userId, userName: '', avatarUrl: '' })),
        });
        setIsShareOpen(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  }
  return {
    form, setForm, isSubmitting, isEditing, knownAttendeeNames, isShareOpen, setIsShareOpen, shareMeeting,
    setPasswordProtected, setPassword, submit,
  };
}

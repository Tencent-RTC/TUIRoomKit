import { computed, reactive, ref, toRefs, watch } from 'vue';
import { RoomType } from 'tuikit-atomicx-vue3/room';
import type { RoomInfo } from 'tuikit-atomicx-vue3/room';
import { TUIToast, t } from '../../base';
import {
  DEFAULT_DURATION, DURATION_MAX, DURATION_MIN, PASSWORD_LENGTH, TOPIC_MAX,
  isPasswordComplete, isValidTopic, randomPassword, sanitizePassword,
} from './SchedulePanel/scheduleForm';
import type { ScheduleOutcome, ScheduleRoomInput } from './SchedulePanel/scheduleForm';
import { scheduleRoom, updateScheduledRoom } from './scheduleActions';
import {
  DURATION_MINUTES, clampScheduleDate, dateKey, epochMsToWall, localTimezone, wallTimeToEpochMs,
} from './SchedulePanel/scheduleUtils';
export function useScheduleForm(
  props: {
    open: boolean;
    userName: string;
    meeting?: RoomInfo | null;
    defaultRoomName?: string;
    schedule?: (input: ScheduleRoomInput) => Promise<ScheduleOutcome>;
  },
  emit: {
    (event: 'update:open', open: boolean): void;
    (event: 'scheduled', roomId: string, input: ScheduleRoomInput): void;
  },
  flushInput: () => void,
) {
  const form = reactive({
    roomName: '', date: '', time: '', duration: DEFAULT_DURATION, timezone: localTimezone(),
    scheduleAttendees: [] as string[], password: '', isPasswordProtected: false,
    hasPasswordError: false, isAllMicrophoneDisabled: false, isAllCameraDisabled: false,
  });
  const isSubmitting = ref(false);
  const isEditing = computed(() => !!props.meeting?.roomId);
  const isShareOpen = ref(false);
  const shareMeeting = ref<RoomInfo>();
  const knownAttendeeNames = computed(() => Object.fromEntries(
    (props.meeting?.scheduleAttendees ?? []).map(user => [user.userId, user.userName]),
  ));
  watch(() => props.open, (isOpen) => {
    if (!isOpen) {
      return;
    }
    const { meeting } = props;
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
    Object.assign(form, wall, {
      timezone,
      roomName: meeting?.roomName
        ?? (props.defaultRoomName?.trim()
          || t('Schedule.DefaultTopic', { name: [...props.userName.trim()].slice(0, 10).join('') })),
      duration: (DURATION_MINUTES as readonly number[]).includes(duration) ? duration : DEFAULT_DURATION,
      scheduleAttendees: (meeting?.scheduleAttendees ?? []).map(user => user.userId),
      isPasswordProtected: !!meeting?.password,
      password: meeting?.password || '',
      hasPasswordError: false,
      isAllMicrophoneDisabled: !!meeting?.isAllMicrophoneDisabled,
      isAllCameraDisabled: !!meeting?.isAllCameraDisabled,
    });
  });
  function setPasswordProtected(isProtected: boolean) {
    form.isPasswordProtected = isProtected;
    form.hasPasswordError = false;
    if (isProtected && !form.password) {
      form.password = randomPassword();
    }
  }
  function setPassword(password: string | number | null) {
    form.password = sanitizePassword(String(password ?? ''));
    if (isPasswordComplete(form.password)) {
      form.hasPasswordError = false;
    }
  }
  function scheduleOrUpdate(input: ScheduleRoomInput): Promise<ScheduleOutcome> {
    if (props.schedule) {
      return props.schedule(input);
    }
    const { meeting } = props;
    if (!meeting?.roomId) {
      return scheduleRoom(input);
    }
    const previousAttendeeIds = (meeting.scheduleAttendees ?? []).map(user => user.userId);
    return updateScheduledRoom(meeting.roomId, input, previousAttendeeIds);
  }
  async function submit() {
    if (isSubmitting.value) {
      return;
    }
    const startTime = wallTimeToEpochMs(form.date, form.time, form.timezone);
    if (!isValidTopic(form.roomName)) {
      TUIToast.error(t('Schedule.Error.Topic', { min: 1, max: TOPIC_MAX }));
      return;
    }
    if (!Number.isFinite(startTime) || startTime <= Date.now()) {
      TUIToast.error(t('Schedule.Error.StartTime'));
      return;
    }
    if (!Number.isInteger(form.duration) || form.duration < DURATION_MIN) {
      TUIToast.error(t('Schedule.Error.DurationMin'));
      return;
    }
    if (form.duration > DURATION_MAX) {
      TUIToast.error(t('Schedule.Error.DurationMax'));
      return;
    }
    flushInput();
    if (!isEditing.value && form.isPasswordProtected && !isPasswordComplete(form.password)) {
      form.hasPasswordError = true;
      TUIToast.error(t('Schedule.Error.Password', { length: PASSWORD_LENGTH }));
      return;
    }
    const scheduledStartTime = Math.floor(startTime / 1000);
    const input: ScheduleRoomInput = {
      roomName: form.roomName.trim(),
      scheduledStartTime,
      scheduledEndTime: scheduledStartTime + form.duration * 60,
      scheduleAttendees: [...form.scheduleAttendees],
      password: form.isPasswordProtected ? form.password : undefined,
      isAllMicrophoneDisabled: form.isAllMicrophoneDisabled,
      isAllCameraDisabled: form.isAllCameraDisabled,
    };
    isSubmitting.value = true;
    try {
      const outcome = await scheduleOrUpdate(input);
      if ('failure' in outcome) {
        TUIToast.error(t(`Schedule.Failure.${outcome.failure}`));
        return;
      }
      const wasEditing = isEditing.value;
      emit('scheduled', outcome.roomId, input);
      emit('update:open', false);
      if (wasEditing) {
        TUIToast.success(t('Schedule.Updated'));
      } else {
        shareMeeting.value = {
          roomId: outcome.roomId,
          roomType: RoomType.Standard,
          roomName: input.roomName,
          roomOwner: { userId: '', userName: '', avatarUrl: '' },
          scheduledStartTime: input.scheduledStartTime,
          scheduledEndTime: input.scheduledEndTime,
          password: input.password,
          scheduleAttendees: input.scheduleAttendees.map(userId => ({ userId, userName: '', avatarUrl: '' })),
        };
        isShareOpen.value = true;
      }
    } finally {
      isSubmitting.value = false;
    }
  }
  return {
    ...toRefs(form), isSubmitting, isEditing, knownAttendeeNames, isShareOpen, shareMeeting,
    setPasswordProtected, setPassword, submit,
  };
}

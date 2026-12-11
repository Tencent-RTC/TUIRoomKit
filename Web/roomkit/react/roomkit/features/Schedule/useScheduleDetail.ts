/* eslint-disable no-await-in-loop */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { RoomStatus, roomClient, useLoginState, useRoomState } from 'tuikit-atomicx-react/room';
import type { RoomInfo, RoomUser } from 'tuikit-atomicx-react/room';
import { TUIToast } from '../../base';
import { t, useI18n } from '../../i18n';
import { copyTextToClipboard, formatCopyFields } from '../../utils/clipboard';
import {
  dateKey,
  durationLabel,
  formatScheduleDate,
  formatScheduleRange,
  formatTime,
  localTimezone,
  roomShareLink,
  timezoneLabel,
} from './SchedulePanel/scheduleUtils';

// The atomicx React snapshot is read-only, so loaded rosters and passwords are layered on top of it.
let roomPatches: Record<string, Partial<RoomInfo>> = {};
const roomPatchListeners = new Set<() => void>();
function subscribeRoomPatches(listener: () => void) {
  roomPatchListeners.add(listener);
  return () => {
    roomPatchListeners.delete(listener);
  };
}
function getRoomPatches() {
  return roomPatches;
}
function patchRoom(roomId: string, patch: Partial<RoomInfo>) {
  roomPatches = { ...roomPatches, [roomId]: { ...roomPatches[roomId], ...patch } };
  roomPatchListeners.forEach(listener => listener());
}
export function withRoomPatch(room: RoomInfo): RoomInfo {
  return roomPatches[room.roomId] ? { ...room, ...roomPatches[room.roomId] } : room;
}
export function useScheduledRoomList(): RoomInfo[] {
  const { scheduledRoomList } = useRoomState();
  const patches = useSyncExternalStore(subscribeRoomPatches, getRoomPatches, getRoomPatches);
  return useMemo(
    () => scheduledRoomList.map(room => (patches[room.roomId] ? { ...room, ...patches[room.roomId] } : room)),
    [scheduledRoomList, patches],
  );
}
export async function getScheduledRoomDetail(
  roomId: string,
  withAttendees = true,
  currentRoomId?: () => string,
) {
  try {
    const attendees: RoomUser[] = [];
    if (withAttendees) {
      let cursor = '';
      do {
        const page = await roomClient.getScheduledAttendees({ roomId, cursor });
        attendees.push(...page.attendees);
        ({ cursor } = page);
      } while (cursor);
      if (!currentRoomId) patchRoom(roomId, { scheduleAttendees: attendees });
    }
    const info = await roomClient.getRoomInfo({ roomId });
    if (!currentRoomId || roomId === currentRoomId()) {
      patchRoom(roomId, {
        ...(currentRoomId && withAttendees ? { scheduleAttendees: attendees } : {}),
        password: info.password || '',
      });
    }
  } catch (err) {
    console.error('[Schedule] Failed to load meeting detail:', err);
  }
}
export async function cancelScheduledRoom({ roomId }: { roomId: string }): Promise<boolean> {
  try {
    await roomClient.cancelScheduledRoom({ roomId });
    TUIToast.success(t('Schedule.Cancelled'));
    return true;
  } catch (err) {
    console.error('[Schedule] Failed to cancel scheduled room:', err);
    TUIToast.error(t('Schedule.CancelFailed'));
    return false;
  }
}
export function useScheduledRoomActions(
  onEdit: (meeting: RoomInfo) => void,
  scheduledRoomList: RoomInfo[],
) {
  const { loginUserInfo } = useLoginState();
  const hostName = loginUserInfo?.userName?.trim() || loginUserInfo?.userId || '';
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareMode, setShareMode] = useState<'invite' | 'detail'>('invite');
  const [shareRoomId, setShareRoomId] = useState('');
  const shareMeeting = scheduledRoomList.find(room => room.roomId === shareRoomId);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelMeeting, setCancelMeeting] = useState<RoomInfo>();
  const [isCancelling, setIsCancelling] = useState(false);
  const isCancellingRef = useRef(false);
  const listRef = useRef(scheduledRoomList);
  listRef.current = scheduledRoomList;
  async function openShare(meeting: RoomInfo, mode: 'invite' | 'detail') {
    await getScheduledRoomDetail(meeting.roomId, mode === 'detail');
    setShareRoomId(meeting.roomId);
    setShareMode(mode);
    setIsShareOpen(true);
  }
  async function editScheduledRoom(meeting: RoomInfo) {
    await getScheduledRoomDetail(meeting.roomId);
    onEdit(withRoomPatch(listRef.current.find(room => room.roomId === meeting.roomId) ?? meeting));
  }
  function openCancel(meeting: RoomInfo) {
    setCancelMeeting(meeting);
    setIsCancelOpen(true);
  }
  async function confirmCancel() {
    if (!cancelMeeting || isCancellingRef.current) return;
    isCancellingRef.current = true;
    setIsCancelling(true);
    try {
      if (await cancelScheduledRoom({ roomId: cancelMeeting.roomId })) {
        setIsCancelOpen(false);
        setCancelMeeting(undefined);
      }
    } finally {
      isCancellingRef.current = false;
      setIsCancelling(false);
    }
  }
  return {
    isShareOpen, setIsShareOpen, shareMeeting, shareMode, hostName,
    isCancelOpen, setIsCancelOpen, isCancelling, openShare, editScheduledRoom, openCancel, confirmCancel,
  };
}
function useCopyFeedback(resetAfterMs: number) {
  const [copiedFieldKey, setCopiedFieldKey] = useState('');
  const copyFeedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(copyFeedbackTimer.current), []);
  function showCopyFeedback(fieldKey: string) {
    setCopiedFieldKey(fieldKey);
    clearTimeout(copyFeedbackTimer.current);
    copyFeedbackTimer.current = setTimeout(() => {
      setCopiedFieldKey('');
    }, resetAfterMs);
  }
  return { copiedFieldKey, setCopiedFieldKey, showCopyFeedback };
}
function getScheduleAttendees(meeting?: RoomInfo | null) {
  return (meeting?.scheduleAttendees ?? [])
    .filter(user => user.userId && !/#|not[_-]?found/i.test(user.userId))
    .map(user => ({ ...user, userName: user.userName.trim() || user.userId }));
}
function getScheduleCopyFields(roomId: string, password: string, passwordLabel: string) {
  return [
    { key: 'roomId', label: t('Invitation.RoomId'), value: roomId, copyLabel: t('Schedule.CopyRoomId') },
    ...(password ? [{ key: 'password', label: passwordLabel, value: password, copyLabel: t('Schedule.CopyPassword') }] : []),
    { key: 'link', label: t('Invitation.Link'), value: roomShareLink(roomId), copyLabel: t('Schedule.CopyLink') },
  ];
}
export function useScheduleDetail(
  roomId: string,
  emit: { onBack?: () => void; onCancelled?: (roomId: string) => void },
) {
  useI18n();
  const scheduledRoomList = useScheduledRoomList();
  const { loginUserInfo } = useLoginState();
  const [page, setPage] = useState<'detail' | 'members'>('detail');
  const [attendeeQuery, setAttendeeQuery] = useState('');
  const { copiedFieldKey, setCopiedFieldKey, showCopyFeedback } = useCopyFeedback(1800);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const isCancellingRef = useRef(false);
  const isClosedLocallyRef = useRef(false);
  const roomIdRef = useRef(roomId);
  roomIdRef.current = roomId;
  const emitRef = useRef(emit);
  emitRef.current = emit;
  const meeting = scheduledRoomList.find(room => room.roomId === roomId);
  const currentUserId = loginUserInfo?.userId ?? '';
  const isSelfHost = !!currentUserId && meeting?.roomOwner?.userId === currentUserId;
  const host = (() => {
    const owner = meeting?.roomOwner;
    const userId = owner?.userId ?? '';
    const attendee = meeting?.scheduleAttendees?.find(user => user.userId === userId);
    const self = isSelfHost ? loginUserInfo : undefined;
    return {
      userId,
      userName: owner?.userName || self?.userName || attendee?.userName || userId,
      avatarUrl: owner?.avatarUrl || self?.avatarUrl || attendee?.avatarUrl || '',
    };
  })();
  const scheduleAttendees = getScheduleAttendees(meeting)
    .map(user => ({ ...user, isHost: user.userId === host.userId }));
  const keyword = attendeeQuery.trim().toLowerCase();
  const filteredAttendees = keyword
    ? scheduleAttendees.filter(user => user.userName.toLowerCase().includes(keyword))
    : scheduleAttendees;
  const attendeeCountText = t(
    scheduleAttendees.length > 3 ? 'Schedule.MembersMore' : 'Schedule.MembersCount',
    { count: scheduleAttendees.length },
  );
  const canManage = isSelfHost
    && meeting?.roomStatus === RoomStatus.Scheduled
    && (meeting.scheduledEndTime ?? 0) * 1000 > Date.now();
  const scheduledStartTimeMs = (meeting?.scheduledStartTime ?? 0) * 1000;
  const startText = `${formatScheduleDate(dateKey(new Date(scheduledStartTimeMs)))} ${formatTime(scheduledStartTimeMs)}`;
  const start = meeting?.scheduledStartTime ?? 0;
  const durationText = durationLabel(Math.max(0, Math.round(((meeting?.scheduledEndTime ?? start) - start) / 60)));
  const timeFields = [
    { label: t('Schedule.StartTime'), value: startText },
    { label: t('Schedule.Duration'), value: durationText },
    { label: t('Schedule.Timezone'), value: timezoneLabel(localTimezone()) },
  ];
  const password = meeting?.password?.trim() ?? '';
  const copyFields = getScheduleCopyFields(roomId, password, t('Schedule.Password'))
    .map(field => ({ ...field, display: field.key === 'roomId' ? field.value.replace(/(\d{3})(?=\d)/g, '$1 ') : field.value }));
  async function copyField(key: string, value: string) {
    try {
      await copyTextToClipboard(value);
      showCopyFeedback(key);
    } catch {
      TUIToast.error(t('Schedule.CopyFailed'));
    }
  }
  async function copyInvite() {
    if (!meeting) return;
    const text = formatCopyFields([
      { label: t('Invitation.RoomName'), value: meeting.roomName },
      { label: t('Schedule.StartTime'), value: startText },
      ...copyFields,
    ]);
    try {
      await copyTextToClipboard(text);
      TUIToast.success(t('Schedule.InviteCopied'));
    } catch {
      TUIToast.error(t('Schedule.CopyFailed'));
    }
  }
  function openMembers() {
    setAttendeeQuery('');
    setPage('members');
  }
  function handleMeetingCommand(command: string | number) {
    if (command === 'cancel') setIsCancelOpen(true);
  }
  async function confirmCancel() {
    if (isCancellingRef.current) return;
    isCancellingRef.current = true;
    setIsCancelling(true);
    isClosedLocallyRef.current = true;
    try {
      if (await cancelScheduledRoom({ roomId })) {
        setIsCancelOpen(false);
        emitRef.current.onCancelled?.(roomId);
      } else {
        isClosedLocallyRef.current = false;
      }
    } finally {
      isCancellingRef.current = false;
      setIsCancelling(false);
    }
  }
  const previousMeetingRef = useRef(meeting);
  useEffect(() => {
    const previous = previousMeetingRef.current;
    previousMeetingRef.current = meeting;
    if (!previous || meeting || isClosedLocallyRef.current) return;
    TUIToast.info(t('Schedule.NotFound'));
    emitRef.current.onBack?.();
  }, [meeting]);
  useEffect(() => {
    setPage('detail');
    setAttendeeQuery('');
    setCopiedFieldKey('');
    if (roomId) void getScheduledRoomDetail(roomId, true, () => roomIdRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);
  return {
    page, setPage, attendeeQuery, setAttendeeQuery, copiedFieldKey, isCancelOpen, setIsCancelOpen, isCancelling,
    meeting, host, scheduleAttendees, filteredAttendees, attendeeCountText, canManage, timeFields,
    copyFields, copyField, copyInvite, openMembers, handleMeetingCommand, confirmCancel,
  };
}
interface ScheduleShareProps {
  open: boolean;
  meeting?: RoomInfo | null;
  mode?: 'invite' | 'success' | 'detail';
  hostName?: string;
}
export function useScheduleShare(props: ScheduleShareProps) {
  useI18n();
  const { copiedFieldKey, setCopiedFieldKey, showCopyFeedback } = useCopyFeedback(1600);
  const mode = props.mode ?? 'invite';
  const timeText = formatScheduleRange(props.meeting?.scheduledStartTime ?? 0, props.meeting?.scheduledEndTime ?? 0);
  const copyFields = props.meeting
    ? getScheduleCopyFields(props.meeting.roomId, props.meeting.password || '', t('Invitation.Password'))
    : [];
  const title = (() => {
    if (mode === 'detail') {
      return t('Schedule.ShareTitleDetail');
    }
    if (mode === 'success') {
      return t('Schedule.ShareTitleSuccess');
    }
    const host = props.hostName?.trim();
    return host
      ? t('Schedule.ShareTitleInvite', { name: host })
      : t('Schedule.ShareTitleInvitePlain');
  })();
  const attendeeNames = getScheduleAttendees(props.meeting).map(user => user.userName);
  const attendeeNamesText = attendeeNames.join(t('Schedule.NameSep'));
  const attendeeCountText = t('Schedule.AttendeeCount', { count: attendeeNames.length });
  const attendeeNamesTitle = attendeeNamesText ? `${attendeeCountText}：${attendeeNamesText}` : '';
  useEffect(() => {
    if (!props.open) {
      setCopiedFieldKey('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.open]);
  async function copyField(kind: string, value: string) {
    if (!value) {
      return;
    }
    try {
      await copyTextToClipboard(value);
      showCopyFeedback(kind);
    } catch {
      setCopiedFieldKey('');
      TUIToast.error(t('Schedule.CopyFailed'));
    }
  }
  const detailFields = [
    { label: t('Invitation.RoomName'), value: props.meeting?.roomName ?? '' },
    { label: t('Invitation.Time'), value: timeText },
  ];
  function copyAll() {
    if (!props.meeting) return;
    void copyField('all', formatCopyFields([...detailFields, ...copyFields]));
  }
  return {
    copiedFieldKey, mode, title, detailFields, copyFields, attendeeNamesText, attendeeCountText, attendeeNamesTitle, copyField, copyAll,
  };
}

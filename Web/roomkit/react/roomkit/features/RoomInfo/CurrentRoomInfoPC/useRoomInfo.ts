import { useEffect, useState } from 'react';
import { useLoginState, useRoomState } from 'tuikit-atomicx-react/room';
import { t, useCopyFeedback } from '../../../base';
import type { ShareLink } from '../../../core';
import { formatCopyFields } from '../../../utils/clipboard';

/** The invitation button holds its copied state longer than the field rows. */
const INVITATION_COPY_RESET_MS = 2000;

export function resolveShareLink(roomId: string, shareLink?: ShareLink): string {
  if (!roomId) return '';
  if (typeof shareLink !== 'function') {
    return shareLink ?? window.location.href;
  }
  try {
    const link = shareLink(roomId);
    if (typeof link === 'string') {
      return link;
    }
    console.error('[RoomKit.shareLink] The shareLink function must return a string. Falling back to the page URL.');
  } catch (error) {
    console.error('[RoomKit.shareLink] The shareLink function threw. Falling back to the page URL.', error);
  }
  return window.location.href;
}

/** Room ID with the 3-3-3 digit spacing both info cards print. */
export function formatRoomId(roomId: string): string {
  return roomId.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');
}

/** hh:mm:ss past one hour, mm:ss below it. */
function formatElapsed(elapsedMs: number): string {
  const seconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  return parts.map(value => String(value).padStart(2, '0')).join(':');
}

/** Current time, refreshed every second for the chip timers. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tickTimer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(tickTimer);
  }, []);
  return now;
}

/**
 * Room identity the info surfaces read: id, display name, and share link.
 * `roomName` is the H5 fallback shown before the room record carries one.
 */
export function useRoomIdentity(roomName?: string) {
  const { currentRoom } = useRoomState();
  const roomId = currentRoom?.roomId ?? '';
  const displayRoomName = currentRoom?.roomName || roomName || roomId;
  return { roomId, displayRoomName };
}

/** Meeting timer counting from the room's create time. */
export function useRoomElapsed(): string {
  const { currentRoom } = useRoomState();
  const now = useNow();
  const createTime = currentRoom?.createTime;
  return formatElapsed(createTime ? now - createTime : 0);
}

/**
 * Class timer for education rooms, shared by the PC and Mobile chips.
 * The booked start time is the source of truth: the room's create time only
 * records when the teacher walked in. `currentRoom` carries the booked
 * seconds for scheduled classes; ad-hoc rooms have none. A class entered
 * early shows no timer until the booked time arrives; ad-hoc classes keep
 * the create-time clock.
 */
export function useEduClassTimer(): string {
  const { currentRoom } = useRoomState();
  const now = useNow();
  const scheduledStartMs = (currentRoom?.scheduledStartTime ?? 0) * 1000;
  if (scheduledStartMs && now < scheduledStartMs) {
    return '';
  }
  const classStartMs = scheduledStartMs || currentRoom?.createTime;
  return classStartMs ? formatElapsed(now - classStartMs) : '00:00';
}

/**
 * Meeting info shared by the PC card and the H5 sheet: host, the copyable
 * fields (room id / password / link), and the invitation copy.
 * `value` is the PC display form; `raw` is what gets copied.
 */
export function useMeetingInfo(roomName?: string, link?: ShareLink) {
  const { currentRoom } = useRoomState();
  const { loginUserInfo } = useLoginState();
  const { roomId, displayRoomName } = useRoomIdentity(roomName);
  const shareLink = resolveShareLink(roomId, link);
  const { copiedKeys, isCopyFailed, copy } = useCopyFeedback(roomId);

  const owner = currentRoom?.roomOwner;
  const ownerDisplayName = owner?.userName || owner?.userId || '—';
  const ownerName = owner?.userId && owner.userId === loginUserInfo?.userId
    ? `${ownerDisplayName}${t('RoomInfo.Me')}`
    : ownerDisplayName;

  const password = currentRoom?.password ?? '';
  const fields = [
    { key: 'id', label: t('Invitation.RoomId'), value: formatRoomId(roomId), raw: roomId },
    ...(password
      ? [{ key: 'password', label: t('Invitation.Password'), value: password, raw: password }]
      : []),
    ...(shareLink
      ? [{
        key: 'link',
        label: t('Invitation.Link'),
        value: shareLink.replace(/^https?:\/\//, ''),
        raw: shareLink,
      }]
      : []),
  ];

  function copyInvitation() {
    const invitationText = formatCopyFields([
      { label: t('Invitation.RoomName'), value: displayRoomName },
      ...fields.map(field => ({ label: field.label, value: field.raw })),
    ]);
    return copy('invitation', invitationText, INVITATION_COPY_RESET_MS);
  }

  return {
    roomId,
    displayRoomName,
    owner,
    ownerName,
    fields,
    copiedKeys,
    isCopyFailed,
    copyField: copy,
    copyInvitation,
  };
}

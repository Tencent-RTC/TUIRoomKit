import { t } from '@tencentcloud/roomkit-web-vue3';

export function formatRoomId(roomId: string) {
  return roomId.replace(/(\d{3})(?=\d)/g, '$1 ');
}

/** `seconds` is a Unix timestamp in seconds, as the schedule fields carry it. */
export function formatClock(seconds: number) {
  const date = new Date(seconds * 1000);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatDayLabel(seconds: number, now = Date.now()) {
  const date = new Date(seconds * 1000);
  if (date.toDateString() === new Date(now).toDateString()) {
    return t('Calendar.Today');
  }
  return t('RoomInvite.MonthDay', { month: date.getMonth() + 1, day: date.getDate() });
}

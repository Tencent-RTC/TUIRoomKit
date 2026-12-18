import type { ShareLink } from '../../../core';
import { useRoomState } from 'tuikit-atomicx-react/room';
import { TUICopyButton, useCopyFeedback } from '../../../base';
import { useI18n } from '../../../i18n';
import { formatRoomId, resolveShareLink, useRoomIdentity } from './useRoomInfo';
import './EduRoomInfoCard.scss';

export interface EduRoomInfoCardProps {
  shareLink?: ShareLink;
  roomName?: string;
  /** H5 portrait sheet: larger rows and copy targets. The popup owns the surface. */
  plain?: boolean;
}

interface EduRoomInfoRow {
  key: string;
  label: string;
  value: string;
  title?: string;
  copyTarget?: { text: string; label: string; copiedLabel: string };
}

/**
 * Classroom detail card shared by the PC popover, the education H5 landscape
 * dropdown, and the portrait sheet: title, time, length, room id, and room link.
 */
export function EduRoomInfoCard(props: EduRoomInfoCardProps) {
  const { roomName, plain = false } = props;
  const { t, language } = useI18n();
  const { currentRoom } = useRoomState();
  const { roomId, displayRoomName } = useRoomIdentity(roomName);
  const shareLink = resolveShareLink(roomId, props.shareLink);
  const { copiedKeys, isCopyFailed, copy } = useCopyFeedback(roomId);

  const scheduledStart = currentRoom?.scheduledStartTime;
  const scheduledEnd = currentRoom?.scheduledEndTime;
  const scheduledRange = scheduledStart && scheduledEnd
    ? { start: scheduledStart * 1000, end: scheduledEnd * 1000 }
    : null;

  /** `2026/10/28 周三 15:49 – 16:34`; an ad-hoc class drops the end. */
  function formatClassTime(): string {
    const start = scheduledRange?.start ?? currentRoom?.createTime ?? 0;
    if (!start) {
      return '—';
    }
    const date = new Intl.DateTimeFormat(language, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(start).replace(/-/g, '/');
    const weekday = new Intl.DateTimeFormat(language, { weekday: 'short' }).format(start);
    const clockFormat = new Intl.DateTimeFormat(language, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const begin = clockFormat.format(start);
    if (scheduledRange) {
      return `${date} ${weekday} ${begin} – ${clockFormat.format(scheduledRange.end)}`;
    }
    return `${date} ${weekday} ${begin}`;
  }

  const classDurationText = scheduledRange
    ? t('Education.Info.Minutes', { count: Math.round((scheduledRange.end - scheduledRange.start) / 60_000) })
    : '—';

  /** The five class rows; room id and link carry a copy button. */
  const rows: EduRoomInfoRow[] = [
    {
      key: 'title',
      label: t('Education.Info.Title'),
      value: displayRoomName || t('Education.Info.Untitled'),
      title: displayRoomName,
    },
    { key: 'time', label: t('Education.Info.Time'), value: formatClassTime() },
    { key: 'duration', label: t('Education.Info.Duration'), value: classDurationText },
    {
      key: 'id',
      label: t('Education.Info.RoomId'),
      value: formatRoomId(roomId),
      copyTarget: {
        text: roomId,
        label: t('Education.Info.CopyRoomId'),
        copiedLabel: t('Education.Info.RoomIdCopied'),
      },
    },
    ...(shareLink
      ? [{
        key: 'link',
        label: t('Education.Info.RoomLink'),
        value: shareLink,
        title: shareLink,
        copyTarget: {
          text: shareLink,
          label: t('Education.Info.CopyRoomLink'),
          copiedLabel: t('Education.Info.RoomLinkCopied'),
        },
      }]
      : []),
  ];

  return (
    <section
      className={['edu-room-info-card', plain ? 'is-plain' : ''].filter(Boolean).join(' ')}
      role="dialog"
      aria-label={t('Education.Info.Sheet')}
    >
      <div className="edu-room-info-rows">
        {rows.map(({ key, label, value, title, copyTarget }) => (
          <div key={key} className="edu-room-info-row">
            <span className="edu-room-info-label">{label}</span>
            {copyTarget
              ? (
                <div className="edu-room-info-copyable">
                  <span className="edu-room-info-value" title={title}>{value}</span>
                  <TUICopyButton
                    className="edu-room-info-copy"
                    copied={copiedKeys.has(key)}
                    size={plain ? 'lg' : 'sm'}
                    aria-label={copiedKeys.has(key) ? copyTarget.copiedLabel : copyTarget.label}
                    onClick={() => {
                      void copy(key, copyTarget.text);
                    }}
                  />
                </div>
              )
              : <span className="edu-room-info-value" title={title}>{value}</span>}
          </div>
        ))}
      </div>
      {isCopyFailed && (
        <p className="edu-room-info-error" role="alert">
          {t('RoomInfo.CopyFailed')}
        </p>
      )}
    </section>
  );
}

export default EduRoomInfoCard;

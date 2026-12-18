import { IconEndCall, IconPhone, useI18n } from '@tencentcloud/roomkit-web-react';
import type { IncomingInvitation } from './useRoomInvitation';
import './RoomInvitationMobile.scss';

/** Same limit as renaming a participant in the room. */
const INVITER_NAME_MAX = 10;

export interface RoomInvitationMobileProps {
  invitation?: IncomingInvitation | null;
  countdown?: number;
  onAccept?: () => void;
  onReject?: () => void;
}

function formatRoomId(roomId: string) {
  return roomId.replace(/(\d{3})(?=\d)/g, '$1 ');
}

/** Schedule fields are Unix timestamps in seconds. */
function formatClock(seconds: number) {
  const date = new Date(seconds * 1000);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function truncateName(name: string) {
  const chars = Array.from(name);
  return chars.length > INVITER_NAME_MAX ? `${chars.slice(0, INVITER_NAME_MAX).join('')}…` : chars.join('');
}

export function RoomInvitationMobile(props: RoomInvitationMobileProps) {
  const { invitation, onAccept, onReject } = props;
  const { t } = useI18n();
  const countdown = props.countdown ?? 0;

  if (!invitation) {
    return null;
  }

  const formatDayLabel = (seconds: number) => {
    const date = new Date(seconds * 1000);
    if (date.toDateString() === new Date().toDateString()) {
      return t('Calendar.Today');
    }
    return t('RoomInvite.MonthDay', { month: date.getMonth() + 1, day: date.getDate() });
  };

  const { scheduledStartTime, scheduledEndTime } = invitation;
  const scheduleSpan = scheduledStartTime && scheduledEndTime
    ? `${formatDayLabel(scheduledStartTime)} ${formatClock(scheduledStartTime)}–${formatClock(scheduledEndTime)}`
    : '';

  return (
    <div className="room-invitation-mobile" role="dialog" aria-modal="true">
      <div className="room-invitation-mobile-card">
        <div className="room-invitation-mobile-tag">
          <i className="room-invitation-mobile-dot" />
          <span className="room-invitation-mobile-tag-text">
            {`${truncateName(invitation.inviterName)} ${t('RoomInvite.InvitesYou')}`}
          </span>
        </div>

        <div className="room-invitation-mobile-sheet">
          <div className="room-invitation-mobile-topic">
            {invitation.roomName}
          </div>
          <div className="room-invitation-mobile-key">
            <span>{t('Calendar.StatusLive')}</span>
            {invitation.participantCount
              ? (
                <>
                  <span>·</span>
                  <span>{t('RoomInvite.Attendees', { count: invitation.participantCount })}</span>
                </>
              )
              : null}
          </div>
          {scheduleSpan
            ? (
              <div className="room-invitation-mobile-span">
                {scheduleSpan}
              </div>
            )
            : null}
          <div className="room-invitation-mobile-chips">
            {invitation.hostName
              ? (
                <span className="room-invitation-mobile-chip">
                  <span>{t('RoomInfo.Host')}</span>
                  <b>{invitation.hostName}</b>
                </span>
              )
              : null}
            <span className="room-invitation-mobile-chip">
              <span>{t('RoomInvitation.Id')}</span>
              <b>{formatRoomId(invitation.roomId)}</b>
            </span>
          </div>
          <div className="room-invitation-mobile-hint">
            {t('RoomInvite.JoinHint')}
          </div>
        </div>

        <div className="room-invitation-mobile-actions">
          <button type="button" className="room-invitation-mobile-btn is-decline" onClick={() => onReject?.()}>
            <span className="room-invitation-mobile-circle">
              <IconEndCall size={30} />
            </span>
            <span className="room-invitation-mobile-label">
              {t('RoomInvite.Decline')}
              {countdown > 0
                ? (
                  <span className="room-invitation-mobile-countdown">
                    {`(${countdown}s)`}
                  </span>
                )
                : null}
            </span>
          </button>
          <button type="button" className="room-invitation-mobile-btn is-accept" onClick={() => onAccept?.()}>
            <span className="room-invitation-mobile-circle">
              <IconPhone size={30} />
            </span>
            <span className="room-invitation-mobile-label">{t('RoomInvite.AcceptJoin')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default RoomInvitationMobile;

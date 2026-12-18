import {
  IconCheck,
  IconChevron,
  IconCopy,
  IconMore,
  IconSearch,
  TUIAvatar,
  TUIButton,
  TUIDropdown,
  TUIDropdownItem,
  TUIEmptyState,
  TUIInput,
} from '../../../base';
import { useI18n } from '../../../i18n';
import ScheduleCancelDialog from '../ScheduledListPC/ScheduleCancelDialog';
import { useScheduleDetail } from '../useScheduleDetail';
import './MeetingDetailMobile.scss';

export interface MeetingDetailMobileProps {
  roomId: string;
  onBack?: () => void;
  onJoin?: (roomId: string) => void;
  onCancelled?: (roomId: string) => void;
}

export function MeetingDetailMobile(props: MeetingDetailMobileProps) {
  const { roomId, onBack, onJoin, onCancelled } = props;
  const { t } = useI18n();
  const {
    page, setPage, attendeeQuery, setAttendeeQuery, copiedFieldKey, isCancelOpen, setIsCancelOpen, isCancelling,
    meeting, host, scheduleAttendees, filteredAttendees, attendeeCountText, canManage, timeFields,
    copyFields, copyField, copyInvite, openMembers, handleMeetingCommand, confirmCancel,
  } = useScheduleDetail(roomId, { onBack, onCancelled });

  return (
    <div className={['meeting-detail-mobile', page === 'members' ? 'is-members' : ''].filter(Boolean).join(' ')}>
      <section className="meeting-detail-page is-detail" aria-hidden={page === 'members'}>
        <header className="meeting-detail-nav">
          <button className="meeting-detail-back" type="button" aria-label={t('Schedule.Back')} onClick={() => onBack?.()}>
            <IconChevron className="meeting-detail-back-icon" size={22} />
          </button>
          <div className="meeting-detail-title">{t('Schedule.ShareTitleDetail')}</div>
          {canManage && (
            <div className="meeting-detail-actions">
              <TUIDropdown
                placement="bottom-end"
                onCommand={handleMeetingCommand}
                menuSlot={<TUIDropdownItem command="cancel" danger>{t('Schedule.CancelRoom')}</TUIDropdownItem>}
              >
                <button className="meeting-detail-more" type="button" aria-label={t('Calendar.More')}>
                  <IconMore size={20} />
                </button>
              </TUIDropdown>
            </div>
          )}
        </header>
        {meeting && (
          <div className="meeting-detail-body">
            <div className="meeting-detail-card">
              <div className="meeting-detail-row">
                <span className="meeting-detail-label">{t('Invitation.RoomName')}</span>
                <span className="meeting-detail-value">
                  <span className="meeting-detail-text">{meeting.roomName}</span>
                </span>
              </div>
              <div className="meeting-detail-row">
                <span className="meeting-detail-label">{t('RoomInfo.Host')}</span>
                <span className="meeting-detail-value">
                  <TUIAvatar className="meeting-detail-face" src={host.avatarUrl} alt={host.userName} size={24} />
                  <span className="meeting-detail-text is-fit">{host.userName}</span>
                </span>
              </div>
              {timeFields.map(field => (
                <div key={field.label} className="meeting-detail-row">
                  <span className="meeting-detail-label">{field.label}</span>
                  <span className="meeting-detail-value">
                    <span className="meeting-detail-text">{field.value}</span>
                  </span>
                </div>
              ))}
              {scheduleAttendees.length > 0 && (
                <button className="meeting-detail-row" type="button" onClick={openMembers}>
                  <span className="meeting-detail-label">{t('Schedule.Participants')}</span>
                  <span className="meeting-detail-value">
                    <span className="meeting-detail-faces">
                      {scheduleAttendees.slice(0, 3).map(member => (
                        <TUIAvatar key={member.userId} className="meeting-detail-face" src={member.avatarUrl} alt={member.userName} size={24} />
                      ))}
                    </span>
                    <span className="meeting-detail-text is-fit">{attendeeCountText}</span>
                    <IconChevron className="meeting-detail-chevron" size={16} />
                  </span>
                </button>
              )}
            </div>
            <div className="meeting-detail-card">
              {copyFields.map(field => (
                <div key={field.key} className="meeting-detail-row">
                  <span className="meeting-detail-label">{field.label}</span>
                  <span className="meeting-detail-value">
                    <span className="meeting-detail-text">{field.display}</span>
                    <button
                      className={['meeting-detail-copy', copiedFieldKey === field.key ? 'is-copied' : ''].filter(Boolean).join(' ')}
                      type="button"
                      aria-label={field.copyLabel}
                      onPointerDown={event => event.preventDefault()}
                      onClick={() => void copyField(field.key, field.value)}
                    >
                      {copiedFieldKey === field.key ? <IconCheck className="meeting-detail-check" size={16} /> : <IconCopy size={16} />}
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        <footer className="meeting-detail-foot">
          <TUIButton className="meeting-detail-foot-btn" variant="secondary" size="lg" disabled={!meeting} onClick={() => void copyInvite()}>
            {t('Schedule.CopyInvite')}
          </TUIButton>
          <TUIButton className="meeting-detail-foot-btn" variant="primary" size="lg" disabled={!meeting} onClick={() => onJoin?.(roomId)}>
            {t('Calendar.Enter')}
          </TUIButton>
        </footer>
      </section>
      <section className="meeting-detail-page is-members" aria-hidden={page !== 'members'}>
        <header className="meeting-detail-nav">
          <button className="meeting-detail-back" type="button" aria-label={t('Schedule.Back')} onClick={() => setPage('detail')}>
            <IconChevron className="meeting-detail-back-icon" size={22} />
          </button>
          <div className="meeting-detail-title">{t('Schedule.ParticipantsTitle', { count: scheduleAttendees.length })}</div>
        </header>
        <div className="meeting-detail-search">
          <TUIInput
            modelValue={attendeeQuery}
            className="meeting-detail-search-input"
            size="sm"
            clearable
            placeholder={t('Participants.SearchPlaceholder')}
            onUpdateModelValue={value => setAttendeeQuery(String(value ?? ''))}
            prefixSlot={<IconSearch className="meeting-detail-search-icon" size={14} />}
          />
        </div>
        <div className={filteredAttendees.length > 0 ? 'meeting-detail-body' : 'meeting-detail-body is-empty'}>
          {filteredAttendees.length > 0
            ? (
              <ul className="meeting-detail-card">
                {filteredAttendees.map(member => (
                  <li key={member.userId} className="meeting-detail-row meeting-detail-member">
                    <TUIAvatar src={member.avatarUrl} alt={member.userName} size={36} />
                    <span className="meeting-detail-member-name">{member.userName}</span>
                    {member.isHost && <span className="meeting-detail-tag">{t('RoomInfo.Host')}</span>}
                  </li>
                ))}
              </ul>
            )
            : <TUIEmptyState title={t('Participants.SearchEmpty')} />}
        </div>
      </section>
      <ScheduleCancelDialog open={isCancelOpen} onUpdateOpen={setIsCancelOpen} busy={isCancelling} isMobile onConfirm={() => void confirmCancel()} />
    </div>
  );
}

export default MeetingDetailMobile;

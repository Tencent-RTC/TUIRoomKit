import { IconAgendaEmpty, TUIButton, TUILoading } from '../../../base';
import { useI18n } from '../../../i18n';
import { useScheduleList } from '../useScheduleList';
import './ScheduledListMobile.scss';

export interface ScheduledListMobileProps {
  onJoin?: (roomId: string) => void;
  onDetail?: (roomId: string) => void;
}

export function ScheduledListMobile(props: ScheduledListMobileProps) {
  const { onJoin, onDetail } = props;
  const { t } = useI18n();
  const { scheduledRoomGroups, isLoading, hasLoaded, loadError, getScheduledRoomList } = useScheduleList();

  function renderBody() {
    if (!scheduledRoomGroups.length && !loadError && (isLoading || !hasLoaded)) {
      return (
        <div className="scheduled-list-mobile-loading" role="status">
          <TUILoading size="lg" tip={t('Calendar.Loading')} />
        </div>
      );
    }
    if (loadError && !scheduledRoomGroups.length) {
      return (
        <div className="scheduled-list-mobile-state" role="status">
          <p className="scheduled-list-mobile-state-text">{loadError}</p>
          <TUIButton variant="ghost" size="sm" onClick={() => void getScheduledRoomList()}>
            {t('Calendar.Retry')}
          </TUIButton>
        </div>
      );
    }
    if (!scheduledRoomGroups.length) {
      return (
        <div className="scheduled-list-mobile-state">
          <IconAgendaEmpty className="scheduled-list-mobile-empty-art" />
          <p className="scheduled-list-mobile-empty-title">{t('Calendar.EmptyRecent')}</p>
        </div>
      );
    }
    return scheduledRoomGroups.map(group => (
      <div key={group.key} className="scheduled-list-mobile-group">
        <div className="scheduled-list-mobile-group-label">{group.label}</div>
        {group.meetings.map(meeting => (
          <div
            key={meeting.roomId}
            className={`scheduled-list-mobile-item is-${meeting.status}`}
            role="button"
            tabIndex={0}
            onClick={() => onDetail?.(meeting.roomId)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onDetail?.(meeting.roomId);
            }}
          >
            <div className="scheduled-list-mobile-time">
              <strong className="scheduled-list-mobile-time-h">{meeting.startTimeText}</strong>
              <span className="scheduled-list-mobile-time-d">{meeting.statusText}</span>
            </div>
            <div className="scheduled-list-mobile-body">
              <div className="scheduled-list-mobile-title" title={meeting.roomName}>{meeting.roomName}</div>
              <div className="scheduled-list-mobile-meta">
                {meeting.isOwner && <span className="scheduled-list-mobile-badge">{t('Calendar.Owner')}</span>}
                {meeting.isOwner && <i className="scheduled-list-mobile-meta-sep" aria-hidden="true" />}
                <span className="scheduled-list-mobile-meta-text">{meeting.timeRange}</span>
                <i className="scheduled-list-mobile-meta-sep" aria-hidden="true" />
                <span className="scheduled-list-mobile-meta-text">{meeting.roomId}</span>
              </div>
            </div>
            {meeting.roomId && (
              <TUIButton
                className="scheduled-list-mobile-join"
                variant="ghost"
                size="sm"
                onClick={(event) => {
                  event.stopPropagation();
                  onJoin?.(meeting.roomId);
                }}
              >
                {t('Calendar.Join')}
              </TUIButton>
            )}
          </div>
        ))}
      </div>
    ));
  }

  return (
    <section className="scheduled-list-mobile" aria-label={t('Calendar.Region')}>
      <div className="scheduled-list-mobile-scroll" aria-live="polite">
        {renderBody()}
      </div>
    </section>
  );
}

export default ScheduledListMobile;

import { forwardRef } from 'react';
import {
  IconCalendar, IconChevron, IconExternalLink, IconMore,
  TUIButton, TUIDropdown, TUIDropdownItem, TUILoading,
} from '../../../base';
import { useI18n } from '../../../i18n';
import { useScheduleCalendar } from '../useScheduleList';
import type { ScheduleCalendarExpose, ScheduledRoom } from '../useScheduleList';
import './MeetingCalendar.scss';

export interface MeetingCalendarProps {
  meetings: ScheduledRoom[];
  now: number;
  currentUserId?: string;
  loading?: boolean;
  error?: string;
  onJoin?: (roomId: string) => void;
  onRefresh?: () => void;
  onShare?: (meeting: ScheduledRoom) => void;
  onDetail?: (meeting: ScheduledRoom) => void;
  onEdit?: (meeting: ScheduledRoom) => void;
  onCancel?: (meeting: ScheduledRoom) => void;
}

export type MeetingCalendarExpose = ScheduleCalendarExpose;

export const MeetingCalendar = forwardRef<MeetingCalendarExpose, MeetingCalendarProps>((props, ref) => {
  const { loading, error, onJoin, onRefresh, onShare } = props;
  const { t } = useI18n();
  const {
    selectedDate, todayKey, days, eventDays, canPrevWeek, canNextWeek, visibleMeetings,
    selectVisibleDay, moveWeek, goToday, handleMeetingCommand,
  } = useScheduleCalendar(props, (command, room) => {
    if (command === 'detail') props.onDetail?.(room);
    else if (command === 'edit') props.onEdit?.(room);
    else props.onCancel?.(room);
  }, ref);

  function renderList() {
    if (loading) {
      return (
        <div className="cal-list-loading" role="status">
          <TUILoading size="lg" tip={t('Calendar.Loading')} />
        </div>
      );
    }
    if (error) {
      return (
        <div className="cal-list-empty" role="status">
          <span className="cal-empty-icon"><IconCalendar size={18} /></span>
          <p>{error}</p>
          <TUIButton className="cal-empty-action" variant="ghost" size="sm" onClick={() => onRefresh?.()}>
            {t('Calendar.Retry')}
          </TUIButton>
        </div>
      );
    }
    if (!visibleMeetings.length) {
      return (
        <div className="cal-list-empty">
          <span className="cal-empty-icon"><IconCalendar size={18} /></span>
          <p>{t('Calendar.EmptyDay')}</p>
        </div>
      );
    }
    return visibleMeetings.map(meeting => (
      <article key={meeting.roomId} className={`cal-item is-${meeting.status}`}>
        <div className="cal-item-time">
          <strong className="cal-item-time-h">{meeting.startTimeText}</strong>
          <span className="cal-item-time-d">{meeting.statusText}</span>
        </div>
        <i className="cal-item-bar" aria-hidden="true" />
        <div className="cal-item-body">
          <h3 className="cal-item-title" title={meeting.roomName}>{meeting.roomName}</h3>
          <div className="cal-item-meta">
            {meeting.isOwner && <span className="cal-item-badge">{t('Calendar.Owner')}</span>}
            {meeting.isOwner && <i className="cal-item-meta-sep" aria-hidden="true" />}
            <span className="cal-item-meta-text">{meeting.timeRange}</span>
            <i className="cal-item-meta-sep" aria-hidden="true" />
            <span className="cal-item-meta-text">{meeting.roomId}</span>
          </div>
        </div>
        {meeting.roomId && meeting.status !== 'ended' && (
          <div className="cal-item-actions">
            <TUIDropdown
              placement="bottom"
              onCommand={command => handleMeetingCommand(command, meeting)}
              menuSlot={(
                <>
                  <TUIDropdownItem command="detail">{t('Schedule.ViewDetail')}</TUIDropdownItem>
                  {meeting.canManage && <TUIDropdownItem command="edit">{t('Schedule.EditRoom')}</TUIDropdownItem>}
                  {meeting.canManage && <TUIDropdownItem command="cancel" danger>{t('Schedule.CancelRoom')}</TUIDropdownItem>}
                </>
              )}
            >
              <TUIButton className="cal-item-icon" variant="ghost" size="sm" title={t('Calendar.More')} aria-label={t('Calendar.More')}>
                <IconMore size={16} />
              </TUIButton>
            </TUIDropdown>
            <TUIButton
              className="cal-item-icon cal-item-share"
              variant="ghost"
              size="sm"
              title={t('Calendar.Share')}
              aria-label={t('Calendar.Share')}
              onClick={() => onShare?.(meeting)}
            >
              <IconExternalLink size={15} />
            </TUIButton>
            <TUIButton className="cal-item-join" variant="ghost" size="sm" onClick={() => onJoin?.(meeting.roomId)}>
              {t('Calendar.Join')}
            </TUIButton>
          </div>
        )}
      </article>
    ));
  }

  return (
    <section className="calendar-card" aria-label={t('Calendar.Region')}>
      <header className="cal-header">
        <h2 className="cal-title">
          <i className="cal-title-dot" />
          {t('Calendar.Title')}
        </h2>
        <div className={['cal-nav', loading ? 'is-hidden' : ''].filter(Boolean).join(' ')}>
          <TUIButton className="cal-nav-btn" variant="ghost" size="sm" aria-label={t('Calendar.PreviousWeek')} disabled={!canPrevWeek} onClick={() => moveWeek(-7)}>
            <IconChevron className="previous" size={14} />
          </TUIButton>
          <TUIButton className="cal-nav-btn" variant="ghost" size="sm" aria-label={t('Calendar.NextWeek')} disabled={!canNextWeek} onClick={() => moveWeek(7)}>
            <IconChevron className="next" size={14} />
          </TUIButton>
          <TUIButton className="cal-nav-btn cal-nav-btn-text" variant="ghost" size="sm" onClick={goToday}>
            {t('Calendar.Today')}
          </TUIButton>
        </div>
      </header>
      {!loading && (
        <div className="cal-days">
          {days.map(day => (
            <div
              key={day.key}
              className={[
                'cal-day',
                selectedDate === day.key ? 'active' : '',
                day.key === todayKey ? 'today' : '',
                eventDays.has(day.key) ? 'has-event' : '',
              ].filter(Boolean).join(' ')}
              aria-pressed={selectedDate === day.key}
              aria-label={day.label}
              onClick={() => selectVisibleDay(day.key)}
            >
              <span className="cal-day-wk">{day.weekday}</span>
              <span className="cal-day-num">{day.day}</span>
              <i className="cal-day-dot" />
            </div>
          ))}
        </div>
      )}
      <div className="cal-list" aria-live="polite">
        {renderList()}
      </div>
    </section>
  );
});

MeetingCalendar.displayName = 'MeetingCalendar';

export default MeetingCalendar;

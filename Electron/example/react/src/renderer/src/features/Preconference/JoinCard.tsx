import { useState } from 'react';
import { useI18n } from '@tencentcloud/roomkit-electron-react';

export interface JoinCardProps {
  onCreate?: () => void;
  onJoin?: (roomId: string) => void;
  onSchedule?: () => void;
}

export function JoinCard({ onCreate, onJoin, onSchedule }: JoinCardProps) {
  const { t } = useI18n();
  const [roomId, setRoomId] = useState('');

  function join() {
    if (!roomId.trim()) {
      return;
    }
    onJoin?.(roomId.trim());
  }

  return (
    <section className="join-card">
      <div className="join-actions">
        <button type="button" aria-label="create-meeting" className="join-create" onClick={() => onCreate?.()}>
          <span className="join-action-title">{t('Preconference.NewMeeting')}</span>
          <span className="join-action-sub">{t('Preconference.StartNow')}</span>
        </button>
        {/* Schedule entry is intentionally hidden (RK-B26). Source preserved below. */}
        {/* <button type="button" aria-label="schedule-meeting" className="join-schedule" onClick={() => onSchedule?.()}>
          <span className="join-action-title">{t('Preconference.Schedule')}</span>
          <span className="join-action-sub">{t('Preconference.AddToCalendar')}</span>
        </button> */}
      </div>
      <div className="join-divider"><span>{t('Preconference.OrJoin')}</span></div>
      <div className="join-input-row">
        <input
          aria-label="room-id"
          value={roomId}
          placeholder={t('Preconference.EnterMeetingNumber')}
          onChange={event => setRoomId(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              join();
            }
          }}
        />
        <button type="button" aria-label="join-meeting" disabled={!roomId.trim()} onClick={join}>
          →
        </button>
      </div>
    </section>
  );
}

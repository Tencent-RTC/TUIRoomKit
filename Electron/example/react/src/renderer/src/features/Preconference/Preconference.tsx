import { useState } from 'react';
import type { ComponentProps, KeyboardEvent } from 'react';
import {
  LanguageButton,
  SchedulePanel,
  ScheduledListPC,
  ThemeButton,
  TUIAvatar,
  TUIPopover,
  useI18n,
} from '@tencentcloud/roomkit-electron-react';
import type { ScheduleRoomInput } from '@tencentcloud/roomkit-electron-react';
import { JoinCard } from './JoinCard';
import { PrejoinLocalPreview } from './PrejoinLocalPreview';
import { scheduleMeeting } from './scheduleMeeting';
import './Preconference.scss';

type EditMeeting = Parameters<NonNullable<ComponentProps<typeof ScheduledListPC>['onEdit']>>[0];

export interface PreconferenceProps {
  userName?: string;
  avatarUrl?: string;
  onCreate?: () => void;
  onJoin?: (roomId: string) => void;
  onLogout?: () => void;
}

/**
 * Demo-local pre-conference screen. The kit supplies the provider, theme /
 * language switchers and the scheduled-room list; the join form and layout
 * belong to the access demo.
 */
export function Preconference(props: PreconferenceProps) {
  const { userName = '', avatarUrl, onCreate, onJoin, onLogout } = props;
  const { t } = useI18n();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<EditMeeting | null>(null);
  const [listVersion, setListVersion] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const displayName = userName || t('Preconference.Welcome');

  function activateProfile(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    event.preventDefault();
    event.currentTarget.click();
  }

  function logout() {
    setProfileOpen(false);
    onLogout?.();
  }

  function openSchedule() {
    setEditingMeeting(null);
    setScheduleOpen(true);
  }

  function submitSchedule(input: ScheduleRoomInput) {
    return scheduleMeeting(input, editingMeeting);
  }

  function onScheduled() {
    setScheduleOpen(false);
    // Remount the list so it reloads the newly scheduled room.
    setListVersion(version => version + 1);
  }

  return (
    <div className="preconference-root">
      <header className="pre-topbar">
        <span className="pre-logo">TUIRoomKit Electron</span>
        <div className="pre-user">
          <ThemeButton />
          <LanguageButton />
          <TUIPopover
            open={profileOpen}
            onUpdateOpen={setProfileOpen}
            placement="bottom-end"
            padded={false}
            offset={8}
            contentSlot={(
              <div className="profile-pop">
                <div className="profile-pop-head">
                  <TUIAvatar size={28} src={avatarUrl} alt={displayName} />
                  <div className="profile-pop-name">{displayName}</div>
                </div>
                <button type="button" className="profile-pop-logout" onClick={logout}>
                  {t('Preconference.Logout')}
                </button>
              </div>
            )}
          >
            <div
              className={['user-chip', profileOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
              role="button"
              tabIndex={0}
              onKeyDown={activateProfile}
            >
              <TUIAvatar size={26} src={avatarUrl} alt={displayName} />
              <span className="user-chip-name">{displayName}</span>
            </div>
          </TUIPopover>
        </div>
      </header>

      <main className="pre-main">
        <div className="pre-grid">
          <section className="pre-preview">
            <PrejoinLocalPreview userName={userName} />
          </section>
          <div className="pre-side">
            <JoinCard onCreate={onCreate} onJoin={onJoin} onSchedule={openSchedule} />
            <div className="pre-schedule">
              <ScheduledListPC
                key={listVersion}
                onJoin={roomId => onJoin?.(roomId)}
                onEdit={meeting => {
                  setEditingMeeting(meeting);
                  setScheduleOpen(true);
                }}
              />
            </div>
          </div>
        </div>
      </main>

      <SchedulePanel
        open={scheduleOpen}
        userName={userName}
        meeting={editingMeeting}
        schedule={submitSchedule}
        onUpdateOpen={setScheduleOpen}
        onScheduled={onScheduled}
      />
    </div>
  );
}

export default Preconference;

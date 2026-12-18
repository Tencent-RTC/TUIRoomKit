import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  TUIAvatar,
  TUIMessageBox,
  TUIPopover,
  useI18n,
} from '../../../../base';
import LanguageButton from '../../../../features/Setting/LanguageButton/LanguageButton';
import ThemeButton from '../../../../features/Setting/ThemeButton/ThemeButton';
import ProfileUserId from './ProfileUserId';
import logoUrl from './assets/roomkit-logo.png';
import './Topbar.scss';

export interface TopbarProps {
  userName?: string;
  userId?: string;
  avatarUrl?: string;
  compact?: boolean;
  previewOpen?: boolean;
  onLogout?: () => void;
  onOpenPreview?: () => void;
}

export function Topbar(props: TopbarProps) {
  const { userName, userId, avatarUrl, onLogout } = props;
  const { t } = useI18n();

  const [profileOpen, setProfileOpen] = useState(false);

  function activateChip(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    event.preventDefault();
    (event.currentTarget as HTMLElement).click();
  }

  async function logout() {
    setProfileOpen(false);
    const confirmed = await TUIMessageBox.confirm({
      title: t('Preconference.Logout'),
      message: t('Preconference.LogoutConfirm'),
      confirmText: t('Preconference.Logout'),
      cancelText: t('Cancel'),
      closable: false,
    });
    if (confirmed) {
      onLogout?.();
    }
  }

  return (
    <header className="pre-topbar">
      <div className="pre-logo">
        <span className="pre-logo-mark" aria-hidden="true">
          <img className="pre-logo-img" src={logoUrl} alt="" width="24" height="18" />
        </span>
        <span>TUIRoomKit</span>
      </div>
      <div className="pre-topbar-right">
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
                <TUIAvatar
                  size={28}
                  src={avatarUrl}
                  alt={userName || t('Preconference.AvatarFallback')}
                />
                <div className="profile-pop-name">
                  {userName || t('Preconference.Welcome')}
                </div>
              </div>
              {userId && <ProfileUserId userId={userId} size="sm" />}
              <button
                type="button"
                className="profile-pop-logout"
                onClick={() => {
                  void logout();
                }}
              >
                {t('Preconference.Logout')}
              </button>
            </div>
          )}
        >
          <div
            className={['user-chip', profileOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
            role="button"
            tabIndex={0}
            onKeyDown={activateChip}
          >
            <TUIAvatar
              size={26}
              src={avatarUrl}
              alt={userName || t('Preconference.AvatarFallback')}
            />
            <span className="user-chip-name">
              {userName || t('Preconference.Welcome')}
            </span>
          </div>
        </TUIPopover>
      </div>
    </header>
  );
}

export default Topbar;
